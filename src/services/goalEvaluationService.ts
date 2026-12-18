import type { FitnessGoal, GoalStatus } from '@/types/models';

/**
 * Calculates goal completion percentage (0..100), supporting both increasing targets
 * (e.g., 40kg -> 60kg bench) and decreasing targets (e.g., 85kg -> 78kg body weight).
 */
export function calculateGoalProgressPercent(goal: Pick<FitnessGoal, 'startingValue' | 'targetValue' | 'currentValue'>): number {
  const { startingValue, targetValue, currentValue } = goal;
  if (targetValue === startingValue) {
    return currentValue >= targetValue ? 100 : 0;
  }

  const isDecreasing = targetValue < startingValue;
  const totalSpan = Math.abs(targetValue - startingValue);
  const delta = isDecreasing ? startingValue - currentValue : currentValue - startingValue;
  const raw = (delta / totalSpan) * 100;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function isGoalAchieved(goal: Pick<FitnessGoal, 'startingValue' | 'targetValue' | 'currentValue'>): boolean {
  if (goal.targetValue < goal.startingValue) {
    return goal.currentValue <= goal.targetValue;
  }
  return goal.currentValue >= goal.targetValue;
}

export function evaluateGoalState(
  goal: FitnessGoal,
  newCurrentValue: number,
  nowISO: string
): { currentValue: number; status: GoalStatus; achievedAt: string | null; justAchieved: boolean } {
  const updated = { ...goal, currentValue: newCurrentValue };
  const achieved = isGoalAchieved(updated);
  if (achieved && goal.status !== 'achieved') {
    return {
      currentValue: newCurrentValue,
      status: 'achieved',
      achievedAt: nowISO,
      justAchieved: true,
    };
  }
  return {
    currentValue: newCurrentValue,
    status: goal.status === 'paused' ? 'paused' : achieved ? 'achieved' : 'active',
    achievedAt: achieved ? goal.achievedAt ?? nowISO : null,
    justAchieved: false,
  };
}
