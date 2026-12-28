import { getDatabase } from '@/database/sqlite/client';
import { mapExerciseRow } from '@/database/repositories/exerciseRepository';
import { syncQueueRepository } from '@/database/repositories/syncQueueRepository';
import type {
  WeeklyPlanDay,
  WeeklyPlanDayWithExercises,
  WeeklyPlanExerciseWithDetails,
} from '@/types/models';
import { nowUTCISO } from '@/utils/dates';
import { generateUUID } from '@/utils/uuid';

interface WeeklyPlanDayRow {
  id: string;
  user_id: string;
  day_of_week: number;
  day_name: string;
  is_rest_day: number;
  created_at: string;
  updated_at: string;
}

function mapDayRow(row: WeeklyPlanDayRow): WeeklyPlanDay {
  return {
    id: row.id,
    userId: row.user_id,
    dayOfWeek: row.day_of_week,
    dayName: row.day_name,
    isRestDay: row.is_rest_day === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const weeklyPlanRepository = {
  async ensureWeekDays(userId: string): Promise<void> {
    const db = await getDatabase();
    const existing = await db.getAllAsync<{ day_of_week: number }>(
      `SELECT day_of_week FROM weekly_plan_days WHERE user_id = ?`,
      [userId]
    );
    const present = new Set(existing.map((e) => e.day_of_week));
    const now = nowUTCISO();

    for (let day = 0; day < 7; day += 1) {
      if (present.has(day)) continue;
      const id = generateUUID();
      // Use epoch updated_at for unconfigured placeholder days so remote saved plans
      // from Supabase always win during sync reconciliation.
      await db.runAsync(
        `INSERT INTO weekly_plan_days (id, user_id, day_of_week, day_name, is_rest_day, created_at, updated_at)
         VALUES (?, ?, ?, '', 0, ?, '1970-01-01T00:00:00.000Z')
         ON CONFLICT(user_id, day_of_week) DO NOTHING`,
        [id, userId, day, now]
      );
    }
  },

  async getDayById(dayId: string): Promise<WeeklyPlanDayWithExercises | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<WeeklyPlanDayRow>(
      `SELECT * FROM weekly_plan_days WHERE id = ?`,
      [dayId]
    );
    if (!row) return null;
    const exercises = await this.listExercisesForDay(row.id);
    return { ...mapDayRow(row), exercises };
  },

  async getDayWithExercises(
    userId: string,
    dayOfWeek: number
  ): Promise<WeeklyPlanDayWithExercises> {
    await this.ensureWeekDays(userId);
    const db = await getDatabase();
    const row = await db.getFirstAsync<WeeklyPlanDayRow>(
      `SELECT * FROM weekly_plan_days WHERE user_id = ? AND day_of_week = ?`,
      [userId, dayOfWeek]
    );
    if (!row) {
      throw new Error(`Missing weekly plan day ${dayOfWeek}`);
    }
    const exercises = await this.listExercisesForDay(row.id);
    return { ...mapDayRow(row), exercises };
  },

  async listWeekWithExercises(userId: string): Promise<WeeklyPlanDayWithExercises[]> {
    await this.ensureWeekDays(userId);
    const db = await getDatabase();
    const rows = await db.getAllAsync<WeeklyPlanDayRow>(
      `SELECT * FROM weekly_plan_days WHERE user_id = ? ORDER BY day_of_week ASC`,
      [userId]
    );

    const result: WeeklyPlanDayWithExercises[] = [];
    for (const r of rows) {
      const exercises = await this.listExercisesForDay(r.id);
      result.push({ ...mapDayRow(r), exercises });
    }
    return result;
  },

  async listExercisesForDay(weeklyPlanDayId: string): Promise<WeeklyPlanExerciseWithDetails[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{
      id: string;
      weekly_plan_day_id: string;
      exercise_id: string;
      exercise_order: number;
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
      `SELECT wpe.*,
              e.id as ex_id, e.user_id as ex_user_id, e.name as ex_name,
              e.primary_muscle_group as ex_primary_muscle_group,
              e.secondary_muscle_groups as ex_secondary_muscle_groups,
              e.equipment as ex_equipment, e.category as ex_category,
              e.instructions as ex_instructions, e.media_url as ex_media_url,
              e.is_custom as ex_is_custom, e.created_at as ex_created_at,
              e.updated_at as ex_updated_at, e.deleted_at as ex_deleted_at
       FROM weekly_plan_exercises wpe
       JOIN exercises e ON e.id = wpe.exercise_id
       WHERE wpe.weekly_plan_day_id = ? AND wpe.deleted_at IS NULL AND e.deleted_at IS NULL
       ORDER BY wpe.exercise_order ASC`,
      [weeklyPlanDayId]
    );

    return rows.map((row) => ({
      id: row.id,
      weeklyPlanDayId: row.weekly_plan_day_id,
      exerciseId: row.exercise_id,
      exerciseOrder: row.exercise_order,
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
  },

  async saveDayConfig(params: {
    userId: string;
    dayOfWeek: number;
    dayName: string;
    isRestDay: boolean;
    exerciseIds: string[];
  }): Promise<WeeklyPlanDayWithExercises> {
    const db = await getDatabase();
    const existing = await this.getDayWithExercises(params.userId, params.dayOfWeek);
    const now = nowUTCISO();
    const cleanName = params.dayName.trim();

    await db.runAsync(
      `UPDATE weekly_plan_days
       SET day_name = ?, is_rest_day = ?, updated_at = ?
       WHERE id = ?`,
      [cleanName, params.isRestDay ? 1 : 0, now, existing.id]
    );

    await syncQueueRepository.enqueue('weekly_plan_days', existing.id, 'upsert', {
      id: existing.id,
      user_id: params.userId,
      day_of_week: params.dayOfWeek,
      day_name: cleanName,
      is_rest_day: params.isRestDay,
      created_at: existing.createdAt,
      updated_at: now,
    });

    // Soft-delete previous exercises for this day and insert the updated ordered list
    const prevRows = await db.getAllAsync<{
      id: string;
      exercise_id: string;
      exercise_order: number;
      created_at: string;
    }>(
      `SELECT id, exercise_id, exercise_order, created_at FROM weekly_plan_exercises
       WHERE weekly_plan_day_id = ? AND deleted_at IS NULL`,
      [existing.id]
    );

    for (const prev of prevRows) {
      await db.runAsync(
        `UPDATE weekly_plan_exercises SET deleted_at = ?, updated_at = ? WHERE id = ?`,
        [now, now, prev.id]
      );
      await syncQueueRepository.enqueue('weekly_plan_exercises', prev.id, 'upsert', {
        id: prev.id,
        weekly_plan_day_id: existing.id,
        exercise_id: prev.exercise_id,
        exercise_order: prev.exercise_order,
        created_at: prev.created_at,
        updated_at: now,
        deleted_at: now,
      });
    }

    for (let i = 0; i < params.exerciseIds.length; i += 1) {
      const exId = params.exerciseIds[i];
      const wpeId = generateUUID();
      await db.runAsync(
        `INSERT INTO weekly_plan_exercises (
          id, weekly_plan_day_id, exercise_id, exercise_order, created_at, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, NULL)`,
        [wpeId, existing.id, exId, i, now, now]
      );
      await syncQueueRepository.enqueue('weekly_plan_exercises', wpeId, 'upsert', {
        id: wpeId,
        weekly_plan_day_id: existing.id,
        exercise_id: exId,
        exercise_order: i,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      });
    }

    return this.getDayWithExercises(params.userId, params.dayOfWeek);
  },
};
