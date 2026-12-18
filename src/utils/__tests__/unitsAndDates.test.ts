import {
  calculateWorkoutStreak,
  getLocalDateISO,
  getRangeStartDateISO,
  getWeekdayIndexMondayZero,
} from '@/utils/dates';
import { formatWeight, toCanonicalKg, toDisplayWeight } from '@/utils/units';

describe('units', () => {
  it('converts kg to lbs and back accurately', () => {
    const kg = 100;
    const lbs = toDisplayWeight(kg, 'lbs', 1);
    expect(lbs).toBeCloseTo(220.5, 1);
    expect(toCanonicalKg(lbs, 'lbs')).toBeCloseTo(100, 0);
  });

  it('formats weights cleanly', () => {
    expect(formatWeight(60, 'kg')).toBe('60 kg');
    expect(formatWeight(62.5, 'kg')).toBe('62.5 kg');
  });
});

describe('dates', () => {
  it('resolves local calendar date according to timezone', () => {
    // 2026-12-18T20:30:00Z is already Dec 19 in Asia/Kolkata (+05:30)
    const instant = new Date('2026-12-18T20:30:00Z');
    expect(getLocalDateISO(instant, 'UTC')).toBe('2026-12-18');
    expect(getLocalDateISO(instant, 'Asia/Kolkata')).toBe('2026-12-19');
  });

  it('computes workout streaks accurately', () => {
    expect(calculateWorkoutStreak(['2026-12-16', '2026-12-17', '2026-12-18'], '2026-12-18')).toBe(3);
    expect(calculateWorkoutStreak(['2026-12-16', '2026-12-17'], '2026-12-18')).toBe(2);
    expect(calculateWorkoutStreak(['2026-12-15'], '2026-12-18')).toBe(0);
  });

  it('returns correct range start dates', () => {
    expect(getRangeStartDateISO('7d', '2026-12-18')).toBe('2026-12-12');
    expect(getRangeStartDateISO('all', '2026-12-18')).toBeNull();
  });

  it('resolves Monday=0 through Sunday=6 weekday indexes', () => {
    expect(getWeekdayIndexMondayZero('2026-12-14')).toBe(0); // Monday
    expect(getWeekdayIndexMondayZero('2026-12-18')).toBe(4); // Friday
    expect(getWeekdayIndexMondayZero('2026-12-20')).toBe(6); // Sunday
  });
});
