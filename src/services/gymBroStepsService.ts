import { getSupabaseClient, isSupabaseConfigured } from '@/services/supabase';
import type { DailyStepsEntry } from '@/types/models';
import { addDaysISO, getLocalDateISO } from '@/utils/dates';

export type StepLeaderboardPeriod = 'today' | 'yesterday' | 'week' | 'month';

export interface GymBroStepLeaderboardRow {
  userId: string;
  displayName: string;
  username: string | null;
  isMe: boolean;
  steps: number;
  goal: number;
  updatedAt: string | null;
}

export interface GymBroStepComparison {
  myToday: number;
  broToday: number;
  myYesterday: number;
  broYesterday: number;
  my7dAvg: number;
  bro7dAvg: number;
  myBestDay: number;
  broBestDay: number;
  myBestWeek: number;
  broBestWeek: number;
  myDaysWon: number;
  broDaysWon: number;
  myLongestWinStreak: number;
  broLongestWinStreak: number;
}

export interface StepCalendarDay {
  date: string;
  dayNumber: number;
  steps: number;
  goalMet: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export interface StepCalendarMonth {
  monthKey: string; // YYYY-MM
  label: string; // e.g., Dec 2026
  shortLabel: string; // e.g., Dec 26
  totalSteps: number;
  leadingEmptyCells: number; // Mon = 0 .. Sun = 6
  days: StepCalendarDay[];
}

export interface StepCalendarSummary {
  months: StepCalendarMonth[];
  longestStreak: number;
  bestMonthLabel: string | null;
  bestMonthSteps: number;
}

export function formatCompactSteps(steps: number): string {
  const clean = Math.max(0, Math.round(steps));
  if (clean >= 1000) {
    return `${Math.round(clean / 1000)}k`;
  }
  return String(clean);
}

export function formatRelativeStepSync(
  updatedAtISO: string | null,
  isYesterday = false
): string {
  if (isYesterday) return 'day over';
  if (!updatedAtISO) return '';
  const diffMs = Date.now() - new Date(updatedAtISO).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return 'now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function formatMonthLabel(year: number, monthIndex0: number, shortYear = false): string {
  const dt = new Date(Date.UTC(year, monthIndex0, 1));
  const monthName = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'short',
  }).format(dt);
  return shortYear ? `${monthName} ${String(year).slice(2)}` : `${monthName} ${year}`;
}

