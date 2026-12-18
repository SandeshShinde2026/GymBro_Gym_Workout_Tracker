import { getDatabase } from '@/database/sqlite/client';
import { syncQueueRepository } from '@/database/repositories/syncQueueRepository';
import type { Exercise } from '@/types/models';
import { nowUTCISO } from '@/utils/dates';
import { generateUUID } from '@/utils/uuid';

interface ExerciseRow {
  id: string;
  user_id: string | null;
  name: string;
  primary_muscle_group: string;
  secondary_muscle_groups: string;
  equipment: string;
  category: string;
  instructions: string;
  media_url: string | null;
  is_custom: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export function mapExerciseRow(row: ExerciseRow): Exercise {
  let secondary: string[] = [];
  try {
    secondary = JSON.parse(row.secondary_muscle_groups || '[]');
  } catch {
    secondary = [];
  }
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    primaryMuscleGroup: row.primary_muscle_group,
    secondaryMuscleGroups: Array.isArray(secondary) ? secondary : [],
    equipment: row.equipment,
    category: row.category,
    instructions: row.instructions,
    mediaUrl: row.media_url,
    isCustom: row.is_custom === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export const exerciseRepository = {
  async list(params: {
    userId: string;
    search?: string;
    category?: string | null;
    equipment?: string | null;
    customOnly?: boolean;
  }): Promise<Exercise[]> {
    const db = await getDatabase();
    const conditions: string[] = [
      'e.deleted_at IS NULL',
      '(e.is_custom = 0 OR e.user_id = ?)',
    ];
    const args: (string | number)[] = [params.userId, params.userId];

    if (params.search?.trim()) {
      conditions.push(
        '(LOWER(e.name) LIKE ? OR LOWER(e.primary_muscle_group) LIKE ? OR LOWER(e.secondary_muscle_groups) LIKE ? OR LOWER(e.equipment) LIKE ? OR LOWER(e.category) LIKE ?)'
      );
      const term = `%${params.search.trim().toLowerCase()}%`;
      args.push(term, term, term, term, term);
    }

    if (params.category) {
      conditions.push('e.category = ?');
      args.push(params.category);
    }

    if (params.equipment) {
      conditions.push('e.equipment = ?');
      args.push(params.equipment);
    }

    if (params.customOnly) {
      conditions.push('e.is_custom = 1');
    }

    const rows = await db.getAllAsync<ExerciseRow>(
      `SELECT e.*
       FROM exercises e
       LEFT JOIN (
         SELECT we.exercise_id, MAX(COALESCE(sess.completed_at, sess.started_at)) AS last_used_at
         FROM workout_exercises we
         JOIN workout_sessions sess ON sess.id = we.workout_session_id
         WHERE sess.user_id = ?
           AND sess.deleted_at IS NULL
           AND sess.status != 'abandoned'
           AND we.deleted_at IS NULL
         GROUP BY we.exercise_id
       ) recent ON recent.exercise_id = e.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY (recent.last_used_at IS NOT NULL) DESC, recent.last_used_at DESC, e.is_custom DESC, e.created_at DESC, e.name ASC`,
      args
    );
    return rows.map(mapExerciseRow);
  },

  async getById(id: string): Promise<Exercise | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<ExerciseRow>(
      `SELECT * FROM exercises WHERE id = ? AND deleted_at IS NULL`,
      [id]
    );
    return row ? mapExerciseRow(row) : null;
  },

  async createCustom(input: {
    userId: string;
    name: string;
    category: string;
    primaryMuscleGroup: string;
    secondaryMuscleGroups: string[];
    equipment: string;
    instructions: string;
  }): Promise<Exercise> {
    const db = await getDatabase();
    const now = nowUTCISO();
    const id = generateUUID();

    await db.runAsync(
      `INSERT INTO exercises (
        id, user_id, name, primary_muscle_group, secondary_muscle_groups,
        equipment, category, instructions, media_url, is_custom, created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, 1, ?, ?, NULL)`,
      [
        id,
        input.userId,
        input.name.trim(),
        input.primaryMuscleGroup,
        JSON.stringify(input.secondaryMuscleGroups),
        input.equipment,
        input.category,
        input.instructions.trim(),
        now,
        now,
      ]
    );

    const exercise: Exercise = {
      id,
      userId: input.userId,
      name: input.name.trim(),
      primaryMuscleGroup: input.primaryMuscleGroup,
      secondaryMuscleGroups: input.secondaryMuscleGroups,
      equipment: input.equipment,
      category: input.category,
      instructions: input.instructions.trim(),
      mediaUrl: null,
      isCustom: true,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    await syncQueueRepository.enqueue('exercises', id, 'upsert', {
      id,
      user_id: input.userId,
      name: exercise.name,
      primary_muscle_group: exercise.primaryMuscleGroup,
      secondary_muscle_groups: exercise.secondaryMuscleGroups,
      equipment: exercise.equipment,
      category: exercise.category,
      instructions: exercise.instructions,
      media_url: null,
      is_custom: true,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    });

    return exercise;
  },

  async deleteCustom(id: string, userId: string): Promise<void> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<ExerciseRow>(
      `SELECT * FROM exercises WHERE id = ? AND user_id = ? AND is_custom = 1`,
      [id, userId]
    );
    const now = nowUTCISO();
    await db.runAsync(
      `UPDATE exercises SET deleted_at = ?, updated_at = ? WHERE id = ? AND user_id = ? AND is_custom = 1`,
      [now, now, id, userId]
    );
    if (!row) return;

    const ex = mapExerciseRow(row);
    await syncQueueRepository.enqueue('exercises', id, 'upsert', {
      id: ex.id,
      user_id: userId,
      name: ex.name,
      primary_muscle_group: ex.primaryMuscleGroup,
      secondary_muscle_groups: ex.secondaryMuscleGroups,
      equipment: ex.equipment,
      category: ex.category,
      instructions: ex.instructions,
      media_url: ex.mediaUrl,
      is_custom: true,
      created_at: ex.createdAt,
      updated_at: now,
      deleted_at: now,
    });
  },
};
