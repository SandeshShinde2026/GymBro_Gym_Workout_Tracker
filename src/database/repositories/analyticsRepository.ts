import { getDatabase } from '@/database/sqlite/client';
import { calculateEstimated1RM } from '@/services/prService';
import type { AnalyticsRange, SetType } from '@/types/models';
import { addDaysToISODate, getRangeStartDateISO } from '@/utils/dates';

export interface ExerciseAnalyticsPoint {
  date: string;
  maxWeight: number;
  bestVolume: number;
  estimated1RM: number | null;
  totalVolume: number;
}

export interface ExerciseAnalyticsSummary {
  highestWeight: number;
  maxReps: number;
  bestSetVolume: number;
  estimated1RM: number | null;
  totalCompletedSets: number;
  totalSessions: number;
  totalTrainingVolume: number;
  points: ExerciseAnalyticsPoint[];
}

export interface PeriodTrainingStats {
  totalSessions: number;
  totalVolumeKg: number;
  totalCompletedSets: number;
  averageDurationMinutes: number;
  muscleBreakdown: Array<{ category: string; sets: number; volumeKg: number }>;
}

export const analyticsRepository = {
  async getExerciseAnalytics(
    userId: string,
    exerciseId: string,
    range: AnalyticsRange,
    todayISO: string
  ): Promise<ExerciseAnalyticsSummary> {
    const db = await getDatabase();
    const startISO = getRangeStartDateISO(range, todayISO);

    const rows = await db.getAllAsync<{
      session_id: string;
      workout_date: string;
      weight: number;
      actual_reps: number;
      set_type: SetType;
    }>(
      `SELECT sess.id as session_id, sess.workout_date, ws.weight, ws.actual_reps, ws.set_type
       FROM workout_sets ws
       JOIN workout_exercises we ON we.id = ws.workout_exercise_id
       JOIN workout_sessions sess ON sess.id = we.workout_session_id
       WHERE sess.user_id = ?
         AND we.exercise_id = ?
         AND sess.status = 'completed'
         AND sess.deleted_at IS NULL
         AND we.deleted_at IS NULL
         AND ws.deleted_at IS NULL
         AND ws.is_completed = 1
         AND ws.set_type != 'warmup'
         ${startISO ? 'AND sess.workout_date >= ?' : ''}
       ORDER BY sess.workout_date ASC`,
      startISO ? [userId, exerciseId, startISO] : [userId, exerciseId]
    );

    let highestWeight = 0;
    let maxReps = 0;
    let bestSetVolume = 0;
    let estimated1RM: number | null = null;
    let totalTrainingVolume = 0;
    const sessionIds = new Set<string>();
    const byDate = new Map<string, ExerciseAnalyticsPoint>();

    for (const r of rows) {
      sessionIds.add(r.session_id);
      const vol = r.weight * r.actual_reps;
      const e1rm = calculateEstimated1RM(r.weight, r.actual_reps);

      if (r.weight > highestWeight) highestWeight = r.weight;
      if (r.actual_reps > maxReps) maxReps = r.actual_reps;
      if (vol > bestSetVolume) bestSetVolume = vol;
      if (e1rm !== null && (estimated1RM === null || e1rm > estimated1RM)) {
        estimated1RM = e1rm;
      }
      totalTrainingVolume += vol;

      const existing = byDate.get(r.workout_date) ?? {
        date: r.workout_date,
        maxWeight: 0,
        bestVolume: 0,
        estimated1RM: null,
        totalVolume: 0,
      };

      if (r.weight > existing.maxWeight) existing.maxWeight = r.weight;
      if (vol > existing.bestVolume) existing.bestVolume = vol;
      if (e1rm !== null && (existing.estimated1RM === null || e1rm > existing.estimated1RM)) {
        existing.estimated1RM = e1rm;
      }
      existing.totalVolume += vol;
      byDate.set(r.workout_date, existing);
    }

    return {
      highestWeight,
      maxReps,
      bestSetVolume,
      estimated1RM,
      totalCompletedSets: rows.length,
      totalSessions: sessionIds.size,
      totalTrainingVolume,
      points: Array.from(byDate.values()),
    };
  },

  async getPeriodStats(
    userId: string,
    days: 7 | 30,
    todayISO: string
  ): Promise<PeriodTrainingStats> {
    const db = await getDatabase();
    const startISO = addDaysToISODate(todayISO, -(days - 1));

    const sessions = await db.getAllAsync<{
      id: string;
      started_at: string;
      completed_at: string | null;
      accumulated_pause_seconds: number;
    }>(
      `SELECT id, started_at, completed_at, accumulated_pause_seconds
       FROM workout_sessions
       WHERE user_id = ?
         AND status = 'completed'
         AND deleted_at IS NULL
         AND workout_date >= ?
         AND workout_date <= ?`,
      [userId, startISO, todayISO]
    );

    let durationSumSeconds = 0;
    let durationCount = 0;
    for (const s of sessions) {
      if (s.completed_at) {
        const diffSec = Math.max(
          0,
          (new Date(s.completed_at).getTime() - new Date(s.started_at).getTime()) / 1000 -
            (s.accumulated_pause_seconds || 0)
        );
        durationSumSeconds += diffSec;
        durationCount += 1;
      }
    }

    const setRows = await db.getAllAsync<{
      category: string;
      weight: number;
      actual_reps: number;
    }>(
      `SELECT e.category, ws.weight, ws.actual_reps
       FROM workout_sets ws
       JOIN workout_exercises we ON we.id = ws.workout_exercise_id
       JOIN workout_sessions sess ON sess.id = we.workout_session_id
       JOIN exercises e ON e.id = we.exercise_id
       WHERE sess.user_id = ?
         AND sess.status = 'completed'
         AND sess.deleted_at IS NULL
         AND we.deleted_at IS NULL
         AND ws.deleted_at IS NULL
         AND ws.is_completed = 1
         AND ws.set_type != 'warmup'
         AND sess.workout_date >= ?
         AND sess.workout_date <= ?`,
      [userId, startISO, todayISO]
    );

    let totalVolumeKg = 0;
    const muscleMap = new Map<string, { sets: number; volumeKg: number }>();

    for (const r of setRows) {
      const vol = r.weight * r.actual_reps;
      totalVolumeKg += vol;
      const prev = muscleMap.get(r.category) ?? { sets: 0, volumeKg: 0 };
      prev.sets += 1;
      prev.volumeKg += vol;
      muscleMap.set(r.category, prev);
    }

    const muscleBreakdown = Array.from(muscleMap.entries())
      .map(([category, stats]) => ({ category, ...stats }))
      .sort((a, b) => b.sets - a.sets);

    return {
      totalSessions: sessions.length,
      totalVolumeKg,
      totalCompletedSets: setRows.length,
      averageDurationMinutes:
        durationCount > 0 ? Math.round(durationSumSeconds / durationCount / 60) : 0,
      muscleBreakdown,
    };
  },
};
