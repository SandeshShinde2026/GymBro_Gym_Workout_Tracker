import { getDatabase } from '@/database/sqlite/client';
import { syncQueueRepository } from '@/database/repositories/syncQueueRepository';
import { evaluateGoalState } from '@/services/goalEvaluationService';
import type { FitnessGoal, GoalStatus, GoalType } from '@/types/models';
import { getLocalDateISO, getWeekDatesISO, nowUTCISO } from '@/utils/dates';
import { generateUUID } from '@/utils/uuid';

interface GoalRow {
  id: string;
  user_id: string;
  title: string;
  goal_type: GoalType;
  exercise_id: string | null;
  muscle_group: string | null;
  starting_value: number;
  target_value: number;
  current_value: number;
  target_date: string | null;
  status: GoalStatus;
  achieved_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

function mapRow(row: GoalRow): FitnessGoal {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    goalType: row.goal_type,
    exerciseId: row.exercise_id,
    muscleGroup: row.muscle_group,
    startingValue: row.starting_value,
    targetValue: row.target_value,
    currentValue: row.current_value,
    targetDate: row.target_date,
    status: row.status,
    achievedAt: row.achieved_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export const goalRepository = {
  async list(userId: string): Promise<FitnessGoal[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<GoalRow>(
      `SELECT * FROM fitness_goals WHERE user_id = ? AND deleted_at IS NULL
       ORDER BY CASE WHEN status = 'active' THEN 0 WHEN status = 'achieved' THEN 1 ELSE 2 END, created_at DESC`,
      [userId]
    );
    return rows.map(mapRow);
  },

  async create(input: {
    userId: string;
    title: string;
    goalType: GoalType;
    exerciseId?: string | null;
    muscleGroup?: string | null;
    startingValue: number;
    targetValue: number;
    currentValue: number;
    targetDate?: string | null;
  }): Promise<FitnessGoal> {
    const db = await getDatabase();
    const now = nowUTCISO();
    const id = generateUUID();

    const baseGoal: FitnessGoal = {
      id,
      userId: input.userId,
      title: input.title.trim(),
      goalType: input.goalType,
      exerciseId: input.exerciseId ?? null,
      muscleGroup: input.muscleGroup ?? null,
      startingValue: input.startingValue,
      targetValue: input.targetValue,
      currentValue: input.currentValue,
      targetDate: input.targetDate ?? null,
      status: 'active',
      achievedAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    const evalState = evaluateGoalState(baseGoal, input.currentValue, now);
    const goal: FitnessGoal = {
      ...baseGoal,
      currentValue: evalState.currentValue,
      status: evalState.status,
      achievedAt: evalState.achievedAt,
    };

    await db.runAsync(
      `INSERT INTO fitness_goals (
        id, user_id, title, goal_type, exercise_id, muscle_group,
        starting_value, target_value, current_value, target_date,
        status, achieved_at, created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      [
        goal.id,
        goal.userId,
        goal.title,
        goal.goalType,
        goal.exerciseId,
        goal.muscleGroup,
        goal.startingValue,
        goal.targetValue,
        goal.currentValue,
        goal.targetDate,
        goal.status,
        goal.achievedAt,
        goal.createdAt,
        goal.updatedAt,
      ]
    );

    await syncQueueRepository.enqueue('fitness_goals', id, 'upsert', {
      id: goal.id,
      user_id: goal.userId,
      title: goal.title,
      goal_type: goal.goalType,
      exercise_id: goal.exerciseId,
      muscle_group: goal.muscleGroup,
      starting_value: goal.startingValue,
      target_value: goal.targetValue,
      current_value: goal.currentValue,
      target_date: goal.targetDate,
      status: goal.status,
      achieved_at: goal.achievedAt,
      created_at: goal.createdAt,
      updated_at: goal.updatedAt,
      deleted_at: null,
    });

    return goal;
  },

  async delete(id: string, userId: string): Promise<void> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<GoalRow>(
      `SELECT * FROM fitness_goals WHERE id = ? AND user_id = ?`,
      [id, userId]
    );
    if (!row) return;
    const now = nowUTCISO();
    await db.runAsync(
      `UPDATE fitness_goals SET deleted_at = ?, updated_at = ? WHERE id = ? AND user_id = ?`,
      [now, now, id, userId]
    );
    await syncQueueRepository.enqueue('fitness_goals', id, 'upsert', {
      id: row.id,
      user_id: userId,
      title: row.title,
      goal_type: row.goal_type,
      exercise_id: row.exercise_id,
      muscle_group: row.muscle_group,
      starting_value: row.starting_value,
      target_value: row.target_value,
      current_value: row.current_value,
      target_date: row.target_date,
      status: row.status,
      achieved_at: row.achieved_at,
      created_at: row.created_at,
      updated_at: now,
      deleted_at: now,
    });
  },

  /**
   * Re-evaluates all active goals from real SQLite workout/PR/bodyweight data.
   * Returns titles of any goals newly achieved during this evaluation.
   */
  async refreshGoalsProgress(userId: string, timezone: string): Promise<string[]> {
    const db = await getDatabase();
    const goals = await this.list(userId);
    const todayISO = getLocalDateISO(new Date(), timezone);
    const monthPrefix = todayISO.slice(0, 7); // YYYY-MM
    const weekDates = getWeekDatesISO(todayISO);
    const weekStart = weekDates[0];
    const weekEnd = weekDates[6];
    const now = nowUTCISO();

    const newlyAchievedTitles: string[] = [];

    for (const goal of goals) {
      if (goal.status === 'paused') continue;

      let currentValue = goal.currentValue;

      if (goal.goalType === 'exercise_weight' && goal.exerciseId) {
        const pr = await db.getFirstAsync<{ value: number }>(
          `SELECT value FROM personal_records
           WHERE user_id = ? AND exercise_id = ? AND record_type = 'max_weight'`,
          [userId, goal.exerciseId]
        );
        currentValue = pr?.value ?? 0;
      } else if (goal.goalType === 'exercise_reps' && goal.exerciseId) {
        const pr = await db.getFirstAsync<{ value: number }>(
          `SELECT value FROM personal_records
           WHERE user_id = ? AND exercise_id = ? AND record_type = 'max_reps'`,
          [userId, goal.exerciseId]
        );
        currentValue = pr?.value ?? 0;
      } else if (goal.goalType === 'monthly_workouts') {
        const row = await db.getFirstAsync<{ count: number }>(
          `SELECT COUNT(*) as count FROM workout_sessions
           WHERE user_id = ? AND status = 'completed' AND deleted_at IS NULL
             AND substr(workout_date, 1, 7) = ?`,
          [userId, monthPrefix]
        );
        currentValue = row?.count ?? 0;
      } else if (goal.goalType === 'muscle_frequency' && goal.muscleGroup) {
        const row = await db.getFirstAsync<{ count: number }>(
          `SELECT COUNT(DISTINCT sess.id) as count
           FROM workout_sessions sess
           JOIN workout_exercises we ON we.workout_session_id = sess.id
           JOIN exercises e ON e.id = we.exercise_id
           WHERE sess.user_id = ?
             AND sess.status = 'completed'
             AND sess.deleted_at IS NULL
             AND we.deleted_at IS NULL
             AND sess.workout_date >= ?
             AND sess.workout_date <= ?
             AND (LOWER(e.category) = LOWER(?) OR LOWER(e.primary_muscle_group) = LOWER(?))`,
          [userId, weekStart, weekEnd, goal.muscleGroup, goal.muscleGroup]
        );
        currentValue = row?.count ?? 0;
      } else if (goal.goalType === 'body_weight') {
        const row = await db.getFirstAsync<{ weight: number }>(
          `SELECT weight FROM body_weight_entries
           WHERE user_id = ? AND deleted_at IS NULL
           ORDER BY recorded_at DESC LIMIT 1`,
          [userId]
        );
        if (row) currentValue = row.weight;
      }

      const next = evaluateGoalState(goal, currentValue, now);
      if (
        next.currentValue !== goal.currentValue ||
        next.status !== goal.status
      ) {
        await db.runAsync(
          `UPDATE fitness_goals SET current_value = ?, status = ?, achieved_at = ?, updated_at = ?
           WHERE id = ?`,
          [next.currentValue, next.status, next.achievedAt, now, goal.id]
        );
        await syncQueueRepository.enqueue('fitness_goals', goal.id, 'upsert', {
          id: goal.id,
          user_id: goal.userId,
          title: goal.title,
          goal_type: goal.goalType,
          exercise_id: goal.exerciseId,
          muscle_group: goal.muscleGroup,
          starting_value: goal.startingValue,
          target_value: goal.targetValue,
          current_value: next.currentValue,
          target_date: goal.targetDate,
          status: next.status,
          achieved_at: next.achievedAt,
          created_at: goal.createdAt,
          updated_at: now,
          deleted_at: null,
        });
        if (next.justAchieved) {
          newlyAchievedTitles.push(goal.title);
        }
      }
    }

    return newlyAchievedTitles;
  },
};
