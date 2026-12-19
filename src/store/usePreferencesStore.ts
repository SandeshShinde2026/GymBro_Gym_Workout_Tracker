import { create } from 'zustand';
import type { ThemePreference } from '@/types/models';

export interface NotificationSettings {
  restTimerAlerts: boolean;
  workoutReminders: boolean;
  goalAchievements: boolean;
  activityReminders: boolean;
  reminderHour: number;
  reminderMinute: number;
}

interface PreferencesState {
  themePreference: ThemePreference;
  defaultRestSeconds: number;
  autoStartRestTimer: boolean;
  dailyStepGoal: number;
  notifications: NotificationSettings;
  setThemePreference: (theme: ThemePreference) => void;
  setDefaultRestSeconds: (seconds: number) => void;
  setAutoStartRestTimer: (enabled: boolean) => void;
  setDailyStepGoal: (goal: number) => void;
  updateNotificationSettings: (partial: Partial<NotificationSettings>) => void;
  hydratePreferences: (partial: Partial<Pick<PreferencesState, 'themePreference' | 'defaultRestSeconds' | 'autoStartRestTimer' | 'dailyStepGoal' | 'notifications'>>) => void;
}

export const usePreferencesStore = create<PreferencesState>((set) => ({
  themePreference: 'dark',
  defaultRestSeconds: 90,
  autoStartRestTimer: false,
  dailyStepGoal: 10000,
  notifications: {
    restTimerAlerts: true,
    workoutReminders: false,
    goalAchievements: true,
    activityReminders: false,
    reminderHour: 18,
    reminderMinute: 0,
  },
  setThemePreference: (themePreference) => set({ themePreference }),
  setDefaultRestSeconds: (defaultRestSeconds) => set({ defaultRestSeconds }),
  setAutoStartRestTimer: (autoStartRestTimer) => set({ autoStartRestTimer }),
  setDailyStepGoal: (dailyStepGoal) => set({ dailyStepGoal }),
  updateNotificationSettings: (partial) =>
    set((state) => ({
      notifications: { ...state.notifications, ...partial },
    })),
  hydratePreferences: (partial) =>
    set((state) => ({
      ...state,
      ...partial,
      notifications: partial.notifications
        ? { ...state.notifications, ...partial.notifications }
        : state.notifications,
    })),
}));
