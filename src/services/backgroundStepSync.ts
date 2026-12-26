import { Platform } from 'react-native';
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { stepRepository } from '@/database/repositories/stepRepository';
import { stepService } from '@/services/stepService';
import { getSupabaseClient } from '@/services/supabase';
import { syncService } from '@/services/syncService';
import { getTodayDeviceDateISO } from '@/utils/dates';

export const BACKGROUND_STEP_SYNC_TASK = 'GYMBRO_BACKGROUND_STEP_SYNC';

/**
 * Defines the OS-level periodic background task (WorkManager on Android,
 * BGTaskScheduler on iOS) so steps are synced to Supabase even when the
 * user has not opened GymBro recently.
 */
if (Platform.OS !== 'web' && !TaskManager.isTaskDefined(BACKGROUND_STEP_SYNC_TASK)) {
  TaskManager.defineTask(BACKGROUND_STEP_SYNC_TASK, async () => {
    try {
      const supabase = getSupabaseClient();
      if (!supabase) {
        return BackgroundTask.BackgroundTaskResult.Success;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();
      const userId = session?.user?.id;
      if (!userId) {
        return BackgroundTask.BackgroundTaskResult.Success;
      }

      const availability = await stepService.checkAvailability();
      if (availability.permissionStatus === 'granted') {
        const todayISO = getTodayDeviceDateISO();
        const existing = await stepRepository.getByDate(userId, todayISO);
        const goal = existing?.goal ?? 10000;
        await stepService.syncTodayAndRecentSteps(userId, goal, 7);
      }

      await syncService.syncNow(userId);
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

/**
 * Registers the periodic background step sync task (~15 min minimum interval;
 * actual cadence is scheduled by Android WorkManager / iOS BGTaskScheduler).
 */
export async function registerBackgroundStepSyncAsync(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) {
      return;
    }

    const isRegistered = await TaskManager.isTaskRegisteredAsync(
      BACKGROUND_STEP_SYNC_TASK
    );
    if (!isRegistered) {
      await BackgroundTask.registerTaskAsync(BACKGROUND_STEP_SYNC_TASK, {
        minimumInterval: 15,
      });
    }
  } catch {
    // Ignore registration errors on unsupported simulators or restricted devices
  }
}

export async function unregisterBackgroundStepSyncAsync(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(
      BACKGROUND_STEP_SYNC_TASK
    );
    if (isRegistered) {
      await BackgroundTask.unregisterTaskAsync(BACKGROUND_STEP_SYNC_TASK);
    }
  } catch {
    // Ignore
  }
}
