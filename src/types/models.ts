export type WeightUnit = 'kg' | 'lbs';
export type ThemePreference = 'system' | 'light' | 'dark';

export type WorkoutStatus = 'in_progress' | 'completed' | 'abandoned';
export type SetType = 'normal' | 'warmup' | 'dropset' | 'failure';
export type RecordType = 'max_weight' | 'max_reps' | 'best_volume' | 'estimated_1rm';

export type GoalType =
  | 'exercise_weight'
  | 'exercise_reps'
  | 'monthly_workouts'
  | 'body_weight'
  | 'muscle_frequency';

export type GoalStatus = 'active' | 'achieved' | 'paused';

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Arms'
  | 'Legs'
  | 'Quads'
  | 'Hamstrings'
  | 'Glutes'
  | 'Calves'
  | 'Core'
  | 'Full Body';

export type EquipmentType =
  | 'Barbell'
  | 'Dumbbell'
  | 'Cable'
  | 'Machine'
  | 'Bodyweight'
  | 'Kettlebell'
  | 'Resistance Band'
  | 'Other';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  username: string | null;
  shareStatsWithBros: boolean;
  preferredUnit: WeightUnit;
  heightCm: number | null;
  timezone: string;
  createdAt: string;
  updatedAt: string;
}

export interface Exercise {
  id: string;
  userId: string | null;
  name: string;
  primaryMuscleGroup: string;
  secondaryMuscleGroups: string[];
  equipment: string;
  category: string;
  instructions: string;
  mediaUrl: string | null;
  isCustom: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface WorkoutSession {
  id: string;
  userId: string;
  workoutName: string;
  workoutDate: string; // YYYY-MM-DD in user's selected timezone
  startedAt: string; // UTC ISO
  completedAt: string | null; // UTC ISO
  pausedAt: string | null; // UTC ISO
  accumulatedPauseSeconds: number;
  status: WorkoutStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface WorkoutExercise {
  id: string;
  workoutSessionId: string;
  exerciseId: string;
  exerciseOrder: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface WorkoutSet {
  id: string;
  workoutExerciseId: string;
  setNumber: number;
  weight: number; // canonical kg
  targetReps: number | null;
  actualReps: number;
  setType: SetType;
  isCompleted: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface WorkoutExerciseWithDetails extends WorkoutExercise {
  exercise: Exercise;
  sets: WorkoutSet[];
}

export interface WorkoutSessionWithDetails extends WorkoutSession {
  exercises: WorkoutExerciseWithDetails[];
}

export interface PersonalRecord {
  id: string;
  userId: string;
  exerciseId: string;
  recordType: RecordType;
  weight: number; // canonical kg
  reps: number;
  value: number;
  achievedAt: string;
  workoutSetId: string;
  createdAt: string;
  updatedAt: string;
}

export interface PersonalRecordWithExercise extends PersonalRecord {
  exerciseName: string;
  exerciseCategory: string;
}

export interface WorkoutTemplate {
  id: string;
  userId: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface TemplateExercise {
  id: string;
  templateId: string;
  exerciseId: string;
  exerciseOrder: number;
  targetSets: number;
  targetReps: number | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface TemplateExerciseWithDetails extends TemplateExercise {
  exercise: Exercise;
}

export interface WorkoutTemplateWithExercises extends WorkoutTemplate {
  exercises: TemplateExerciseWithDetails[];
}

export interface FitnessGoal {
  id: string;
  userId: string;
  title: string;
  goalType: GoalType;
  exerciseId: string | null;
  muscleGroup: string | null;
  startingValue: number;
  targetValue: number;
  currentValue: number;
  targetDate: string | null; // YYYY-MM-DD
  status: GoalStatus;
  achievedAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface BodyWeightEntry {
  id: string;
  userId: string;
  weight: number; // canonical kg
  recordedAt: string; // UTC ISO
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export type SyncEntityType =
  | 'users'
  | 'exercises'
  | 'weekly_plan_days'
  | 'weekly_plan_exercises'
  | 'workout_templates'
  | 'template_exercises'
  | 'workout_sessions'
  | 'workout_exercises'
  | 'workout_sets'
  | 'personal_records'
  | 'fitness_goals'
  | 'body_weight_entries'
  | 'daily_steps';

export interface WeeklyPlanDay {
  id: string;
  userId: string;
  dayOfWeek: number; // 0 = Monday .. 6 = Sunday
  dayName: string;
  isRestDay: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyPlanExercise {
  id: string;
  weeklyPlanDayId: string;
  exerciseId: string;
  exerciseOrder: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface WeeklyPlanExerciseWithDetails extends WeeklyPlanExercise {
  exercise: Exercise;
}

export interface WeeklyPlanDayWithExercises extends WeeklyPlanDay {
  exercises: WeeklyPlanExerciseWithDetails[];
}

export type SyncOperation = 'upsert' | 'delete';

export interface SyncQueueItem {
  id: string;
  entityType: SyncEntityType;
  entityId: string;
  operation: SyncOperation;
  payload: string; // JSON string
  createdAt: string;
  retryCount: number;
  status: 'pending' | 'failed';
  lastError: string | null;
}

export type AnalyticsRange = '7d' | '30d' | '3m' | '6m' | '1y' | 'all';

export interface PRChange {
  recordType: RecordType;
  newValue: number;
  previousValue: number | null;
  weight: number;
  reps: number;
  workoutSetId: string;
  exerciseId: string;
  achievedAt: string;
}

export type GymBroRange = '7d' | '30d' | '90d' | 'all';

export type LeaderboardMetric =
  | 'overall'
  | 'strength'
  | 'volume'
  | 'consistency'
  | 'progression';

export type BroRelationStatus =
  | 'none'
  | 'pending_sent'
  | 'pending_received'
  | 'accepted'
  | 'rejected';

export interface GymBroSearchResult {
  userId: string;
  displayName: string;
  username: string | null;
  friendshipId: string | null;
  relationStatus: BroRelationStatus;
}

export interface GymBroConnection {
  friendshipId: string;
  userId: string;
  displayName: string;
  username: string | null;
  shareStatsWithBros: boolean;
  status: 'pending' | 'accepted';
  direction: 'incoming' | 'outgoing' | 'accepted';
  createdAt: string;
  respondedAt: string | null;
}

export interface SquadMemberRawStats {
  userId: string;
  displayName: string;
  username: string | null;
  isSelf: boolean;
  workoutsCount: number;
  totalVolumeKg: number;
  totalSets: number;
  currentStreak: number;
  prCount: number;
  big3TotalKg: number;
  latestBodyweightKg: number | null;
  avgProgressionPct: number;
}

export interface RankedLeaderboardEntry extends SquadMemberRawStats {
  rank: number;
  compositeScore: number;
  relativeStrengthRatio: number | null;
  metricValue: number;
  percentOfLeader: number;
}

export interface MuscleSplitComparison {
  category: string;
  myVolumeKg: number;
  broVolumeKg: number;
  mySets: number;
  broSets: number;
}

export interface ExerciseBattleRow {
  exerciseId: string;
  exerciseName: string;
  category: string;
  equipment: string;
  isCommon: boolean;
  myMaxWeightKg: number;
  myBestE1rmKg: number;
  myMaxReps: number;
  myTotalVolumeKg: number;
  mySetsCount: number;
  broMaxWeightKg: number;
  broBestE1rmKg: number;
  broMaxReps: number;
  broTotalVolumeKg: number;
  broSetsCount: number;
}

export interface HeadToHeadComparison {
  bro: {
    userId: string;
    displayName: string;
    username: string | null;
    shareStatsWithBros: boolean;
  };
  mySummary: SquadMemberRawStats | null;
  broSummary: SquadMemberRawStats | null;
  muscleSplit: MuscleSplitComparison[];
  exerciseBattles: ExerciseBattleRow[];
}

export interface BroTimelinePoint {
  workoutDate: string;
  myBestE1rmKg: number | null;
  broBestE1rmKg: number | null;
  myMaxWeightKg: number | null;
  broMaxWeightKg: number | null;
}

export type StepSource = 'healthkit' | 'fused_android' | 'sensor' | 'health_connect';

export interface DailyStepsEntry {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  steps: number;
  goal: number;
  source: StepSource;
  createdAt: string;
  updatedAt: string;
  syncedAt: string | null;
}

export interface StepHourlyBucket {
  date: string; // YYYY-MM-DD
  hour: number; // 0..23
  hardwareSteps: number;
  healthConnectSteps: number;
  fusedSteps: number;
  updatedAt: string;
}

export interface StepSensorState {
  lastRawSteps: number;
  lastBootTimeMs: number;
  lastSnapshotAt: string;
}
