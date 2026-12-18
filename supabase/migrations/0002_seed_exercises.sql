-- Seed standard exercises into public.exercises with deterministic UUIDs
-- matching src/database/seeds/exercises.ts so offline-logged workouts sync cleanly.

INSERT INTO public.exercises (
  id, user_id, name, primary_muscle_group, secondary_muscle_groups,
  equipment, category, instructions, media_url, is_custom
) VALUES
  ('10000000-0000-4000-8000-000000000001', NULL, 'Bench Press', 'Chest', ARRAY['Triceps','Shoulders'], 'Barbell', 'Chest', 'Lie flat on a bench, grip the barbell slightly wider than shoulder-width, lower under control to mid-chest, and press upward until arms are extended.', NULL, false),
  ('10000000-0000-4000-8000-000000000002', NULL, 'Incline Bench Press', 'Chest', ARRAY['Shoulders','Triceps'], 'Barbell', 'Chest', 'Set bench to 30–45 degrees, unrack the bar over upper chest, lower with elbows tucked at ~45°, and press back up.', NULL, false),
  ('10000000-0000-4000-8000-000000000003', NULL, 'Dumbbell Fly', 'Chest', ARRAY['Shoulders'], 'Dumbbell', 'Chest', 'Hold dumbbells above chest with a slight elbow bend, open arms in a wide arc until a deep chest stretch, then squeeze back together.', NULL, false),
  ('10000000-0000-4000-8000-000000000004', NULL, 'Cable Crossover', 'Chest', ARRAY['Shoulders'], 'Cable', 'Chest', 'Stand centered between cable towers, step slightly forward, and sweep handles together in front of your torso with controlled tension.', NULL, false),
  ('10000000-0000-4000-8000-000000000005', NULL, 'Incline Dumbbell Press', 'Chest', ARRAY['Shoulders','Triceps'], 'Dumbbell', 'Chest', 'On an incline bench, press dumbbells from shoulder level up and slightly inward without clanging weights.', NULL, false),

  ('10000000-0000-4000-8000-000000000010', NULL, 'Lat Pulldown', 'Back', ARRAY['Biceps','Shoulders'], 'Cable', 'Back', 'Grip the bar wider than shoulders, pull down toward upper chest while driving elbows down and squeezing lats.', NULL, false),
  ('10000000-0000-4000-8000-000000000011', NULL, 'Seated Cable Row', 'Back', ARRAY['Biceps','Shoulders'], 'Cable', 'Back', 'Keep torso tall and brace core; pull handle toward lower ribs, squeezing shoulder blades together before extending slowly.', NULL, false),
  ('10000000-0000-4000-8000-000000000012', NULL, 'Barbell Row', 'Back', ARRAY['Biceps','Core'], 'Barbell', 'Back', 'Hinge at hips with flat back, pull barbell toward lower sternum, pause briefly, and lower under control.', NULL, false),
  ('10000000-0000-4000-8000-000000000013', NULL, 'Deadlift', 'Back', ARRAY['Hamstrings','Glutes','Core'], 'Barbell', 'Back', 'Stand with midfoot under bar, hinge to grip outside knees, brace core, drive feet into the floor to stand tall.', NULL, false),
  ('10000000-0000-4000-8000-000000000014', NULL, 'Pull-Up', 'Back', ARRAY['Biceps','Core'], 'Bodyweight', 'Back', 'Hang from a bar with an overhand grip, pull chest toward the bar until chin clears, then lower to full extension.', NULL, false),

  ('10000000-0000-4000-8000-000000000020', NULL, 'Shoulder Press', 'Shoulders', ARRAY['Triceps','Core'], 'Dumbbell', 'Shoulders', 'Sit or stand tall, press weights overhead from ear level until arms lock out without excessive lower back arch.', NULL, false),
  ('10000000-0000-4000-8000-000000000021', NULL, 'Lateral Raises', 'Shoulders', ARRAY[]::text[], 'Dumbbell', 'Shoulders', 'Raise dumbbells out to the sides with soft elbows until arms reach shoulder height, then lower slowly.', NULL, false),
  ('10000000-0000-4000-8000-000000000022', NULL, 'Front Raises', 'Shoulders', ARRAY['Chest'], 'Dumbbell', 'Shoulders', 'Lift dumbbells straight in front of you to shoulder level with controlled tempo, avoiding torso swing.', NULL, false),
  ('10000000-0000-4000-8000-000000000023', NULL, 'Reverse Pec Deck', 'Shoulders', ARRAY['Back'], 'Machine', 'Shoulders', 'Face the pad, grip handles at shoulder level, and sweep arms backward to target rear deltoids.', NULL, false),
  ('10000000-0000-4000-8000-000000000024', NULL, 'Overhead Barbell Press', 'Shoulders', ARRAY['Triceps','Core'], 'Barbell', 'Shoulders', 'Rack bar on front deltoids, brace glutes and abs, press bar vertically overhead, and lower under control.', NULL, false),

  ('10000000-0000-4000-8000-000000000030', NULL, 'Dumbbell Bicep Curl', 'Biceps', ARRAY[]::text[], 'Dumbbell', 'Arms', 'Keep elbows pinned by your sides, curl dumbbells with palms facing up, squeeze at the top, and lower slowly.', NULL, false),
  ('10000000-0000-4000-8000-000000000031', NULL, 'Hammer Curl', 'Biceps', ARRAY[]::text[], 'Dumbbell', 'Arms', 'Hold dumbbells with a neutral palms-facing-in grip and curl upward without swinging shoulders.', NULL, false),
  ('10000000-0000-4000-8000-000000000032', NULL, 'Tricep Pushdown', 'Triceps', ARRAY[]::text[], 'Cable', 'Arms', 'Tuck elbows at your sides, extend forearms down until triceps fully contract, then control the return.', NULL, false),
  ('10000000-0000-4000-8000-000000000033', NULL, 'Skull Crushers', 'Triceps', ARRAY[]::text[], 'Barbell', 'Arms', 'Lie on a flat bench, bend elbows to lower bar just above forehead, then extend triceps back to start.', NULL, false),

  ('10000000-0000-4000-8000-000000000040', NULL, 'Squats', 'Quads', ARRAY['Glutes','Core'], 'Barbell', 'Legs', 'Position bar across upper back, brace core, sit hips back and down until thighs are at least parallel, then drive up.', NULL, false),
  ('10000000-0000-4000-8000-000000000041', NULL, 'Leg Press', 'Quads', ARRAY['Glutes'], 'Machine', 'Legs', 'Place feet shoulder-width on the sled, lower until knees reach ~90° without lifting lower back, and press upward.', NULL, false),
  ('10000000-0000-4000-8000-000000000042', NULL, 'Leg Extensions', 'Quads', ARRAY[]::text[], 'Machine', 'Legs', 'Align knees with machine pivot, extend legs fully to squeeze quadriceps, and lower smoothly.', NULL, false),
  ('10000000-0000-4000-8000-000000000043', NULL, 'Leg Curls', 'Hamstrings', ARRAY['Calves'], 'Machine', 'Legs', 'Curl pad toward glutes keeping hips pressed into the bench, pause, and extend slowly.', NULL, false),
  ('10000000-0000-4000-8000-000000000044', NULL, 'Calf Raises', 'Calves', ARRAY[]::text[], 'Machine', 'Legs', 'Lower heels for a full stretch at the bottom, press onto balls of feet, and hold peak contraction.', NULL, false),
  ('10000000-0000-4000-8000-000000000045', NULL, 'Romanian Deadlift', 'Hamstrings', ARRAY['Glutes','Back'], 'Barbell', 'Legs', 'With soft knees, push hips back keeping bar close to legs until hamstring stretch, then drive hips forward.', NULL, false),

  ('10000000-0000-4000-8000-000000000050', NULL, 'Hanging Leg Raise', 'Core', ARRAY[]::text[], 'Bodyweight', 'Core', 'Hang from a pull-up bar and curl pelvis upward raising legs toward horizontal without swinging.', NULL, false),
  ('10000000-0000-4000-8000-000000000051', NULL, 'Cable Crunch', 'Core', ARRAY[]::text[], 'Cable', 'Core', 'Kneel below rope attachment, flex spine downward bringing ribs toward pelvis while keeping hips fixed.', NULL, false)
ON CONFLICT (id) DO NOTHING;
