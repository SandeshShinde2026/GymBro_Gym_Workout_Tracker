import {
  calculateGoalProgressPercent,
  evaluateGoalState,
  isGoalAchieved,
} from '@/services/goalEvaluationService';
import type { FitnessGoal } from '@/types/models';

describe('goalEvaluationService', () => {
  it('calculates progress for increasing and decreasing targets', () => {
    expect(
      calculateGoalProgressPercent({
        startingValue: 40,
        targetValue: 60,
        currentValue: 50,
      })
    ).toBe(50);

    expect(
      calculateGoalProgressPercent({
        startingValue: 85,
        targetValue: 75,
        currentValue: 80,
      })
    ).toBe(50);

    expect(
      calculateGoalProgressPercent({
        startingValue: 0,
        targetValue: 12,
        currentValue: 15,
      })
    ).toBe(100);
  });

  it('marks goal achieved when target is crossed', () => {
    const baseGoal: FitnessGoal = {
      id: 'g1',
      userId: 'u1',
      title: 'Reach 60kg Bench',
      goalType: 'exercise_weight',
      exerciseId: 'ex1',
      muscleGroup: null,
      startingValue: 40,
      targetValue: 60,
      currentValue: 55,
      targetDate: null,
      status: 'active',
      achievedAt: null,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
      deletedAt: null,
    };

    expect(isGoalAchieved(baseGoal)).toBe(false);
    const res = evaluateGoalState(baseGoal, 62.5, '2026-12-18T12:00:00Z');
    expect(res.status).toBe('achieved');
    expect(res.justAchieved).toBe(true);
    expect(res.achievedAt).toBe('2026-12-18T12:00:00Z');
  });
});
