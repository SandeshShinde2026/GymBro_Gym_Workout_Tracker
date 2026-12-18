import { getDatabase } from '@/database/sqlite/client';
import { mapExerciseRow } from '@/database/repositories/exerciseRepository';
import { prRepository } from '@/database/repositories/prRepository';
import { syncQueueRepository } from '@/database/repositories/syncQueueRepository';
import { weeklyPlanRepository } from '@/database/repositories/weeklyPlanRepository';
import { calculateEstimated1RM } from '@/services/prService';
import { calculateSessionVolume, countCompletedSets } from '@/services/volumeService';
import type {
  PRChange,
  SetType,
  WeeklyPlanDayWithExercises,
  WorkoutExerciseWithDetails,
  WorkoutSession,
  WorkoutSessionWithDetails,
  WorkoutSet,
  WorkoutStatus,
} from '@/types/models';
import {
  addDaysToISODate,
  calculateWorkoutStreak,
  getLocalDateISO,
  getWeekDatesISO,
  getWeekdayIndexMondayZero,
  nowUTCISO,
} from '@/utils/dates';
import { generateUUID } from '@/utils/uuid';

interface SessionRow {
  id: string;
  user_id: string;
  workout_name: string;
  workout_date: string;
  started_at: string;
  completed_at: string | null;
  paused_at: string | null;
  accumulated_pause_seconds: number;
  status: WorkoutStatus;
  notes: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface WorkoutSetRow {
  id: string;
  workout_exercise_id: string;
  set_number: number;
  weight: number;
  target_reps: number | null;
  actual_reps: number;
  set_type: SetType;
  is_completed: number;
  notes: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

function mapSessionRow(row: SessionRow): WorkoutSession {
  return {
    id: row.id,
    userId: row.user_id,
    workoutName: row.workout_name,
    workoutDate: row.workout_date,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    pausedAt: row.paused_at,
    accumulatedPauseSeconds: row.accumulated_pause_seconds,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

function mapSetRow(row: WorkoutSetRow): WorkoutSet {
  return {
    id: row.id,
    workoutExerciseId: row.workout_exercise_id,
    setNumber: row.set_number,
    weight: row.weight,
    targetReps: row.target_reps,
    actualReps: row.actual_reps,
    setType: row.set_type,
    isCompleted: row.is_completed === 1,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

function toSessionPayload(s: WorkoutSession): Record<string, unknown> {
  return {
    id: s.id,
    user_id: s.userId,
    workout_name: s.workoutName,
    workout_date: s.workoutDate,
    started_at: s.startedAt,
    completed_at: s.completedAt,
    paused_at: s.pausedAt,
    accumulated_pause_seconds: s.accumulatedPauseSeconds,
    status: s.status,
    notes: s.notes,
    created_at: s.createdAt,
    updated_at: s.updatedAt,
    deleted_at: s.deletedAt,
  };
}

function toSetPayload(s: WorkoutSet): Record<string, unknown> {
  return {
    id: s.id,
    workout_exercise_id: s.workoutExerciseId,
    set_number: s.setNumber,
    weight: s.weight,
    target_reps: s.targetReps,
    actual_reps: s.actualReps,
    set_type: s.setType,
    is_completed: s.isCompleted,
    notes: s.notes,
    created_at: s.createdAt,
    updated_at: s.updatedAt,
    deleted_at: s.deletedAt,
  };
}

export const workoutRepository = {
  async getInProgressSession(userId: string): Promise<WorkoutSessionWithDetails | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<SessionRow>(
      `SELECT * FROM workout_sessions
       WHERE user_id = ? AND status = 'in_progress' AND deleted_at IS NULL
       ORDER BY started_at DESC LIMIT 1`,
      [userId]
    );
    if (!row) return null;
    return this.getSessionWithDetails(row.id);
  },

  async getSessionWithDetails(sessionId: string): Promise<WorkoutSessionWithDetails | null> {
    const db = await getDatabase();
    const sessionRow = await db.getFirstAsync<SessionRow>(
      `SELECT * FROM workout_sessions WHERE id = ? AND deleted_at IS NULL`,
      [sessionId]
    );
    if (!sessionRow) return null;

    const weRows = await db.getAllAsync<{
      id: string;
      workout_session_id: string;
      exercise_id: string;
      exercise_order: number;
      notes: string;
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
      `SELECT we.*,
              e.id as ex_id, e.user_id as ex_user_id, e.name as ex_name,
              e.primary_muscle_group as ex_primary_muscle_group,
              e.secondary_muscle_groups as ex_secondary_muscle_groups,
              e.equipment as ex_equipment, e.category as ex_category,
              e.instructions as ex_instructions, e.media_url as ex_media_url,
              e.is_custom as ex_is_custom, e.created_at as ex_created_at,
              e.updated_at as ex_updated_at, e.deleted_at as ex_deleted_at
       FROM workout_exercises we
       JOIN exercises e ON e.id = we.exercise_id
       WHERE we.workout_session_id = ? AND we.deleted_at IS NULL
       ORDER BY we.exercise_order ASC`,
      [sessionId]
    );

    const exercises: WorkoutExerciseWithDetails[] = [];
    for (const we of weRows) {
      const setRows = await db.getAllAsync<WorkoutSetRow>(
        `SELECT * FROM workout_sets
         WHERE workout_exercise_id = ? AND deleted_at IS NULL
         ORDER BY set_number ASC`,
        [we.id]
      );

      exercises.push({
        id: we.id,
        workoutSessionId: we.workout_session_id,
        exerciseId: we.exercise_id,
        exerciseOrder: we.exercise_order,
        notes: we.notes,
        createdAt: we.created_at,
        updatedAt: we.updated_at,
        deletedAt: we.deleted_at,
        exercise: mapExerciseRow({
          id: we.ex_id,
          user_id: we.ex_user_id,
          name: we.ex_name,
          primary_muscle_group: we.ex_primary_muscle_group,
          secondary_muscle_groups: we.ex_secondary_muscle_groups,
          equipment: we.ex_equipment,
          category: we.ex_category,
          instructions: we.ex_instructions,
          media_url: we.ex_media_url,
          is_custom: we.ex_is_custom,
          created_at: we.ex_created_at,
          updated_at: we.ex_updated_at,
          deleted_at: we.ex_deleted_at,
        }),
        sets: setRows.map(mapSetRow),
      });
    }

    return {
      ...mapSessionRow(sessionRow),
      exercises,
    };
  },

  async startSession(params: {
    userId: string;
    workoutName: string;
    timezone: string;
    workoutDateOverride?: string;
    templateId?: string;
    weeklyPlanDayId?: string;
  }): Promise<WorkoutSessionWithDetails> {
    const db = await getDatabase();
    const now = nowUTCISO();
    const sessionId = generateUUID();
    const workoutDate =
      params.workoutDateOverride || getLocalDateISO(new Date(), params.timezone);

    const session: WorkoutSession = {
      id: sessionId,
      userId: params.userId,
      workoutName: params.workoutName.trim() || 'Workout Session',
      workoutDate,
      startedAt: now,
      completedAt: null,
      pausedAt: null,
      accumulatedPauseSeconds: 0,
      status: 'in_progress',
      notes: '',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    await db.runAsync(
      `INSERT INTO workout_sessions (
        id, user_id, workout_name, workout_date, started_at, completed_at,
        paused_at, accumulated_pause_seconds, status, notes, created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, NULL, NULL, 0, 'in_progress', '', ?, ?, NULL)`,
      [
        session.id,
        session.userId,
        session.workoutName,
        session.workoutDate,
        session.startedAt,
        session.createdAt,
        session.updatedAt,
      ]
    );
    await syncQueueRepository.enqueue(
      'workout_sessions',
      session.id,
      'upsert',
      toSessionPayload(session)
    );

    if (params.templateId) {
      const templateExercises = await db.getAllAsync<{
        exercise_id: string;
        exercise_order: number;
        target_sets: number;
        target_reps: number | null;
      }>(
        `SELECT exercise_id, exercise_order, target_sets, target_reps
         FROM template_exercises
         WHERE template_id = ? AND deleted_at IS NULL
         ORDER BY exercise_order ASC`,
        [params.templateId]
      );

      for (const te of templateExercises) {
        const we = await this.addExerciseToSession(sessionId, te.exercise_id, false);
        const prevSets = await this.getPreviousExerciseSets(
          params.userId,
          te.exercise_id,
          sessionId
        );
        const count = Math.max(1, te.target_sets);
        for (let i = 0; i < count; i += 1) {
          const prev = prevSets[i];
          await this.addSet(we.id, {
            weight: prev?.weight ?? 0,
            targetReps: te.target_reps ?? prev?.targetReps ?? null,
            actualReps: prev?.actualReps ?? 0,
          });
        }
      }
    } else if (params.weeklyPlanDayId) {
      const planExercises = await db.getAllAsync<{
        exercise_id: string;
        exercise_order: number;
      }>(
        `SELECT exercise_id, exercise_order
         FROM weekly_plan_exercises
         WHERE weekly_plan_day_id = ? AND deleted_at IS NULL
         ORDER BY exercise_order ASC`,
        [params.weeklyPlanDayId]
      );

      for (const pe of planExercises) {
        const we = await this.addExerciseToSession(sessionId, pe.exercise_id, false);
        const prevSets = await this.getPreviousExerciseSets(
          params.userId,
          pe.exercise_id,
          sessionId
        );
        const firstPrev = prevSets[0];
        await this.addSet(we.id, {
          weight: firstPrev?.weight ?? 0,
          targetReps: null,
          actualReps: 0,
        });
      }
    }

    const full = await this.getSessionWithDetails(sessionId);
    if (!full) throw new Error('Failed to create workout session');
    return full;
  },

  async updateSession(
    sessionId: string,
    updates: Partial<
      Pick<
        WorkoutSession,
        | 'workoutName'
        | 'notes'
        | 'status'
        | 'pausedAt'
        | 'accumulatedPauseSeconds'
        | 'completedAt'
      >
    >
  ): Promise<WorkoutSession | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<SessionRow>(
      `SELECT * FROM workout_sessions WHERE id = ? AND deleted_at IS NULL`,
      [sessionId]
    );
    if (!row) return null;

    const current = mapSessionRow(row);
    const now = nowUTCISO();
    const updated: WorkoutSession = {
      ...current,
      ...updates,
      updatedAt: now,
    };

    await db.runAsync(
      `UPDATE workout_sessions
       SET workout_name = ?, notes = ?, status = ?, paused_at = ?,
           accumulated_pause_seconds = ?, completed_at = ?, updated_at = ?
       WHERE id = ?`,
      [
        updated.workoutName,
        updated.notes,
        updated.status,
        updated.pausedAt,
        updated.accumulatedPauseSeconds,
        updated.completedAt,
        updated.updatedAt,
        sessionId,
      ]
    );

    await syncQueueRepository.enqueue(
      'workout_sessions',
      sessionId,
      'upsert',
      toSessionPayload(updated)
    );

    if (updates.status === 'abandoned') {
      const exRows = await db.getAllAsync<{ exercise_id: string }>(
        `SELECT DISTINCT exercise_id FROM workout_exercises WHERE workout_session_id = ?`,
        [sessionId]
      );
      for (const ex of exRows) {
        await prRepository.recomputeForExercise(current.userId, ex.exercise_id);
      }
    }

    return updated;
  },

  async deleteSession(sessionId: string): Promise<void> {
    const db = await getDatabase();
    const sessionRow = await db.getFirstAsync<SessionRow>(
      `SELECT * FROM workout_sessions WHERE id = ?`,
      [sessionId]
    );
    if (!sessionRow) return;

    const now = nowUTCISO();
    const affectedExercises = await db.getAllAsync<{ exercise_id: string }>(
      `SELECT DISTINCT exercise_id FROM workout_exercises WHERE workout_session_id = ?`,
      [sessionId]
    );

    await db.runAsync(
      `UPDATE workout_sessions SET deleted_at = ?, updated_at = ? WHERE id = ?`,
      [now, now, sessionId]
    );
    await syncQueueRepository.enqueue('workout_sessions', sessionId, 'upsert', {
      ...toSessionPayload(mapSessionRow(sessionRow)),
      deleted_at: now,
      updated_at: now,
    });

    for (const ex of affectedExercises) {
      await prRepository.recomputeForExercise(sessionRow.user_id, ex.exercise_id);
    }
  },

  async addExerciseToSession(
    sessionId: string,
    exerciseId: string,
    createInitialSet = true
  ): Promise<{ id: string }> {
    const db = await getDatabase();
    const now = nowUTCISO();
    const id = generateUUID();

    const maxRow = await db.getFirstAsync<{ max_order: number | null }>(
      `SELECT MAX(exercise_order) as max_order FROM workout_exercises
       WHERE workout_session_id = ? AND deleted_at IS NULL`,
      [sessionId]
    );
    const nextOrder = (maxRow?.max_order ?? -1) + 1;

    await db.runAsync(
      `INSERT INTO workout_exercises (
        id, workout_session_id, exercise_id, exercise_order, notes, created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, '', ?, ?, NULL)`,
      [id, sessionId, exerciseId, nextOrder, now, now]
    );

    await syncQueueRepository.enqueue('workout_exercises', id, 'upsert', {
      id,
      workout_session_id: sessionId,
      exercise_id: exerciseId,
      exercise_order: nextOrder,
      notes: '',
      created_at: now,
      updated_at: now,
      deleted_at: null,
    });

    if (createInitialSet) {
      const session = await db.getFirstAsync<{ user_id: string }>(
        `SELECT user_id FROM workout_sessions WHERE id = ?`,
        [sessionId]
      );
      const prev = session
        ? await this.getPreviousExerciseSets(session.user_id, exerciseId, sessionId)
        : [];
      const firstPrev = prev[0];
      await this.addSet(id, {
        weight: firstPrev?.weight ?? 0,
        targetReps: firstPrev?.targetReps ?? null,
        actualReps: firstPrev?.actualReps ?? 0,
      });
    }

    return { id };
  },

  async reorderSessionExercises(
    sessionId: string,
    orderedIds: string[]
  ): Promise<void> {
    const db = await getDatabase();
    const now = nowUTCISO();
    for (let index = 0; index < orderedIds.length; index += 1) {
      const weId = orderedIds[index];
      await db.runAsync(
        `UPDATE workout_exercises SET exercise_order = ?, updated_at = ?
         WHERE id = ? AND workout_session_id = ?`,
        [index, now, weId, sessionId]
      );
      const row = await db.getFirstAsync<{
        exercise_id: string;
        notes: string;
        created_at: string;
      }>(`SELECT exercise_id, notes, created_at FROM workout_exercises WHERE id = ?`, [weId]);
      if (row) {
        await syncQueueRepository.enqueue('workout_exercises', weId, 'upsert', {
          id: weId,
          workout_session_id: sessionId,
          exercise_id: row.exercise_id,
          exercise_order: index,
          notes: row.notes,
          created_at: row.created_at,
          updated_at: now,
          deleted_at: null,
        });
      }
    }
  },

  async removeExerciseFromSession(workoutExerciseId: string): Promise<void> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{
      id: string;
      workout_session_id: string;
      exercise_id: string;
      exercise_order: number;
      notes: string;
      created_at: string;
      user_id: string;
    }>(
      `SELECT we.*, ws.user_id FROM workout_exercises we
       JOIN workout_sessions ws ON ws.id = we.workout_session_id
       WHERE we.id = ?`,
      [workoutExerciseId]
    );
    if (!row) return;

    const now = nowUTCISO();
    await db.runAsync(
      `UPDATE workout_sets SET deleted_at = ?, updated_at = ? WHERE workout_exercise_id = ? AND deleted_at IS NULL`,
      [now, now, workoutExerciseId]
    );
    await db.runAsync(
      `UPDATE workout_exercises SET deleted_at = ?, updated_at = ? WHERE id = ?`,
      [now, now, workoutExerciseId]
    );

    await syncQueueRepository.enqueue('workout_exercises', workoutExerciseId, 'upsert', {
      id: workoutExerciseId,
      workout_session_id: row.workout_session_id,
      exercise_id: row.exercise_id,
      exercise_order: row.exercise_order,
      notes: row.notes,
      created_at: row.created_at,
      updated_at: now,
      deleted_at: now,
    });

    await prRepository.recomputeForExercise(row.user_id, row.exercise_id);
  },

  async updateExerciseNotes(workoutExerciseId: string, notes: string): Promise<void> {
    const db = await getDatabase();
    const now = nowUTCISO();
    await db.runAsync(
      `UPDATE workout_exercises SET notes = ?, updated_at = ? WHERE id = ?`,
      [notes, now, workoutExerciseId]
    );
    const row = await db.getFirstAsync<{
      workout_session_id: string;
      exercise_id: string;
      exercise_order: number;
      created_at: string;
    }>(
      `SELECT workout_session_id, exercise_id, exercise_order, created_at FROM workout_exercises WHERE id = ?`,
      [workoutExerciseId]
    );
    if (row) {
      await syncQueueRepository.enqueue('workout_exercises', workoutExerciseId, 'upsert', {
        id: workoutExerciseId,
        workout_session_id: row.workout_session_id,
        exercise_id: row.exercise_id,
        exercise_order: row.exercise_order,
        notes,
        created_at: row.created_at,
        updated_at: now,
        deleted_at: null,
      });
    }
  },

  async getPreviousExerciseSets(
    userId: string,
    exerciseId: string,
    excludeSessionId?: string
  ): Promise<WorkoutSet[]> {
    const db = await getDatabase();
    const prevWe = await db.getFirstAsync<{ id: string }>(
      `SELECT we.id
       FROM workout_exercises we
       JOIN workout_sessions sess ON sess.id = we.workout_session_id
       WHERE sess.user_id = ?
         AND we.exercise_id = ?
         AND sess.status = 'completed'
         AND sess.deleted_at IS NULL
         AND we.deleted_at IS NULL
         ${excludeSessionId ? 'AND sess.id != ?' : ''}
       ORDER BY sess.workout_date DESC, sess.completed_at DESC, sess.started_at DESC
       LIMIT 1`,
      excludeSessionId ? [userId, exerciseId, excludeSessionId] : [userId, exerciseId]
    );

    if (!prevWe) return [];
    const rows = await db.getAllAsync<WorkoutSetRow>(
      `SELECT * FROM workout_sets WHERE workout_exercise_id = ? AND deleted_at IS NULL ORDER BY set_number ASC`,
      [prevWe.id]
    );
    return rows.map(mapSetRow);
  },

  async addSet(
    workoutExerciseId: string,
    initial?: Partial<Pick<WorkoutSet, 'weight' | 'targetReps' | 'actualReps' | 'setType'>>
  ): Promise<WorkoutSet> {
    const db = await getDatabase();
    const now = nowUTCISO();
    const id = generateUUID();

    const maxRow = await db.getFirstAsync<{ max_num: number | null }>(
      `SELECT MAX(set_number) as max_num FROM workout_sets
       WHERE workout_exercise_id = ? AND deleted_at IS NULL`,
      [workoutExerciseId]
    );
    const setNumber = (maxRow?.max_num ?? 0) + 1;

    // Inherit previous set values if not explicitly provided
    let defaultWeight = initial?.weight ?? 0;
    let defaultTargetReps: number | null = initial?.targetReps ?? null;
    let defaultActualReps = initial?.actualReps ?? 0;

    if (initial === undefined && setNumber > 1) {
      const lastSet = await db.getFirstAsync<WorkoutSetRow>(
        `SELECT * FROM workout_sets WHERE workout_exercise_id = ? AND deleted_at IS NULL
         ORDER BY set_number DESC LIMIT 1`,
        [workoutExerciseId]
      );
      if (lastSet) {
        defaultWeight = lastSet.weight;
        defaultTargetReps = lastSet.target_reps;
        defaultActualReps = lastSet.actual_reps;
      }
    }

    const newSet: WorkoutSet = {
      id,
      workoutExerciseId,
      setNumber,
      weight: defaultWeight,
      targetReps: defaultTargetReps,
      actualReps: defaultActualReps,
      setType: initial?.setType ?? 'normal',
      isCompleted: false,
      notes: '',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    await db.runAsync(
      `INSERT INTO workout_sets (
        id, workout_exercise_id, set_number, weight, target_reps, actual_reps,
        set_type, is_completed, notes, created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, '', ?, ?, NULL)`,
      [
        newSet.id,
        newSet.workoutExerciseId,
        newSet.setNumber,
        newSet.weight,
        newSet.targetReps,
        newSet.actualReps,
        newSet.setType,
        newSet.createdAt,
        newSet.updatedAt,
      ]
    );

    await syncQueueRepository.enqueue('workout_sets', newSet.id, 'upsert', toSetPayload(newSet));
    return newSet;
  },

  async copyPreviousSetsToExercise(
    userId: string,
    workoutExerciseId: string,
    exerciseId: string,
    currentSessionId: string
  ): Promise<WorkoutSet[]> {
    const prevSets = await this.getPreviousExerciseSets(userId, exerciseId, currentSessionId);
    if (prevSets.length === 0) return [];

    const db = await getDatabase();
    const now = nowUTCISO();

    // Soft delete any uncompleted existing sets before replacing with previous workout configuration
    await db.runAsync(
      `UPDATE workout_sets SET deleted_at = ?, updated_at = ?
       WHERE workout_exercise_id = ? AND deleted_at IS NULL`,
      [now, now, workoutExerciseId]
    );

    const created: WorkoutSet[] = [];
    for (let i = 0; i < prevSets.length; i += 1) {
      const p = prevSets[i];
      const s = await this.addSet(workoutExerciseId, {
        weight: p.weight,
        targetReps: p.targetReps ?? p.actualReps,
        actualReps: p.actualReps,
        setType: p.setType,
      });
      created.push(s);
    }
    return created;
  },

  async updateSet(
    setId: string,
    updates: Partial<
      Pick<WorkoutSet, 'weight' | 'targetReps' | 'actualReps' | 'setType' | 'isCompleted' | 'notes'>
    >
  ): Promise<{ set: WorkoutSet; newPRs: PRChange[] } | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<
      WorkoutSetRow & {
        exercise_id: string;
        user_id: string;
        session_status: WorkoutStatus;
        achieved_at: string;
      }
    >(
      `SELECT ws.*, we.exercise_id, sess.user_id, sess.status as session_status,
              COALESCE(sess.completed_at, sess.started_at, ws.updated_at) as achieved_at
       FROM workout_sets ws
       JOIN workout_exercises we ON we.id = ws.workout_exercise_id
       JOIN workout_sessions sess ON sess.id = we.workout_session_id
       WHERE ws.id = ? AND ws.deleted_at IS NULL`,
      [setId]
    );
    if (!row) return null;

    const current = mapSetRow(row);
    const now = nowUTCISO();
    const updated: WorkoutSet = {
      ...current,
      ...updates,
      updatedAt: now,
    };

    await db.runAsync(
      `UPDATE workout_sets
       SET weight = ?, target_reps = ?, actual_reps = ?, set_type = ?, is_completed = ?, notes = ?, updated_at = ?
       WHERE id = ?`,
      [
        updated.weight,
        updated.targetReps,
        updated.actualReps,
        updated.setType,
        updated.isCompleted ? 1 : 0,
        updated.notes,
        updated.updatedAt,
        setId,
      ]
    );

    await syncQueueRepository.enqueue('workout_sets', setId, 'upsert', toSetPayload(updated));

    let newPRs: PRChange[] = [];
    if (row.session_status !== 'abandoned') {
      const becameCompleted = !current.isCompleted && updated.isCompleted;
      const wasCompleted = current.isCompleted;

      if (becameCompleted) {
        newPRs = await prRepository.evaluateAndApplySetPRs(row.user_id, {
          id: updated.id,
          exerciseId: row.exercise_id,
          weight: updated.weight,
          actualReps: updated.actualReps,
          setType: updated.setType,
          isCompleted: updated.isCompleted,
          achievedAt: now,
        });
      } else if (wasCompleted) {
        // Historical/completed set edited or unchecked -> full accurate recompute
        await prRepository.recomputeForExercise(row.user_id, row.exercise_id);
      }
    }

    return { set: updated, newPRs };
  },

  async deleteSet(setId: string): Promise<void> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<
      WorkoutSetRow & { exercise_id: string; user_id: string }
    >(
      `SELECT ws.*, we.exercise_id, sess.user_id
       FROM workout_sets ws
       JOIN workout_exercises we ON we.id = ws.workout_exercise_id
       JOIN workout_sessions sess ON sess.id = we.workout_session_id
       WHERE ws.id = ? AND ws.deleted_at IS NULL`,
      [setId]
    );
    if (!row) return;

    const now = nowUTCISO();
    await db.runAsync(
      `UPDATE workout_sets SET deleted_at = ?, updated_at = ? WHERE id = ?`,
      [now, now, setId]
    );
    await syncQueueRepository.enqueue('workout_sets', setId, 'upsert', {
      ...toSetPayload(mapSetRow(row)),
      deleted_at: now,
      updated_at: now,
    });

    // Renumber remaining sets sequentially
    const remaining = await db.getAllAsync<WorkoutSetRow>(
      `SELECT * FROM workout_sets WHERE workout_exercise_id = ? AND deleted_at IS NULL ORDER BY set_number ASC`,
      [row.workout_exercise_id]
    );
    for (let i = 0; i < remaining.length; i += 1) {
      const s = remaining[i];
      if (s.set_number !== i + 1) {
        await db.runAsync(
          `UPDATE workout_sets SET set_number = ?, updated_at = ? WHERE id = ?`,
          [i + 1, now, s.id]
        );
        await syncQueueRepository.enqueue('workout_sets', s.id, 'upsert', {
          ...toSetPayload(mapSetRow(s)),
          set_number: i + 1,
          updated_at: now,
        });
      }
    }

    if (row.is_completed === 1) {
      await prRepository.recomputeForExercise(row.user_id, row.exercise_id);
    }
  },

  async reorderSets(workoutExerciseId: string, orderedSetIds: string[]): Promise<void> {
    const db = await getDatabase();
    const now = nowUTCISO();
    for (let i = 0; i < orderedSetIds.length; i += 1) {
      const id = orderedSetIds[i];
      await db.runAsync(
        `UPDATE workout_sets SET set_number = ?, updated_at = ? WHERE id = ? AND workout_exercise_id = ?`,
        [i + 1, now, id, workoutExerciseId]
      );
      const row = await db.getFirstAsync<WorkoutSetRow>(`SELECT * FROM workout_sets WHERE id = ?`, [id]);
      if (row) {
        await syncQueueRepository.enqueue('workout_sets', id, 'upsert', toSetPayload(mapSetRow(row)));
      }
    }
  },

  async listSessionsByDate(
    userId: string,
    workoutDate: string
  ): Promise<WorkoutSessionWithDetails[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<SessionRow>(
      `SELECT * FROM workout_sessions
       WHERE user_id = ? AND workout_date = ? AND deleted_at IS NULL AND status != 'abandoned'
       ORDER BY started_at DESC`,
      [userId, workoutDate]
    );
    const details: WorkoutSessionWithDetails[] = [];
    for (const r of rows) {
      const full = await this.getSessionWithDetails(r.id);
      if (full) details.push(full);
    }
    return details;
  },

  async listCompletedDatesInRange(
    userId: string,
    startDate: string,
    endDate: string
  ): Promise<Record<string, number>> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ workout_date: string; count: number }>(
      `SELECT workout_date, COUNT(*) as count
       FROM workout_sessions
       WHERE user_id = ?
         AND workout_date >= ?
         AND workout_date <= ?
         AND status = 'completed'
         AND deleted_at IS NULL
       GROUP BY workout_date`,
      [userId, startDate, endDate]
    );
    const map: Record<string, number> = {};
    for (const r of rows) map[r.workout_date] = r.count;
    return map;
  },

  async listCompletedActivityInRange(
    userId: string,
    startDate: string,
    endDate: string
  ): Promise<Record<string, { workouts: number; sets: number }>> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{
      workout_date: string;
      workouts: number;
      sets: number;
    }>(
      `SELECT sess.workout_date,
              COUNT(DISTINCT sess.id) AS workouts,
              COUNT(CASE WHEN ws.is_completed = 1 AND ws.set_type != 'warmup' AND ws.deleted_at IS NULL AND we.deleted_at IS NULL THEN ws.id END) AS sets
       FROM workout_sessions sess
       LEFT JOIN workout_exercises we ON we.workout_session_id = sess.id
       LEFT JOIN workout_sets ws ON ws.workout_exercise_id = we.id
       WHERE sess.user_id = ?
         AND sess.workout_date >= ?
         AND sess.workout_date <= ?
         AND sess.status = 'completed'
         AND sess.deleted_at IS NULL
       GROUP BY sess.workout_date`,
      [userId, startDate, endDate]
    );
    const map: Record<string, { workouts: number; sets: number }> = {};
    for (const r of rows) {
      map[r.workout_date] = { workouts: r.workouts, sets: r.sets };
    }
    return map;
  },

