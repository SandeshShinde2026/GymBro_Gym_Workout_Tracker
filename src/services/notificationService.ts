import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let restNotificationId: string | null = null;

export const notificationService = {
  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'web') return false;
    try {
      const existing = await Notifications.getPermissionsAsync();
      if (existing.status === 'granted') return true;
      const requested = await Notifications.requestPermissionsAsync();
      return requested.status === 'granted';
    } catch {
      return false;
    }
  },

  async scheduleRestTimerNotification(seconds: number): Promise<void> {
    if (Platform.OS === 'web' || seconds <= 0) return;
    try {
      await this.cancelRestTimerNotification();
      const granted = await this.requestPermissions();
      if (!granted) return;

      restNotificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Rest Complete',
          body: 'Time for your next set!',
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: Math.max(1, Math.round(seconds)),
        },
      });
    } catch {
      // ignore in environments without notification support
    }
  },

  async cancelRestTimerNotification(): Promise<void> {
    if (!restNotificationId || Platform.OS === 'web') return;
    try {
      await Notifications.cancelScheduledNotificationAsync(restNotificationId);
      restNotificationId = null;
    } catch {
      restNotificationId = null;
    }
  },

  async scheduleDailyWorkoutReminder(hour: number, minute: number, enabled: boolean): Promise<void> {
    if (Platform.OS === 'web') return;
    try {
      const all = await Notifications.getAllScheduledNotificationsAsync();
      for (const n of all) {
        if (n.content.data?.type === 'daily_workout_reminder') {
          await Notifications.cancelScheduledNotificationAsync(n.identifier);
        }
      }
      if (!enabled) return;
      const granted = await this.requestPermissions();
      if (!granted) return;

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Time to Train',
          body: 'Log your sets and keep your streak alive in GymBroz.',
          data: { type: 'daily_workout_reminder' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
        },
      });
    } catch {
      // ignore
    }
  },

  async notifyGoalAchieved(goalTitle: string): Promise<void> {
    if (Platform.OS === 'web') return;
    try {
      const granted = await this.requestPermissions();
      if (!granted) return;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Goal Achieved!',
          body: `Congratulations! You reached "${goalTitle}".`,
        },
        trigger: null,
      });
    } catch {
      // ignore
    }
  },
};
