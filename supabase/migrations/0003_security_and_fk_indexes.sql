-- Security & Performance Hardening
-- 1. Revoke direct RPC execution of trigger-only SECURITY DEFINER function handle_new_user
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM anon;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM authenticated;

-- 2. Add covering indexes for foreign keys flagged by Supabase performance advisor
CREATE INDEX IF NOT EXISTS idx_fitness_goals_exercise ON public.fitness_goals(exercise_id);
CREATE INDEX IF NOT EXISTS idx_personal_records_exercise ON public.personal_records(exercise_id);
CREATE INDEX IF NOT EXISTS idx_personal_records_workout_set ON public.personal_records(workout_set_id);
CREATE INDEX IF NOT EXISTS idx_template_exercises_exercise ON public.template_exercises(exercise_id);
