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
  daily_steps: 12,
};

let activeSyncPromise: Promise<void> | null = null;
let queuedResyncUserId: string | null = null;
const SYNC_TIMEOUT_MS = 30_000;

function withTimeout<T>(promise: Promise<T>, label: string, ms = SYNC_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function normalizeUpsertPayload(
  entityType: SyncEntityType,
  entityId: string,
  userId: string,
  payload: Record<string, unknown>
): Promise<{ mode: 'upsert'; payload: Record<string, unknown> } | { mode: 'update'; payload: Record<string, unknown> }> {
  if (entityType === 'exercises' && (payload.is_custom === undefined || !payload.name)) {
    const db = await getDatabase();
    const row = await db.getFirstAsync<Record<string, unknown>>(
      `SELECT * FROM exercises WHERE id = ?`,
      [entityId]
    );
    if (row && row.is_custom === 1) {
      let secondary: string[] = [];
      try {
        secondary = JSON.parse((row.secondary_muscle_groups as string) || '[]');
      } catch {
        secondary = [];
      }
      return {
        mode: 'upsert',
        payload: {
          ...row,
          user_id: (row.user_id as string | null) ?? userId,
          secondary_muscle_groups: Array.isArray(secondary) ? secondary : [],
          is_custom: true,
          deleted_at: payload.deleted_at ?? row.deleted_at ?? null,
          updated_at: payload.updated_at ?? row.updated_at,
        },
      };
    }
    return {
      mode: 'update',
      payload: {
        deleted_at: payload.deleted_at ?? nowUTCISO(),
        updated_at: payload.updated_at ?? nowUTCISO(),
      },
    };
  }

  if (entityType === 'fitness_goals' && !payload.title) {
    const db = await getDatabase();
    const row = await db.getFirstAsync<Record<string, unknown>>(
      `SELECT * FROM fitness_goals WHERE id = ? AND user_id = ?`,
      [entityId, userId]
    );
    if (row) {
      return {
        mode: 'upsert',
        payload: {
          ...row,
          deleted_at: payload.deleted_at ?? row.deleted_at ?? null,
          updated_at: payload.updated_at ?? row.updated_at,
        },
      };
    }
    return {
      mode: 'update',
      payload: {
        deleted_at: payload.deleted_at ?? nowUTCISO(),
        updated_at: payload.updated_at ?? nowUTCISO(),
      },
    };
  }

  return { mode: 'upsert', payload };
}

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
    if (activeSyncPromise) {
      queuedResyncUserId = userId;
      return activeSyncPromise;
    }
    const run = async (uid: string): Promise<void> => {
      try {
        await this._executeSync(uid);
      } finally {
        const nextUid = queuedResyncUserId;
        queuedResyncUserId = null;
        if (nextUid) {
          const pending = await syncQueueRepository.getPendingCount().catch(() => 0);
          if (pending > 0) {
            await this._executeSync(nextUid);
          }
        }
      }
    };
    activeSyncPromise = run(userId).finally(() => {
      activeSyncPromise = null;
    });
    return activeSyncPromise;
  },

  async _executeSync(userId: string): Promise<void> {
    const count = await this.refreshPendingCount();

    const netState = await withTimeout(NetInfo.fetch(), 'Network check', 10_000).catch(() => null);
    const online = netState
      ? Boolean(netState.isConnected && netState.isInternetReachable !== false)
      : true;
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

    const { data: sessionData } = await withTimeout(
      supabase.auth.getSession(),
      'Session check',
      10_000
    );
    if (!sessionData.session) {
      useSyncStore.getState().setSyncState({ status: 'idle', pendingCount: count });
      return;
    }

    const authedUserId = sessionData.session.user.id;
    useSyncStore.getState().setSyncState({ status: 'syncing', lastError: null });

    try {
      await syncQueueRepository.resetFailedToPending();
      const queue = await syncQueueRepository.listPending();
      queue.sort(
        (a, b) =>
          (ENTITY_PUSH_ORDER[a.entityType] ?? 99) - (ENTITY_PUSH_ORDER[b.entityType] ?? 99) ||
          a.createdAt.localeCompare(b.createdAt)
      );

      let firstError: string | null = null;
      let failedCount = 0;

      for (const item of queue) {
        const rawPayload = JSON.parse(item.payload) as Record<string, unknown>;
        if (typeof rawPayload.user_id === 'string' && rawPayload.user_id !== authedUserId) {
          if (rawPayload.user_id === '00000000-0000-4000-8000-000000000001') {
            rawPayload.user_id = authedUserId;
          } else {
            // Queue item belongs to a different signed-out user; drop it so it cannot trigger RLS errors.
            await syncQueueRepository.remove(item.id);
            continue;
          }
        }
        if (item.operation === 'delete') {
          const { error } = await withTimeout(
            Promise.resolve(supabase.from(item.entityType).delete().eq('id', item.entityId)),
            `Delete ${item.entityType}`
          );
          if (error) {
            await syncQueueRepository.markFailed(item.id, error.message);
            failedCount += 1;
            if (!firstError) firstError = `${item.entityType}: ${error.message}`;
            continue;
          }
        } else {
          const normalized = await normalizeUpsertPayload(
            item.entityType,
            item.entityId,
            authedUserId,
            rawPayload
          );
          const conflictTarget =
            item.entityType === 'personal_records'
              ? 'user_id,exercise_id,record_type'
              : item.entityType === 'weekly_plan_days'
                ? 'user_id,day_of_week'
                : item.entityType === 'daily_steps'
                  ? 'user_id,date'
                  : 'id';

          const op =
            normalized.mode === 'update'
              ? supabase.from(item.entityType).update(normalized.payload).eq('id', item.entityId)
              : supabase.from(item.entityType).upsert(normalized.payload, { onConflict: conflictTarget });

          const { error } = await withTimeout(
            Promise.resolve(op),
            `Push ${item.entityType}`
          );
          if (error) {
            await syncQueueRepository.markFailed(item.id, error.message);
            failedCount += 1;
            if (!firstError) firstError = `${item.entityType}: ${error.message}`;
            continue;
          }
        }
        await syncQueueRepository.remove(item.id);
      }

      // Pull delta changes from Supabase since last_synced_at even if one push item failed
      const lastSynced = await syncQueueRepository.getMeta(`last_synced_at_${authedUserId}`);
      await withTimeout(this.pullRemoteDeltas(authedUserId, lastSynced), 'Pull remote changes');

      const syncedAt = nowUTCISO();
      if (failedCount === 0) {
        await syncQueueRepository.setMeta(`last_synced_at_${authedUserId}`, syncedAt);
      }
      const remaining = await this.refreshPendingCount();
      useSyncStore.getState().setSyncState({
        status: failedCount > 0 ? 'error' : 'synced',
        lastSyncedAt: failedCount === 0 ? syncedAt : undefined,
        pendingCount: remaining,
        lastError:
          failedCount > 0
            ? `${failedCount} item${failedCount === 1 ? '' : 's'} failed (${firstError})`
            : null,
      });
    } catch (err) {
      const remaining = await this.refreshPendingCount();
      useSyncStore.getState().setSyncState({
        status: 'error',
        pendingCount: remaining,
        lastError: err instanceof Error ? err.message : 'Sync failed',
      });
    }
  },

  async pullRemoteDeltas(userId: string, sinceISO: string | null): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const db = await getDatabase();

    // Build set of locally dirty entities so pull never clobbers pending edits
    const pendingItems = await syncQueueRepository.listPending();
    const dirtyKeys = new Set(pendingItems.map((i) => `${i.entityType}:${i.entityId}`));

    // Ensure local user profile exists before inserting user-owned rows (FK: user_id -> users.id)
    const localUser = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM users WHERE id = ?`,
      [userId]
    );
    if (!localUser) {
      const { data: remoteUser } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      if (!remoteUser) return;
      await db.runAsync(
        `INSERT INTO users (
          id, email, display_name, username, share_stats_with_bros,
          preferred_unit, height_cm, timezone, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO NOTHING`,
        [
          remoteUser.id,
          remoteUser.email ?? '',
          remoteUser.display_name ?? 'Athlete',
          remoteUser.username ?? null,
          remoteUser.share_stats_with_bros === false ? 0 : 1,
          remoteUser.preferred_unit ?? 'kg',
          remoteUser.height_cm ?? null,
          remoteUser.timezone ?? 'UTC',
          remoteUser.created_at ?? nowUTCISO(),
          remoteUser.updated_at ?? nowUTCISO(),
        ]
      );
    }

    const runIgnoreFk = async (sql: string, params: (string | number | null)[]) => {
      try {
        await db.runAsync(sql, params);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('FOREIGN KEY constraint failed') || msg.includes('code 19')) {
          return;
        }
        throw err;
      }
    };

    const fetchTable = async <T extends Record<string, unknown>>(
      table: string,
      applyUserFilter = true,
      applySinceFilter = true
    ): Promise<T[]> => {
      let q = supabase.from(table).select('*');
      if (applyUserFilter) q = q.eq('user_id', userId);
      if (applySinceFilter && sinceISO) q = q.gt('updated_at', sinceISO);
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
      await runIgnoreFk(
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
      await runIgnoreFk(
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

    // Weekly Plan Days (reconcile id mismatches safely under PRAGMA foreign_keys = ON)
    // Always fetch all 7 days (ignore sinceISO) so a prior sync watermark never strands a user's plan.
    const planDays = await fetchTable<Record<string, unknown>>('weekly_plan_days', true, false);
    for (const row of planDays) {
      if (dirtyKeys.has(`weekly_plan_days:${row.id}`)) continue;
      const existing = await db.getFirstAsync<{
        id: string;
        day_name: string;
        is_rest_day: number;
        updated_at: string;
      }>(
        `SELECT id, day_name, is_rest_day, updated_at FROM weekly_plan_days WHERE user_id = ? AND day_of_week = ?`,
        [row.user_id as string, Number(row.day_of_week)]
      );
      if (existing && dirtyKeys.has(`weekly_plan_days:${existing.id}`)) continue;

      if (existing && existing.id !== row.id) {
        const localExCountRow = await db.getFirstAsync<{ cnt: number }>(
          `SELECT COUNT(*) AS cnt FROM weekly_plan_exercises WHERE weekly_plan_day_id = ? AND deleted_at IS NULL`,
          [existing.id]
        );
        const isLocalEmptyPlaceholder =
          existing.day_name === '' &&
          existing.is_rest_day === 0 &&
          (localExCountRow?.cnt ?? 0) === 0;
        if (!isLocalEmptyPlaceholder && String(row.updated_at) < existing.updated_at) continue;
        await db.withTransactionAsync(async () => {
          const prevExRows = await db.getAllAsync<{
            id: string;
            exercise_id: string;
            exercise_order: number;
            created_at: string;
            updated_at: string;
            deleted_at: string | null;
          }>(
            `SELECT id, exercise_id, exercise_order, created_at, updated_at, deleted_at
             FROM weekly_plan_exercises WHERE weekly_plan_day_id = ?`,
            [existing.id]
          );
          await db.runAsync(`DELETE FROM weekly_plan_days WHERE id = ?`, [existing.id]);
          await db.runAsync(
            `INSERT INTO weekly_plan_days (
              id, user_id, day_of_week, day_name, is_rest_day, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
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
          for (const exRow of prevExRows) {
            if (!dirtyKeys.has(`weekly_plan_exercises:${exRow.id}`)) continue;
            await db.runAsync(
              `INSERT INTO weekly_plan_exercises (
                id, weekly_plan_day_id, exercise_id, exercise_order, created_at, updated_at, deleted_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [
                exRow.id,
                row.id as string,
                exRow.exercise_id,
                exRow.exercise_order,
                exRow.created_at,
                exRow.updated_at,
                exRow.deleted_at,
              ]
            );
          }
        });
      } else {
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
    }

    // Weekly Plan Exercises (always fetch all for user so FK reconciliation never leaves them behind)
    const planExercises = await fetchTable<Record<string, unknown>>('weekly_plan_exercises', false, false);
    for (const row of planExercises) {
      if (dirtyKeys.has(`weekly_plan_exercises:${row.id}`)) continue;
      await runIgnoreFk(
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

    // Personal Records
    const prs = await fetchTable<Record<string, unknown>>('personal_records');
    for (const row of prs) {
      if (dirtyKeys.has(`personal_records:${row.id}`)) continue;
      await runIgnoreFk(
        `INSERT INTO personal_records (
          id, user_id, exercise_id, record_type, weight, reps, value, achieved_at, workout_set_id, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, exercise_id, record_type) DO UPDATE SET
          id = excluded.id,
          weight = excluded.weight,
          reps = excluded.reps,
          value = excluded.value,
          achieved_at = excluded.achieved_at,
          workout_set_id = excluded.workout_set_id,
          updated_at = excluded.updated_at
        WHERE excluded.updated_at >= personal_records.updated_at`,
        [
          row.id as string,
          row.user_id as string,
          row.exercise_id as string,
          row.record_type as string,
          Number(row.weight),
          Number(row.reps),
          Number(row.value),
          row.achieved_at as string,
          row.workout_set_id as string,
          row.created_at as string,
          row.updated_at as string,
        ]
      );
    }

    // Daily Steps
    const dailySteps = await fetchTable<Record<string, unknown>>('daily_steps');
    for (const row of dailySteps) {
      if (dirtyKeys.has(`daily_steps:${row.id}`)) continue;
      await db.runAsync(
        `INSERT INTO daily_steps (
          id, user_id, date, steps, goal, source, created_at, updated_at, synced_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, date) DO UPDATE SET
          steps = MAX(daily_steps.steps, excluded.steps),
          goal = excluded.goal,
          source = excluded.source,
          updated_at = excluded.updated_at,
          synced_at = excluded.synced_at
        WHERE excluded.updated_at >= daily_steps.updated_at`,
        [
          row.id as string,
          row.user_id as string,
          row.date as string,
          Number(row.steps ?? 0),
          Number(row.goal ?? 10000),
          (row.source as string) ?? 'sensor',
          row.created_at as string,
          row.updated_at as string,
          nowUTCISO(),
        ]
      );
    }
  },

  async requeueAllLocalData(userId: string): Promise<number> {
    const db = await getDatabase();
    let count = 0;

    const userRow = await db.getFirstAsync<Record<string, unknown>>(
      `SELECT id, email, display_name, username, share_stats_with_bros, preferred_unit, height_cm, timezone, created_at, updated_at
       FROM users WHERE id = ?`,
      [userId]
    );
    if (userRow) {
      await syncQueueRepository.enqueue('users', userId, 'upsert', {
        ...userRow,
        share_stats_with_bros: userRow.share_stats_with_bros !== 0,
      });
      count += 1;
    }

    const customExRows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM exercises WHERE user_id = ? AND is_custom = 1`,
      [userId]
    );
    for (const r of customExRows) {
      let secondary: string[] = [];
      try {
        secondary = JSON.parse((r.secondary_muscle_groups as string) || '[]');
      } catch {
        secondary = [];
      }
      await syncQueueRepository.enqueue('exercises', r.id as string, 'upsert', {
        ...r,
        secondary_muscle_groups: Array.isArray(secondary) ? secondary : [],
        is_custom: r.is_custom === 1,
      });
      count += 1;
    }

    const wpdRows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM weekly_plan_days WHERE user_id = ?`,
      [userId]
    );
    for (const r of wpdRows) {
      await syncQueueRepository.enqueue('weekly_plan_days', r.id as string, 'upsert', {
        ...r,
        is_rest_day: r.is_rest_day === 1,
      });
      count += 1;
    }

    const wpeRows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT wpe.* FROM weekly_plan_exercises wpe
       JOIN weekly_plan_days wpd ON wpd.id = wpe.weekly_plan_day_id
       WHERE wpd.user_id = ?`,
      [userId]
    );
    for (const r of wpeRows) {
      await syncQueueRepository.enqueue('weekly_plan_exercises', r.id as string, 'upsert', r);
      count += 1;
    }

    const sessionRows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM workout_sessions WHERE user_id = ?`,
      [userId]
    );
    for (const r of sessionRows) {
      await syncQueueRepository.enqueue('workout_sessions', r.id as string, 'upsert', r);
      count += 1;
    }

    const weRows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT we.* FROM workout_exercises we
       JOIN workout_sessions ws ON ws.id = we.workout_session_id
       WHERE ws.user_id = ?`,
      [userId]
    );
    for (const r of weRows) {
      await syncQueueRepository.enqueue('workout_exercises', r.id as string, 'upsert', r);
      count += 1;
    }

    const setRows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT s.* FROM workout_sets s
       JOIN workout_exercises we ON we.id = s.workout_exercise_id
       JOIN workout_sessions ws ON ws.id = we.workout_session_id
       WHERE ws.user_id = ?`,
      [userId]
    );
    for (const r of setRows) {
      await syncQueueRepository.enqueue('workout_sets', r.id as string, 'upsert', {
        ...r,
        is_completed: r.is_completed === 1,
      });
      count += 1;
    }

    const prRows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM personal_records WHERE user_id = ?`,
      [userId]
    );
    for (const r of prRows) {
      await syncQueueRepository.enqueue('personal_records', r.id as string, 'upsert', r);
      count += 1;
    }

    const bwRows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM body_weight_entries WHERE user_id = ?`,
      [userId]
    );
    for (const r of bwRows) {
      await syncQueueRepository.enqueue('body_weight_entries', r.id as string, 'upsert', r);
      count += 1;
    }

    const goalRows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM fitness_goals WHERE user_id = ?`,
      [userId]
    );
    for (const r of goalRows) {
      await syncQueueRepository.enqueue('fitness_goals', r.id as string, 'upsert', r);
      count += 1;
    }

    await this.syncNow(userId);
    return count;
  },
};
