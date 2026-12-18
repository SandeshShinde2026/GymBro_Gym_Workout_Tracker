export interface SeedExercise {
  id: string;
  name: string;
  category: string;
  primaryMuscleGroup: string;
  secondaryMuscleGroups: string[];
  equipment: string;
  instructions: string;
}

// Deterministic UUIDs so local SQLite and Supabase seeded exercises share identical IDs.
export const SEEDED_EXERCISES: SeedExercise[] = [
  // Chest
  {
    id: '10000000-0000-4000-8000-000000000001',
    name: 'Bench Press',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Triceps', 'Shoulders'],
    equipment: 'Barbell',
    instructions:
      'Lie flat on a bench, grip the barbell slightly wider than shoulder-width, lower under control to mid-chest, and press upward until arms are extended.',
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    name: 'Incline Bench Press',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Shoulders', 'Triceps'],
    equipment: 'Barbell',
    instructions:
      'Set bench to 30–45 degrees, unrack the bar over upper chest, lower with elbows tucked at ~45°, and press back up.',
  },
  {
    id: '10000000-0000-4000-8000-000000000003',
    name: 'Dumbbell Fly',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Shoulders'],
    equipment: 'Dumbbell',
    instructions:
      'Hold dumbbells above chest with a slight elbow bend, open arms in a wide arc until a deep chest stretch, then squeeze back together.',
  },
  {
    id: '10000000-0000-4000-8000-000000000004',
    name: 'Cable Crossover',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Shoulders'],
    equipment: 'Cable',
    instructions:
      'Stand centered between cable towers, step slightly forward, and sweep handles together in front of your torso with controlled tension.',
  },
  {
    id: '10000000-0000-4000-8000-000000000005',
    name: 'Incline Dumbbell Press',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Shoulders', 'Triceps'],
    equipment: 'Dumbbell',
    instructions:
      'On an incline bench, press dumbbells from shoulder level up and slightly inward without clanging weights.',
  },

  // Back
  {
    id: '10000000-0000-4000-8000-000000000010',
    name: 'Lat Pulldown',
    category: 'Back',
    primaryMuscleGroup: 'Back',
    secondaryMuscleGroups: ['Biceps', 'Shoulders'],
    equipment: 'Cable',
    instructions:
      'Grip the bar wider than shoulders, pull down toward upper chest while driving elbows down and squeezing lats.',
  },
  {
    id: '10000000-0000-4000-8000-000000000011',
    name: 'Seated Cable Row',
    category: 'Back',
    primaryMuscleGroup: 'Back',
    secondaryMuscleGroups: ['Biceps', 'Shoulders'],
    equipment: 'Cable',
    instructions:
      'Keep torso tall and brace core; pull handle toward lower ribs, squeezing shoulder blades together before extending slowly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000012',
    name: 'Barbell Row',
    category: 'Back',
    primaryMuscleGroup: 'Back',
    secondaryMuscleGroups: ['Biceps', 'Core'],
    equipment: 'Barbell',
    instructions:
      'Hinge at hips with flat back, pull barbell toward lower sternum, pause briefly, and lower under control.',
  },
  {
    id: '10000000-0000-4000-8000-000000000013',
    name: 'Deadlift',
    category: 'Back',
    primaryMuscleGroup: 'Back',
    secondaryMuscleGroups: ['Hamstrings', 'Glutes', 'Core'],
    equipment: 'Barbell',
    instructions:
      'Stand with midfoot under bar, hinge to grip outside knees, brace core, drive feet into the floor to stand tall.',
  },
  {
    id: '10000000-0000-4000-8000-000000000014',
    name: 'Pull-Up',
    category: 'Back',
    primaryMuscleGroup: 'Back',
    secondaryMuscleGroups: ['Biceps', 'Core'],
    equipment: 'Bodyweight',
    instructions:
      'Hang from a bar with an overhand grip, pull chest toward the bar until chin clears, then lower to full extension.',
  },

  // Shoulders
  {
    id: '10000000-0000-4000-8000-000000000020',
    name: 'Shoulder Press',
    category: 'Shoulders',
    primaryMuscleGroup: 'Shoulders',
    secondaryMuscleGroups: ['Triceps', 'Core'],
    equipment: 'Dumbbell',
    instructions:
      'Sit or stand tall, press weights overhead from ear level until arms lock out without excessive lower back arch.',
  },
  {
    id: '10000000-0000-4000-8000-000000000021',
    name: 'Lateral Raises',
    category: 'Shoulders',
    primaryMuscleGroup: 'Shoulders',
    secondaryMuscleGroups: [],
    equipment: 'Dumbbell',
    instructions:
      'Raise dumbbells out to the sides with soft elbows until arms reach shoulder height, then lower slowly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000022',
    name: 'Front Raises',
    category: 'Shoulders',
    primaryMuscleGroup: 'Shoulders',
    secondaryMuscleGroups: ['Chest'],
    equipment: 'Dumbbell',
    instructions:
      'Lift dumbbells straight in front of you to shoulder level with controlled tempo, avoiding torso swing.',
  },
  {
    id: '10000000-0000-4000-8000-000000000023',
    name: 'Reverse Pec Deck',
    category: 'Shoulders',
    primaryMuscleGroup: 'Shoulders',
    secondaryMuscleGroups: ['Back'],
    equipment: 'Machine',
    instructions:
      'Face the pad, grip handles at shoulder level, and sweep arms backward to target rear deltoids.',
  },
  {
    id: '10000000-0000-4000-8000-000000000024',
    name: 'Overhead Barbell Press',
    category: 'Shoulders',
    primaryMuscleGroup: 'Shoulders',
    secondaryMuscleGroups: ['Triceps', 'Core'],
    equipment: 'Barbell',
    instructions:
      'Rack bar on front deltoids, brace glutes and abs, press bar vertically overhead, and lower under control.',
  },

  // Arms
  {
    id: '10000000-0000-4000-8000-000000000030',
    name: 'Dumbbell Bicep Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Biceps',
    secondaryMuscleGroups: [],
    equipment: 'Dumbbell',
    instructions:
      'Keep elbows pinned by your sides, curl dumbbells with palms facing up, squeeze at the top, and lower slowly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000031',
    name: 'Hammer Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Biceps',
    secondaryMuscleGroups: [],
    equipment: 'Dumbbell',
    instructions:
      'Hold dumbbells with a neutral palms-facing-in grip and curl upward without swinging shoulders.',
  },
  {
    id: '10000000-0000-4000-8000-000000000032',
    name: 'Tricep Pushdown',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: [],
    equipment: 'Cable',
    instructions:
      'Tuck elbows at your sides, extend forearms down until triceps fully contract, then control the return.',
  },
  {
    id: '10000000-0000-4000-8000-000000000033',
    name: 'Skull Crushers',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: [],
    equipment: 'Barbell',
    instructions:
      'Lie on a flat bench, bend elbows to lower bar just above forehead, then extend triceps back to start.',
  },

  // Legs
  {
    id: '10000000-0000-4000-8000-000000000040',
    name: 'Squats',
    category: 'Legs',
    primaryMuscleGroup: 'Quads',
    secondaryMuscleGroups: ['Glutes', 'Core'],
    equipment: 'Barbell',
    instructions:
      'Position bar across upper back, brace core, sit hips back and down until thighs are at least parallel, then drive up.',
  },
  {
    id: '10000000-0000-4000-8000-000000000041',
    name: 'Leg Press',
    category: 'Legs',
    primaryMuscleGroup: 'Quads',
    secondaryMuscleGroups: ['Glutes'],
    equipment: 'Machine',
    instructions:
      'Place feet shoulder-width on the sled, lower until knees reach ~90° without lifting lower back, and press upward.',
  },
  {
    id: '10000000-0000-4000-8000-000000000042',
    name: 'Leg Extensions',
    category: 'Legs',
    primaryMuscleGroup: 'Quads',
    secondaryMuscleGroups: [],
    equipment: 'Machine',
    instructions:
      'Align knees with machine pivot, extend legs fully to squeeze quadriceps, and lower smoothly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000043',
    name: 'Leg Curls',
    category: 'Legs',
    primaryMuscleGroup: 'Hamstrings',
    secondaryMuscleGroups: ['Calves'],
    equipment: 'Machine',
    instructions:
      'Curl pad toward glutes keeping hips pressed into the bench, pause, and extend slowly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000044',
    name: 'Calf Raises',
    category: 'Legs',
    primaryMuscleGroup: 'Calves',
    secondaryMuscleGroups: [],
    equipment: 'Machine',
    instructions:
      'Lower heels for a full stretch at the bottom, press onto balls of feet, and hold peak contraction.',
  },
  {
    id: '10000000-0000-4000-8000-000000000045',
    name: 'Romanian Deadlift',
    category: 'Legs',
    primaryMuscleGroup: 'Hamstrings',
    secondaryMuscleGroups: ['Glutes', 'Back'],
    equipment: 'Barbell',
    instructions:
      'With soft knees, push hips back keeping bar close to legs until hamstring stretch, then drive hips forward.',
  },

  // Core
  {
    id: '10000000-0000-4000-8000-000000000050',
    name: 'Hanging Leg Raise',
    category: 'Core',
    primaryMuscleGroup: 'Core',
    secondaryMuscleGroups: [],
    equipment: 'Bodyweight',
    instructions:
      'Hang from a pull-up bar and curl pelvis upward raising legs toward horizontal without swinging.',
  },
  {
    id: '10000000-0000-4000-8000-000000000051',
    name: 'Cable Crunch',
    category: 'Core',
    primaryMuscleGroup: 'Core',
    secondaryMuscleGroups: [],
    equipment: 'Cable',
    instructions:
      'Kneel below rope attachment, flex spine downward bringing ribs toward pelvis while keeping hips fixed.',
  },
];