export function aggregateStepCalendarMonths(
  entries: DailyStepsEntry[],
  dailyGoal: number,
  todayISO = getLocalDateISO(),
  monthsToShow = 4
): StepCalendarSummary {
  const byDate = new Map<string, DailyStepsEntry>();
  for (const e of entries) {
    byDate.set(e.date, e);
  }

  // Longest streak overall from all entries
  const sortedDates = Array.from(byDate.keys()).sort();
  let longestStreak = 0;
  let curStreak = 0;
  let prevDate: string | null = null;
  for (const d of sortedDates) {
    const entry = byDate.get(d)!;
    const target = entry.goal > 0 ? entry.goal : dailyGoal;
    if (entry.steps >= target) {
      if (prevDate && addDaysISO(prevDate, 1) === d) {
        curStreak += 1;
      } else {
        curStreak = 1;
      }
      if (curStreak > longestStreak) longestStreak = curStreak;
      prevDate = d;
    } else {
      curStreak = 0;
      prevDate = null;
    }
  }

  // Best month across all entries
  const monthTotals = new Map<string, number>();
  for (const e of entries) {
    const key = e.date.slice(0, 7);
    monthTotals.set(key, (monthTotals.get(key) ?? 0) + e.steps);
  }
  let bestMonthLabel: string | null = null;
  let bestMonthSteps = 0;
  for (const [key, total] of monthTotals.entries()) {
    if (total > bestMonthSteps) {
      bestMonthSteps = total;
      const [y, m] = key.split('-').map(Number);
      bestMonthLabel = formatMonthLabel(y, m - 1, true);
    }
  }

  const [curY, curM] = todayISO.split('-').map(Number);
  const months: StepCalendarMonth[] = [];

  for (let i = 0; i < monthsToShow; i++) {
    const d = new Date(Date.UTC(curY, curM - 1 - i, 1));
    const y = d.getUTCFullYear();
    const m0 = d.getUTCMonth();
    const monthKey = `${y}-${String(m0 + 1).padStart(2, '0')}`;
    const daysInMonth = new Date(Date.UTC(y, m0 + 1, 0)).getUTCDate();
    // Convert JS getUTCDay() (0=Sun..6=Sat) to Mon=0..Sun=6
    const firstWeekday = (d.getUTCDay() + 6) % 7;

    const days: StepCalendarDay[] = [];
    let totalSteps = 0;
    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const dateStr = `${monthKey}-${String(dayNum).padStart(2, '0')}`;
      const entry = byDate.get(dateStr);
      const steps = entry?.steps ?? 0;
      totalSteps += steps;
      const goal = entry?.goal && entry.goal > 0 ? entry.goal : dailyGoal;
      days.push({
        date: dateStr,
        dayNumber: dayNum,
        steps,
        goalMet: steps >= goal && steps > 0,
        isToday: dateStr === todayISO,
        isFuture: dateStr > todayISO,
      });
    }

    months.push({
      monthKey,
      label: formatMonthLabel(y, m0, false),
      shortLabel: formatMonthLabel(y, m0, true),
      totalSteps,
      leadingEmptyCells: firstWeekday,
      days,
    });
  }

  return {
    months,
    longestStreak,
    bestMonthLabel,
    bestMonthSteps,
  };
}

function getMondayKey(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const offset = (dt.getUTCDay() + 6) % 7;
  return addDaysISO(isoDate, -offset);
}

export function computeHeadToHeadStepStats(
  myEntries: DailyStepsEntry[],
  broEntries: DailyStepsEntry[],
  todayISO = getLocalDateISO()
): GymBroStepComparison {
  const myMap = new Map<string, number>();
  const broMap = new Map<string, number>();
  for (const e of myEntries) myMap.set(e.date, e.steps);
  for (const e of broEntries) broMap.set(e.date, e.steps);

  const yesterdayISO = addDaysISO(todayISO, -1);
  const myToday = myMap.get(todayISO) ?? 0;
  const broToday = broMap.get(todayISO) ?? 0;
  const myYesterday = myMap.get(yesterdayISO) ?? 0;
  const broYesterday = broMap.get(yesterdayISO) ?? 0;

  let my7dSum = 0;
  let bro7dSum = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDaysISO(todayISO, -i);
    my7dSum += myMap.get(d) ?? 0;
    bro7dSum += broMap.get(d) ?? 0;
  }

  let myBestDay = 0;
  let broBestDay = 0;
  const myWeeks = new Map<string, number>();
  const broWeeks = new Map<string, number>();

  for (const [d, s] of myMap.entries()) {
    if (s > myBestDay) myBestDay = s;
    const wk = getMondayKey(d);
    myWeeks.set(wk, (myWeeks.get(wk) ?? 0) + s);
  }
  for (const [d, s] of broMap.entries()) {
    if (s > broBestDay) broBestDay = s;
    const wk = getMondayKey(d);
    broWeeks.set(wk, (broWeeks.get(wk) ?? 0) + s);
  }

  const myBestWeek = myWeeks.size > 0 ? Math.max(...myWeeks.values()) : 0;
  const broBestWeek = broWeeks.size > 0 ? Math.max(...broWeeks.values()) : 0;

  const allDates = Array.from(new Set([...myMap.keys(), ...broMap.keys()]))
    .filter((d) => d <= todayISO && ((myMap.get(d) ?? 0) > 0 || (broMap.get(d) ?? 0) > 0))
    .sort();

  let myDaysWon = 0;
  let broDaysWon = 0;
  let myLongestWinStreak = 0;
  let broLongestWinStreak = 0;
  let curMy = 0;
  let curBro = 0;
  let prevDate: string | null = null;

  for (const d of allDates) {
    const ms = myMap.get(d) ?? 0;
    const bs = broMap.get(d) ?? 0;
    const isConsecutive = Boolean(prevDate && addDaysISO(prevDate, 1) === d);

    if (ms > bs) {
      myDaysWon += 1;
      curMy = isConsecutive ? curMy + 1 : 1;
      curBro = 0;
      if (curMy > myLongestWinStreak) myLongestWinStreak = curMy;
    } else if (bs > ms) {
      broDaysWon += 1;
      curBro = isConsecutive ? curBro + 1 : 1;
      curMy = 0;
      if (curBro > broLongestWinStreak) broLongestWinStreak = curBro;
    } else {
      curMy = 0;
      curBro = 0;
    }
    prevDate = d;
  }

  return {
    myToday,
    broToday,
    myYesterday,
    broYesterday,
    my7dAvg: Math.round((my7dSum / 7) * 10) / 10,
    bro7dAvg: Math.round((bro7dSum / 7) * 10) / 10,
    myBestDay,
    broBestDay,
    myBestWeek,
    broBestWeek,
    myDaysWon,
    broDaysWon,
    myLongestWinStreak,
    broLongestWinStreak,
  };
}

