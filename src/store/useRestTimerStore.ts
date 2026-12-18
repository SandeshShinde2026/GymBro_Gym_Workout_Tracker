import { create } from 'zustand';
import { notificationService } from '@/services/notificationService';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { hapticSuccess } from '@/utils/haptics';

interface RestTimerState {
  isActive: boolean;
  totalSeconds: number;
  remainingSeconds: number;
  targetEndMs: number | null;
  startTimer: (seconds?: number) => void;
  adjustTimer: (deltaSeconds: number) => void;
  restartTimer: () => void;
  skipTimer: () => void;
  tick: () => void;
}

export const useRestTimerStore = create<RestTimerState>((set, get) => ({
  isActive: false,
  totalSeconds: 90,
  remainingSeconds: 0,
  targetEndMs: null,

  startTimer: (seconds) => {
    const prefs = usePreferencesStore.getState();
    const duration = Math.max(5, seconds ?? prefs.defaultRestSeconds);
    const targetEndMs = Date.now() + duration * 1000;
    set({
      isActive: true,
      totalSeconds: duration,
      remainingSeconds: duration,
      targetEndMs,
    });
    if (prefs.notifications.restTimerAlerts) {
      void notificationService.scheduleRestTimerNotification(duration);
    }
  },

  adjustTimer: (deltaSeconds) => {
    const { isActive, targetEndMs, totalSeconds } = get();
    if (!isActive || !targetEndMs) return;
    const nextEnd = Math.max(Date.now() + 1000, targetEndMs + deltaSeconds * 1000);
    const remaining = Math.max(1, Math.ceil((nextEnd - Date.now()) / 1000));
    set({
      targetEndMs: nextEnd,
      remainingSeconds: remaining,
      totalSeconds: Math.max(totalSeconds, remaining),
    });
    if (usePreferencesStore.getState().notifications.restTimerAlerts) {
      void notificationService.scheduleRestTimerNotification(remaining);
    }
  },

  restartTimer: () => {
    const { totalSeconds } = get();
    get().startTimer(totalSeconds);
  },

  skipTimer: () => {
    void notificationService.cancelRestTimerNotification();
    set({ isActive: false, remainingSeconds: 0, targetEndMs: null });
  },

  tick: () => {
    const { isActive, targetEndMs } = get();
    if (!isActive || !targetEndMs) return;
    const remaining = Math.ceil((targetEndMs - Date.now()) / 1000);
    if (remaining <= 0) {
      void hapticSuccess();
      set({ isActive: false, remainingSeconds: 0, targetEndMs: null });
    } else {
      set({ remainingSeconds: remaining });
    }
  },
}));
