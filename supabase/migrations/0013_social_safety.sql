-- Social Safety: User Blocking & Reporting (App Store 1.2 / Play Store UGC Compliance)

CREATE TABLE IF NOT EXISTS public.user_blocks (
  blocker_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CONSTRAINT user_blocks_not_self CHECK (blocker_id <> blocked_id)
);

CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked ON public.user_blocks(blocked_id);

ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Manage own user blocks" ON public.user_blocks;
CREATE POLICY "Manage own user blocks" ON public.user_blocks
  FOR ALL TO authenticated
  USING ((select auth.uid()) = blocker_id)
  WITH CHECK ((select auth.uid()) = blocker_id);

CREATE TABLE IF NOT EXISTS public.user_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reported_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reason text NOT NULL,
  details text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_reports_not_self CHECK (reporter_id <> reported_user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_reports_reporter ON public.user_reports(reporter_id);

ALTER TABLE public.user_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Insert own user reports" ON public.user_reports;
CREATE POLICY "Insert own user reports" ON public.user_reports
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = reporter_id);

DROP POLICY IF EXISTS "View own user reports" ON public.user_reports;
CREATE POLICY "View own user reports" ON public.user_reports
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = reporter_id);

CREATE OR REPLACE FUNCTION public.block_gym_bro(p_target_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me uuid := auth.uid();
BEGIN
  IF v_me IS NULL OR p_target_id IS NULL OR v_me = p_target_id THEN
    RETURN;
  END IF;

  INSERT INTO public.user_blocks (blocker_id, blocked_id)
  VALUES (v_me, p_target_id)
  ON CONFLICT (blocker_id, blocked_id) DO NOTHING;

  DELETE FROM public.friendships
  WHERE (requester_id = v_me AND addressee_id = p_target_id)
     OR (addressee_id = v_me AND requester_id = p_target_id);
END;
$$;

REVOKE ALL ON FUNCTION public.block_gym_bro(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.block_gym_bro(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.report_gym_bro(
  p_target_id uuid,
  p_reason text,
  p_details text DEFAULT ''
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me uuid := auth.uid();
BEGIN
  IF v_me IS NULL OR p_target_id IS NULL OR v_me = p_target_id THEN
    RETURN;
  END IF;

  INSERT INTO public.user_reports (reporter_id, reported_user_id, reason, details)
  VALUES (v_me, p_target_id, COALESCE(NULLIF(trim(p_reason), ''), 'Inappropriate behavior'), COALESCE(p_details, ''));
END;
$$;

REVOKE ALL ON FUNCTION public.report_gym_bro(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.report_gym_bro(uuid, text, text) TO authenticated;
