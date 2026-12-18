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

  // =========================================================================
  // CHEST (0101 - 0139)
  // =========================================================================
  {
    id: '10000000-0000-4000-8000-000000000101',
    name: 'Flat Dumbbell Bench Press',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Front Delts', 'Triceps'],
    equipment: 'Dumbbell',
    instructions:
      'Lie flat with dumbbells over chest, lower under control until upper arms are parallel to floor, and press back up.',
  },
  {
    id: '10000000-0000-4000-8000-000000000102',
    name: 'Decline Barbell Bench Press',
    category: 'Chest',
    primaryMuscleGroup: 'Lower Chest',
    secondaryMuscleGroups: ['Chest', 'Triceps'],
    equipment: 'Barbell',
    instructions:
      'Secure legs on decline bench, lower barbell to lower sternum with tucked elbows, and press strongly to lockout.',
  },
  {
    id: '10000000-0000-4000-8000-000000000103',
    name: 'Decline Dumbbell Press',
    category: 'Chest',
    primaryMuscleGroup: 'Lower Chest',
    secondaryMuscleGroups: ['Chest', 'Triceps'],
    equipment: 'Dumbbell',
    instructions:
      'Press dumbbells upward over lower chest on a decline bench while keeping shoulder blades pinned back.',
  },
  {
    id: '10000000-0000-4000-8000-000000000104',
    name: 'Incline Dumbbell Fly',
    category: 'Chest',
    primaryMuscleGroup: 'Upper Chest',
    secondaryMuscleGroups: ['Chest', 'Front Delts'],
    equipment: 'Dumbbell',
    instructions:
      'On a 30-degree incline bench, open arms in a wide arc until feeling an upper-chest stretch, then squeeze together.',
  },
  {
    id: '10000000-0000-4000-8000-000000000105',
    name: 'Decline Dumbbell Fly',
    category: 'Chest',
    primaryMuscleGroup: 'Lower Chest',
    secondaryMuscleGroups: ['Chest'],
    equipment: 'Dumbbell',
    instructions:
      'With slight elbow bend on a decline bench, lower dumbbells wide and sweep back together over lower chest.',
  },
  {
    id: '10000000-0000-4000-8000-000000000106',
    name: 'Smith Machine Bench Press',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Front Delts', 'Triceps'],
    equipment: 'Smith Machine',
    instructions:
      'Align mid-chest under the Smith bar, lower to sternum under control, and drive straight up along the fixed track.',
  },
  {
    id: '10000000-0000-4000-8000-000000000107',
    name: 'Smith Machine Incline Bench Press',
    category: 'Chest',
    primaryMuscleGroup: 'Upper Chest',
    secondaryMuscleGroups: ['Front Delts', 'Triceps'],
    equipment: 'Smith Machine',
    instructions:
      'Set bench at 30-45 degrees inside the Smith rack, lower bar to upper chest, and press cleanly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000108',
    name: 'Smith Machine Decline Bench Press',
    category: 'Chest',
    primaryMuscleGroup: 'Lower Chest',
    secondaryMuscleGroups: ['Chest', 'Triceps'],
    equipment: 'Smith Machine',
    instructions:
      'Set decline bench beneath the Smith bar, lower to lower chest, and press without flaring elbows excessively.',
  },
  {
    id: '10000000-0000-4000-8000-000000000109',
    name: 'Seated Machine Chest Press',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Front Delts', 'Triceps'],
    equipment: 'Machine',
    instructions:
      'Adjust seat so handles align with mid-chest, brace core against pad, and press handles forward smoothly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000110',
    name: 'Incline Machine Chest Press',
    category: 'Chest',
    primaryMuscleGroup: 'Upper Chest',
    secondaryMuscleGroups: ['Front Delts', 'Triceps'],
    equipment: 'Machine',
    instructions:
      'Keep chest lifted and shoulders down while pressing the angled machine handles forward and upward.',
  },
  {
    id: '10000000-0000-4000-8000-000000000111',
    name: 'Decline Machine Chest Press',
    category: 'Chest',
    primaryMuscleGroup: 'Lower Chest',
    secondaryMuscleGroups: ['Chest', 'Triceps'],
    equipment: 'Machine',
    instructions:
      'Press handles forward and slightly downward along the machine path to target lower pec fibers.',
  },
  {
    id: '10000000-0000-4000-8000-000000000112',
    name: 'Plate-Loaded Iso-Lateral Chest Press',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Front Delts', 'Triceps'],
    equipment: 'Machine',
    instructions:
      'Drive each independent lever arm forward simultaneously or unilaterally while keeping upper back pressed into the pad.',
  },
  {
    id: '10000000-0000-4000-8000-000000000113',
    name: 'Plate-Loaded Iso-Lateral Incline Press',
    category: 'Chest',
    primaryMuscleGroup: 'Upper Chest',
    secondaryMuscleGroups: ['Front Delts', 'Triceps'],
    equipment: 'Machine',
    instructions:
      'Press converging plate-loaded arms up and inward to peak-contract the upper chest.',
  },
  {
    id: '10000000-0000-4000-8000-000000000114',
    name: 'Pec Deck Fly',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Front Delts'],
    equipment: 'Machine',
    instructions:
      'Sit upright with arms slightly bent on handles or pads and sweep arms together until hands nearly meet.',
  },
  {
    id: '10000000-0000-4000-8000-000000000115',
    name: 'High-to-Low Cable Fly',
    category: 'Chest',
    primaryMuscleGroup: 'Lower Chest',
    secondaryMuscleGroups: ['Chest', 'Front Delts'],
    equipment: 'Cable',
    instructions:
      'With pulleys set high, step forward and sweep handles downward and across in front of your hips.',
  },
  {
    id: '10000000-0000-4000-8000-000000000116',
    name: 'Low-to-High Cable Fly',
    category: 'Chest',
    primaryMuscleGroup: 'Upper Chest',
    secondaryMuscleGroups: ['Front Delts'],
    equipment: 'Cable',
    instructions:
      'Set pulleys at the bottom, step into a split stance, and scoop handles upward toward collarbone height.',
  },
  {
    id: '10000000-0000-4000-8000-000000000117',
    name: 'Standing Cable Chest Press',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Front Delts', 'Triceps', 'Core'],
    equipment: 'Cable',
    instructions:
      'Brace in a staggered stance with cables at chest height and press both handles forward together.',
  },
  {
    id: '10000000-0000-4000-8000-000000000118',
    name: 'Seated Cable Fly',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Front Delts'],
    equipment: 'Cable',
    instructions:
      'Sit on an upright bench centered between two mid-height cables and perform slow chest-hugging flyes.',
  },
  {
    id: '10000000-0000-4000-8000-000000000119',
    name: 'Incline Cable Fly',
    category: 'Chest',
    primaryMuscleGroup: 'Upper Chest',
    secondaryMuscleGroups: ['Front Delts'],
    equipment: 'Cable',
    instructions:
      'Set an incline bench between low pulleys and sweep arms upward and together over your upper chest.',
  },
  {
    id: '10000000-0000-4000-8000-000000000120',
    name: 'Single-Arm Cable Crossover',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Core', 'Front Delts'],
    equipment: 'Cable',
    instructions:
      'Stabilize torso and pull one cable handle across your midline to maximize horizontal chest adduction.',
  },
  {
    id: '10000000-0000-4000-8000-000000000121',
    name: 'Chest Dips',
    category: 'Chest',
    primaryMuscleGroup: 'Lower Chest',
    secondaryMuscleGroups: ['Triceps', 'Front Delts'],
    equipment: 'Bodyweight',
    instructions:
      'Lean torso forward about 30 degrees on parallel bars, flare elbows slightly, lower deep, and press back up.',
  },
  {
    id: '10000000-0000-4000-8000-000000000122',
    name: 'Weighted Chest Dips',
    category: 'Chest',
    primaryMuscleGroup: 'Lower Chest',
    secondaryMuscleGroups: ['Triceps', 'Front Delts'],
    equipment: 'Bodyweight',
    instructions:
      'Attach dip belt weight, lean forward to bias the pecs, and perform controlled full-range dips.',
  },
  {
    id: '10000000-0000-4000-8000-000000000123',
    name: 'Assisted Chest Dips',
    category: 'Chest',
    primaryMuscleGroup: 'Lower Chest',
    secondaryMuscleGroups: ['Triceps', 'Front Delts'],
    equipment: 'Machine',
    instructions:
      'Kneel on the counterweight platform, lean slightly forward, and press smoothly through full range of motion.',
  },
  {
    id: '10000000-0000-4000-8000-000000000124',
    name: 'Push-Ups',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Triceps', 'Front Delts', 'Core'],
    equipment: 'Bodyweight',
    instructions:
      'Keep body rigid from head to heels, lower chest just above the floor, and press back cleanly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000125',
    name: 'Decline Push-Ups',
    category: 'Chest',
    primaryMuscleGroup: 'Upper Chest',
    secondaryMuscleGroups: ['Front Delts', 'Triceps', 'Core'],
    equipment: 'Bodyweight',
    instructions:
      'Elevate feet on a bench, maintain a tight plank, lower chest to floor, and push upward.',
  },
  {
    id: '10000000-0000-4000-8000-000000000126',
    name: 'Incline Push-Ups',
    category: 'Chest',
    primaryMuscleGroup: 'Lower Chest',
    secondaryMuscleGroups: ['Chest', 'Triceps'],
    equipment: 'Bodyweight',
    instructions:
      'Place hands on an elevated bench or box, lower chest toward edge, and press away.',
  },
  {
    id: '10000000-0000-4000-8000-000000000127',
    name: 'Deficit Push-Ups',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Front Delts', 'Triceps'],
    equipment: 'Bodyweight',
    instructions:
      'Perform push-ups with hands elevated on parallettes or dumbbells to achieve a deeper chest stretch.',
  },
  {
    id: '10000000-0000-4000-8000-000000000128',
    name: 'Diamond Push-Ups',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Triceps', 'Front Delts'],
    equipment: 'Bodyweight',
    instructions:
      'Form a diamond under chest with thumbs and index fingers, lower with tucked elbows, and lock out.',
  },
  {
    id: '10000000-0000-4000-8000-000000000129',
    name: 'Dumbbell Pullover',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Lats', 'Serratus'],
    equipment: 'Dumbbell',
    instructions:
      'Support upper back across a bench, lower one dumbbell in an arc behind head, and pull back over chest.',
  },
  {
    id: '10000000-0000-4000-8000-000000000130',
    name: 'Barbell Floor Press',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Triceps', 'Front Delts'],
    equipment: 'Barbell',
    instructions:
      'Lie on the floor, lower barbell until triceps gently touch the ground, pause briefly, and press up.',
  },
  {
    id: '10000000-0000-4000-8000-000000000131',
    name: 'Dumbbell Floor Press',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Triceps', 'Front Delts'],
    equipment: 'Dumbbell',
    instructions:
      'Press dumbbells upward while resting on the floor, tapping triceps cleanly between reps.',
  },
  {
    id: '10000000-0000-4000-8000-000000000132',
    name: 'Landmine Chest Press',
    category: 'Chest',
    primaryMuscleGroup: 'Upper Chest',
    secondaryMuscleGroups: ['Front Delts', 'Triceps', 'Core'],
    equipment: 'Barbell',
    instructions:
      'Cup the end of a landmine barbell with both hands or one arm and press upward at a 45-degree angle.',
  },
  {
    id: '10000000-0000-4000-8000-000000000133',
    name: 'Svend Plate Press',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Front Delts'],
    equipment: 'Other',
    instructions:
      'Pinch two weight plates together at sternum height and press straight out while squeezing inward hard.',
  },
  {
    id: '10000000-0000-4000-8000-000000000134',
    name: 'Spoto Bench Press',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Triceps', 'Front Delts'],
    equipment: 'Barbell',
    instructions:
      'Lower barbell under tight control, pause 1-2 inches above chest for a full second, then press explosively.',
  },
  {
    id: '10000000-0000-4000-8000-000000000135',
    name: 'Hex Dumbbell Squeeze Press',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Triceps', 'Front Delts'],
    equipment: 'Dumbbell',
    instructions:
      'Press two dumbbells firmly together over chest and maintain inward tension throughout every press rep.',
  },
  {
    id: '10000000-0000-4000-8000-000000000136',
    name: 'Resistance Band Chest Press',
    category: 'Chest',
    primaryMuscleGroup: 'Chest',
    secondaryMuscleGroups: ['Front Delts', 'Triceps'],
    equipment: 'Resistance Band',
    instructions:
      'Anchor band behind upper back or wrap around shoulders and press handles forward until arms extend.',
  },

  // =========================================================================
  // BACK (0140 - 0195)
  // =========================================================================
  {
    id: '10000000-0000-4000-8000-000000000140',
    name: 'Wide-Grip Lat Pulldown',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Upper Back', 'Biceps'],
    equipment: 'Cable',
    instructions:
      'Grip wide on the pulldown bar, depress shoulders, and drive elbows down toward your sides.',
  },
  {
    id: '10000000-0000-4000-8000-000000000141',
    name: 'Close-Grip V-Bar Lat Pulldown',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Biceps', 'Upper Back'],
    equipment: 'Cable',
    instructions:
      'Use a neutral V-bar attachment, lean slightly back, and pull handle down to upper chest.',
  },
  {
    id: '10000000-0000-4000-8000-000000000142',
    name: 'Reverse-Grip Lat Pulldown',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Biceps'],
    equipment: 'Cable',
    instructions:
      'Take a shoulder-width supinated grip and pull elbows close to your ribcage toward lower chest.',
  },
  {
    id: '10000000-0000-4000-8000-000000000143',
    name: 'Neutral-Grip Lat Pulldown',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Biceps', 'Rhomboids'],
    equipment: 'Cable',
    instructions:
      'Pull a MAG or parallel-grip attachment smoothly to collarbone with chest proud.',
  },
  {
    id: '10000000-0000-4000-8000-000000000144',
    name: 'Single-Arm Cable Lat Pulldown',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Biceps', 'Core'],
    equipment: 'Cable',
    instructions:
      'Kneel or sit under a single D-handle and pull elbow smoothly toward your hip for a deep lat stretch.',
  },
  {
    id: '10000000-0000-4000-8000-000000000145',
    name: 'Machine Lat Pulldown',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Biceps', 'Upper Back'],
    equipment: 'Machine',
    instructions:
      'Lock thighs under pad and pull independent machine arms down in an arc toward your shoulders.',
  },
  {
    id: '10000000-0000-4000-8000-000000000146',
    name: 'Wide-Grip Pull-Up',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Upper Back', 'Biceps'],
    equipment: 'Bodyweight',
    instructions:
      'Grip outside shoulder width, pull chest toward bar by driving elbows down, and control the descent.',
  },
  {
    id: '10000000-0000-4000-8000-000000000147',
    name: 'Neutral-Grip Pull-Up',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Biceps', 'Brachialis'],
    equipment: 'Bodyweight',
    instructions:
      'Hold parallel handles with palms facing each other and pull smoothly until chin clears hands.',
  },
  {
    id: '10000000-0000-4000-8000-000000000148',
    name: 'Weighted Pull-Up',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Biceps', 'Upper Back'],
    equipment: 'Bodyweight',
    instructions:
      'Hang weight from a dip belt, start from a dead hang, and pull chest toward the bar.',
  },
  {
    id: '10000000-0000-4000-8000-000000000149',
    name: 'Assisted Pull-Up',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Biceps', 'Upper Back'],
    equipment: 'Machine',
    instructions:
      'Kneel on the counterweight pad and pull evenly through full range without swinging.',
  },
  {
    id: '10000000-0000-4000-8000-000000000150',
    name: 'Chin-Up',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Biceps'],
    equipment: 'Bodyweight',
    instructions:
      'Use an underhand shoulder-width grip and pull elbows down until chin clears the bar.',
  },
  {
    id: '10000000-0000-4000-8000-000000000151',
    name: 'Weighted Chin-Up',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Biceps'],
    equipment: 'Bodyweight',
    instructions:
      'Secure external load with a dip belt and pull cleanly with an underhand grip through full range.',
  },
  {
    id: '10000000-0000-4000-8000-000000000152',
    name: 'Inverted Row',
    category: 'Back',
    primaryMuscleGroup: 'Upper Back',
    secondaryMuscleGroups: ['Lats', 'Rear Delts', 'Biceps'],
    equipment: 'Bodyweight',
    instructions:
      'Hang underneath a racked barbell with straight body and pull chest to the bar while squeezing shoulder blades.',
  },
  {
    id: '10000000-0000-4000-8000-000000000153',
    name: 'Wide-Grip Seated Cable Row',
    category: 'Back',
    primaryMuscleGroup: 'Upper Back',
    secondaryMuscleGroups: ['Rhomboids', 'Rear Delts', 'Lats'],
    equipment: 'Cable',
    instructions:
      'Pull a wide bar attachment toward upper abdomen with elbows flared about 45 degrees to target mid-traps and rhomboids.',
  },
  {
    id: '10000000-0000-4000-8000-000000000154',
    name: 'Single-Arm Seated Cable Row',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Upper Back', 'Biceps', 'Core'],
    equipment: 'Cable',
    instructions:
      'Sit tall, allow a full forward reach for lat stretch, and drive elbow smoothly past your hip.',
  },
  {
    id: '10000000-0000-4000-8000-000000000155',
    name: 'Straight-Arm Cable Pulldown',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Triceps', 'Core'],
    equipment: 'Cable',
    instructions:
      'Hinge slightly with nearly straight arms and sweep straight bar or rope down from overhead to thighs.',
  },
  {
    id: '10000000-0000-4000-8000-000000000156',
    name: 'Pendlay Row',
    category: 'Back',
    primaryMuscleGroup: 'Upper Back',
    secondaryMuscleGroups: ['Lats', 'Lower Back', 'Biceps'],
    equipment: 'Barbell',
    instructions:
      'Keep torso parallel to floor, pull barbell explosively from dead stop on floor to lower chest, and reset each rep.',
  },
  {
    id: '10000000-0000-4000-8000-000000000157',
    name: 'Yates Underhand Barbell Row',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Upper Back', 'Biceps'],
    equipment: 'Barbell',
    instructions:
      'Stand at a 70-degree torso angle with supinated grip and pull bar into lower stomach.',
  },
  {
    id: '10000000-0000-4000-8000-000000000158',
    name: 'T-Bar Row',
    category: 'Back',
    primaryMuscleGroup: 'Upper Back',
    secondaryMuscleGroups: ['Lats', 'Rear Delts', 'Biceps'],
    equipment: 'Barbell',
    instructions:
      'Hinge over a landmine barbell with V-handle, keep spine neutral, and row plates cleanly to chest.',
  },
  {
    id: '10000000-0000-4000-8000-000000000159',
    name: 'Chest-Supported T-Bar Row Machine',
    category: 'Back',
    primaryMuscleGroup: 'Upper Back',
    secondaryMuscleGroups: ['Lats', 'Rear Delts', 'Biceps'],
    equipment: 'Machine',
    instructions:
      'Rest chest firmly on the pad to remove momentum and pull handles up while squeezing shoulder blades.',
  },
  {
    id: '10000000-0000-4000-8000-000000000160',
    name: 'Single-Arm Dumbbell Row',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Upper Back', 'Biceps'],
    equipment: 'Dumbbell',
    instructions:
      'Brace one hand on a bench, keep torso flat, and pull dumbbell back in an arc toward your hip.',
  },
  {
    id: '10000000-0000-4000-8000-000000000161',
    name: 'Chest-Supported Dumbbell Row',
    category: 'Back',
    primaryMuscleGroup: 'Upper Back',
    secondaryMuscleGroups: ['Lats', 'Rear Delts', 'Biceps'],
    equipment: 'Dumbbell',
    instructions:
      'Lie chest-down on a 30-45 degree incline bench and row both dumbbells up without lifting torso.',
  },
  {
    id: '10000000-0000-4000-8000-000000000162',
    name: 'Dumbbell Seal Row',
    category: 'Back',
    primaryMuscleGroup: 'Upper Back',
    secondaryMuscleGroups: ['Lats', 'Rear Delts'],
    equipment: 'Dumbbell',
    instructions:
      'Lie flat face-down on an elevated flat bench and pull dumbbells straight up until elbows pass torso.',
  },
  {
    id: '10000000-0000-4000-8000-000000000163',
    name: 'Meadows Row',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Upper Back', 'Rear Delts'],
    equipment: 'Barbell',
    instructions:
      'Stand perpendicular to a landmine barbell, grab the thick collar end, and drive elbow high and back.',
  },
  {
    id: '10000000-0000-4000-8000-000000000164',
    name: 'Seated Machine Row',
    category: 'Back',
    primaryMuscleGroup: 'Upper Back',
    secondaryMuscleGroups: ['Lats', 'Biceps'],
    equipment: 'Machine',
    instructions:
      'Press chest into front pad, pull neutral or horizontal handles back, and control the forward stretch.',
  },
  {
    id: '10000000-0000-4000-8000-000000000165',
    name: 'Plate-Loaded Iso-Lateral High Row',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Upper Back', 'Biceps'],
    equipment: 'Machine',
    instructions:
      'Pull downward and back on independent lever arms to target lower lats and mid-back thickness.',
  },
  {
    id: '10000000-0000-4000-8000-000000000166',
    name: 'Plate-Loaded Iso-Lateral Low Row',
    category: 'Back',
    primaryMuscleGroup: 'Lats',
    secondaryMuscleGroups: ['Rhomboids', 'Biceps'],
    equipment: 'Machine',
    instructions:
      'Drive elbows tight past your ribs on a low-row plate-loaded machine while keeping chest tall.',
  },
  {
    id: '10000000-0000-4000-8000-000000000167',
    name: 'Smith Machine Bent-Over Row',
    category: 'Back',
    primaryMuscleGroup: 'Upper Back',
    secondaryMuscleGroups: ['Lats', 'Biceps'],
    equipment: 'Smith Machine',
    instructions:
      'Hinge forward to roughly 45 degrees inside the Smith rack and pull bar straight into lower torso.',
  },
  {
    id: '10000000-0000-4000-8000-000000000168',
    name: 'Sumo Deadlift',
    category: 'Back',
    primaryMuscleGroup: 'Lower Back',
    secondaryMuscleGroups: ['Glutes', 'Hamstrings', 'Quadriceps', 'Traps'],
    equipment: 'Barbell',
    instructions:
      'Take a wide stance with toes angled out, grip inside knees, keep chest upright, and drive hips through.',
  },
  {
    id: '10000000-0000-4000-8000-000000000169',
    name: 'Trap Bar Deadlift',
    category: 'Back',
    primaryMuscleGroup: 'Lower Back',
    secondaryMuscleGroups: ['Quadriceps', 'Glutes', 'Hamstrings', 'Traps'],
    equipment: 'Trap Bar',
    instructions:
      'Step centered inside the hex bar, grip neutral handles, brace lats, and push the floor away to lockout.',
  },
  {
    id: '10000000-0000-4000-8000-000000000170',
    name: 'Rack Pull',
    category: 'Back',
    primaryMuscleGroup: 'Upper Back',
    secondaryMuscleGroups: ['Lower Back', 'Traps', 'Glutes'],
    equipment: 'Barbell',
    instructions:
      'Pull barbell from safety pins near knee height to lockout, locking shoulder blades and hips firmly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000171',
    name: 'Deficit Deadlift',
    category: 'Back',
    primaryMuscleGroup: 'Lower Back',
    secondaryMuscleGroups: ['Hamstrings', 'Glutes', 'Upper Back'],
    equipment: 'Barbell',
    instructions:
      'Stand on a 1-3 inch platform to increase range of motion and pull smoothly with tight back.',
  },
  {
    id: '10000000-0000-4000-8000-000000000172',
    name: 'Back Extension (45-Degree Hyperextension)',
    category: 'Back',
    primaryMuscleGroup: 'Lower Back',
    secondaryMuscleGroups: ['Glutes', 'Hamstrings'],
    equipment: 'Bodyweight',
    instructions:
      'Set pad below hip crease, hinge down cleanly, and extend torso inline with legs without hyperextending.',
  },
  {
    id: '10000000-0000-4000-8000-000000000173',
    name: 'Back Extension Machine',
    category: 'Back',
    primaryMuscleGroup: 'Lower Back',
    secondaryMuscleGroups: ['Glutes'],
    equipment: 'Machine',
    instructions:
      'Sit with upper back against the roller pad and extend torso backward against resistance under control.',
  },
  {
    id: '10000000-0000-4000-8000-000000000174',
    name: 'Reverse Hyperextension',
    category: 'Back',
    primaryMuscleGroup: 'Lower Back',
    secondaryMuscleGroups: ['Glutes', 'Hamstrings'],
    equipment: 'Machine',
    instructions:
      'Support torso face-down on the pad and swing legs upward behind you to squeeze glutes and erectors.',
  },
  {
    id: '10000000-0000-4000-8000-000000000175',
    name: 'Barbell Shrugs',
    category: 'Back',
    primaryMuscleGroup: 'Traps',
    secondaryMuscleGroups: ['Forearms'],
    equipment: 'Barbell',
    instructions:
      'Hold barbell at thigh level with arms straight and elevate shoulders straight toward your ears.',
  },
  {
    id: '10000000-0000-4000-8000-000000000176',
    name: 'Dumbbell Shrugs',
    category: 'Back',
    primaryMuscleGroup: 'Traps',
    secondaryMuscleGroups: ['Forearms'],
    equipment: 'Dumbbell',
    instructions:
      'Hold heavy dumbbells at sides, pause briefly at the top of each shrug, and lower slowly without rolling shoulders.',
  },
  {
    id: '10000000-0000-4000-8000-000000000177',
    name: 'Smith Machine Shrugs',
    category: 'Back',
    primaryMuscleGroup: 'Traps',
    secondaryMuscleGroups: ['Forearms'],
    equipment: 'Smith Machine',
    instructions:
      'Stand upright holding the Smith bar in front of thighs and shrug straight upward cleanly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000178',
    name: 'Cable Shrugs',
    category: 'Back',
    primaryMuscleGroup: 'Traps',
    secondaryMuscleGroups: ['Upper Back'],
    equipment: 'Cable',
    instructions:
      'Attach straight bar or handles to a low pulley and elevate shoulders slightly back and up.',
  },
  {
    id: '10000000-0000-4000-8000-000000000179',
    name: 'Trap Bar Shrugs',
    category: 'Back',
    primaryMuscleGroup: 'Traps',
    secondaryMuscleGroups: ['Forearms'],
    equipment: 'Trap Bar',
    instructions:
      'Stand inside the trap bar with neutral grip and drive traps straight up with a 1-second peak hold.',
  },
  {
    id: '10000000-0000-4000-8000-000000000180',
    name: 'Kettlebell Gorilla Row',
    category: 'Back',
    primaryMuscleGroup: 'Upper Back',
    secondaryMuscleGroups: ['Lats', 'Core', 'Hamstrings'],
    equipment: 'Kettlebell',
    instructions:
      'Hinge deep over two kettlebells between feet and alternate rowing each bell to hip while staying braced.',
  },
  {
    id: '10000000-0000-4000-8000-000000000181',
    name: 'Resistance Band Seated Row',
    category: 'Back',
    primaryMuscleGroup: 'Upper Back',
    secondaryMuscleGroups: ['Lats', 'Biceps'],
    equipment: 'Resistance Band',
    instructions:
      'Loop band around feet while seated upright and row handles back toward lower ribs.',
  },

  // =========================================================================
  // SHOULDERS (0196 - 0235)
  // =========================================================================
  {
    id: '10000000-0000-4000-8000-000000000196',
    name: 'Seated Dumbbell Shoulder Press',
    category: 'Shoulders',
    primaryMuscleGroup: 'Front Delts',
    secondaryMuscleGroups: ['Side Delts', 'Triceps'],
    equipment: 'Dumbbell',
    instructions:
      'Sit against a high upright bench, keep elbows slightly angled forward, and press dumbbells overhead.',
  },
  {
    id: '10000000-0000-4000-8000-000000000197',
    name: 'Arnold Press',
    category: 'Shoulders',
    primaryMuscleGroup: 'Front Delts',
    secondaryMuscleGroups: ['Side Delts', 'Triceps'],
    equipment: 'Dumbbell',
    instructions:
      'Start with palms facing you at chin height, rotate wrists outward as you press overhead, and reverse down.',
  },
  {
    id: '10000000-0000-4000-8000-000000000198',
    name: 'Seated Barbell Overhead Press',
    category: 'Shoulders',
    primaryMuscleGroup: 'Front Delts',
    secondaryMuscleGroups: ['Side Delts', 'Triceps'],
    equipment: 'Barbell',
    instructions:
      'Set bench inside rack, unrack bar to upper chest, and press straight overhead without arching back.',
  },
  {
    id: '10000000-0000-4000-8000-000000000199',
    name: 'Barbell Push Press',
    category: 'Shoulders',
    primaryMuscleGroup: 'Shoulders',
    secondaryMuscleGroups: ['Triceps', 'Quadriceps', 'Core'],
    equipment: 'Barbell',
    instructions:
      'Perform a quick shallow knee dip and drive barbell explosively overhead to full arm extension.',
  },
  {
    id: '10000000-0000-4000-8000-000000000200',
    name: 'Smith Machine Shoulder Press',
    category: 'Shoulders',
    primaryMuscleGroup: 'Front Delts',
    secondaryMuscleGroups: ['Side Delts', 'Triceps'],
    equipment: 'Smith Machine',
    instructions:
      'Sit upright under the Smith bar, lower gently to chin level, and press upward smoothly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000201',
    name: 'Machine Shoulder Press',
    category: 'Shoulders',
    primaryMuscleGroup: 'Shoulders',
    secondaryMuscleGroups: ['Triceps'],
    equipment: 'Machine',
    instructions:
      'Align hands just above shoulder level, brace back into pad, and press handles cleanly overhead.',
  },
  {
    id: '10000000-0000-4000-8000-000000000202',
    name: 'Plate-Loaded Iso-Lateral Shoulder Press',
    category: 'Shoulders',
    primaryMuscleGroup: 'Shoulders',
    secondaryMuscleGroups: ['Triceps'],
    equipment: 'Machine',
    instructions:
      'Drive independent plate-loaded arms overhead along the natural converging arc.',
  },
  {
    id: '10000000-0000-4000-8000-000000000203',
    name: 'Single-Arm Landmine Shoulder Press',
    category: 'Shoulders',
    primaryMuscleGroup: 'Front Delts',
    secondaryMuscleGroups: ['Upper Chest', 'Triceps', 'Core'],
    equipment: 'Barbell',
    instructions:
      'Kneel or stand in split stance and press one end of a landmine barbell upward at an angle.',
  },
  {
    id: '10000000-0000-4000-8000-000000000204',
    name: 'Kettlebell Overhead Press',
    category: 'Shoulders',
    primaryMuscleGroup: 'Shoulders',
    secondaryMuscleGroups: ['Triceps', 'Core'],
    equipment: 'Kettlebell',
    instructions:
      'Clean kettlebell to front rack with wrist straight and press vertically without leaning sideways.',
  },
  {
    id: '10000000-0000-4000-8000-000000000205',
    name: 'Seated Dumbbell Lateral Raise',
    category: 'Shoulders',
    primaryMuscleGroup: 'Side Delts',
    secondaryMuscleGroups: ['Traps'],
    equipment: 'Dumbbell',
    instructions:
      'Sit upright with slight forward lean to remove leg drive and raise dumbbells out to shoulder height.',
  },
  {
    id: '10000000-0000-4000-8000-000000000206',
    name: 'Cable Lateral Raise',
    category: 'Shoulders',
    primaryMuscleGroup: 'Side Delts',
    secondaryMuscleGroups: ['Upper Traps'],
    equipment: 'Cable',
    instructions:
      'Stand beside a low pulley, pass cable across front or behind body, and sweep arm out in the scapular plane.',
  },
  {
    id: '10000000-0000-4000-8000-000000000207',
    name: 'Machine Lateral Raise',
    category: 'Shoulders',
    primaryMuscleGroup: 'Side Delts',
    secondaryMuscleGroups: ['Traps'],
    equipment: 'Machine',
    instructions:
      'Press forearms out against the pads until upper arms reach parallel with the floor and control down.',
  },
  {
    id: '10000000-0000-4000-8000-000000000208',
    name: 'Egyptian Leaning Cable Lateral Raise',
    category: 'Shoulders',
    primaryMuscleGroup: 'Side Delts',
    secondaryMuscleGroups: ['Shoulders'],
    equipment: 'Cable',
    instructions:
      'Hold the cable upright with one hand and lean away while sweeping the working arm laterally.',
  },
  {
    id: '10000000-0000-4000-8000-000000000209',
    name: 'Cable Front Raise',
    category: 'Shoulders',
    primaryMuscleGroup: 'Front Delts',
    secondaryMuscleGroups: ['Upper Chest'],
    equipment: 'Cable',
    instructions:
      'Face away from a low pulley with rope or straight bar and raise forward to eye height with straight arms.',
  },
  {
    id: '10000000-0000-4000-8000-000000000210',
    name: 'Plate Front Raise',
    category: 'Shoulders',
    primaryMuscleGroup: 'Front Delts',
    secondaryMuscleGroups: ['Upper Chest', 'Core'],
    equipment: 'Other',
    instructions:
      'Hold a weight plate at 3 and 9 o-clock and raise straight in front of shoulders with zero torso swing.',
  },
  {
    id: '10000000-0000-4000-8000-000000000211',
    name: 'Bent-Over Dumbbell Rear Delt Fly',
    category: 'Shoulders',
    primaryMuscleGroup: 'Rear Delts',
    secondaryMuscleGroups: ['Upper Back', 'Rhomboids'],
    equipment: 'Dumbbell',
    instructions:
      'Hinge forward near parallel and sweep dumbbells wide outward using rear deltoids.',
  },
  {
    id: '10000000-0000-4000-8000-000000000212',
    name: 'Chest-Supported Rear Delt Fly',
    category: 'Shoulders',
    primaryMuscleGroup: 'Rear Delts',
    secondaryMuscleGroups: ['Upper Back'],
    equipment: 'Dumbbell',
    instructions:
      'Lie chest-down on a low incline bench and raise dumbbells outward with palms facing down or neutral.',
  },
  {
    id: '10000000-0000-4000-8000-000000000213',
    name: 'Cable Rear Delt Fly',
    category: 'Shoulders',
    primaryMuscleGroup: 'Rear Delts',
    secondaryMuscleGroups: ['Upper Back', 'Rhomboids'],
    equipment: 'Cable',
    instructions:
      'Cross-grab bare high cable ends without attachments and sweep arms out and back in an arc.',
  },
  {
    id: '10000000-0000-4000-8000-000000000214',
    name: 'Single-Arm Cable Rear Delt Fly',
    category: 'Shoulders',
    primaryMuscleGroup: 'Rear Delts',
    secondaryMuscleGroups: ['Upper Back'],
    equipment: 'Cable',
    instructions:
      'Set pulley at shoulder height, cross arm in front of chest, and pull laterally behind shoulder line.',
  },
  {
    id: '10000000-0000-4000-8000-000000000215',
    name: 'Cable Face Pull',
    category: 'Shoulders',
    primaryMuscleGroup: 'Rear Delts',
    secondaryMuscleGroups: ['Upper Back', 'Rotator Cuff', 'Traps'],
    equipment: 'Cable',
    instructions:
      'Pull rope attachment toward forehead while flaring elbows high and externally rotating hands back.',
  },
  {
    id: '10000000-0000-4000-8000-000000000216',
    name: 'Barbell Upright Row',
    category: 'Shoulders',
    primaryMuscleGroup: 'Side Delts',
    secondaryMuscleGroups: ['Traps', 'Biceps'],
    equipment: 'Barbell',
    instructions:
      'Hold barbell slightly wider than shoulder width and pull elbows up toward upper chest height.',
  },
  {
    id: '10000000-0000-4000-8000-000000000217',
    name: 'EZ-Bar Upright Row',
    category: 'Shoulders',
    primaryMuscleGroup: 'Side Delts',
    secondaryMuscleGroups: ['Traps', 'Front Delts'],
    equipment: 'EZ-Bar',
    instructions:
      'Grip the outer angled bends of an EZ-bar for wrist comfort and lead with elbows up to chest level.',
  },
  {
    id: '10000000-0000-4000-8000-000000000218',
    name: 'Cable Upright Row',
    category: 'Shoulders',
    primaryMuscleGroup: 'Side Delts',
    secondaryMuscleGroups: ['Traps'],
    equipment: 'Cable',
    instructions:
      'Pull straight bar or rope from a low pulley upward along torso while driving elbows wide.',
  },
  {
    id: '10000000-0000-4000-8000-000000000219',
    name: 'Dumbbell Upright Row',
    category: 'Shoulders',
    primaryMuscleGroup: 'Side Delts',
    secondaryMuscleGroups: ['Traps'],
    equipment: 'Dumbbell',
    instructions:
      'Pull dumbbells upward alongside torso with wrists neutral and elbows leading.',
  },
  {
    id: '10000000-0000-4000-8000-000000000220',
    name: 'Cable External Rotation',
    category: 'Shoulders',
    primaryMuscleGroup: 'Rear Delts',
    secondaryMuscleGroups: ['Rotator Cuff'],
    equipment: 'Cable',
    instructions:
      'Pin elbow at 90 degrees against your side and rotate forearm outward smoothly against light cable tension.',
  },
  {
    id: '10000000-0000-4000-8000-000000000221',
    name: 'Resistance Band Pull-Apart',
    category: 'Shoulders',
    primaryMuscleGroup: 'Rear Delts',
    secondaryMuscleGroups: ['Upper Back', 'Rhomboids'],
    equipment: 'Resistance Band',
    instructions:
      'Hold band straight out at shoulder level and pull hands apart until band touches chest.',
  },
  {
    id: '10000000-0000-4000-8000-000000000222',
    name: 'Pike Push-Up',
    category: 'Shoulders',
    primaryMuscleGroup: 'Front Delts',
    secondaryMuscleGroups: ['Shoulders', 'Triceps'],
    equipment: 'Bodyweight',
    instructions:
      'Set hips high in an inverted V, lower top of head forward between hands, and press back up.',
  },
  {
    id: '10000000-0000-4000-8000-000000000223',
    name: 'Handstand Push-Up',
    category: 'Shoulders',
    primaryMuscleGroup: 'Shoulders',
    secondaryMuscleGroups: ['Triceps', 'Upper Chest', 'Core'],
    equipment: 'Bodyweight',
    instructions:
      'Kick into a stable wall handstand, lower head gently toward floor pad, and press to full lockout.',
  },

  // =========================================================================
  // ARMS - BICEPS, TRICEPS & FOREARMS (0236 - 0290)
  // =========================================================================
  {
    id: '10000000-0000-4000-8000-000000000236',
    name: 'Barbell Bicep Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Biceps',
    secondaryMuscleGroups: ['Forearms', 'Brachialis'],
    equipment: 'Barbell',
    instructions:
      'Stand upright holding a straight barbell at shoulder width and curl cleanly without rocking torso.',
  },
  {
    id: '10000000-0000-4000-8000-000000000237',
    name: 'EZ-Bar Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Biceps',
    secondaryMuscleGroups: ['Forearms', 'Brachialis'],
    equipment: 'EZ-Bar',
    instructions:
      'Grip the angled inner or outer bends on an EZ-bar, keep elbows tucked, and curl to shoulder height.',
  },
  {
    id: '10000000-0000-4000-8000-000000000238',
    name: 'EZ-Bar Preacher Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Biceps',
    secondaryMuscleGroups: ['Brachialis', 'Forearms'],
    equipment: 'EZ-Bar',
    instructions:
      'Rest backs of upper arms over preacher pad, lower nearly to full extension, and curl smoothly up.',
  },
  {
    id: '10000000-0000-4000-8000-000000000239',
    name: 'Dumbbell Preacher Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Biceps',
    secondaryMuscleGroups: ['Brachialis'],
    equipment: 'Dumbbell',
    instructions:
      'Brace one upper arm flat on the preacher pad and curl dumbbell unilaterally through full extension.',
  },
  {
    id: '10000000-0000-4000-8000-000000000240',
    name: 'Machine Preacher Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Biceps',
    secondaryMuscleGroups: ['Forearms'],
    equipment: 'Machine',
    instructions:
      'Align elbows with machine pivot axis and curl handles steadily with constant tension.',
  },
  {
    id: '10000000-0000-4000-8000-000000000241',
    name: 'Incline Dumbbell Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Biceps',
    secondaryMuscleGroups: ['Forearms'],
    equipment: 'Dumbbell',
    instructions:
      'Lean back on a 45-60 degree incline bench so arms hang behind torso and curl without moving elbows forward.',
  },
  {
    id: '10000000-0000-4000-8000-000000000242',
    name: 'Alternating Dumbbell Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Biceps',
    secondaryMuscleGroups: ['Forearms'],
    equipment: 'Dumbbell',
    instructions:
      'Curl one dumbbell at a time with full wrist supination while keeping torso still.',
  },
  {
    id: '10000000-0000-4000-8000-000000000243',
    name: 'Concentration Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Biceps',
    secondaryMuscleGroups: ['Brachialis'],
    equipment: 'Dumbbell',
    instructions:
      'Sit leaning forward, brace elbow against inner thigh, and curl dumbbell slowly toward shoulder.',
  },
  {
    id: '10000000-0000-4000-8000-000000000244',
    name: 'Spider Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Biceps',
    secondaryMuscleGroups: ['Brachialis'],
    equipment: 'EZ-Bar',
    instructions:
      'Lie chest-down over an incline bench with arms hanging straight down and curl bar up for peak squeeze.',
  },
  {
    id: '10000000-0000-4000-8000-000000000245',
    name: 'Cross-Body Hammer Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Brachialis',
    secondaryMuscleGroups: ['Biceps', 'Forearms'],
    equipment: 'Dumbbell',
    instructions:
      'Keep thumb pointing up and curl dumbbell diagonally across torso toward the opposite shoulder.',
  },
  {
    id: '10000000-0000-4000-8000-000000000246',
    name: 'Cable Bicep Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Biceps',
    secondaryMuscleGroups: ['Forearms'],
    equipment: 'Cable',
    instructions:
      'Attach straight or EZ handle to a low pulley and curl cleanly under continuous cable tension.',
  },
  {
    id: '10000000-0000-4000-8000-000000000247',
    name: 'Rope Cable Hammer Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Brachialis',
    secondaryMuscleGroups: ['Biceps', 'Forearms'],
    equipment: 'Cable',
    instructions:
      'Hold rope ends with neutral palms from a low pulley and curl toward shoulders.',
  },
  {
    id: '10000000-0000-4000-8000-000000000248',
    name: 'Bayesian Cable Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Biceps',
    secondaryMuscleGroups: ['Forearms'],
    equipment: 'Cable',
    instructions:
      'Face away from a low cable pulley so arm extends behind torso and curl forward for stretched bicep tension.',
  },
  {
    id: '10000000-0000-4000-8000-000000000249',
    name: 'High Cable Overhead Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Biceps',
    secondaryMuscleGroups: ['Forearms'],
    equipment: 'Cable',
    instructions:
      'Stand centered between two high pulleys in a T-pose and curl handles inward toward ears.',
  },
  {
    id: '10000000-0000-4000-8000-000000000250',
    name: 'Reverse Barbell Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Forearms',
    secondaryMuscleGroups: ['Brachioradialis', 'Biceps'],
    equipment: 'Barbell',
    instructions:
      'Hold barbell with a pronated overhand grip and curl smoothly to train brachioradialis and forearm extensors.',
  },
  {
    id: '10000000-0000-4000-8000-000000000251',
    name: 'Zottman Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Biceps',
    secondaryMuscleGroups: ['Forearms', 'Brachialis'],
    equipment: 'Dumbbell',
    instructions:
      'Curl dumbbells up with palms up, rotate to palms-down at the top, and lower slowly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000252',
    name: 'Barbell Drag Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Biceps',
    secondaryMuscleGroups: ['Rear Delts', 'Forearms'],
    equipment: 'Barbell',
    instructions:
      'Draw elbows straight backward while dragging the barbell up along your torso to lower chest.',
  },
  {
    id: '10000000-0000-4000-8000-000000000253',
    name: 'Rope Tricep Pushdown',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: [],
    equipment: 'Cable',
    instructions:
      'Pin elbows at sides, extend downward while flaring rope ends apart at the bottom squeeze.',
  },
  {
    id: '10000000-0000-4000-8000-000000000254',
    name: 'V-Bar Tricep Pushdown',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: [],
    equipment: 'Cable',
    instructions:
      'Hold angled V-bar with elbows tucked tight and press straight down to full elbow lockout.',
  },
  {
    id: '10000000-0000-4000-8000-000000000255',
    name: 'Reverse-Grip Tricep Pushdown',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: ['Forearms'],
    equipment: 'Cable',
    instructions:
      'Use an underhand grip on a straight bar and press down smoothly while keeping elbows locked in place.',
  },
  {
    id: '10000000-0000-4000-8000-000000000256',
    name: 'Single-Arm Cable Tricep Pushdown',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: [],
    equipment: 'Cable',
    instructions:
      'Grip a single handle or bare cable ball and extend elbow straight down beside your hip.',
  },
  {
    id: '10000000-0000-4000-8000-000000000257',
    name: 'Overhead Cable Rope Tricep Extension',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: [],
    equipment: 'Cable',
    instructions:
      'Face away from cable stack in a split stance, lean forward slightly, and extend rope overhead.',
  },
  {
    id: '10000000-0000-4000-8000-000000000258',
    name: 'Dumbbell Overhead Tricep Extension',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: [],
    equipment: 'Dumbbell',
    instructions:
      'Cup top plate of one dumbbell behind your head, stretch triceps deeply, and press straight overhead.',
  },
  {
    id: '10000000-0000-4000-8000-000000000259',
    name: 'Single-Arm Dumbbell Overhead Extension',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: [],
    equipment: 'Dumbbell',
    instructions:
      'Lower dumbbell slowly behind neck on one arm and extend elbow smoothly overhead.',
  },
  {
    id: '10000000-0000-4000-8000-000000000260',
    name: 'EZ-Bar Overhead Tricep Extension',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: [],
    equipment: 'EZ-Bar',
    instructions:
      'Sit upright, lower EZ-bar slowly behind your head keeping elbows pointed up, and press back to lockout.',
  },
  {
    id: '10000000-0000-4000-8000-000000000261',
    name: 'Dumbbell Skull Crushers',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: [],
    equipment: 'Dumbbell',
    instructions:
      'Lie flat holding dumbbells neutrally, lower beside temples under control, and extend triceps powerfully.',
  },
  {
    id: '10000000-0000-4000-8000-000000000262',
    name: 'Close-Grip Barbell Bench Press',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: ['Chest', 'Front Delts'],
    equipment: 'Barbell',
    instructions:
      'Grip barbell shoulder-width, keep elbows tucked alongside torso, lower to lower chest, and press.',
  },
  {
    id: '10000000-0000-4000-8000-000000000263',
    name: 'Close-Grip Smith Bench Press',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: ['Chest', 'Front Delts'],
    equipment: 'Smith Machine',
    instructions:
      'Use a shoulder-width grip on the Smith bar with elbows close to ribs to emphasize triceps lockout.',
  },
  {
    id: '10000000-0000-4000-8000-000000000264',
    name: 'Tricep Dips',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: ['Lower Chest', 'Front Delts'],
    equipment: 'Bodyweight',
    instructions:
      'Keep torso vertical on parallel bars with elbows tucked tight backward and press up to lockout.',
  },
  {
    id: '10000000-0000-4000-8000-000000000265',
    name: 'Tricep Dip Machine',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: ['Front Delts'],
    equipment: 'Machine',
    instructions:
      'Stay upright in the seat and drive machine handles downward until arms reach full extension.',
  },
  {
    id: '10000000-0000-4000-8000-000000000266',
    name: 'Bench Dips',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: ['Front Delts'],
    equipment: 'Bodyweight',
    instructions:
      'Place hands behind you on a flat bench edge, lower hips vertically, and press through palms.',
  },
  {
    id: '10000000-0000-4000-8000-000000000267',
    name: 'Dumbbell Tricep Kickback',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: [],
    equipment: 'Dumbbell',
    instructions:
      'Hinge torso nearly parallel, raise elbow beside ribs, and extend forearm backward until arm locks straight.',
  },
  {
    id: '10000000-0000-4000-8000-000000000268',
    name: 'Cable Tricep Kickback',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: [],
    equipment: 'Cable',
    instructions:
      'Hinge at a low pulley without an attachment, pin upper arm parallel to torso, and kick forearm straight back.',
  },
  {
    id: '10000000-0000-4000-8000-000000000269',
    name: 'JM Press',
    category: 'Arms',
    primaryMuscleGroup: 'Triceps',
    secondaryMuscleGroups: ['Chest', 'Front Delts'],
    equipment: 'Barbell',
    instructions:
      'Combine a close-grip press and skull crusher by lowering barbell toward chin/neck with elbows forward.',
  },
  {
    id: '10000000-0000-4000-8000-000000000270',
    name: 'Barbell Wrist Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Forearms',
    secondaryMuscleGroups: [],
    equipment: 'Barbell',
    instructions:
      'Rest forearms across a bench with palms up, let bar roll to fingertips, and curl wrists upward.',
  },
  {
    id: '10000000-0000-4000-8000-000000000271',
    name: 'Dumbbell Wrist Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Forearms',
    secondaryMuscleGroups: [],
    equipment: 'Dumbbell',
    instructions:
      'Support forearm on thigh or bench and flex wrist upward through full range.',
  },
  {
    id: '10000000-0000-4000-8000-000000000272',
    name: 'Reverse Barbell Wrist Curl',
    category: 'Arms',
    primaryMuscleGroup: 'Forearms',
    secondaryMuscleGroups: [],
    equipment: 'Barbell',
    instructions:
      'Rest forearms palms-down over a bench edge and extend wrists upward to train forearm extensors.',
  },
  {
    id: '10000000-0000-4000-8000-000000000273',
    name: 'Dumbbell Farmer Walk',
    category: 'Arms',
    primaryMuscleGroup: 'Forearms',
    secondaryMuscleGroups: ['Traps', 'Core'],
    equipment: 'Dumbbell',
    instructions:
      'Hold heavy dumbbells at your sides with tall posture and walk steadily for distance or time.',
  },

  // =========================================================================
  // LEGS - QUADS, HAMSTRINGS, GLUTES & CALVES (0291 - 0355)
  // =========================================================================
  {
    id: '10000000-0000-4000-8000-000000000291',
    name: 'Front Squat',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes', 'Upper Back', 'Core'],
    equipment: 'Barbell',
    instructions:
      'Support barbell across front delts with elbows high, sit upright into a deep squat, and drive straight up.',
  },
  {
    id: '10000000-0000-4000-8000-000000000292',
    name: 'Goblet Squat',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes', 'Core'],
    equipment: 'Dumbbell',
    instructions:
      'Hold one dumbbell vertically against chest, drop hips deep between knees, and stand tall.',
  },
  {
    id: '10000000-0000-4000-8000-000000000293',
    name: 'Hack Squat Machine',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes'],
    equipment: 'Machine',
    instructions:
      'Press lower back flat into the sled pad, descend until thighs break parallel, and drive through feet.',
  },
  {
    id: '10000000-0000-4000-8000-000000000294',
    name: 'Pendulum Squat Machine',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes'],
    equipment: 'Machine',
    instructions:
      'Brace shoulders firmly under pads and squat deep along the pendulum arc for maximum knee flexion.',
  },
  {
    id: '10000000-0000-4000-8000-000000000295',
    name: 'V-Squat Machine',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes', 'Hamstrings'],
    equipment: 'Machine',
    instructions:
      'Stand comfortably on platform facing outward or inward and squat deeply under controlled tempo.',
  },
  {
    id: '10000000-0000-4000-8000-000000000296',
    name: 'Belt Squat',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes'],
    equipment: 'Machine',
    instructions:
      'Attach hip belt around waist to load legs directly with zero spinal compression and squat deep.',
  },
  {
    id: '10000000-0000-4000-8000-000000000297',
    name: 'Smith Machine Squat',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes'],
    equipment: 'Smith Machine',
    instructions:
      'Place feet slightly forward of the bar path, squat deeply keeping torso upright, and press up smoothly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000298',
    name: 'Box Squat',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes', 'Hamstrings'],
    equipment: 'Barbell',
    instructions:
      'Sit hips back to a parallel box while keeping tight tension, pause softly, and drive explosively upward.',
  },
  {
    id: '10000000-0000-4000-8000-000000000299',
    name: 'Zercher Squat',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes', 'Upper Back', 'Core'],
    equipment: 'Barbell',
    instructions:
      'Cradle the barbell in the crooks of your elbows tight to torso and squat deep while staying upright.',
  },
  {
    id: '10000000-0000-4000-8000-000000000300',
    name: '45-Degree Leg Press',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes', 'Hamstrings'],
    equipment: 'Machine',
    instructions:
      'Keep hips pinned into seat pad, lower sled until knees approach chest cleanly, and press back up.',
  },
  {
    id: '10000000-0000-4000-8000-000000000301',
    name: 'Single-Leg Press',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes'],
    equipment: 'Machine',
    instructions:
      'Plant one foot centered on the sled platform and press smoothly without twisting pelvis.',
  },
  {
    id: '10000000-0000-4000-8000-000000000302',
    name: 'Single-Leg Extension',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: [],
    equipment: 'Machine',
    instructions:
      'Extend one knee at a time to full lockout and lower slowly for balanced quad development.',
  },
  {
    id: '10000000-0000-4000-8000-000000000303',
    name: 'Dumbbell Bulgarian Split Squat',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes', 'Hamstrings'],
    equipment: 'Dumbbell',
    instructions:
      'Elevate rear foot behind you on a bench, drop back knee toward floor, and drive up through front heel.',
  },
  {
    id: '10000000-0000-4000-8000-000000000304',
    name: 'Smith Machine Bulgarian Split Squat',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes'],
    equipment: 'Smith Machine',
    instructions:
      'Support back foot on a bench behind the Smith track and squat smoothly with balanced front-leg drive.',
  },
  {
    id: '10000000-0000-4000-8000-000000000305',
    name: 'Dumbbell Walking Lunge',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes', 'Hamstrings'],
    equipment: 'Dumbbell',
    instructions:
      'Step forward with controlled stride, tap back knee near floor, and drive straight into the next step.',
  },
  {
    id: '10000000-0000-4000-8000-000000000306',
    name: 'Barbell Walking Lunge',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes', 'Hamstrings', 'Core'],
    equipment: 'Barbell',
    instructions:
      'Balance barbell across upper back, take long controlled strides, and push powerfully off the front foot.',
  },
  {
    id: '10000000-0000-4000-8000-000000000307',
    name: 'Dumbbell Reverse Lunge',
    category: 'Legs',
    primaryMuscleGroup: 'Glutes',
    secondaryMuscleGroups: ['Quadriceps', 'Hamstrings'],
    equipment: 'Dumbbell',
    instructions:
      'Step backward cleanly, lower back knee softly, and drive through the front foot back to standing.',
  },
  {
    id: '10000000-0000-4000-8000-000000000308',
    name: 'Dumbbell Step-Up',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes'],
    equipment: 'Dumbbell',
    instructions:
      'Plant whole foot on box or bench, press upward strictly with the working leg, and control the descent.',
  },
  {
    id: '10000000-0000-4000-8000-000000000309',
    name: 'Sissy Squat',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Core'],
    equipment: 'Bodyweight',
    instructions:
      'Hold support lightly, drive knees forward while leaning torso straight back in one line, and extend quads.',
  },
  {
    id: '10000000-0000-4000-8000-000000000310',
    name: 'Pistol Squat',
    category: 'Legs',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes', 'Core'],
    equipment: 'Bodyweight',
    instructions:
      'Extend one leg straight in front, squat fully down on the standing leg, and press smoothly back up.',
  },
  {
    id: '10000000-0000-4000-8000-000000000311',
    name: 'Dumbbell Romanian Deadlift',
    category: 'Legs',
    primaryMuscleGroup: 'Hamstrings',
    secondaryMuscleGroups: ['Glutes', 'Lower Back'],
    equipment: 'Dumbbell',
    instructions:
      'Slide dumbbells down thighs by pushing hips straight back until hamstrings tighten, then drive hips forward.',
  },
  {
    id: '10000000-0000-4000-8000-000000000312',
    name: 'Single-Leg Dumbbell Romanian Deadlift',
    category: 'Legs',
    primaryMuscleGroup: 'Hamstrings',
    secondaryMuscleGroups: ['Glutes', 'Core'],
    equipment: 'Dumbbell',
    instructions:
      'Balance on one slightly bent leg, hinge hips back with torso parallel to floor, and return upright.',
  },
  {
    id: '10000000-0000-4000-8000-000000000313',
    name: 'Stiff-Legged Barbell Deadlift',
    category: 'Legs',
    primaryMuscleGroup: 'Hamstrings',
    secondaryMuscleGroups: ['Glutes', 'Lower Back'],
    equipment: 'Barbell',
    instructions:
      'Maintain minimal knee bend and neutral spine, lower barbell to mid-shin for maximum hamstring stretch, and stand.',
  },
  {
    id: '10000000-0000-4000-8000-000000000314',
    name: 'Barbell Good Morning',
    category: 'Legs',
    primaryMuscleGroup: 'Hamstrings',
    secondaryMuscleGroups: ['Glutes', 'Lower Back'],
    equipment: 'Barbell',
    instructions:
      'Set barbell on upper back, push hips straight back until torso nears horizontal, and extend hips forcefully.',
  },
  {
    id: '10000000-0000-4000-8000-000000000315',
    name: 'Seated Leg Curl Machine',
    category: 'Legs',
    primaryMuscleGroup: 'Hamstrings',
    secondaryMuscleGroups: ['Calves'],
    equipment: 'Machine',
    instructions:
      'Lock thigh pad securely down, start from straight legs for full stretch, and curl heels firmly under seat.',
  },
  {
    id: '10000000-0000-4000-8000-000000000316',
    name: 'Lying Leg Curl Machine',
    category: 'Legs',
    primaryMuscleGroup: 'Hamstrings',
    secondaryMuscleGroups: ['Calves'],
    equipment: 'Machine',
    instructions:
      'Press hips flat into the bench without lifting lower back and curl pad cleanly toward glutes.',
  },
  {
    id: '10000000-0000-4000-8000-000000000317',
    name: 'Standing Single-Leg Curl Machine',
    category: 'Legs',
    primaryMuscleGroup: 'Hamstrings',
    secondaryMuscleGroups: [],
    equipment: 'Machine',
    instructions:
      'Brace torso against front pad and curl one heel at a time smoothly upward.',
  },
  {
    id: '10000000-0000-4000-8000-000000000318',
    name: 'Nordic Hamstring Curl',
    category: 'Legs',
    primaryMuscleGroup: 'Hamstrings',
    secondaryMuscleGroups: ['Glutes'],
    equipment: 'Bodyweight',
    instructions:
      'Anchor ankles firmly, keep hips straight, lower torso as slowly as possible toward floor, and pull back up.',
  },
  {
    id: '10000000-0000-4000-8000-000000000319',
    name: 'Glute-Ham Raise',
    category: 'Legs',
    primaryMuscleGroup: 'Hamstrings',
    secondaryMuscleGroups: ['Glutes', 'Lower Back'],
    equipment: 'Machine',
    instructions:
      'Start perpendicular on the GHD, lower torso forward, then curl up by driving toes into footplate.',
  },
  {
    id: '10000000-0000-4000-8000-000000000320',
    name: 'Barbell Hip Thrust',
    category: 'Legs',
    primaryMuscleGroup: 'Glutes',
    secondaryMuscleGroups: ['Hamstrings', 'Core'],
    equipment: 'Barbell',
    instructions:
      'Rest shoulder blades across bench edge with padded barbell on hips, tuck chin, and drive hips to full extension.',
  },
  {
    id: '10000000-0000-4000-8000-000000000321',
    name: 'Smith Machine Hip Thrust',
    category: 'Legs',
    primaryMuscleGroup: 'Glutes',
    secondaryMuscleGroups: ['Hamstrings'],
    equipment: 'Smith Machine',
    instructions:
      'Position bench perpendicular to Smith track, pad hips, and squeeze glutes firmly at the top of each rep.',
  },
  {
    id: '10000000-0000-4000-8000-000000000322',
    name: 'Hip Thrust Machine',
    category: 'Legs',
    primaryMuscleGroup: 'Glutes',
    secondaryMuscleGroups: ['Hamstrings'],
    equipment: 'Machine',
    instructions:
      'Buckle belt pad over hip crease, drive heels into footplate, and pause 1 second at full glute lockout.',
  },
  {
    id: '10000000-0000-4000-8000-000000000323',
    name: 'Cable Pull-Through',
    category: 'Legs',
    primaryMuscleGroup: 'Glutes',
    secondaryMuscleGroups: ['Hamstrings', 'Lower Back'],
    equipment: 'Cable',
    instructions:
      'Face away from a low rope cable, hinge hips backward between legs, and snap hips forward.',
  },
  {
    id: '10000000-0000-4000-8000-000000000324',
    name: 'Cable Glute Kickback',
    category: 'Legs',
    primaryMuscleGroup: 'Glutes',
    secondaryMuscleGroups: ['Hamstrings'],
    equipment: 'Cable',
    instructions:
      'Strap ankle cuff to a low pulley, lean slightly forward holding frame, and extend working leg straight back.',
  },
  {
    id: '10000000-0000-4000-8000-000000000325',
    name: 'Glute Kickback Machine',
    category: 'Legs',
    primaryMuscleGroup: 'Glutes',
    secondaryMuscleGroups: ['Hamstrings'],
    equipment: 'Machine',
    instructions:
      'Drive foot backward against the sled plate smoothly until hip extends without arching lower back.',
  },
  {
    id: '10000000-0000-4000-8000-000000000326',
    name: 'Hip Abduction Machine',
    category: 'Legs',
    primaryMuscleGroup: 'Abductors',
    secondaryMuscleGroups: ['Glutes'],
    equipment: 'Machine',
    instructions:
      'Press outer knees firmly apart against the pads and control back inward slowly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000327',
    name: 'Hip Adduction Machine',
    category: 'Legs',
    primaryMuscleGroup: 'Adductors',
    secondaryMuscleGroups: ['Legs'],
    equipment: 'Machine',
    instructions:
      'Start with wide leg stretch and squeeze inner thighs smoothly together until pads meet.',
  },
  {
    id: '10000000-0000-4000-8000-000000000328',
    name: 'Dumbbell Sumo Squat',
    category: 'Legs',
    primaryMuscleGroup: 'Glutes',
    secondaryMuscleGroups: ['Adductors', 'Quadriceps'],
    equipment: 'Dumbbell',
    instructions:
      'Take a wide stance holding a heavy dumbbell vertically between legs, squat deep, and drive upward.',
  },
  {
    id: '10000000-0000-4000-8000-000000000329',
    name: 'Standing Calf Raise Machine',
    category: 'Legs',
    primaryMuscleGroup: 'Calves',
    secondaryMuscleGroups: [],
    equipment: 'Machine',
    instructions:
      'Lower heels fully below the block for a deep stretch, pause briefly, and rise high onto big toes.',
  },
  {
    id: '10000000-0000-4000-8000-000000000330',
    name: 'Seated Calf Raise Machine',
    category: 'Legs',
    primaryMuscleGroup: 'Calves',
    secondaryMuscleGroups: [],
    equipment: 'Machine',
    instructions:
      'Target the soleus with bent knees by dropping heels low and pressing smoothly up onto balls of feet.',
  },
  {
    id: '10000000-0000-4000-8000-000000000331',
    name: 'Leg Press Calf Raise',
    category: 'Legs',
    primaryMuscleGroup: 'Calves',
    secondaryMuscleGroups: [],
    equipment: 'Machine',
    instructions:
      'Place balls of feet on the bottom edge of the leg press sled with knees nearly straight and flex ankles.',
  },
  {
    id: '10000000-0000-4000-8000-000000000332',
    name: 'Smith Machine Calf Raise',
    category: 'Legs',
    primaryMuscleGroup: 'Calves',
    secondaryMuscleGroups: [],
    equipment: 'Smith Machine',
    instructions:
      'Stand with forefeet on an elevated block beneath the Smith bar and perform full-range calf raises.',
  },
  {
    id: '10000000-0000-4000-8000-000000000333',
    name: 'Single-Leg Dumbbell Calf Raise',
    category: 'Legs',
    primaryMuscleGroup: 'Calves',
    secondaryMuscleGroups: [],
    equipment: 'Dumbbell',
    instructions:
      'Hold a dumbbell in one hand, stand on one foot on a step edge, and press all the way up onto toes.',
  },
  {
    id: '10000000-0000-4000-8000-000000000334',
    name: 'Donkey Calf Raise',
    category: 'Legs',
    primaryMuscleGroup: 'Calves',
    secondaryMuscleGroups: [],
    equipment: 'Machine',
    instructions:
      'Hinge hips 90 degrees under pad or belt load with straight knees and drive high through calves.',
  },
  {
    id: '10000000-0000-4000-8000-000000000335',
    name: 'Tibialis Raise',
    category: 'Legs',
    primaryMuscleGroup: 'Calves',
    secondaryMuscleGroups: ['Tibialis Anterior'],
    equipment: 'Bodyweight',
    instructions:
      'Lean back against a wall with heels forward and pull toes upward toward shins until fatigued.',
  },

  // =========================================================================
  // CORE (0356 - 0385)
  // =========================================================================
  {
    id: '10000000-0000-4000-8000-000000000356',
    name: 'Hanging Knee Raise',
    category: 'Core',
    primaryMuscleGroup: 'Abs',
    secondaryMuscleGroups: ['Hip Flexors', 'Forearms'],
    equipment: 'Bodyweight',
    instructions:
      'Hang from a pull-up bar and curl knees toward chest by tilting pelvis upward smoothly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000357',
    name: 'Captain Chair Leg Raise',
    category: 'Core',
    primaryMuscleGroup: 'Abs',
    secondaryMuscleGroups: ['Hip Flexors'],
    equipment: 'Machine',
    instructions:
      'Support forearms on pads with back pressed firm and curl legs upward without swinging.',
  },
  {
    id: '10000000-0000-4000-8000-000000000358',
    name: 'Abdominal Crunch Machine',
    category: 'Core',
    primaryMuscleGroup: 'Abs',
    secondaryMuscleGroups: [],
    equipment: 'Machine',
    instructions:
      'Grip handles beside head or shoulders and crunch ribs forcefully down toward pelvis.',
  },
  {
    id: '10000000-0000-4000-8000-000000000359',
    name: 'Decline Sit-Up',
    category: 'Core',
    primaryMuscleGroup: 'Abs',
    secondaryMuscleGroups: ['Hip Flexors'],
    equipment: 'Bodyweight',
    instructions:
      'Hook ankles on decline bench, lower torso under control, and curl up smoothly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000360',
    name: 'Cable Woodchopper (High-to-Low)',
    category: 'Core',
    primaryMuscleGroup: 'Obliques',
    secondaryMuscleGroups: ['Abs', 'Shoulders'],
    equipment: 'Cable',
    instructions:
      'Set pulley high, rotate torso smoothly with straight arms pulling handle diagonally across opposite hip.',
  },
  {
    id: '10000000-0000-4000-8000-000000000361',
    name: 'Cable Woodchopper (Low-to-High)',
    category: 'Core',
    primaryMuscleGroup: 'Obliques',
    secondaryMuscleGroups: ['Abs', 'Shoulders'],
    equipment: 'Cable',
    instructions:
      'Pull handle diagonally upward from a low pulley by rotating through torso and hips cleanly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000362',
    name: 'Cable Pallof Press',
    category: 'Core',
    primaryMuscleGroup: 'Obliques',
    secondaryMuscleGroups: ['Abs', 'Core'],
    equipment: 'Cable',
    instructions:
      'Stand sideways to a chest-high pulley and press handle straight out while resisting torso rotation.',
  },
  {
    id: '10000000-0000-4000-8000-000000000363',
    name: 'Rotary Torso Machine',
    category: 'Core',
    primaryMuscleGroup: 'Obliques',
    secondaryMuscleGroups: ['Abs'],
    equipment: 'Machine',
    instructions:
      'Lock upper chest against pad and rotate hips cleanly side to side under controlled tension.',
  },
  {
    id: '10000000-0000-4000-8000-000000000364',
    name: 'Ab Wheel Rollout',
    category: 'Core',
    primaryMuscleGroup: 'Abs',
    secondaryMuscleGroups: ['Lats', 'Shoulders', 'Core'],
    equipment: 'Other',
    instructions:
      'Kneel holding ab wheel, brace abs tight, roll forward while keeping ribs tucked, and pull back.',
  },
  {
    id: '10000000-0000-4000-8000-000000000365',
    name: 'Plank',
    category: 'Core',
    primaryMuscleGroup: 'Core',
    secondaryMuscleGroups: ['Abs', 'Shoulders'],
    equipment: 'Bodyweight',
    instructions:
      'Support on forearms and toes with glutes and abs braced tightly in a flat straight line.',
  },
  {
    id: '10000000-0000-4000-8000-000000000366',
    name: 'Side Plank',
    category: 'Core',
    primaryMuscleGroup: 'Obliques',
    secondaryMuscleGroups: ['Core', 'Glutes'],
    equipment: 'Bodyweight',
    instructions:
      'Balance on one forearm and stacked feet while lifting hips high to align torso cleanly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000367',
    name: 'Russian Twist',
    category: 'Core',
    primaryMuscleGroup: 'Obliques',
    secondaryMuscleGroups: ['Abs'],
    equipment: 'Bodyweight',
    instructions:
      'Lean torso back 45 degrees and rotate shoulders smoothly side to side while keeping chest tall.',
  },
  {
    id: '10000000-0000-4000-8000-000000000368',
    name: 'Dumbbell Side Bend',
    category: 'Core',
    primaryMuscleGroup: 'Obliques',
    secondaryMuscleGroups: ['Forearms'],
    equipment: 'Dumbbell',
    instructions:
      'Hold one dumbbell at your side, bend strictly sideways toward knee, and pull upright with obliques.',
  },
  {
    id: '10000000-0000-4000-8000-000000000369',
    name: 'Dead Bug',
    category: 'Core',
    primaryMuscleGroup: 'Core',
    secondaryMuscleGroups: ['Abs'],
    equipment: 'Bodyweight',
    instructions:
      'Press lower back flat into the floor and extend opposite arm and leg slowly without losing core brace.',
  },
  {
    id: '10000000-0000-4000-8000-000000000370',
    name: 'Bicycle Crunch',
    category: 'Core',
    primaryMuscleGroup: 'Obliques',
    secondaryMuscleGroups: ['Abs'],
    equipment: 'Bodyweight',
    instructions:
      'Alternate driving elbow toward opposite knee in a slow controlled pedaling cadence.',
  },
  {
    id: '10000000-0000-4000-8000-000000000371',
    name: 'Reverse Crunch',
    category: 'Core',
    primaryMuscleGroup: 'Abs',
    secondaryMuscleGroups: [],
    equipment: 'Bodyweight',
    instructions:
      'Lie flat on bench or floor and curl pelvis off surface bringing knees smoothly toward chest.',
  },
  {
    id: '10000000-0000-4000-8000-000000000372',
    name: 'V-Up',
    category: 'Core',
    primaryMuscleGroup: 'Abs',
    secondaryMuscleGroups: ['Hip Flexors'],
    equipment: 'Bodyweight',
    instructions:
      'Lift straight torso and straight legs simultaneously to touch hands toward toes at the top.',
  },
  {
    id: '10000000-0000-4000-8000-000000000373',
    name: 'Dragon Flag',
    category: 'Core',
    primaryMuscleGroup: 'Abs',
    secondaryMuscleGroups: ['Lats', 'Core'],
    equipment: 'Bodyweight',
    instructions:
      'Grip bench behind head, keep whole body rigid from shoulders to toes, and lower slowly under control.',
  },
  {
    id: '10000000-0000-4000-8000-000000000374',
    name: 'Dumbbell Suitcase Carry',
    category: 'Core',
    primaryMuscleGroup: 'Obliques',
    secondaryMuscleGroups: ['Forearms', 'Traps'],
    equipment: 'Dumbbell',
    instructions:
      'Hold one heavy dumbbell on one side only and walk upright without leaning toward or away from weight.',
  },
  {
    id: '10000000-0000-4000-8000-000000000375',
    name: 'Kettlebell Windmill',
    category: 'Core',
    primaryMuscleGroup: 'Obliques',
    secondaryMuscleGroups: ['Shoulders', 'Hamstrings'],
    equipment: 'Kettlebell',
    instructions:
      'Lock kettlebell overhead with straight arm, hinge hips diagonally backward, and touch opposite shin.',
  },

  // =========================================================================
  // FULL BODY & CONDITIONING (0386 - 0410)
  // =========================================================================
  {
    id: '10000000-0000-4000-8000-000000000386',
    name: 'Barbell Clean & Press',
    category: 'Full Body',
    primaryMuscleGroup: 'Full Body',
    secondaryMuscleGroups: ['Shoulders', 'Traps', 'Legs', 'Core'],
    equipment: 'Barbell',
    instructions:
      'Pull barbell explosively from floor to front rack, catch smoothly, and press overhead.',
  },
  {
    id: '10000000-0000-4000-8000-000000000387',
    name: 'Barbell Power Clean',
    category: 'Full Body',
    primaryMuscleGroup: 'Full Body',
    secondaryMuscleGroups: ['Hamstrings', 'Glutes', 'Traps', 'Upper Back'],
    equipment: 'Barbell',
    instructions:
      'Extend ankles, knees, and hips triple-explosively and catch barbell high across shoulders.',
  },
  {
    id: '10000000-0000-4000-8000-000000000388',
    name: 'Barbell Hang Clean',
    category: 'Full Body',
    primaryMuscleGroup: 'Full Body',
    secondaryMuscleGroups: ['Traps', 'Hamstrings', 'Glutes'],
    equipment: 'Barbell',
    instructions:
      'Hinge barbell just above knees, drive hips rapidly upward, and snap elbows underneath the bar.',
  },
  {
    id: '10000000-0000-4000-8000-000000000389',
    name: 'Barbell Thruster',
    category: 'Full Body',
    primaryMuscleGroup: 'Full Body',
    secondaryMuscleGroups: ['Quadriceps', 'Glutes', 'Shoulders', 'Triceps'],
    equipment: 'Barbell',
    instructions:
      'Squat deep holding barbell in front rack and use upward leg momentum to press straight overhead.',
  },
  {
    id: '10000000-0000-4000-8000-000000000390',
    name: 'Dumbbell Thruster',
    category: 'Full Body',
    primaryMuscleGroup: 'Full Body',
    secondaryMuscleGroups: ['Quadriceps', 'Shoulders', 'Core'],
    equipment: 'Dumbbell',
    instructions:
      'Rest dumbbells at shoulders, squat below parallel, and drive smoothly overhead in one continuous motion.',
  },
  {
    id: '10000000-0000-4000-8000-000000000391',
    name: 'Kettlebell Swing',
    category: 'Full Body',
    primaryMuscleGroup: 'Glutes',
    secondaryMuscleGroups: ['Hamstrings', 'Core', 'Shoulders'],
    equipment: 'Kettlebell',
    instructions:
      'Hinge kettlebell cleanly between thighs and snap hips forward to float bell to chest height.',
  },
  {
    id: '10000000-0000-4000-8000-000000000392',
    name: 'Kettlebell Clean & Press',
    category: 'Full Body',
    primaryMuscleGroup: 'Shoulders',
    secondaryMuscleGroups: ['Full Body', 'Core', 'Glutes'],
    equipment: 'Kettlebell',
    instructions:
      'Swing bell smoothly into front rack on forearm and press straight overhead with braced core.',
  },
  {
    id: '10000000-0000-4000-8000-000000000393',
    name: 'Kettlebell Snatch',
    category: 'Full Body',
    primaryMuscleGroup: 'Full Body',
    secondaryMuscleGroups: ['Glutes', 'Shoulders', 'Upper Back'],
    equipment: 'Kettlebell',
    instructions:
      'Drive hips explosively to punch hand smoothly through the handle overhead in one fluid arc.',
  },
  {
    id: '10000000-0000-4000-8000-000000000394',
    name: 'Turkish Get-Up',
    category: 'Full Body',
    primaryMuscleGroup: 'Full Body',
    secondaryMuscleGroups: ['Shoulders', 'Core', 'Glutes'],
    equipment: 'Kettlebell',
    instructions:
      'Keep locked arm stacked vertically over shoulder while transitioning smoothly from lying to standing and back.',
  },
  {
    id: '10000000-0000-4000-8000-000000000395',
    name: 'Sled Push',
    category: 'Full Body',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes', 'Calves', 'Core'],
    equipment: 'Other',
    instructions:
      'Lean into sled handles with straight back and drive powerfully through balls of feet in rhythmic strides.',
  },
  {
    id: '10000000-0000-4000-8000-000000000396',
    name: 'Sled Backward Pull',
    category: 'Full Body',
    primaryMuscleGroup: 'Quadriceps',
    secondaryMuscleGroups: ['Glutes', 'Upper Back'],
    equipment: 'Other',
    instructions:
      'Hold straps at chest or waist and walk backward briskly extending knees on every step.',
  },
  {
    id: '10000000-0000-4000-8000-000000000397',
    name: 'Battle Ropes',
    category: 'Full Body',
    primaryMuscleGroup: 'Full Body',
    secondaryMuscleGroups: ['Shoulders', 'Forearms', 'Core'],
    equipment: 'Other',
    instructions:
      'Hold an athletic half-squat stance and whip ropes in alternating or double waves without shrugging.',
  },
  {
    id: '10000000-0000-4000-8000-000000000398',
    name: 'Box Jump',
    category: 'Full Body',
    primaryMuscleGroup: 'Legs',
    secondaryMuscleGroups: ['Glutes', 'Calves', 'Core'],
    equipment: 'Bodyweight',
    instructions:
      'Swing arms and jump explosively onto plyo box, land softly with bent knees, and stand tall.',
  },
  {
    id: '10000000-0000-4000-8000-000000000399',
    name: 'Burpees',
    category: 'Full Body',
    primaryMuscleGroup: 'Full Body',
    secondaryMuscleGroups: ['Chest', 'Legs', 'Core'],
    equipment: 'Bodyweight',
    instructions:
      'Drop hands to floor, kick back into plank or push-up, snap feet forward, and jump cleanly.',
  },
  {
    id: '10000000-0000-4000-8000-000000000400',
    name: 'Medicine Ball Slam',
    category: 'Full Body',
    primaryMuscleGroup: 'Full Body',
    secondaryMuscleGroups: ['Core', 'Lats', 'Shoulders'],
    equipment: 'Other',
    instructions:
      'Reach medicine ball high overhead onto toes and slam forcefully straight down using lats and core.',
  },
];
