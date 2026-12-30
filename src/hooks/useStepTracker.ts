import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { stepRepository } from '@/database/repositories/stepRepository';
import { computeStepSummary, type StepSummaryStats } from '@/services/stepFusion';
import { stepService, type StepAvailability } from '@/services/stepService';
import { syncService } from '@/services/syncService';
import { useAuthStore } from '@/store/useAuthStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import type { DailyStepsEntry } from '@/types/models';
import { getTodayDeviceDateISO } from '@/utils/dates';

export function useStepTracker(daysHistory = 30) {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const dailyStepGoal = usePreferencesStore((s) => s.dailyStepGoal);
  const setDailyStepGoal = usePreferencesStore((s) => s.setDailyStepGoal);

  const [availability, setAvailability] = useState<StepAvailability | null>(null);
  const [todaySteps, setTodaySteps] = useState(0);
  const [history, setHistory] = useState<DailyStepsEntry[]>([]);
  const [summary, setSummary] = useState<StepSummaryStats>(() =>
    computeStepSummary([], getTodayDeviceDateISO())
  );
  const [syncing, setSyncing] = useState(false);
  const unsubscribeLiveRef = useRef<(() => void) | null>(null);

  const loadLocal = useCallback(async () => {
    if (!userId) return;
    const todayISO = getTodayDeviceDateISO();
    const entries = await stepRepository.listRecent(userId, daysHistory, todayISO);
    const todayRow = entries.find((e) => e.date === todayISO);
    const baseline = todayRow?.steps ?? 0;
    setHistory(entries);
    setTodaySteps(baseline);
    setSummary(computeStepSummary(entries, todayISO));
    return baseline;
  }, [daysHistory, userId]);

  const attachLiveListener = useCallback(
    (baseline: number, permissionGranted: boolean) => {
      unsubscribeLiveRef.current?.();
      unsubscribeLiveRef.current = null;
      if (!permissionGranted) return;
      unsubscribeLiveRef.current = stepService.subscribeForegroundLiveSteps(
        baseline,
        (liveTotal) => {
          setTodaySteps(liveTotal);
        }
      );
    },
    []
  );

  const refreshSteps = useCallback(async () => {
    if (!userId) return;
    setSyncing(true);
    try {
      const avail = await stepService.checkAvailability();
      setAvailability(avail);

      if (avail.permissionStatus === 'granted') {
        const syncedToday = await stepService.syncTodayAndRecentSteps(
          userId,
          dailyStepGoal,
          daysHistory
        );
        const baseline = (await loadLocal()) ?? syncedToday?.steps ?? 0;
        attachLiveListener(baseline, true);
        void syncService.syncNow(userId);
      } else {
        await loadLocal();
        attachLiveListener(0, false);
      }
    } finally {
      setSyncing(false);
    }
  }, [attachLiveListener, dailyStepGoal, daysHistory, loadLocal, userId]);

  const requestAccess = useCallback(async () => {
    const status = await stepService.requestPermissions();
    await refreshSteps();
    return status;
  }, [refreshSteps]);

  const updateStepGoal = useCallback(
    async (nextGoal: number) => {
      const clean = Math.max(1000, Math.min(100000, Math.round(nextGoal)));
      setDailyStepGoal(clean);
      if (userId) {
        const todayISO = getTodayDeviceDateISO();
        const existing = await stepRepository.getByDate(userId, todayISO);
        await stepRepository.upsertDailySteps(
          userId,
          todayISO,
          existing?.steps ?? todaySteps,
          clean,
          existing?.source ?? 'sensor'
        );
        await loadLocal();
        void syncService.syncNow(userId);
      }
    },
    [loadLocal, setDailyStepGoal, todaySteps, userId]
  );

  useEffect(() => {
    void refreshSteps();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refreshSteps();
      } else {
        unsubscribeLiveRef.current?.();
        unsubscribeLiveRef.current = null;
      }
    });
    return () => {
      sub.remove();
      unsubscribeLiveRef.current?.();
      unsubscribeLiveRef.current = null;
    };
  }, [refreshSteps]);

  return useMemo(
    () => ({
      availability,
      todaySteps,
      dailyStepGoal,
      history,
      summary,
      syncing,
      refreshSteps,
      requestAccess,
      updateStepGoal,
    }),
    [
      availability,
      dailyStepGoal,
      history,
      refreshSteps,
      requestAccess,
      summary,
      syncing,
      todaySteps,
      updateStepGoal,
    ]
  );
}
