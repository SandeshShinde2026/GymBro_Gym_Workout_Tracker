jest.mock('@/services/supabase', () => ({
  getSupabaseClient: () => null,
  isSupabaseConfigured: false,
}));

import {
  aggregateStepCalendarMonths,
  computeHeadToHeadStepStats,
  formatCompactSteps,
} from '@/services/gymBroStepsService';
import type { DailyStepsEntry } from '@/types/models';

function makeDay(userId: string, date: string, steps: number, goal = 10000): DailyStepsEntry {
  return {
    id: `${userId}_${date}`,
    userId,
    date,
    steps,
    goal,
    source: 'healthkit',
    createdAt: `${date}T00:00:00Z`,
    updatedAt: `${date}T12:00:00Z`,
    syncedAt: null,
  };
}

describe('gymBroStepsService helpers', () => {
  it('formats compact steps for calendar cells', () => {
    expect(formatCompactSteps(850)).toBe('850');
    expect(formatCompactSteps(8120)).toBe('8k');
    expect(formatCompactSteps(338400)).toBe('338k');
  });

  it('aggregates calendar months, longest streak, and best month', () => {
    const entries = [
      makeDay('u1', '2026-11-10', 11000),
      makeDay('u1', '2026-11-11', 12000),
      makeDay('u1', '2026-11-12', 10500),
      makeDay('u1', '2026-12-17', 9000),
      makeDay('u1', '2026-12-18', 14000),
      makeDay('u1', '2026-12-19', 10200),
    ];

    const summary = aggregateStepCalendarMonths(entries, 10000, '2026-12-19', 2);
    expect(summary.longestStreak).toBe(3);
    expect(summary.bestMonthLabel).toBe('Nov 26');
    expect(summary.bestMonthSteps).toBe(33500);
    expect(summary.months).toHaveLength(2);
    expect(summary.months[0].monthKey).toBe('2026-12');
    expect(summary.months[1].monthKey).toBe('2026-11');
  });

  it('computes head-to-head step stats including days won and longest win streak', () => {
    const mine = [
      makeDay('me', '2026-12-15', 11000),
      makeDay('me', '2026-12-16', 12000),
      makeDay('me', '2026-12-17', 9000),
      makeDay('me', '2026-12-18', 8700),
      makeDay('me', '2026-12-19', 10230),
    ];
    const bro = [
      makeDay('bro', '2026-12-15', 8000),
      makeDay('bro', '2026-12-16', 7500),
      makeDay('bro', '2026-12-17', 13000),
      makeDay('bro', '2026-12-18', 5400),
      makeDay('bro', '2026-12-19', 4800),
    ];

    const res = computeHeadToHeadStepStats(mine, bro, '2026-12-19');
    expect(res.myToday).toBe(10230);
    expect(res.broToday).toBe(4800);
    expect(res.myYesterday).toBe(8700);
    expect(res.broYesterday).toBe(5400);
    expect(res.myBestDay).toBe(12000);
    expect(res.broBestDay).toBe(13000);
    expect(res.myBestWeek).toBe(50930);
    expect(res.broBestWeek).toBe(38700);
    expect(res.myDaysWon).toBe(4);
    expect(res.broDaysWon).toBe(1);
    expect(res.myLongestWinStreak).toBe(2); // Dec 15-16 AND Dec 18-19
    expect(res.broLongestWinStreak).toBe(1);
  });
});
