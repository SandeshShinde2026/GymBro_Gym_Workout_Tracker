import {
  computeCompositeScore,
  computeSquadMaxes,
  getRelativeStrengthRatio,
  isValidUsername,
  normalizeUsername,
  rankLeaderboard,
  summarizeBattleTally,
} from '@/services/comparisonMetrics';
import type { ExerciseBattleRow, SquadMemberRawStats } from '@/types/models';

const sampleSquad: SquadMemberRawStats[] = [
  {
    userId: 'u1',
    displayName: 'Sandesh',
    username: 'sandesh',
    isSelf: true,
    workoutsCount: 18,
    totalVolumeKg: 42000,
    totalSets: 240,
    currentStreak: 5,
    prCount: 6,
    big3TotalKg: 360,
    latestBodyweightKg: 75,
    avgProgressionPct: 12.5,
  },
  {
    userId: 'u2',
    displayName: 'Sheldon',
    username: 'sheldon',
    isSelf: false,
    workoutsCount: 22,
    totalVolumeKg: 39000,
    totalSets: 260,
    currentStreak: 8,
    prCount: 9,
    big3TotalKg: 320,
    latestBodyweightKg: 80,
    avgProgressionPct: 18.0,
  },
];

describe('comparisonMetrics', () => {
  it('normalizes and validates @usernames properly', () => {
    expect(normalizeUsername(' @Sandesh_2026! ')).toBe('sandesh_2026');
    expect(isValidUsername('sandesh_2026')).toBe(true);
    expect(isValidUsername('ab')).toBe(false);
    expect(isValidUsername('bad-handle')).toBe(false);
  });

  it('computes relative strength ratio safely', () => {
    expect(getRelativeStrengthRatio(360, 75)).toBe(4.8);
    expect(getRelativeStrengthRatio(360, null)).toBeNull();
    expect(getRelativeStrengthRatio(0, 75)).toBeNull();
  });

  it('ranks squad leaderboard across different metrics', () => {
    const byStrength = rankLeaderboard(sampleSquad, 'strength');
    expect(byStrength[0].userId).toBe('u1');
    expect(byStrength[0].rank).toBe(1);
    expect(byStrength[0].percentOfLeader).toBe(100);
    expect(byStrength[1].userId).toBe('u2');
    expect(byStrength[1].rank).toBe(2);

    const byConsistency = rankLeaderboard(sampleSquad, 'consistency');
    expect(byConsistency[0].userId).toBe('u2');

    const byProgression = rankLeaderboard(sampleSquad, 'progression');
    expect(byProgression[0].userId).toBe('u2');

    const maxes = computeSquadMaxes(sampleSquad);
    const u1Score = computeCompositeScore(sampleSquad[0], maxes);
    const u2Score = computeCompositeScore(sampleSquad[1], maxes);
    expect(u1Score).toBeGreaterThan(0);
    expect(u2Score).toBeGreaterThan(0);
    expect(u1Score).toBeLessThanOrEqual(1000);
    expect(u2Score).toBeLessThanOrEqual(1000);
  });

  it('summarizes shared exercise battle wins, losses, and ties', () => {
    const battles: ExerciseBattleRow[] = [
      {
        exerciseId: 'ex1',
        exerciseName: 'Bench Press',
        category: 'Chest',
        equipment: 'Barbell',
        isCommon: true,
        myMaxWeightKg: 90,
        myBestE1rmKg: 105,
        myMaxReps: 10,
        myTotalVolumeKg: 4000,
        mySetsCount: 12,
        broMaxWeightKg: 85,
        broBestE1rmKg: 98,
        broMaxReps: 8,
        broTotalVolumeKg: 3500,
        broSetsCount: 10,
      },
      {
        exerciseId: 'ex2',
        exerciseName: 'Squats',
        category: 'Legs',
        equipment: 'Barbell',
        isCommon: true,
        myMaxWeightKg: 110,
        myBestE1rmKg: 128,
        myMaxReps: 8,
        myTotalVolumeKg: 5000,
        mySetsCount: 10,
        broMaxWeightKg: 125,
        broBestE1rmKg: 145,
        broMaxReps: 6,
        broTotalVolumeKg: 6000,
        broSetsCount: 12,
      },
      {
        exerciseId: 'ex3',
        exerciseName: 'Pull-Up',
        category: 'Back',
        equipment: 'Bodyweight',
        isCommon: true,
        myMaxWeightKg: 0,
        myBestE1rmKg: 0,
        myMaxReps: 12,
        myTotalVolumeKg: 0,
        mySetsCount: 8,
        broMaxWeightKg: 0,
        broBestE1rmKg: 0,
        broMaxReps: 12,
        broTotalVolumeKg: 0,
        broSetsCount: 8,
      },
      {
        exerciseId: 'ex4',
        exerciseName: 'Bicep Curl',
        category: 'Arms',
        equipment: 'Dumbbell',
        isCommon: false,
        myMaxWeightKg: 20,
        myBestE1rmKg: 25,
        myMaxReps: 12,
        myTotalVolumeKg: 1200,
        mySetsCount: 6,
        broMaxWeightKg: 0,
        broBestE1rmKg: 0,
        broMaxReps: 0,
        broTotalVolumeKg: 0,
        broSetsCount: 0,
      },
    ];

    expect(summarizeBattleTally(battles)).toEqual({
      commonCount: 3,
      myWins: 1,
      broWins: 1,
      ties: 1,
    });
  });
});
