-- GymBro Initial PostgreSQL Schema & Row Level Security
-- Canonical weight unit: kilograms (kg)
-- workout_date: ISO calendar date (YYYY-MM-DD) in user's configured timezone
-- Timestamps: UTC (timestamptz)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users Profile
CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  display_name text NOT NULL DEFAULT 'Athlete',
  preferred_unit text NOT NULL DEFAULT 'kg' CHECK (preferred_unit IN ('kg', 'lbs')),
  height_cm numeric(5, 2),
  timezone text NOT NULL DEFAULT 'UTC',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Exercises (seeded global exercises have user_id NULL and is_custom = false)
CREATE TABLE IF NOT EXISTS public.exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  primary_muscle_group text NOT NULL,
  secondary_muscle_groups text[] NOT NULL DEFAULT '{}',
  equipment text NOT NULL DEFAULT 'Barbell',
  category text NOT NULL,
  instructions text NOT NULL DEFAULT '',
  media_url text,
  is_custom boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_exercises_user_id ON public.exercises(user_id);
CREATE INDEX IF NOT EXISTS idx_exercises_category ON public.exercises(category);
CREATE INDEX IF NOT EXISTS idx_exercises_updated_at ON public.exercises(updated_at);

-- 3. Workout Sessions
CREATE TABLE IF NOT EXISTS public.workout_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  workout_name text NOT NULL,
  workout_date date NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  paused_at timestamptz,
  accumulated_pause_seconds integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_workout_sessions_user_date ON public.workout_sessions(user_id, workout_date);
CREATE INDEX IF NOT EXISTS idx_workout_sessions_updated_at ON public.workout_sessions(updated_at);

-- 4. Workout Exercises
CREATE TABLE IF NOT EXISTS public.workout_exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_session_id uuid NOT NULL REFERENCES public.workout_sessions(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE RESTRICT,
  exercise_order integer NOT NULL DEFAULT 0,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_workout_exercises_session ON public.workout_exercises(workout_session_id);
CREATE INDEX IF NOT EXISTS idx_workout_exercises_exercise ON public.workout_exercises(exercise_id);

-- 5. Workout Sets
CREATE TABLE IF NOT EXISTS public.workout_sets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_exercise_id uuid NOT NULL REFERENCES public.workout_exercises(id) ON DELETE CASCADE,
  set_number integer NOT NULL,
  weight numeric(8, 3) NOT NULL DEFAULT 0 CHECK (weight >= 0),
  target_reps integer CHECK (target_reps IS NULL OR target_reps >= 0),
  actual_reps integer NOT NULL DEFAULT 0 CHECK (actual_reps >= 0),
  set_type text NOT NULL DEFAULT 'normal' CHECK (set_type IN ('normal', 'warmup', 'dropset', 'failure')),
  is_completed boolean NOT NULL DEFAULT false,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_workout_sets_exercise ON public.workout_sets(workout_exercise_id);
CREATE INDEX IF NOT EXISTS idx_workout_sets_updated_at ON public.workout_sets(updated_at);

-- 6. Personal Records
CREATE TABLE IF NOT EXISTS public.personal_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  record_type text NOT NULL CHECK (record_type IN ('max_weight', 'max_reps', 'best_volume', 'estimated_1rm')),
  weight numeric(8, 3) NOT NULL,
  reps integer NOT NULL,
  value numeric(10, 3) NOT NULL,
  achieved_at timestamptz NOT NULL,
  workout_set_id uuid NOT NULL REFERENCES public.workout_sets(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, exercise_id, record_type)
);

CREATE INDEX IF NOT EXISTS idx_personal_records_user_exercise ON public.personal_records(user_id, exercise_id);

-- 7. Workout Templates
CREATE TABLE IF NOT EXISTS public.workout_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_workout_templates_user ON public.workout_templates(user_id);

