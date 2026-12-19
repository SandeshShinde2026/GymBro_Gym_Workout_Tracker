import type { AnalyticsRange } from '@/types/models';

/**
 * Returns the device's IANA timezone, falling back to UTC.
 */
export function getDeviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/**
 * Formats an instant into an ISO calendar date (YYYY-MM-DD) using the user's configured timezone.
 */
export function getLocalDateISO(date: Date = new Date(), timeZone = 'UTC'): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(date);
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fallback below if timezone identifier is invalid
  }
  return date.toISOString().slice(0, 10);
}

export function nowUTCISO(): string {
  return new Date().toISOString();
}

export function addDaysISO(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function getTodayDeviceDateISO(date: Date = new Date()): string {
  return getLocalDateISO(date, getDeviceTimezone());
}

export function addDaysToISODate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function getWeekStartISO(anchorISODate: string): string {
  const [y, m, d] = anchorISODate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayOfWeek = dt.getUTCDay(); // 0=Sun..6=Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  return addDaysToISODate(anchorISODate, diffToMonday);
}

/**
 * Returns 0 = Monday ... 6 = Sunday for an ISO calendar date (YYYY-MM-DD).
 */
export function getWeekdayIndexMondayZero(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const utcDay = dt.getUTCDay(); // 0=Sun..6=Sat
  return utcDay === 0 ? 6 : utcDay - 1;
}

export const WEEKDAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export function getWeekDatesISO(anchorISODate: string): string[] {
  const monday = getWeekStartISO(anchorISODate);
  return Array.from({ length: 7 }, (_, i) => addDaysToISODate(monday, i));
}

export function getMonthBoundsISO(year: number, monthIndexZeroBased: number): {
  start: string;
  end: string;
  daysInMonth: number;
  firstDayOfWeek: number;
} {
  const first = new Date(Date.UTC(year, monthIndexZeroBased, 1));
  const last = new Date(Date.UTC(year, monthIndexZeroBased + 1, 0));
  return {
    start: first.toISOString().slice(0, 10),
    end: last.toISOString().slice(0, 10),
    daysInMonth: last.getUTCDate(),
    firstDayOfWeek: first.getUTCDay(), // 0=Sun..6=Sat
  };
}

export function getRangeStartDateISO(
  range: AnalyticsRange,
  todayISO: string
): string | null {
  switch (range) {
    case '7d':
      return addDaysToISODate(todayISO, -6);
    case '30d':
      return addDaysToISODate(todayISO, -29);
    case '3m':
      return addDaysToISODate(todayISO, -90);
    case '6m':
      return addDaysToISODate(todayISO, -180);
    case '1y':
      return addDaysToISODate(todayISO, -365);
    case 'all':
      return null;
  }
}

export function formatReadableDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(dt);
}

export function formatShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
  }).format(dt);
}

export function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatDurationCompact(totalSeconds: number): string {
  const mins = Math.round(Math.max(0, totalSeconds) / 60);
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
}

/**
 * Computes current consecutive-day or weekly streak of completed workouts.
 * Counts consecutive days ending today (or yesterday if no workout logged yet today).
 */
export function calculateWorkoutStreak(completedDatesISO: string[], todayISO: string): number {
  if (completedDatesISO.length === 0) return 0;
  const uniqueDates = new Set(completedDatesISO);
  let cursor = uniqueDates.has(todayISO) ? todayISO : addDaysToISODate(todayISO, -1);
  if (!uniqueDates.has(cursor)) return 0;

  let streak = 0;
  while (uniqueDates.has(cursor)) {
    streak += 1;
    cursor = addDaysToISODate(cursor, -1);
  }
  return streak;
}
