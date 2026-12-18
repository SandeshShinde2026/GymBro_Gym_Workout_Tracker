import { getDatabase } from '@/database/sqlite/client';
import { syncQueueRepository } from '@/database/repositories/syncQueueRepository';
import {
  evaluateSetForNewPRs,
  recomputeExercisePRs,
  type EvaluableSet,
} from '@/services/prService';
import type {
  PRChange,
  PersonalRecord,
  PersonalRecordWithExercise,
  RecordType,
  SetType,
} from '@/types/models';
import { nowUTCISO } from '@/utils/dates';
import { generateUUID } from '@/utils/uuid';

interface PRRow {
  id: string;
  user_id: string;
  exercise_id: string;
  record_type: RecordType;
  weight: number;
  reps: number;
  value: number;
  achieved_at: string;
  workout_set_id: string;
  created_at: string;
  updated_at: string;
}

function mapPRRow(row: PRRow): PersonalRecord {
  return {
    id: row.id,
    userId: row.user_id,
    exerciseId: row.exercise_id,
    recordType: row.record_type,
    weight: row.weight,
    reps: row.reps,
    value: row.value,
    achievedAt: row.achieved_at,
    workoutSetId: row.workout_set_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const prRepository = {
  async getByExercise(userId: string, exerciseId: string): Promise<PersonalRecord[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<PRRow>(
      `SELECT * FROM personal_records WHERE user_id = ? AND exercise_id = ?`,
      [userId, exerciseId]
    );
    return rows.map(mapPRRow);
  },

  async listRecentWithExercise(
    userId: string,
    limit = 10
  ): Promise<PersonalRecordWithExercise[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<
      PRRow & { exercise_name: string; exercise_category: string }
    >(
      `SELECT pr.*, e.name as exercise_name, e.category as exercise_category
       FROM personal_records pr
       JOIN exercises e ON e.id = pr.exercise_id
       WHERE pr.user_id = ? AND e.deleted_at IS NULL
       ORDER BY pr.achieved_at DESC
       LIMIT ?`,
      [userId, limit]
    );

    return rows.map((r) => ({
      ...mapPRRow(r),
      exerciseName: r.exercise_name,
      exerciseCategory: r.exercise_category,
    }));
  },

  async listAllWithExercise(userId: string): Promise<PersonalRecordWithExercise[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<
      PRRow & { exercise_name: string; exercise_category: string }
    >(
      `SELECT pr.*, e.name as exercise_name, e.category as exercise_category
       FROM personal_records pr
       JOIN exercises e ON e.id = pr.exercise_id
       WHERE pr.user_id = ? AND e.deleted_at IS NULL
       ORDER BY e.name ASC, pr.record_type ASC`,
      [userId]
    );

    return rows.map((r) => ({
      ...mapPRRow(r),
      exerciseName: r.exercise_name,
      exerciseCategory: r.exercise_category,
    }));
  },

  async evaluateAndApplySetPRs(
    userId: string,
    set: EvaluableSet
  ): Promise<PRChange[]> {
    const db = await getDatabase();
    const existing = await this.getByExercise(userId, set.exerciseId);
    const changes = evaluateSetForNewPRs(set, existing);
    if (changes.length === 0) return [];

    const now = nowUTCISO();
    const existingByType = new Map(existing.map((r) => [r.recordType, r]));

    for (const change of changes) {
      const prior = existingByType.get(change.recordType);
      const id = prior?.id ?? generateUUID();
      const createdAt = prior?.createdAt ?? now;

      await db.runAsync(
        `INSERT INTO personal_records (
          id, user_id, exercise_id, record_type, weight, reps, value, achieved_at, workout_set_id, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, exercise_id, record_type) DO UPDATE SET
          weight = excluded.weight,
          reps = excluded.reps,
          value = excluded.value,
          achieved_at = excluded.achieved_at,
          workout_set_id = excluded.workout_set_id,
          updated_at = excluded.updated_at`,
        [
          id,
          userId,
          change.exerciseId,
          change.recordType,
          change.weight,
          change.reps,
          change.newValue,
          change.achievedAt,
          change.workoutSetId,
          createdAt,
          now,
        ]
      );

      await syncQueueRepository.enqueue('personal_records', id, 'upsert', {
        id,
        user_id: userId,
        exercise_id: change.exerciseId,
        record_type: change.recordType,
        weight: change.weight,
        reps: change.reps,
        value: change.newValue,
        achieved_at: change.achievedAt,
        workout_set_id: change.workoutSetId,
        created_at: createdAt,
        updated_at: now,
      });
    }

    return changes;
  },

  async recomputeForExercise(userId: string, exerciseId: string): Promise<void> {
    const db = await getDatabase();
    const now = nowUTCISO();

    const validSetRows = await db.getAllAsync<{
      id: string;
      exercise_id: string;
      weight: number;
      actual_reps: number;
      set_type: SetType;
      is_completed: number;
      achieved_at: string;
    }>(
      `SELECT ws.id, we.exercise_id, ws.weight, ws.actual_reps, ws.set_type, ws.is_completed,
              COALESCE(sess.completed_at, sess.started_at, ws.updated_at) as achieved_at
       FROM workout_sets ws
       JOIN workout_exercises we ON we.id = ws.workout_exercise_id
       JOIN workout_sessions sess ON sess.id = we.workout_session_id
       WHERE sess.user_id = ?
         AND we.exercise_id = ?
         AND ws.deleted_at IS NULL
         AND we.deleted_at IS NULL
         AND sess.deleted_at IS NULL
         AND sess.status != 'abandoned'
         AND ws.is_completed = 1`,
      [userId, exerciseId]
    );

    const evaluableSets: EvaluableSet[] = validSetRows.map((r) => ({
      id: r.id,
      exerciseId: r.exercise_id,
      weight: r.weight,
      actualReps: r.actual_reps,
      setType: r.set_type,
      isCompleted: r.is_completed === 1,
      achievedAt: r.achieved_at,
    }));

    const existing = await this.getByExercise(userId, exerciseId);
    const existingByType = new Map(existing.map((r) => [r.recordType, r]));
    const recomputed = recomputeExercisePRs(userId, exerciseId, evaluableSets, now);
    const recomputedTypes = new Set(recomputed.map((r) => r.recordType));

    // Delete records that no longer have a qualifying set
    for (const oldRec of existing) {
      if (!recomputedTypes.has(oldRec.recordType)) {
        await db.runAsync(`DELETE FROM personal_records WHERE id = ?`, [oldRec.id]);
        await syncQueueRepository.enqueue('personal_records', oldRec.id, 'delete', {
          id: oldRec.id,
        });
      }
    }

    // Upsert recomputed records
    for (const rec of recomputed) {
      const prior = existingByType.get(rec.recordType);
      const id = prior?.id ?? generateUUID();
      const createdAt = prior?.createdAt ?? now;

      await db.runAsync(
        `INSERT INTO personal_records (
          id, user_id, exercise_id, record_type, weight, reps, value, achieved_at, workout_set_id, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, exercise_id, record_type) DO UPDATE SET
          weight = excluded.weight,
          reps = excluded.reps,
          value = excluded.value,
          achieved_at = excluded.achieved_at,
          workout_set_id = excluded.workout_set_id,
          updated_at = excluded.updated_at`,
        [
          id,
          rec.userId,
          rec.exerciseId,
          rec.recordType,
          rec.weight,
          rec.reps,
          rec.value,
          rec.achievedAt,
          rec.workoutSetId,
          createdAt,
          now,
        ]
      );

      await syncQueueRepository.enqueue('personal_records', id, 'upsert', {
        id,
        user_id: rec.userId,
        exercise_id: rec.exerciseId,
        record_type: rec.recordType,
        weight: rec.weight,
        reps: rec.reps,
        value: rec.value,
        achieved_at: rec.achievedAt,
        workout_set_id: rec.workoutSetId,
        created_at: createdAt,
        updated_at: now,
      });
    }
  },
};
