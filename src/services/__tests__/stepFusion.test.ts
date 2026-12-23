import {
  computeDailyFusedSteps,
  computeSameDaySensorDelta,
  computeSensorDelta,
  computeStepGoalStreak,
  computeStepSummary,
  fuseHourlyBuckets,
} from '@/services/stepFusion';
import type { DailyStepsEntry } from '@/types/models';

function makeEntry(date: string, steps: number, goal = 10000): DailyStepsEntry {
  return {
    id: date,
    userId: 'u1',
    date,
    steps,
    goal,
    source: 'fused_android',
    createdAt: `${date}T00:00:00Z`,
    updatedAt: `${date}T12:00:00Z`,
    syncedAt: null,
  };
}

describe('stepFusion', () => {
  it('computes normal sensor deltas without reset', () => {
    const res = computeSensorDelta({
      currentRawSteps: 5420,
      currentBootTimeMs: 1_700_000_000_000,
      prevRawSteps: 5000,
      prevBootTimeMs: 1_700_000_000_000,
    });
    expect(res).toEqual({ delta: 420, resetDetected: false });
  });

  it('ignores pre-install uptime steps on first reading', () => {
    const res = computeSensorDelta({
      currentRawSteps: 12000,
      currentBootTimeMs: 1_700_000_000_000,
      prevRawSteps: 0,
      prevBootTimeMs: 0,
    });
    expect(res).toEqual({ delta: 0, resetDetected: false });
  });

  it('handles phone reboot reset cleanly', () => {
    const res = computeSensorDelta({
      currentRawSteps: 310,
      currentBootTimeMs: 1_700_005_000_000,
      prevRawSteps: 8400,
      prevBootTimeMs: 1_700_000_000_000,
    });
    expect(res).toEqual({ delta: 310, resetDetected: true });
  });

  it('fuses morning Health Connect and afternoon hardware sensor hours without double-counting', () => {
    const hw = new Array<number>(24).fill(0);
    const hc = new Array<number>(24).fill(0);
    // Morning walk captured by Health Connect (8am, 9am)
    hc[8] = 1800;
    hc[9] = 1400;
    // Overlapping 1pm hour where both recorded, hw slightly higher
    hc[13] = 950;
    hw[13] = 1020;
    // Evening walk captured only by hardware sensor (6pm)
    hw[18] = 2500;

    const fused = fuseHourlyBuckets(hw, hc);
    expect(fused.fusedByHour[8]).toBe(1800);
    expect(fused.fusedByHour[9]).toBe(1400);
    expect(fused.fusedByHour[13]).toBe(1020);
    expect(fused.fusedByHour[18]).toBe(2500);
    expect(fused.totalSteps).toBe(1800 + 1400 + 1020 + 2500);
  });

  it('computes goal streak and summary stats accurately', () => {
    const entries: DailyStepsEntry[] = [
      makeEntry('2026-12-16', 11200),
      makeEntry('2026-12-17', 10500),
      makeEntry('2026-12-18', 12400),
      makeEntry('2026-12-19', 4200), // today not hit yet -> streak of 3 ending yesterday
    ];

    expect(computeStepGoalStreak(entries, '2026-12-19')).toBe(3);

    const summary = computeStepSummary(entries, '2026-12-19');
    expect(summary.todaySteps).toBe(4200);
    expect(summary.bestDaySteps).toBe(12400);
    expect(summary.bestDayDate).toBe('2026-12-18');
    expect(summary.goalHits).toBe(3);
    expect(summary.averageSteps).toBe(Math.round((11200 + 10500 + 12400 + 4200) / 4));
  });

  it('prevents cross-midnight sensor delta leakage into today', () => {
    const yesterdayRes = computeSameDaySensorDelta({
      currentRawSteps: 18400,
      currentBootTimeMs: 1_700_000_000_000,
      prevRawSteps: 8000,
      prevBootTimeMs: 1_700_000_000_000,
      lastSnapshotAt: '2026-12-22T22:15:00',
      todayISO: '2026-12-23',
    });
    expect(yesterdayRes).toEqual({ delta: 0, resetDetected: false });

    const sameDayRes = computeSameDaySensorDelta({
      currentRawSteps: 19250,
      currentBootTimeMs: 1_700_000_000_000,
      prevRawSteps: 18400,
      prevBootTimeMs: 1_700_000_000_000,
      lastSnapshotAt: '2026-12-23T09:15:00',
      todayISO: '2026-12-23',
    });
    expect(sameDayRes).toEqual({ delta: 850, resetDetected: false });
  });

  it('fuses daily Health Connect and hardware totals without 2x double-counting', () => {
    // Walking 10,880 steps all day while app was closed must equal 10,880, never 21,760
    expect(computeDailyFusedSteps(10880, 10880)).toBe(10880);
    // Health Connect has full day when hardware only tracked afternoon
    expect(computeDailyFusedSteps(10880, 2500)).toBe(10880);
    // Hardware slightly ahead of Health Connect sync
    expect(computeDailyFusedSteps(10880, 10920)).toBe(10920);
  });
});
