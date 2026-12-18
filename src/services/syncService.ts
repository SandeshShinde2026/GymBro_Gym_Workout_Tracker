import NetInfo from '@react-native-community/netinfo';
import { getDatabase } from '@/database/sqlite/client';
import { syncQueueRepository } from '@/database/repositories/syncQueueRepository';
import { getSupabaseClient, isSupabaseConfigured } from '@/services/supabase';
import { useSyncStore } from '@/store/useSyncStore';
import type { SyncEntityType } from '@/types/models';
import { nowUTCISO } from '@/utils/dates';

const ENTITY_PUSH_ORDER: Record<SyncEntityType, number> = {
  users: 0,
  exercises: 1,
  weekly_plan_days: 2,
  weekly_plan_exercises: 3,
  workout_templates: 4,
  template_exercises: 5,
  workout_sessions: 6,
  workout_exercises: 7,
  workout_sets: 8,
  personal_records: 9,
  fitness_goals: 10,
  body_weight_entries: 11,
};

let isSyncRunning = false;

export const syncService = {
  async refreshPendingCount(): Promise<number> {
    const count = await syncQueueRepository.getPendingCount();
    useSyncStore.getState().setSyncState({ pendingCount: count });
    return count;
  },

  startNetworkListener(getUserId: () => string | null): () => void {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const online = Boolean(state.isConnected && state.isInternetReachable !== false);
      useSyncStore.getState().setOnline(online);
      const userId = getUserId();
      if (online && userId) {
        void this.syncNow(userId);
      }
    });
    return unsubscribe;
  },

  async syncNow(userId: string): Promise<void> {
    if (isSyncRunning) return;
    const count = await this.refreshPendingCount();

    const netState = await NetInfo.fetch();
    const online = Boolean(netState.isConnected && netState.isInternetReachable !== false);
    useSyncStore.getState().setOnline(online);

    if (!online) {
      useSyncStore.getState().setSyncState({ status: 'offline', pendingCount: count });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase || !isSupabaseConfigured) {
      useSyncStore.getState().setSyncState({
        status: count > 0 ? 'idle' : 'synced',
        pendingCount: count,
      });
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      useSyncStore.getState().setSyncState({ status: 'idle', pendingCount: count });
      return;
    }

    isSyncRunning = true;
    useSyncStore.getState().setSyncState({ status: 'syncing', lastError: null });

    try {
      await syncQueueRepository.resetFailedToPending();
      const queue = await syncQueueRepository.listPending();
      queue.sort(
        (a, b) =>
          (ENTITY_PUSH_ORDER[a.entityType] ?? 99) - (ENTITY_PUSH_ORDER[b.entityType] ?? 99) ||
          a.createdAt.localeCompare(b.createdAt)
      );

      for (const item of queue) {
        const payload = JSON.parse(item.payload) as Record<string, unknown>;
        if (item.operation === 'delete') {
          const { error } = await supabase
            .from(item.entityType)
            .delete()
            .eq('id', item.entityId);
          if (error) {
            await syncQueueRepository.markFailed(item.id, error.message);
            throw new Error(error.message);
          }
        } else {
          const conflictTarget =
            item.entityType === 'personal_records'
              ? 'user_id,exercise_id,record_type'
              : item.entityType === 'weekly_plan_days'
                ? 'user_id,day_of_week'
                : 'id';
          const { error } = await supabase
            .from(item.entityType)
            .upsert(payload, { onConflict: conflictTarget });
          if (error) {
            await syncQueueRepository.markFailed(item.id, error.message);
            throw new Error(error.message);
          }
        }
        await syncQueueRepository.remove(item.id);
      }

      // Pull delta changes from Supabase since last_synced_at
      const lastSynced = await syncQueueRepository.getMeta(`last_synced_at_${userId}`);
      await this.pullRemoteDeltas(userId, lastSynced);

      const syncedAt = nowUTCISO();
      await syncQueueRepository.setMeta(`last_synced_at_${userId}`, syncedAt);
      const remaining = await this.refreshPendingCount();
      useSyncStore.getState().setSyncState({
        status: 'synced',
        lastSyncedAt: syncedAt,
        pendingCount: remaining,
        lastError: null,
      });
    } catch (err) {
      const remaining = await this.refreshPendingCount();
      useSyncStore.getState().setSyncState({
        status: 'error',
        pendingCount: remaining,
        lastError: err instanceof Error ? err.message : 'Sync failed',
      });
    } finally {
      isSyncRunning = false;
    }
  },

  async pullRemoteDeltas(userId: string, sinceISO: string | null): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const db = await getDatabase();

    // Build set of locally dirty entities so pull never clobbers pending edits
    const pendingItems = await syncQueueRepository.listPending();
    const dirtyKeys = new Set(pendingItems.map((i) => `${i.entityType}:${i.entityId}`));

    const fetchTable = async <T extends Record<string, unknown>>(
      table: string,
      applyUserFilter = true
    ): Promise<T[]> => {
      let q = supabase.from(table).select('*');
      if (applyUserFilter) q = q.eq('user_id', userId);
      if (sinceISO) q = q.gt('updated_at', sinceISO);
      const { data, error } = await q;
      if (error || !data) return [];
      return data as T[];
    };

    // Exercises (standard + user custom)
    {
      let q = supabase.from('exercises').select('*');
      if (sinceISO) q = q.gt('updated_at', sinceISO);
      const { data } = await q;
      for (const row of data ?? []) {
        if (dirtyKeys.has(`exercises:${row.id}`)) continue;
        await db.runAsync(
          `INSERT INTO exercises (
            id, user_id, name, primary_muscle_group, secondary_muscle_groups,
            equipment, category, instructions, media_url, is_custom, created_at, updated_at, deleted_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            primary_muscle_group = excluded.primary_muscle_group,
            secondary_muscle_groups = excluded.secondary_muscle_groups,
            equipment = excluded.equipment,
            category = excluded.category,
            instructions = excluded.instructions,
            media_url = excluded.media_url,
            updated_at = excluded.updated_at,
            deleted_at = excluded.deleted_at
          WHERE excluded.updated_at >= exercises.updated_at`,
          [
            row.id,
            row.user_id,
            row.name,
            row.primary_muscle_group,
            JSON.stringify(row.secondary_muscle_groups ?? []),
            row.equipment,
            row.category,
            row.instructions ?? '',
            row.media_url ?? null,
            row.is_custom ? 1 : 0,
            row.created_at,
            row.updated_at,
            row.deleted_at ?? null,
          ]
        );
      }
    }

    // Workout Sessions
    const sessions = await fetchTable<Record<string, unknown>>('workout_sessions');
    for (const row of sessions) {
      if (dirtyKeys.has(`workout_sessions:${row.id}`)) continue;
      await db.runAsync(
        `INSERT INTO workout_sessions (
          id, user_id, workout_name, workout_date, started_at, completed_at,
          paused_at, accumulated_pause_seconds, status, notes, created_at, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          workout_name = excluded.workout_name,
          workout_date = excluded.workout_date,
          completed_at = excluded.completed_at,
          paused_at = excluded.paused_at,
          accumulated_pause_seconds = excluded.accumulated_pause_seconds,
          status = excluded.status,
          notes = excluded.notes,
          updated_at = excluded.updated_at,
          deleted_at = excluded.deleted_at
        WHERE excluded.updated_at >= workout_sessions.updated_at`,
        [
          row.id as string,
          row.user_id as string,
          row.workout_name as string,
          String(row.workout_date).slice(0, 10),
          row.started_at as string,
          (row.completed_at as string | null) ?? null,
          (row.paused_at as string | null) ?? null,
          Number(row.accumulated_pause_seconds ?? 0),
          row.status as string,
          (row.notes as string) ?? '',
          row.created_at as string,
          row.updated_at as string,
          (row.deleted_at as string | null) ?? null,
        ]
      );
    }

    // Workout Exercises (via RLS user ownership)
    const wes = await fetchTable<Record<string, unknown>>('workout_exercises', false);
    for (const row of wes) {
      if (dirtyKeys.has(`workout_exercises:${row.id}`)) continue;
      await db.runAsync(
        `INSERT INTO workout_exercises (
          id, workout_session_id, exercise_id, exercise_order, notes, created_at, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          exercise_order = excluded.exercise_order,
          notes = excluded.notes,
          updated_at = excluded.updated_at,
          deleted_at = excluded.deleted_at
        WHERE excluded.updated_at >= workout_exercises.updated_at`,
        [
          row.id as string,
          row.workout_session_id as string,
          row.exercise_id as string,
          Number(row.exercise_order ?? 0),
          (row.notes as string) ?? '',
          row.created_at as string,
          row.updated_at as string,
          (row.deleted_at as string | null) ?? null,
        ]
      );
    }

    // Workout Sets
    const sets = await fetchTable<Record<string, unknown>>('workout_sets', false);
    for (const row of sets) {
      if (dirtyKeys.has(`workout_sets:${row.id}`)) continue;
      await db.runAsync(
        `INSERT INTO workout_sets (
          id, workout_exercise_id, set_number, weight, target_reps, actual_reps,
          set_type, is_completed, notes, created_at, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          set_number = excluded.set_number,
          weight = excluded.weight,
          target_reps = excluded.target_reps,
          actual_reps = excluded.actual_reps,
          set_type = excluded.set_type,
          is_completed = excluded.is_completed,
          notes = excluded.notes,
          updated_at = excluded.updated_at,
          deleted_at = excluded.deleted_at
        WHERE excluded.updated_at >= workout_sets.updated_at`,
        [
          row.id as string,
          row.workout_exercise_id as string,
          Number(row.set_number),
          Number(row.weight ?? 0),
          row.target_reps === null || row.target_reps === undefined ? null : Number(row.target_reps),
          Number(row.actual_reps ?? 0),
          row.set_type as string,
          row.is_completed ? 1 : 0,
          (row.notes as string) ?? '',
          row.created_at as string,
          row.updated_at as string,
          (row.deleted_at as string | null) ?? null,
        ]
      );
    }

    // Body Weight Entries
    const bw = await fetchTable<Record<string, unknown>>('body_weight_entries');
    for (const row of bw) {
      if (dirtyKeys.has(`body_weight_entries:${row.id}`)) continue;
      await db.runAsync(
        `INSERT INTO body_weight_entries (id, user_id, weight, recorded_at, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           weight = excluded.weight,
           recorded_at = excluded.recorded_at,
           updated_at = excluded.updated_at,
           deleted_at = excluded.deleted_at
         WHERE excluded.updated_at >= body_weight_entries.updated_at`,
        [
          row.id as string,
          row.user_id as string,
          Number(row.weight),
          row.recorded_at as string,
          row.created_at as string,
          row.updated_at as string,
          (row.deleted_at as string | null) ?? null,
        ]
      );
    }

    // Fitness Goals
    const goals = await fetchTable<Record<string, unknown>>('fitness_goals');
    for (const row of goals) {
      if (dirtyKeys.has(`fitness_goals:${row.id}`)) continue;
      await db.runAsync(
        `INSERT INTO fitness_goals (
          id, user_id, title, goal_type, exercise_id, muscle_group,
          starting_value, target_value, current_value, target_date,
          status, achieved_at, created_at, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title,
          target_value = excluded.target_value,
          current_value = excluded.current_value,
          status = excluded.status,
          achieved_at = excluded.achieved_at,
          updated_at = excluded.updated_at,
          deleted_at = excluded.deleted_at
        WHERE excluded.updated_at >= fitness_goals.updated_at`,
        [
          row.id as string,
          row.user_id as string,
          row.title as string,
          row.goal_type as string,
          (row.exercise_id as string | null) ?? null,
          (row.muscle_group as string | null) ?? null,
          Number(row.starting_value ?? 0),
          Number(row.target_value),
          Number(row.current_value ?? 0),
          (row.target_date as string | null) ?? null,
          row.status as string,
          row.achieved_at as string | null ?? null,
          row.created_at as string,
          row.updated_at as string,
          (row.deleted_at as string | null) ?? null,
        ]
      );
    }

    // Weekly Plan Days
    const planDays = await fetchTable<Record<string, unknown>>('weekly_plan_days');
    for (const row of planDays) {
      if (dirtyKeys.has(`weekly_plan_days:${row.id}`)) continue;
      await db.runAsync(
        `INSERT INTO weekly_plan_days (
          id, user_id, day_of_week, day_name, is_rest_day, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, day_of_week) DO UPDATE SET
          day_name = excluded.day_name,
          is_rest_day = excluded.is_rest_day,
          updated_at = excluded.updated_at
        WHERE excluded.updated_at >= weekly_plan_days.updated_at`,
        [
          row.id as string,
          row.user_id as string,
          Number(row.day_of_week),
          (row.day_name as string) ?? '',
          row.is_rest_day ? 1 : 0,
          row.created_at as string,
          row.updated_at as string,
        ]
      );
    }

    // Weekly Plan Exercises
    const planExercises = await fetchTable<Record<string, unknown>>('weekly_plan_exercises', false);
    for (const row of planExercises) {
      if (dirtyKeys.has(`weekly_plan_exercises:${row.id}`)) continue;
      await db.runAsync(
        `INSERT INTO weekly_plan_exercises (
          id, weekly_plan_day_id, exercise_id, exercise_order, created_at, updated_at, deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          exercise_order = excluded.exercise_order,
          updated_at = excluded.updated_at,
          deleted_at = excluded.deleted_at
        WHERE excluded.updated_at >= weekly_plan_exercises.updated_at`,
        [
          row.id as string,
          row.weekly_plan_day_id as string,
          row.exercise_id as string,
          Number(row.exercise_order ?? 0),
          row.created_at as string,
          row.updated_at as string,
          (row.deleted_at as string | null) ?? null,
        ]
      );
    }
  },
};
