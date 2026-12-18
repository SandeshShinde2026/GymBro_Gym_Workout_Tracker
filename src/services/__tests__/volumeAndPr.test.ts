import {
  calculateExerciseVolume,
  calculateSessionVolume,
  calculateSetVolume,
} from '@/services/volumeService';
import {
  calculateEstimated1RM,
  evaluateSetForNewPRs,
  recomputeExercisePRs,
  type EvaluableSet,
} from '@/services/prService';
import type { PersonalRecord, WorkoutSessionWithDetails } from '@/types/models';

describe('volumeService', () => {
  it('excludes warmup and incomplete sets from set volume', () => {
    expect(calculateSetVolume(100, 5, 'normal', true)).toBe(500);
    expect(calculateSetVolume(100, 5, 'warmup', true)).toBe(0);
    expect(calculateSetVolume(100, 5, 'normal', false)).toBe(0);
    expect(calculateSetVolume(80, 8, 'dropset', true)).toBe(640);
    expect(calculateSetVolume(80, 6, 'failure', true)).toBe(480);
  });

  it('excludes abandoned sessions from session volume', () => {
    const baseSession: WorkoutSessionWithDetails = {
      id: 's1',
      userId: 'u1',
      workoutName: 'Push',
      workoutDate: '2026-12-18',
      startedAt: '2026-12-18T10:00:00Z',
      completedAt: null,
      pausedAt: null,
      accumulatedPauseSeconds: 0,
      status: 'completed',
      notes: '',
      createdAt: '2026-12-18T10:00:00Z',
      updatedAt: '2026-12-18T10:00:00Z',
      deletedAt: null,
      exercises: [
        {
          id: 'we1',
          workoutSessionId: 's1',
          exerciseId: 'ex1',
          exerciseOrder: 0,
          notes: '',
          createdAt: '2026-12-18T10:00:00Z',
          updatedAt: '2026-12-18T10:00:00Z',
          deletedAt: null,
          exercise: {
            id: 'ex1',
            userId: null,
            name: 'Bench Press',
            primaryMuscleGroup: 'Chest',
            secondaryMuscleGroups: [],
            equipment: 'Barbell',
            category: 'Chest',
            instructions: '',
            mediaUrl: null,
            isCustom: false,
            createdAt: '',
            updatedAt: '',
            deletedAt: null,
          },
          sets: [
            {
              id: 'set1',
              workoutExerciseId: 'we1',
              setNumber: 1,
              weight: 40,
              targetReps: 10,
              actualReps: 10,
              setType: 'warmup',
              isCompleted: true,
              notes: '',
              createdAt: '',
              updatedAt: '',
              deletedAt: null,
            },
            {
              id: 'set2',
              workoutExerciseId: 'we1',
              setNumber: 2,
              weight: 80,
              targetReps: 5,
              actualReps: 5,
              setType: 'normal',
              isCompleted: true,
              notes: '',
              createdAt: '',
              updatedAt: '',
              deletedAt: null,
            },
          ],
        },
      ],
    };

    expect(calculateExerciseVolume(baseSession.exercises[0].sets)).toBe(400);
    expect(calculateSessionVolume(baseSession)).toBe(400);
    expect(calculateSessionVolume({ ...baseSession, status: 'abandoned' })).toBe(0);
  });
});

describe('prService', () => {
  it('calculates Epley estimated 1RM accurately and restricts high-rep outliers', () => {
    expect(calculateEstimated1RM(60, 5)).toBe(70);
    expect(calculateEstimated1RM(100, 1)).toBe(100);
    expect(calculateEstimated1RM(50, 15)).toBeNull();
    expect(calculateEstimated1RM(0, 5)).toBeNull();
  });

  it('detects beaten PR categories against prior records', () => {
    const existing: PersonalRecord[] = [
      {
        id: 'pr1',
        userId: 'u1',
        exerciseId: 'ex1',
        recordType: 'max_weight',
        weight: 60,
        reps: 5,
        value: 60,
        achievedAt: '2026-12-01T10:00:00Z',
        workoutSetId: 'old-set',
        createdAt: '2026-12-01T10:00:00Z',
        updatedAt: '2026-12-01T10:00:00Z',
      },
      {
        id: 'pr2',
        userId: 'u1',
        exerciseId: 'ex1',
        recordType: 'max_reps',
        weight: 50,
        reps: 10,
        value: 10,
        achievedAt: '2026-12-01T10:00:00Z',
        workoutSetId: 'old-set-2',
        createdAt: '2026-12-01T10:00:00Z',
        updatedAt: '2026-12-01T10:00:00Z',
      },
    ];

    const newSet: EvaluableSet = {
      id: 'set-new',
      exerciseId: 'ex1',
      weight: 65,
      actualReps: 8,
      setType: 'normal',
      isCompleted: true,
      achievedAt: '2026-12-18T10:00:00Z',
    };

    const changes = evaluateSetForNewPRs(newSet, existing);
    const types = changes.map((c) => c.recordType);
    expect(types).toContain('max_weight');
    expect(types).toContain('best_volume');
    expect(types).toContain('estimated_1rm');
    expect(types).not.toContain('max_reps');
  });

  it('recomputes PRs cleanly when historical record-holding set is removed', () => {
    const sets: EvaluableSet[] = [
      {
        id: 's1',
        exerciseId: 'ex1',
        weight: 70,
        actualReps: 5,
        setType: 'normal',
        isCompleted: true,
        achievedAt: '2026-12-10T10:00:00Z',
      },
      {
        id: 's2',
        exerciseId: 'ex1',
        weight: 80,
        actualReps: 5,
        setType: 'normal',
        isCompleted: true,
        achievedAt: '2026-12-15T10:00:00Z',
      },
    ];

    // After deleting s2, only s1 remains
    const recomputed = recomputeExercisePRs('u1', 'ex1', [sets[0]], '2026-12-18T10:00:00Z');
    const maxWeight = recomputed.find((r) => r.recordType === 'max_weight');
    expect(maxWeight?.value).toBe(70);
    expect(maxWeight?.workoutSetId).toBe('s1');
  });
});