  async listRecentCompletedSessions(
    userId: string,
    limit = 20,
    offset = 0
  ): Promise<WorkoutSessionWithDetails[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<SessionRow>(
      `SELECT * FROM workout_sessions
       WHERE user_id = ? AND status = 'completed' AND deleted_at IS NULL
       ORDER BY workout_date DESC, completed_at DESC
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );
    const result: WorkoutSessionWithDetails[] = [];
    for (const r of rows) {
      const full = await this.getSessionWithDetails(r.id);
      if (full) result.push(full);
    }
    return result;
  },

  async getExerciseHistory(
    userId: string,
    exerciseId: string,
    limit = 30,
    offset = 0
  ): Promise<
    Array<{
      sessionId: string;
      workoutName: string;
      workoutDate: string;
      notes: string;
      sets: WorkoutSet[];
    }>
  > {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{
      we_id: string;
      session_id: string;
      workout_name: string;
      workout_date: string;
      notes: string;
    }>(
      `SELECT we.id as we_id, sess.id as session_id, sess.workout_name, sess.workout_date, we.notes
       FROM workout_exercises we
       JOIN workout_sessions sess ON sess.id = we.workout_session_id
       WHERE sess.user_id = ?
         AND we.exercise_id = ?
         AND sess.status = 'completed'
         AND sess.deleted_at IS NULL
         AND we.deleted_at IS NULL
       ORDER BY sess.workout_date DESC, sess.completed_at DESC
       LIMIT ? OFFSET ?`,
      [userId, exerciseId, limit, offset]
    );

    const history = [];
    for (const row of rows) {
      const setRows = await db.getAllAsync<WorkoutSetRow>(
        `SELECT * FROM workout_sets WHERE workout_exercise_id = ? AND deleted_at IS NULL ORDER BY set_number ASC`,
        [row.we_id]
      );
      history.push({
        sessionId: row.session_id,
        workoutName: row.workout_name,
        workoutDate: row.workout_date,
        notes: row.notes,
        sets: setRows.map(mapSetRow),
      });
    }
    return history;
  },

  async getDashboardStats(userId: string, todayISO: string) {
    const db = await getDatabase();
    const weekDates = getWeekDatesISO(todayISO);
    const weekStart = weekDates[0];
    const weekEnd = weekDates[6];

    const todaySessions = await this.listSessionsByDate(userId, todayISO);
    const completedDateRows = await db.getAllAsync<{ workout_date: string }>(
      `SELECT DISTINCT workout_date FROM workout_sessions
       WHERE user_id = ? AND status = 'completed' AND deleted_at IS NULL
       ORDER BY workout_date DESC`,
      [userId]
    );
    const allCompletedDates = completedDateRows.map((r) => r.workout_date);
    const streak = calculateWorkoutStreak(allCompletedDates, todayISO);

    const weekSessionRows = await db.getAllAsync<SessionRow>(
      `SELECT * FROM workout_sessions
       WHERE user_id = ? AND workout_date >= ? AND workout_date <= ?
         AND status = 'completed' AND deleted_at IS NULL`,
      [userId, weekStart, weekEnd]
    );

    let weeklyVolumeKg = 0;
    let weeklyCompletedSets = 0;
    const weeklyActiveDates = new Set<string>();

    for (const s of weekSessionRows) {
      weeklyActiveDates.add(s.workout_date);
      const details = await this.getSessionWithDetails(s.id);
      if (details) {
        weeklyVolumeKg += calculateSessionVolume(details);
        weeklyCompletedSets += countCompletedSets(details);
      }
    }

    const recentPRs = await prRepository.listRecentWithExercise(userId, 5);

    const monthStart = `${todayISO.slice(0, 7)}-01`;
    const monthlyRow = await db.getFirstAsync<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM workout_sessions
       WHERE user_id = ? AND workout_date >= ? AND workout_date <= ?
         AND status = 'completed' AND deleted_at IS NULL`,
      [userId, monthStart, todayISO]
    );
    const monthlyWorkouts = monthlyRow?.cnt ?? 0;

    const thirtyDaysAgoISO = addDaysToISODate(todayISO, -29);
    const monthlyPrRow = await db.getFirstAsync<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM personal_records
       WHERE user_id = ? AND substr(achieved_at, 1, 10) >= ?`,
      [userId, thirtyDaysAgoISO]
    );
    const monthlyPRCount = monthlyPrRow?.cnt ?? 0;

    const weekPlanDays: WeeklyPlanDayWithExercises[] =
      await weeklyPlanRepository.listWeekWithExercises(userId);
    const todayWeekday = getWeekdayIndexMondayZero(todayISO);
    const todayPlan =
      weekPlanDays.find((d) => d.dayOfWeek === todayWeekday) ?? null;

    // Build Estimated Strength progression sparkline over recent completed sessions
    const recentSessionRows = await db.getAllAsync<{
      workout_date: string;
      weight: number;
      actual_reps: number;
    }>(
      `SELECT sess.workout_date, ws.weight, ws.actual_reps
       FROM workout_sets ws
       JOIN workout_exercises we ON we.id = ws.workout_exercise_id
       JOIN workout_sessions sess ON sess.id = we.workout_session_id
       WHERE sess.user_id = ?
         AND sess.status = 'completed'
         AND sess.deleted_at IS NULL
         AND we.deleted_at IS NULL
         AND ws.deleted_at IS NULL
         AND ws.is_completed = 1
         AND ws.set_type != 'warmup'
         AND ws.weight > 0
         AND ws.actual_reps > 0
         AND sess.workout_date >= ?
       ORDER BY sess.workout_date ASC`,
      [userId, addDaysToISODate(todayISO, -89)]
    );

    const byDateE1RM = new Map<string, number[]>();
    for (const r of recentSessionRows) {
      const est = calculateEstimated1RM(r.weight, r.actual_reps);
      if (est && est > 0) {
        const list = byDateE1RM.get(r.workout_date) ?? [];
        list.push(est);
        byDateE1RM.set(r.workout_date, list);
      }
    }

    const strengthPoints = Array.from(byDateE1RM.entries())
      .map(([date, vals]) => ({
        date,
        value: Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10,
      }))
      .slice(-10);

    let strengthDeltaPct = 0;
    if (strengthPoints.length >= 2) {
      const first = strengthPoints[0].value;
      const last = strengthPoints[strengthPoints.length - 1].value;
      if (first > 0) {
        strengthDeltaPct = Math.round(((last - first) / first) * 1000) / 10;
      }
    }

    return {
      todaySessions,
      streak,
      weekDates,
      weeklyActiveDates: Array.from(weeklyActiveDates),
      weeklyWorkouts: weekSessionRows.length,
      weeklyVolumeKg,
      weeklyCompletedSets,
      monthlyWorkouts,
      monthlyPRCount,
      weekPlanDays,
      todayPlan,
      strengthPoints,
      strengthDeltaPct,
      recentPRs,
    };
  },
};
