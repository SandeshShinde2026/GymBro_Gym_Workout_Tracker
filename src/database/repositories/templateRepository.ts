import { getDatabase } from '@/database/sqlite/client';
import { mapExerciseRow } from '@/database/repositories/exerciseRepository';
import { syncQueueRepository } from '@/database/repositories/syncQueueRepository';
import type {
  TemplateExerciseWithDetails,
  WorkoutTemplate,
  WorkoutTemplateWithExercises,
} from '@/types/models';
import { nowUTCISO } from '@/utils/dates';
import { generateUUID } from '@/utils/uuid';

interface TemplateRow {
  id: string;
  user_id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export const templateRepository = {
  async listWithExercises(userId: string): Promise<WorkoutTemplateWithExercises[]> {
    const db = await getDatabase();
    const templates = await db.getAllAsync<TemplateRow>(
      `SELECT * FROM workout_templates WHERE user_id = ? AND deleted_at IS NULL ORDER BY created_at DESC`,
      [userId]
    );

    const results: WorkoutTemplateWithExercises[] = [];
    for (const t of templates) {
      const teRows = await db.getAllAsync<{
        id: string;
        template_id: string;
        exercise_id: string;
        exercise_order: number;
        target_sets: number;
        target_reps: number | null;
        created_at: string;
        updated_at: string;
        deleted_at: string | null;
        ex_id: string;
        ex_user_id: string | null;
        ex_name: string;
        ex_primary_muscle_group: string;
        ex_secondary_muscle_groups: string;
        ex_equipment: string;
        ex_category: string;
        ex_instructions: string;
        ex_media_url: string | null;
        ex_is_custom: number;
        ex_created_at: string;
        ex_updated_at: string;
        ex_deleted_at: string | null;
      }>(
        `SELECT te.*,
                e.id as ex_id, e.user_id as ex_user_id, e.name as ex_name,
                e.primary_muscle_group as ex_primary_muscle_group,
                e.secondary_muscle_groups as ex_secondary_muscle_groups,
                e.equipment as ex_equipment, e.category as ex_category,
                e.instructions as ex_instructions, e.media_url as ex_media_url,
                e.is_custom as ex_is_custom, e.created_at as ex_created_at,
                e.updated_at as ex_updated_at, e.deleted_at as ex_deleted_at
         FROM template_exercises te
         JOIN exercises e ON e.id = te.exercise_id
         WHERE te.template_id = ? AND te.deleted_at IS NULL
         ORDER BY te.exercise_order ASC`,
        [t.id]
      );

      const exercises: TemplateExerciseWithDetails[] = teRows.map((row) => ({
        id: row.id,
        templateId: row.template_id,
        exerciseId: row.exercise_id,
        exerciseOrder: row.exercise_order,
        targetSets: row.target_sets,
        targetReps: row.target_reps,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        deletedAt: row.deleted_at,
        exercise: mapExerciseRow({
          id: row.ex_id,
          user_id: row.ex_user_id,
          name: row.ex_name,
          primary_muscle_group: row.ex_primary_muscle_group,
          secondary_muscle_groups: row.ex_secondary_muscle_groups,
          equipment: row.ex_equipment,
          category: row.ex_category,
          instructions: row.ex_instructions,
          media_url: row.ex_media_url,
          is_custom: row.ex_is_custom,
          created_at: row.ex_created_at,
          updated_at: row.ex_updated_at,
          deleted_at: row.ex_deleted_at,
        }),
      }));

      results.push({
        id: t.id,
        userId: t.user_id,
        name: t.name,
        description: t.description,
        createdAt: t.created_at,
        updatedAt: t.updated_at,
        deletedAt: t.deleted_at,
        exercises,
      });
    }
    return results;
  },

  async createTemplate(input: {
    userId: string;
    name: string;
    description: string;
    exercises: Array<{
      exerciseId: string;
      targetSets: number;
      targetReps: number | null;
    }>;
  }): Promise<WorkoutTemplate> {
    const db = await getDatabase();
    const now = nowUTCISO();
    const templateId = generateUUID();

    await db.runAsync(
      `INSERT INTO workout_templates (id, user_id, name, description, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL)`,
      [templateId, input.userId, input.name.trim(), input.description.trim(), now, now]
    );

    await syncQueueRepository.enqueue('workout_templates', templateId, 'upsert', {
      id: templateId,
      user_id: input.userId,
      name: input.name.trim(),
      description: input.description.trim(),
      created_at: now,
      updated_at: now,
      deleted_at: null,
    });

    for (let i = 0; i < input.exercises.length; i += 1) {
      const ex = input.exercises[i];
      const teId = generateUUID();
      await db.runAsync(
        `INSERT INTO template_exercises (
          id, template_id, exercise_id, exercise_order, target_sets, target_reps, created_at, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
        [teId, templateId, ex.exerciseId, i, Math.max(1, ex.targetSets), ex.targetReps, now, now]
      );
      await syncQueueRepository.enqueue('template_exercises', teId, 'upsert', {
        id: teId,
        template_id: templateId,
        exercise_id: ex.exerciseId,
        exercise_order: i,
        target_sets: Math.max(1, ex.targetSets),
        target_reps: ex.targetReps,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      });
    }

    return {
      id: templateId,
      userId: input.userId,
      name: input.name.trim(),
      description: input.description.trim(),
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
  },

  async deleteTemplate(templateId: string, userId: string): Promise<void> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<TemplateRow>(
      `SELECT * FROM workout_templates WHERE id = ? AND user_id = ?`,
      [templateId, userId]
    );
    if (!row) return;
    const now = nowUTCISO();
    await db.runAsync(
      `UPDATE workout_templates SET deleted_at = ?, updated_at = ? WHERE id = ? AND user_id = ?`,
      [now, now, templateId, userId]
    );
    await syncQueueRepository.enqueue('workout_templates', templateId, 'upsert', {
      id: templateId,
      user_id: userId,
      name: row.name,
      description: row.description,
      created_at: row.created_at,
      updated_at: now,
      deleted_at: now,
    });
  },

  async ensureStarterTemplates(userId: string): Promise<void> {
    const db = await getDatabase();
    const seededKey = `starter_templates_seeded_${userId}`;
    const already = await syncQueueRepository.getMeta(seededKey);
    if (already === '1') return;

    const existing = await db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM workout_templates WHERE user_id = ? AND deleted_at IS NULL`,
      [userId]
    );
    if ((existing?.count ?? 0) > 0) {
      await syncQueueRepository.setMeta(seededKey, '1');
      return;
    }

    const starters = [
      {
        name: 'Push Day',
        description: 'Chest, shoulders, and triceps compound & isolation push.',
        exercises: [
          { exerciseId: '10000000-0000-4000-8000-000000000001', targetSets: 3, targetReps: 8 },
          { exerciseId: '10000000-0000-4000-8000-000000000005', targetSets: 3, targetReps: 10 },
          { exerciseId: '10000000-0000-4000-8000-000000000020', targetSets: 3, targetReps: 10 },
          { exerciseId: '10000000-0000-4000-8000-000000000021', targetSets: 3, targetReps: 12 },
          { exerciseId: '10000000-0000-4000-8000-000000000032', targetSets: 3, targetReps: 12 },
        ],
      },
      {
        name: 'Pull Day',
        description: 'Back thickness, width, and biceps.',
        exercises: [
          { exerciseId: '10000000-0000-4000-8000-000000000012', targetSets: 3, targetReps: 8 },
          { exerciseId: '10000000-0000-4000-8000-000000000010', targetSets: 3, targetReps: 10 },
          { exerciseId: '10000000-0000-4000-8000-000000000011', targetSets: 3, targetReps: 10 },
          { exerciseId: '10000000-0000-4000-8000-000000000030', targetSets: 3, targetReps: 12 },
        ],
      },
      {
        name: 'Leg Day',
        description: 'Quads, hamstrings, glutes, and calves.',
        exercises: [
          { exerciseId: '10000000-0000-4000-8000-000000000040', targetSets: 4, targetReps: 8 },
          { exerciseId: '10000000-0000-4000-8000-000000000045', targetSets: 3, targetReps: 10 },
          { exerciseId: '10000000-0000-4000-8000-000000000042', targetSets: 3, targetReps: 12 },
          { exerciseId: '10000000-0000-4000-8000-000000000043', targetSets: 3, targetReps: 12 },
          { exerciseId: '10000000-0000-4000-8000-000000000044', targetSets: 3, targetReps: 15 },
        ],
      },
    ];

    for (const s of starters) {
      await this.createTemplate({
        userId,
        name: s.name,
        description: s.description,
        exercises: s.exercises,
      });
    }
    await syncQueueRepository.setMeta(seededKey, '1');
  },
};
