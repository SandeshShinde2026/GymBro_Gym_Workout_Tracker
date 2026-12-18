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

export interface DailyTrainingPoint {
  date: string;
  volumeKg: number;
  sets: number;
  workouts: number;
}

export interface PeriodTrainingStats {
  totalSessions: number;
  totalVolumeKg: number;
  totalCompletedSets: number;
  totalReps: number;
  averageDurationMinutes: number;
  dailyPoints: DailyTrainingPoint[];
  muscleBreakdown: Array<{ category: string; sets: number; volumeKg: number }>;
  equipmentBreakdown: Array<{ equipment: string; sets: number; volumeKg: number }>;
  repRangeBreakdown: Array<{ label: string; range: string; sets: number }>;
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
      workout_date: string;
      started_at: string;
      completed_at: string | null;
      accumulated_pause_seconds: number;
    }>(
      `SELECT id, workout_date, started_at, completed_at, accumulated_pause_seconds
       FROM workout_sessions
       WHERE user_id = ?
         AND status = 'completed'
         AND deleted_at IS NULL
         AND workout_date >= ?
         AND workout_date <= ?`,
      [userId, startISO, todayISO]
    );

    const dailyMap = new Map<string, DailyTrainingPoint>();
    for (let i = 0; i < days; i += 1) {
      const d = addDaysToISODate(startISO, i);
      dailyMap.set(d, { date: d, volumeKg: 0, sets: 0, workouts: 0 });
    }

    let durationSumSeconds = 0;
    let durationCount = 0;
    for (const s of sessions) {
      const dayEntry = dailyMap.get(s.workout_date);
      if (dayEntry) dayEntry.workouts += 1;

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
      workout_date: string;
      category: string;
      equipment: string;
      weight: number;
      actual_reps: number;
    }>(
      `SELECT sess.workout_date, e.category, e.equipment, ws.weight, ws.actual_reps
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
    let totalReps = 0;
    let strengthSets = 0;
    let hypertrophySets = 0;
    let enduranceSets = 0;
    const muscleMap = new Map<string, { sets: number; volumeKg: number }>();
    const equipMap = new Map<string, { sets: number; volumeKg: number }>();

    for (const r of setRows) {
      const vol = r.weight * r.actual_reps;
      totalVolumeKg += vol;
      totalReps += r.actual_reps;

      const dayEntry = dailyMap.get(r.workout_date);
      if (dayEntry) {
        dayEntry.volumeKg += vol;
        dayEntry.sets += 1;
      }

      const mPrev = muscleMap.get(r.category) ?? { sets: 0, volumeKg: 0 };
      mPrev.sets += 1;
      mPrev.volumeKg += vol;
      muscleMap.set(r.category, mPrev);

      const eqKey = r.equipment || 'Other';
      const ePrev = equipMap.get(eqKey) ?? { sets: 0, volumeKg: 0 };
      ePrev.sets += 1;
      ePrev.volumeKg += vol;
      equipMap.set(eqKey, ePrev);

      if (r.actual_reps <= 5) strengthSets += 1;
      else if (r.actual_reps <= 12) hypertrophySets += 1;
      else enduranceSets += 1;
    }

    const muscleBreakdown = Array.from(muscleMap.entries())
      .map(([category, stats]) => ({ category, ...stats }))
      .sort((a, b) => b.sets - a.sets);

    const equipmentBreakdown = Array.from(equipMap.entries())
      .map(([equipment, stats]) => ({ equipment, ...stats }))
      .sort((a, b) => b.sets - a.sets);

    return {
      totalSessions: sessions.length,
      totalVolumeKg,
      totalCompletedSets: setRows.length,
      totalReps,
      averageDurationMinutes:
        durationCount > 0 ? Math.round(durationSumSeconds / durationCount / 60) : 0,
      dailyPoints: Array.from(dailyMap.values()),
      muscleBreakdown,
      equipmentBreakdown,
      repRangeBreakdown: [
        { label: 'Strength', range: '1–5 reps', sets: strengthSets },
        { label: 'Hypertrophy', range: '6–12 reps', sets: hypertrophySets },
        { label: 'Endurance', range: '13+ reps', sets: enduranceSets },
      ],
    };
  },
};
