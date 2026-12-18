import type {
  ExerciseBattleRow,
  LeaderboardMetric,
  RankedLeaderboardEntry,
  SquadMemberRawStats,
} from '@/types/models';

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
}

export function isValidUsername(cleanUsername: string): boolean {
  return /^[a-z0-9_]{3,24}$/.test(cleanUsername);
}

export function getRelativeStrengthRatio(
  big3TotalKg: number,
  bodyweightKg: number | null
): number | null {
  if (big3TotalKg <= 0 || !bodyweightKg || bodyweightKg <= 0) return null;
  return Math.round((big3TotalKg / bodyweightKg) * 100) / 100;
}

export interface SquadMaxes {
  maxBig3: number;
  maxVolume: number;
  maxWorkouts: number;
  maxStreak: number;
  maxPrs: number;
  maxProgression: number;
}

export function computeSquadMaxes(entries: SquadMemberRawStats[]): SquadMaxes {
  return entries.reduce<SquadMaxes>(
    (acc, e) => ({
      maxBig3: Math.max(acc.maxBig3, e.big3TotalKg),
      maxVolume: Math.max(acc.maxVolume, e.totalVolumeKg),
      maxWorkouts: Math.max(acc.maxWorkouts, e.workoutsCount),
      maxStreak: Math.max(acc.maxStreak, e.currentStreak),
      maxPrs: Math.max(acc.maxPrs, e.prCount),
      maxProgression: Math.max(acc.maxProgression, Math.max(0, e.avgProgressionPct)),
    }),
    {
      maxBig3: 0,
      maxVolume: 0,
      maxWorkouts: 0,
      maxStreak: 0,
      maxPrs: 0,
      maxProgression: 0,
    }
  );
}

/**
 * Computes a normalized 0–1000 GymBro Score across four pillars:
 * - Strength (Big-3 e1RM total): 350 pts
 * - Workload (Total Volume): 250 pts
 * - Consistency (Workouts 175 + Streak 75): 250 pts
 * - Progression & PRs (Progression% 90 + Recent PRs 60): 150 pts
 */
export function computeCompositeScore(
  entry: SquadMemberRawStats,
  maxes: SquadMaxes
): number {
  const strengthPts =
    maxes.maxBig3 > 0 ? (Math.max(0, entry.big3TotalKg) / maxes.maxBig3) * 350 : 0;
  const volumePts =
    maxes.maxVolume > 0 ? (Math.max(0, entry.totalVolumeKg) / maxes.maxVolume) * 250 : 0;
  const workoutPts =
    maxes.maxWorkouts > 0 ? (Math.max(0, entry.workoutsCount) / maxes.maxWorkouts) * 175 : 0;
  const streakPts =
    maxes.maxStreak > 0 ? (Math.max(0, entry.currentStreak) / maxes.maxStreak) * 75 : 0;
  const progPts =
    maxes.maxProgression > 0
      ? (Math.max(0, entry.avgProgressionPct) / maxes.maxProgression) * 90
      : 0;
  const prPts = maxes.maxPrs > 0 ? (Math.max(0, entry.prCount) / maxes.maxPrs) * 60 : 0;

  return Math.round(strengthPts + volumePts + workoutPts + streakPts + progPts + prPts);
}

export function extractMetricValue(
  entry: SquadMemberRawStats,
  compositeScore: number,
  metric: LeaderboardMetric
): number {
  switch (metric) {
    case 'overall':
      return compositeScore;
    case 'strength':
      return Math.round(entry.big3TotalKg * 10) / 10;
    case 'volume':
      return Math.round(entry.totalVolumeKg * 10) / 10;
    case 'consistency':
      return entry.workoutsCount;
    case 'progression':
      return Math.round(entry.avgProgressionPct * 10) / 10;
  }
}

export function rankLeaderboard(
  entries: SquadMemberRawStats[],
  metric: LeaderboardMetric
): RankedLeaderboardEntry[] {
  if (entries.length === 0) return [];
  const maxes = computeSquadMaxes(entries);

  const enriched = entries.map((entry) => {
    const compositeScore = computeCompositeScore(entry, maxes);
    const relativeStrengthRatio = getRelativeStrengthRatio(
      entry.big3TotalKg,
      entry.latestBodyweightKg
    );
    const metricValue = extractMetricValue(entry, compositeScore, metric);
    return {
      ...entry,
      compositeScore,
      relativeStrengthRatio,
      metricValue,
    };
  });

  enriched.sort((a, b) => {
    if (b.metricValue !== a.metricValue) return b.metricValue - a.metricValue;
    if (b.compositeScore !== a.compositeScore) return b.compositeScore - a.compositeScore;
    if (b.workoutsCount !== a.workoutsCount) return b.workoutsCount - a.workoutsCount;
    if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
    return a.displayName.localeCompare(b.displayName);
  });

  const leaderVal = Math.max(0, enriched[0]?.metricValue ?? 0);

  return enriched.map((item, idx) => ({
    ...item,
    rank: idx + 1,
    percentOfLeader:
      leaderVal > 0 ? Math.max(0, Math.min(100, Math.round((Math.max(0, item.metricValue) / leaderVal) * 100))) : 0,
  }));
}

export interface BattleTallySummary {
  commonCount: number;
  myWins: number;
  broWins: number;
  ties: number;
}

export function summarizeBattleTally(battles: ExerciseBattleRow[]): BattleTallySummary {
  let commonCount = 0;
  let myWins = 0;
  let broWins = 0;
  let ties = 0;

  for (const row of battles) {
    if (!row.isCommon) continue;
    commonCount += 1;
    const myScore = row.myMaxWeightKg > 0 ? row.myMaxWeightKg : row.myMaxReps;
    const broScore = row.broMaxWeightKg > 0 ? row.broMaxWeightKg : row.broMaxReps;
    if (Math.abs(myScore - broScore) < 0.05) {
      ties += 1;
    } else if (myScore > broScore) {
      myWins += 1;
    } else {
      broWins += 1;
    }
  }

  return { commonCount, myWins, broWins, ties };
}