export const gymBroStepsService = {
  async getStepsLeaderboard(
    period: StepLeaderboardPeriod,
    todayISO = getLocalDateISO()
  ): Promise<GymBroStepLeaderboardRow[]> {
    const client = getSupabaseClient();
    if (!isSupabaseConfigured || !client) return [];
    const { data, error } = await client.rpc('get_gymbro_steps_leaderboard', {
      p_period: period,
      p_today: todayISO,
    });
    if (error) throw new Error(error.message);
    return ((data as Record<string, unknown>[]) ?? []).map((r) => ({
      userId: r.user_id as string,
      displayName: (r.display_name as string) ?? 'GymBro',
      username: (r.username as string | null) ?? null,
      isMe: Boolean(r.is_me),
      steps: Number(r.steps ?? 0),
      goal: Number(r.goal ?? 10000),
      updatedAt: (r.updated_at as string | null) ?? null,
    }));
  },

  async getStepComparison(
    broId: string,
    todayISO = getLocalDateISO()
  ): Promise<GymBroStepComparison | null> {
    const client = getSupabaseClient();
    if (!isSupabaseConfigured || !client) return null;
    const { data, error } = await client.rpc('get_gymbro_step_comparison', {
      p_bro_id: broId,
      p_today: todayISO,
    });
    if (error) throw new Error(error.message);
    const row = Array.isArray(data)
      ? (data[0] as Record<string, unknown> | undefined)
      : (data as Record<string, unknown> | null);
    if (!row) return null;

    return {
      myToday: Number(row.my_today ?? 0),
      broToday: Number(row.bro_today ?? 0),
      myYesterday: Number(row.my_yesterday ?? 0),
      broYesterday: Number(row.bro_yesterday ?? 0),
      my7dAvg: Number(row.my_7d_avg ?? 0),
      bro7dAvg: Number(row.bro_7d_avg ?? 0),
      myBestDay: Number(row.my_best_day ?? 0),
      broBestDay: Number(row.bro_best_day ?? 0),
      myBestWeek: Number(row.my_best_week ?? 0),
      broBestWeek: Number(row.bro_best_week ?? 0),
      myDaysWon: Number(row.my_days_won ?? 0),
      broDaysWon: Number(row.bro_days_won ?? 0),
      myLongestWinStreak: Number(row.my_longest_win_streak ?? 0),
      broLongestWinStreak: Number(row.bro_longest_win_streak ?? 0),
    };
  },
};
