import type {
  PRChange,
  PersonalRecord,
  RecordType,
  SetType,
} from '@/types/models';
import { roundToDecimals } from '@/utils/units';

export const ESTIMATED_1RM_MAX_REPS = 12;

export interface EvaluableSet {
  id: string;
  exerciseId: string;
  weight: number;
  actualReps: number;
  setType: SetType;
  isCompleted: boolean;
  achievedAt: string;
}

/**
 * Epley formula: Weight * (1 + Reps / 30), valid only for suitable rep ranges (1..12).
 * For 1 rep, estimated 1RM equals the lifted weight.
 */
export function calculateEstimated1RM(weight: number, reps: number): number | null {
  if (weight <= 0 || reps < 1 || reps > ESTIMATED_1RM_MAX_REPS) return null;
  if (reps === 1) return roundToDecimals(weight, 2);
  return roundToDecimals(weight * (1 + reps / 30), 2);
}

export function isEligiblePRSet(set: EvaluableSet): boolean {
  return set.isCompleted && set.setType !== 'warmup' && set.actualReps >= 1;
}

export function computeRecordCandidates(set: EvaluableSet): Array<{
  recordType: RecordType;
  value: number;
  weight: number;
  reps: number;
}> {
  if (!isEligiblePRSet(set)) return [];

  const candidates: Array<{
    recordType: RecordType;
    value: number;
    weight: number;
    reps: number;
  }> = [];

  if (set.weight > 0) {
    candidates.push({
      recordType: 'max_weight',
      value: roundToDecimals(set.weight, 3),
      weight: set.weight,
      reps: set.actualReps,
    });
  }

  candidates.push({
    recordType: 'max_reps',
    value: set.actualReps,
    weight: set.weight,
    reps: set.actualReps,
  });

  if (set.weight > 0) {
    candidates.push({
      recordType: 'best_volume',
      value: roundToDecimals(set.weight * set.actualReps, 3),
      weight: set.weight,
      reps: set.actualReps,
    });
  }

  const est1rm = calculateEstimated1RM(set.weight, set.actualReps);
  if (est1rm !== null) {
    candidates.push({
      recordType: 'estimated_1rm',
      value: est1rm,
      weight: set.weight,
      reps: set.actualReps,
    });
  }

  return candidates;
}

/**
 * Compares a newly completed set against existing records for that exercise.
 * Returns any newly broken PR categories.
 */
export function evaluateSetForNewPRs(
  set: EvaluableSet,
  existingRecords: PersonalRecord[]
): PRChange[] {
  const candidates = computeRecordCandidates(set);
  if (candidates.length === 0) return [];

  const byType = new Map<RecordType, PersonalRecord>();
  for (const rec of existingRecords) {
    if (rec.exerciseId === set.exerciseId) {
      byType.set(rec.recordType, rec);
    }
  }

  const changes: PRChange[] = [];
  for (const candidate of candidates) {
    const prev = byType.get(candidate.recordType);
    // Avoid treating the exact same set as a new PR over itself unless value increased
    const prevVal = prev ? prev.value : null;
    const isHigher = prevVal === null ? candidate.value > 0 : candidate.value > prevVal;
    if (isHigher) {
      changes.push({
        recordType: candidate.recordType,
        newValue: candidate.value,
        previousValue: prevVal,
        weight: candidate.weight,
        reps: candidate.reps,
        workoutSetId: set.id,
        exerciseId: set.exerciseId,
        achievedAt: set.achievedAt,
      });
    }
  }

  return changes;
}

/**
 * Recomputes the canonical 4 PR records for an exercise from all valid historical sets.
 * Used when historical sets or sessions are edited or deleted.
 */
export function recomputeExercisePRs(
  userId: string,
  exerciseId: string,
  sets: EvaluableSet[],
  nowISO: string
): Array<Omit<PersonalRecord, 'id' | 'createdAt'>> {
  const bestByType = new Map<
    RecordType,
    {
      value: number;
      weight: number;
      reps: number;
      achievedAt: string;
      workoutSetId: string;
    }
  >();

  // Sort chronologically so ties keep the earliest achievement
  const sortedSets = [...sets].sort((a, b) => a.achievedAt.localeCompare(b.achievedAt));

  for (const set of sortedSets) {
    if (set.exerciseId !== exerciseId) continue;
    for (const candidate of computeRecordCandidates(set)) {
      const current = bestByType.get(candidate.recordType);
      if (!current || candidate.value > current.value) {
        bestByType.set(candidate.recordType, {
          value: candidate.value,
          weight: candidate.weight,
          reps: candidate.reps,
          achievedAt: set.achievedAt,
          workoutSetId: set.id,
        });
      }
    }
  }

  const results: Array<Omit<PersonalRecord, 'id' | 'createdAt'>> = [];
  for (const [recordType, best] of bestByType.entries()) {
    results.push({
      userId,
      exerciseId,
      recordType,
      weight: best.weight,
      reps: best.reps,
      value: best.value,
      achievedAt: best.achievedAt,
      workoutSetId: best.workoutSetId,
      updatedAt: nowISO,
    });
  }
  return results;
}
