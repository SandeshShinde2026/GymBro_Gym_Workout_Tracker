import type { DailyStepsEntry } from '@/types/models';
import { addDaysISO, getLocalDateISO } from '@/utils/dates';

export interface SensorDeltaInput {
  currentRawSteps: number;
  currentBootTimeMs: number;
  prevRawSteps: number;
  prevBootTimeMs: number;
}

export interface SensorDeltaResult {
  delta: number;
  resetDetected: boolean;
}

/**
 * Computes step delta from Android TYPE_STEP_COUNTER while safely handling phone reboots.
 * When a reboot occurs, rawSteps resets to 0 and bootTimeMs shifts forward.
 */
export function computeSensorDelta(input: SensorDeltaInput): SensorDeltaResult {
  const { currentRawSteps, currentBootTimeMs, prevRawSteps, prevBootTimeMs } = input;
  if (currentRawSteps < 0) {
    return { delta: 0, resetDetected: false };
  }
  if (prevBootTimeMs <= 0) {
    // First-ever reading: do not credit historical pre-install uptime steps as a sudden delta.
    return { delta: 0, resetDetected: false };
  }

  const bootShifted = Math.abs(currentBootTimeMs - prevBootTimeMs) > 60_000;
  const counterWrapped = currentRawSteps < prevRawSteps;

  if (bootShifted || counterWrapped) {
    return {
      delta: Math.max(0, Math.round(currentRawSteps)),
      resetDetected: true,
    };
  }

  return {
    delta: Math.max(0, Math.round(currentRawSteps - prevRawSteps)),
    resetDetected: false,
  };
}

/**
 * Computes step delta strictly within the same local calendar day.
 * If the previous snapshot occurred on an earlier day (or is missing),
 * returns 0 so uncaptured steps from yesterday never leak into today.
 */
export function computeSameDaySensorDelta(
  input: SensorDeltaInput & {
    lastSnapshotAt?: string | null;
    todayISO: string;
  }
): SensorDeltaResult {
  const { lastSnapshotAt, todayISO, ...rest } = input;
  if (!lastSnapshotAt) {
    return { delta: 0, resetDetected: false };
  }
  const snapshotDate = getLocalDateISO(new Date(lastSnapshotAt));
  if (snapshotDate !== todayISO) {
    return { delta: 0, resetDetected: false };
  }
  return computeSensorDelta(rest);
}

/**
 * Fuses today's Health Connect total and today's same-day hardware sensor total
 * by taking the maximum of the two full-day totals, preventing double-counting.
 */
export function computeDailyFusedSteps(
  healthConnectSteps: number,
  hardwareSteps: number
): number {
  return Math.max(
    0,
    Math.round(Math.max(Math.max(0, healthConnectSteps), Math.max(0, hardwareSteps)))
  );
}

export interface HourlyFusionResult {
  fusedByHour: number[];
  totalSteps: number;
}

/**
 * Fuses 24 hourly buckets from Android's hardware sensor and Health Connect
 * by taking the max per hour to avoid both undercounting and double-counting.
 */
export function fuseHourlyBuckets(
  hardwareByHour: number[],
  healthConnectByHour: number[]
): HourlyFusionResult {
  const fusedByHour = new Array<number>(24).fill(0);
  let totalSteps = 0;

  for (let h = 0; h < 24; h++) {
    const hw = Math.max(0, Math.round(hardwareByHour[h] ?? 0));
    const hc = Math.max(0, Math.round(healthConnectByHour[h] ?? 0));
    const fused = Math.max(hw, hc);
    fusedByHour[h] = fused;
    totalSteps += fused;
  }

  return { fusedByHour, totalSteps };
}

export interface StepSummaryStats {
  todaySteps: number;
  averageSteps: number;
  bestDaySteps: number;
  bestDayDate: string | null;
  goalHits: number;
  streakDays: number;
}

/**
 * Computes consecutive daily goal streak ending today (or yesterday if today isn't hit yet).
 */
export function computeStepGoalStreak(
  entries: DailyStepsEntry[],
  todayISO = getLocalDateISO()
): number {
  const byDate = new Map<string, DailyStepsEntry>();
  for (const e of entries) {
    byDate.set(e.date, e);
  }

  const todayEntry = byDate.get(todayISO);
  const todayHit = Boolean(todayEntry && todayEntry.steps >= todayEntry.goal);
  let cursor = todayHit ? todayISO : addDaysISO(todayISO, -1);
  let streak = 0;

  for (let i = 0; i < 365; i++) {
    const entry = byDate.get(cursor);
    if (!entry || entry.steps < entry.goal) break;
    streak += 1;
    cursor = addDaysISO(cursor, -1);
  }

  return streak;
}

export function computeStepSummary(
  entries: DailyStepsEntry[],
  todayISO = getLocalDateISO()
): StepSummaryStats {
  const todayEntry = entries.find((e) => e.date === todayISO);
  const todaySteps = todayEntry?.steps ?? 0;

  const nonZero = entries.filter((e) => e.steps > 0);
  const averageSteps =
    nonZero.length > 0
      ? Math.round(nonZero.reduce((sum, e) => sum + e.steps, 0) / nonZero.length)
      : 0;

  let bestDaySteps = 0;
  let bestDayDate: string | null = null;
  let goalHits = 0;

  for (const e of entries) {
    if (e.steps >= e.goal) goalHits += 1;
    if (e.steps > bestDaySteps) {
      bestDaySteps = e.steps;
      bestDayDate = e.date;
    }
  }

  return {
    todaySteps,
    averageSteps,
    bestDaySteps,
    bestDayDate,
    goalHits,
    streakDays: computeStepGoalStreak(entries, todayISO),
  };
}
