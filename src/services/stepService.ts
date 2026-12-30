import {
  DeviceEventEmitter,
  Linking,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import { Pedometer } from 'expo-sensors';
import { stepRepository } from '@/database/repositories/stepRepository';
import { userRepository } from '@/database/repositories/userRepository';
import {
  computeDailyFusedSteps,
  computeSameDaySensorDelta,
} from '@/services/stepFusion';
import type { DailyStepsEntry, StepSource } from '@/types/models';
import { addDaysISO, getTodayDeviceDateISO } from '@/utils/dates';

export type StepPermissionStatus =
  | 'granted'
  | 'denied'
  | 'unavailable'
  | 'needs_health_connect_install';

export interface StepAvailability {
  supported: boolean;
  healthKitAvailable: boolean;
  healthConnectAvailable: boolean;
  healthConnectNeedsInstall: boolean;
  hardwareSensorAvailable: boolean;
  permissionStatus: StepPermissionStatus;
}

interface NativeStepSensorInterface {
  isHardwareSensorAvailable(): Promise<boolean>;
  getCurrentSensorSnapshot(): Promise<{ rawSteps: number; bootTimeMs: number } | null>;
  startListening(): void;
  stopListening(): void;
}

const NativeStepSensor: NativeStepSensorInterface | undefined =
  NativeModules.StepSensorModule;

function startOfLocalDay(dateISO: string): Date {
  const [y, m, d] = dateISO.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

function endOfLocalDay(dateISO: string): Date {
  const [y, m, d] = dateISO.split('-').map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999);
}

async function getHealthKitModule() {
  if (Platform.OS !== 'ios') return null;
  try {
    return await import('@kingstinct/react-native-healthkit');
  } catch {
    return null;
  }
}

async function getHealthConnectModule() {
  if (Platform.OS !== 'android') return null;
  try {
    return await import('react-native-health-connect');
  } catch {
    return null;
  }
}

export const stepService = {
  async checkAvailability(): Promise<StepAvailability> {
    if (Platform.OS === 'ios') {
      const hk = await getHealthKitModule();
      let hkAvailable = false;
      let status: StepPermissionStatus = 'denied';
      if (hk) {
        try {
          hkAvailable = await hk.isHealthDataAvailableAsync();
          if (hkAvailable) {
            const reqStatus = await hk.getRequestStatusForAuthorization({
              toRead: ['HKQuantityTypeIdentifierStepCount'],
            });
            // AuthorizationRequestStatus.unnecessary === 2
            status = reqStatus === 2 ? 'granted' : 'denied';
          } else {
            status = 'unavailable';
          }
        } catch {
          hkAvailable = false;
        }
      }
      const pedometerAvailable = await Pedometer.isAvailableAsync().catch(() => false);
      return {
        supported: hkAvailable || pedometerAvailable,
        healthKitAvailable: hkAvailable,
        healthConnectAvailable: false,
        healthConnectNeedsInstall: false,
        hardwareSensorAvailable: pedometerAvailable,
        permissionStatus: status,
      };
    }

    if (Platform.OS === 'android') {
      const hwAvailable = NativeStepSensor
        ? await NativeStepSensor.isHardwareSensorAvailable().catch(() => false)
        : false;
      const hc = await getHealthConnectModule();
      let hcAvailable = false;
      let hcNeedsInstall = false;
      let hcGranted = false;

      if (hc) {
        try {
          const sdkStatus = await hc.getSdkStatus();
          // SdkAvailabilityStatus.SDK_AVAILABLE === 3, SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED === 2
          hcAvailable = sdkStatus === 3;
          hcNeedsInstall = sdkStatus === 2;
          if (hcAvailable) {
            await hc.initialize();
            const granted = await hc.getGrantedPermissions();
            hcGranted = granted.some(
              (p) => 'recordType' in p && p.recordType === 'Steps' && p.accessType === 'read'
            );
          }
        } catch {
          hcAvailable = false;
        }
      }

      const activityGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION
      ).catch(() => false);

      return {
        supported: hwAvailable || hcAvailable,
        healthKitAvailable: false,
        healthConnectAvailable: hcAvailable,
        healthConnectNeedsInstall: hcNeedsInstall,
        hardwareSensorAvailable: hwAvailable,
        permissionStatus:
          activityGranted || hcGranted
            ? 'granted'
            : hcNeedsInstall && !hwAvailable
              ? 'needs_health_connect_install'
              : 'denied',
      };
    }

    return {
      supported: false,
      healthKitAvailable: false,
      healthConnectAvailable: false,
      healthConnectNeedsInstall: false,
      hardwareSensorAvailable: false,
      permissionStatus: 'unavailable',
    };
  },

  async requestPermissions(): Promise<StepPermissionStatus> {
    if (Platform.OS === 'ios') {
      const hk = await getHealthKitModule();
      let hkGranted = false;
      if (hk) {
        try {
          const available = await hk.isHealthDataAvailableAsync();
          if (available) {
            hkGranted = await hk.requestAuthorization({
              toRead: ['HKQuantityTypeIdentifierStepCount'],
            });
          }
        } catch {
          hkGranted = false;
        }
      }
      try {
        await Pedometer.requestPermissionsAsync();
      } catch {
        // Optional foreground live updates
      }
      return hkGranted ? 'granted' : 'denied';
    }

    if (Platform.OS === 'android') {
      let activityGranted = false;
      try {
        const res = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION,
          {
            title: 'Physical Activity Permission',
            message:
              'GymBro uses your phone’s built-in step counter to track your daily steps even when the app is closed.',
            buttonPositive: 'Allow',
            buttonNegative: 'Not Now',
          }
        );
        activityGranted = res === PermissionsAndroid.RESULTS.GRANTED;
      } catch {
        activityGranted = false;
      }

      let hcGranted = false;
      const hc = await getHealthConnectModule();
      if (hc) {
        try {
          const sdkStatus = await hc.getSdkStatus();
          if (sdkStatus === 3) {
            await hc.initialize();
            const perms = await hc.requestPermission([
              { accessType: 'read', recordType: 'Steps' },
              { accessType: 'write', recordType: 'Steps' },
            ]);
            hcGranted = perms.some(
              (p) => 'recordType' in p && p.recordType === 'Steps' && p.accessType === 'read'
            );
          }
        } catch {
          hcGranted = false;
        }
      }

      return activityGranted || hcGranted ? 'granted' : 'denied';
    }

    return 'unavailable';
  },

  openHealthConnectStore(): void {
    if (Platform.OS === 'android') {
      void Linking.openURL(
        'https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata'
      );
    }
  },

  /**
   * Queries iOS HealthKit or runs Android Dual-Engine Fusion (Hardware Sensor + Health Connect)
   * and persists today's + recent history into SQLite (and sync queue).
   */
  async syncTodayAndRecentSteps(
    userId: string,
    dailyGoal: number,
    daysBack = 14
  ): Promise<DailyStepsEntry | null> {
    const todayISO = getTodayDeviceDateISO();

    if (Platform.OS === 'ios') {
      return this.syncIOSHealthKit(userId, dailyGoal, todayISO, daysBack);
    }

    if (Platform.OS === 'android') {
      return this.syncAndroidDualEngine(userId, dailyGoal, todayISO, daysBack);
    }

    return stepRepository.getByDate(userId, todayISO);
  },

  async syncIOSHealthKit(
    userId: string,
    dailyGoal: number,
    todayISO: string,
    daysBack: number
  ): Promise<DailyStepsEntry | null> {
    const hk = await getHealthKitModule();
    if (!hk) return stepRepository.getByDate(userId, todayISO);

    try {
      const available = await hk.isHealthDataAvailableAsync();
      if (!available) return stepRepository.getByDate(userId, todayISO);

      // Query each day in the window so historical days match Apple Health / Fitness 1:1
      let todayEntry: DailyStepsEntry | null = null;
      for (let offset = daysBack - 1; offset >= 0; offset--) {
        const dateISO = addDaysISO(todayISO, -offset);
        const startDate = startOfLocalDay(dateISO);
        const endDate = offset === 0 ? new Date() : endOfLocalDay(dateISO);
        const stats = await hk.queryStatisticsForQuantity(
          'HKQuantityTypeIdentifierStepCount',
          ['cumulativeSum'],
          {
            filter: { date: { startDate, endDate } },
            unit: 'count',
          }
        );
        const steps = Math.max(0, Math.round(stats.sumQuantity?.quantity ?? 0));
        const saved = await stepRepository.upsertDailySteps(
          userId,
          dateISO,
          steps,
          dailyGoal,
          'healthkit'
        );
        if (offset === 0) todayEntry = saved;
      }
      return todayEntry;
    } catch {
      return stepRepository.getByDate(userId, todayISO);
    }
  },

  async syncAndroidDualEngine(
    userId: string,
    dailyGoal: number,
    todayISO: string,
    daysBack: number
  ): Promise<DailyStepsEntry | null> {
    const now = new Date();
    let hasSensor = false;
    let hasHealthConnect = false;
    let hcTodayTotal = 0;

    // Load today's accumulated same-day hardware step total
    let hardwareTodayTotal = 0;
    try {
      const rawPref = await userRepository.getPreference('android_hw_daily_steps');
      if (rawPref) {
        const parsed = JSON.parse(rawPref) as { date?: string; steps?: number };
        if (parsed.date === todayISO && typeof parsed.steps === 'number') {
          hardwareTodayTotal = Math.max(0, Math.round(parsed.steps));
        }
      }
    } catch {
      hardwareTodayTotal = 0;
    }

    // 1. Hardware Engine: snapshot cumulative TYPE_STEP_COUNTER strictly within todayISO
    if (NativeStepSensor) {
      try {
        hasSensor = await NativeStepSensor.isHardwareSensorAvailable();
        if (hasSensor) {
          const snapshot = await NativeStepSensor.getCurrentSensorSnapshot();
          if (snapshot) {
            const prevState = await stepRepository.getSensorState();
            const { delta } = computeSameDaySensorDelta({
              currentRawSteps: snapshot.rawSteps,
              currentBootTimeMs: snapshot.bootTimeMs,
              prevRawSteps: prevState?.lastRawSteps ?? 0,
              prevBootTimeMs: prevState?.lastBootTimeMs ?? 0,
              lastSnapshotAt: prevState?.lastSnapshotAt ?? null,
              todayISO,
            });
            await stepRepository.saveSensorState(snapshot.rawSteps, snapshot.bootTimeMs);
            if (delta > 0) {
              hardwareTodayTotal += delta;
            }
            await userRepository.setPreference(
              'android_hw_daily_steps',
              JSON.stringify({ date: todayISO, steps: hardwareTodayTotal })
            );
          }
        }
      } catch {
        hasSensor = false;
      }
    }

    // 2. Health Connect Engine: authoritative deduplicated daily totals for today + recent days
    const hc = await getHealthConnectModule();
    if (hc) {
      try {
        const sdkStatus = await hc.getSdkStatus();
        if (sdkStatus === 3) {
          await hc.initialize();
          const granted = await hc.getGrantedPermissions();
          const canRead = granted.some(
            (p) => 'recordType' in p && p.recordType === 'Steps' && p.accessType === 'read'
          );
          if (canRead) {
            hasHealthConnect = true;

            // Authoritatively backfill previous days from Health Connect (self-heals inflated days)
            for (let offset = daysBack - 1; offset >= 1; offset--) {
              const dISO = addDaysISO(todayISO, -offset);
              const agg = await hc.aggregateRecord({
                recordType: 'Steps',
                timeRangeFilter: {
                  operator: 'between',
                  startTime: startOfLocalDay(dISO).toISOString(),
                  endTime: endOfLocalDay(dISO).toISOString(),
                },
              });
              const hcSteps = Math.max(0, Math.round(agg.COUNT_TOTAL ?? 0));
              if (hcSteps > 0) {
                await stepRepository.upsertDailySteps(
                  userId,
                  dISO,
                  hcSteps,
                  dailyGoal,
                  'health_connect'
                );
              }
            }

            // Authoritative full-day total for today (Health Connect deduplicates all sources)
            const todayAgg = await hc.aggregateRecord({
              recordType: 'Steps',
              timeRangeFilter: {
                operator: 'between',
                startTime: startOfLocalDay(todayISO).toISOString(),
                endTime: now.toISOString(),
              },
            });
            hcTodayTotal = Math.max(0, Math.round(todayAgg.COUNT_TOTAL ?? 0));

            // Clear any legacy hourly buckets that previously caused double-counting
            await stepRepository.clearHourlyBucketsForDate(todayISO);
          }
        }
      } catch {
        hasHealthConnect = false;
      }
    }

    // 3. Fuse today's full-day totals without hourly double-counting
    const fusedTotal = computeDailyFusedSteps(hcTodayTotal, hardwareTodayTotal);
    const existing = await stepRepository.getByDate(userId, todayISO);

    // Never let a degraded sensor-only fallback (e.g. Health Connect blocked in background)
    // overwrite a higher step count already recorded today.
    if (!hasHealthConnect && existing && existing.steps >= fusedTotal) {
      return existing;
    }

    const source: StepSource =
      hasSensor && hasHealthConnect
        ? 'fused_android'
        : hasHealthConnect
          ? 'health_connect'
          : 'sensor';

    return stepRepository.upsertDailySteps(userId, todayISO, fusedTotal, dailyGoal, source);
  },

  /**
   * Subscribes to live foreground step increments while the app is open.
   * Returns an unsubscribe function.
   */
  subscribeForegroundLiveSteps(
    baselineSteps: number,
    onStepsChange: (liveTotal: number) => void
  ): () => void {
    if (Platform.OS === 'ios') {
      let active = true;
      let sub: { remove: () => void } | null = null;
      void Pedometer.isAvailableAsync().then((avail) => {
        if (!avail || !active) return;
        sub = Pedometer.watchStepCount((res) => {
          onStepsChange(baselineSteps + Math.max(0, res.steps));
        });
      });
      return () => {
        active = false;
        sub?.remove();
      };
    }

    if (Platform.OS === 'android' && NativeStepSensor) {
      let initialRaw: number | null = null;
      NativeStepSensor.startListening();
      const sub = DeviceEventEmitter.addListener(
        'GymBroStepSensorUpdate',
        (event: { rawSteps: number }) => {
          if (initialRaw === null) {
            initialRaw = event.rawSteps;
            return;
          }
          const delta = Math.max(0, Math.round(event.rawSteps - initialRaw));
          onStepsChange(baselineSteps + delta);
        }
      );
      return () => {
        sub.remove();
        NativeStepSensor.stopListening();
      };
    }

    return () => {};
  },
};
