-- Daily OS-Level Step Counter Table & RLS
CREATE TABLE IF NOT EXISTS public.daily_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  date date NOT NULL,
  steps integer NOT NULL DEFAULT 0 CHECK (steps >= 0),
  goal integer NOT NULL DEFAULT 10000 CHECK (goal > 0),
  source text NOT NULL DEFAULT 'sensor' CHECK (source IN ('healthkit', 'fused_android', 'sensor', 'health_connect')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, date)
);

CREATE INDEX IF NOT EXISTS idx_daily_steps_user_date
  ON public.daily_steps(user_id, date DESC);

ALTER TABLE public.daily_steps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Manage own daily steps" ON public.daily_steps
  FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);