-- 8. Template Exercises
CREATE TABLE IF NOT EXISTS public.template_exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.workout_templates(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE RESTRICT,
  exercise_order integer NOT NULL DEFAULT 0,
  target_sets integer NOT NULL DEFAULT 3 CHECK (target_sets > 0),
  target_reps integer CHECK (target_reps IS NULL OR target_reps > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_template_exercises_template ON public.template_exercises(template_id);

-- 9. Fitness Goals
CREATE TABLE IF NOT EXISTS public.fitness_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  goal_type text NOT NULL CHECK (goal_type IN ('exercise_weight', 'exercise_reps', 'monthly_workouts', 'body_weight', 'muscle_frequency')),
  exercise_id uuid REFERENCES public.exercises(id) ON DELETE SET NULL,
  muscle_group text,
  starting_value numeric(10, 3) NOT NULL DEFAULT 0,
  target_value numeric(10, 3) NOT NULL,
  current_value numeric(10, 3) NOT NULL DEFAULT 0,
  target_date date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'achieved', 'paused')),
  achieved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_fitness_goals_user ON public.fitness_goals(user_id);

-- 10. Body Weight Entries
CREATE TABLE IF NOT EXISTS public.body_weight_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  weight numeric(8, 3) NOT NULL CHECK (weight > 0),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_body_weight_user_recorded ON public.body_weight_entries(user_id, recorded_at DESC);

-- Enable Row Level Security on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.personal_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.template_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fitness_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.body_weight_entries ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users select own profile" ON public.users
  FOR SELECT TO authenticated USING ((select auth.uid()) = id);
CREATE POLICY "Users insert own profile" ON public.users
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = id);
CREATE POLICY "Users update own profile" ON public.users
  FOR UPDATE TO authenticated USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);

CREATE POLICY "Read standard or own exercises" ON public.exercises
  FOR SELECT TO authenticated USING (is_custom = false OR (select auth.uid()) = user_id);
CREATE POLICY "Insert own custom exercises" ON public.exercises
  FOR INSERT TO authenticated WITH CHECK (is_custom = true AND (select auth.uid()) = user_id);
CREATE POLICY "Update own custom exercises" ON public.exercises
  FOR UPDATE TO authenticated USING (is_custom = true AND (select auth.uid()) = user_id)
  WITH CHECK (is_custom = true AND (select auth.uid()) = user_id);
CREATE POLICY "Delete own custom exercises" ON public.exercises
  FOR DELETE TO authenticated USING (is_custom = true AND (select auth.uid()) = user_id);

CREATE POLICY "Manage own workout sessions" ON public.workout_sessions
  FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Manage own workout exercises" ON public.workout_exercises
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.workout_sessions ws
      WHERE ws.id = workout_session_id AND ws.user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workout_sessions ws
      WHERE ws.id = workout_session_id AND ws.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Manage own workout sets" ON public.workout_sets
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.workout_exercises we
      JOIN public.workout_sessions ws ON ws.id = we.workout_session_id
      WHERE we.id = workout_exercise_id AND ws.user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workout_exercises we
      JOIN public.workout_sessions ws ON ws.id = we.workout_session_id
      WHERE we.id = workout_exercise_id AND ws.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Manage own personal records" ON public.personal_records
  FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Manage own workout templates" ON public.workout_templates
  FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Manage own template exercises" ON public.template_exercises
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.workout_templates wt
      WHERE wt.id = template_id AND wt.user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.workout_templates wt
      WHERE wt.id = template_id AND wt.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Manage own fitness goals" ON public.fitness_goals
  FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Manage own body weight entries" ON public.body_weight_entries
  FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

-- Auto-create public.users profile on auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, display_name, preferred_unit, timezone)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(COALESCE(NEW.email, 'Athlete'), '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'preferred_unit', 'kg'),
    COALESCE(NEW.raw_user_meta_data->>'timezone', 'UTC')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Storage bucket for exercise media
INSERT INTO storage.buckets (id, name, public)
VALUES ('exercise-media', 'exercise-media', true)
ON CONFLICT (id) DO NOTHING;
