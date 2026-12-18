import type {
  SetType,
  WorkoutExerciseWithDetails,
  WorkoutSessionWithDetails,
  WorkoutSet,
} from '@/types/models';

export function isEligibleVolumeSet(
  isCompleted: boolean,
  setType: SetType,
  sessionStatus?: WorkoutSessionWithDetails['status']
): boolean {
  if (!isCompleted) return false;
  if (setType === 'warmup') return false;
  if (sessionStatus === 'abandoned') return false;
  return true;
}

export function calculateSetVolume(
  weight: number,
  actualReps: number,
  setType: SetType,
  isCompleted: boolean,
  sessionStatus?: WorkoutSessionWithDetails['status']
): number {
  if (!isEligibleVolumeSet(isCompleted, setType, sessionStatus)) return 0;
  if (weight <= 0 || actualReps <= 0) return 0;
  return weight * actualReps;
}

export function calculateExerciseVolume(
  sets: WorkoutSet[],
  sessionStatus?: WorkoutSessionWithDetails['status']
): number {
  return sets.reduce(
    (sum, s) =>
      sum +
      (s.deletedAt
        ? 0
        : calculateSetVolume(s.weight, s.actualReps, s.setType, s.isCompleted, sessionStatus)),
    0
  );
}

export function calculateSessionVolume(session: WorkoutSessionWithDetails): number {
  if (session.status === 'abandoned' || session.deletedAt) return 0;
  return session.exercises.reduce(
    (sum, ex) => sum + (ex.deletedAt ? 0 : calculateExerciseVolume(ex.sets, session.status)),
    0
  );
}

export function countCompletedSets(session: WorkoutSessionWithDetails): number {
  if (session.status === 'abandoned' || session.deletedAt) return 0;
  return session.exercises.reduce(
    (sum, ex) =>
      sum +
      (ex.deletedAt
        ? 0
        : ex.sets.filter((s) => !s.deletedAt && s.isCompleted && s.setType !== 'warmup').length),
    0
  );
}
