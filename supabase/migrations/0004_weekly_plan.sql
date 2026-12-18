-- 7-Day Weekly Workout Plan Tables & RLS
CREATE TABLE IF NOT EXISTS public.weekly_plan_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  day_of_week integer NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  day_name text NOT NULL DEFAULT '',
  is_rest_day boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, day_of_week)
);

CREATE INDEX IF NOT EXISTS idx_weekly_plan_days_user ON public.weekly_plan_days(user_id);

CREATE TABLE IF NOT EXISTS public.weekly_plan_exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  weekly_plan_day_id uuid NOT NULL REFERENCES public.weekly_plan_days(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE RESTRICT,
  exercise_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_weekly_plan_exercises_day ON public.weekly_plan_exercises(weekly_plan_day_id);
CREATE INDEX IF NOT EXISTS idx_weekly_plan_exercises_exercise ON public.weekly_plan_exercises(exercise_id);

ALTER TABLE public.weekly_plan_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_plan_exercises ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Manage own weekly plan days" ON public.weekly_plan_days
  FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Manage own weekly plan exercises" ON public.weekly_plan_exercises
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.weekly_plan_days wpd
      WHERE wpd.id = weekly_plan_day_id AND wpd.user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.weekly_plan_days wpd
      WHERE wpd.id = weekly_plan_day_id AND wpd.user_id = (select auth.uid())
    )
  );
