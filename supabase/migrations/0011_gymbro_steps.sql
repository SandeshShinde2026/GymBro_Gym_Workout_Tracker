-- GymBro Step Leaderboard & Head-to-Head Step Comparison RPCs + RLS

DROP POLICY IF EXISTS "GymBros can read shared daily steps" ON public.daily_steps;
CREATE POLICY "GymBros can read shared daily steps" ON public.daily_steps
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.users u
      JOIN public.friendships f
        ON f.status = 'accepted'
       AND (
         (f.requester_id = (select auth.uid()) AND f.addressee_id = daily_steps.user_id)
         OR
         (f.addressee_id = (select auth.uid()) AND f.requester_id = daily_steps.user_id)
       )
      WHERE u.id = daily_steps.user_id
        AND u.share_stats_with_bros = true
    )
  );

-- 1. GymBro Steps Leaderboard RPC (Today | Yesterday | Week | Month)
CREATE OR REPLACE FUNCTION public.get_gymbro_steps_leaderboard(
  p_period text DEFAULT 'today',
  p_today date DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  user_id uuid,
  display_name text,
  username text,
  is_me boolean,
  steps bigint,
  goal integer,
  updated_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_start date;
  v_end date;
BEGIN
  IF v_me IS NULL THEN
    RETURN;
  END IF;

  IF p_period = 'yesterday' THEN
    v_start := p_today - 1;
    v_end := p_today - 1;
  ELSIF p_period = 'week' THEN
    v_start := date_trunc('week', p_today::timestamp)::date;
    v_end := p_today;
  ELSIF p_period = 'month' THEN
    v_start := date_trunc('month', p_today::timestamp)::date;
    v_end := p_today;
  ELSE
    v_start := p_today;
    v_end := p_today;
  END IF;

  RETURN QUERY
  WITH squad AS (
    SELECT v_me AS uid, true AS is_self
    UNION
    SELECT
      CASE WHEN f.requester_id = v_me THEN f.addressee_id ELSE f.requester_id END AS uid,
      false AS is_self
    FROM public.friendships f
    JOIN public.users u
      ON u.id = CASE WHEN f.requester_id = v_me THEN f.addressee_id ELSE f.requester_id END
    WHERE f.status = 'accepted'
      AND (f.requester_id = v_me OR f.addressee_id = v_me)
      AND u.share_stats_with_bros = true
  )
  SELECT
    u.id AS user_id,
    u.display_name,
    u.username,
    s.is_self AS is_me,
    COALESCE(SUM(ds.steps), 0)::bigint AS steps,
    COALESCE(MAX(ds.goal), 10000)::integer AS goal,
    MAX(ds.updated_at) AS updated_at
  FROM squad s
  JOIN public.users u ON u.id = s.uid
  LEFT JOIN public.daily_steps ds
    ON ds.user_id = u.id
   AND ds.date >= v_start
   AND ds.date <= v_end
  GROUP BY u.id, u.display_name, u.username, s.is_self
  ORDER BY steps DESC, s.is_self DESC, u.display_name ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_gymbro_steps_leaderboard(text, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_gymbro_steps_leaderboard(text, date) TO authenticated;

-- 2. Head-to-Head Step Comparison RPC (Today, Yesterday, 7D Avg, Best Day, Best Week, Days Won, Longest Win Streak)
CREATE OR REPLACE FUNCTION public.get_gymbro_step_comparison(
  p_bro_id uuid,
  p_today date DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  my_today integer,
  bro_today integer,
  my_yesterday integer,
  bro_yesterday integer,
  my_7d_avg numeric,
  bro_7d_avg numeric,
  my_best_day integer,
  bro_best_day integer,
  my_best_week bigint,
  bro_best_week bigint,
  my_days_won integer,
  bro_days_won integer,
  my_longest_win_streak integer,
  bro_longest_win_streak integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_is_bro boolean := false;
  v_bro_shares boolean := false;
  v_my_today integer := 0;
  v_bro_today integer := 0;
  v_my_yesterday integer := 0;
  v_bro_yesterday integer := 0;
  v_my_7d_avg numeric := 0;
  v_bro_7d_avg numeric := 0;
  v_my_best_day integer := 0;
  v_bro_best_day integer := 0;
  v_my_best_week bigint := 0;
  v_bro_best_week bigint := 0;
  v_my_days_won integer := 0;
  v_bro_days_won integer := 0;
  v_my_streak integer := 0;
  v_bro_streak integer := 0;
  v_cur_my integer := 0;
  v_cur_bro integer := 0;
  v_prev_date date := NULL;
  rec record;
BEGIN
  IF v_me IS NULL THEN
    RETURN;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.friendships f
    WHERE f.status = 'accepted'
      AND (
        (f.requester_id = v_me AND f.addressee_id = p_bro_id)
        OR
        (f.addressee_id = v_me AND f.requester_id = p_bro_id)
      )
  ) INTO v_is_bro;

  IF NOT v_is_bro THEN
    RETURN;
  END IF;

  SELECT share_stats_with_bros INTO v_bro_shares
  FROM public.users WHERE id = p_bro_id;

  IF NOT COALESCE(v_bro_shares, false) THEN
    RETURN;
  END IF;

  SELECT COALESCE(steps, 0) INTO v_my_today
  FROM public.daily_steps WHERE user_id = v_me AND date = p_today;
  SELECT COALESCE(steps, 0) INTO v_bro_today
  FROM public.daily_steps WHERE user_id = p_bro_id AND date = p_today;

  SELECT COALESCE(steps, 0) INTO v_my_yesterday
  FROM public.daily_steps WHERE user_id = v_me AND date = p_today - 1;
  SELECT COALESCE(steps, 0) INTO v_bro_yesterday
  FROM public.daily_steps WHERE user_id = p_bro_id AND date = p_today - 1;

  SELECT ROUND(COALESCE(SUM(steps), 0)::numeric / 7.0, 1) INTO v_my_7d_avg
  FROM public.daily_steps WHERE user_id = v_me AND date >= p_today - 6 AND date <= p_today;
  SELECT ROUND(COALESCE(SUM(steps), 0)::numeric / 7.0, 1) INTO v_bro_7d_avg
  FROM public.daily_steps WHERE user_id = p_bro_id AND date >= p_today - 6 AND date <= p_today;

  SELECT COALESCE(MAX(steps), 0) INTO v_my_best_day
  FROM public.daily_steps WHERE user_id = v_me;
  SELECT COALESCE(MAX(steps), 0) INTO v_bro_best_day
  FROM public.daily_steps WHERE user_id = p_bro_id;

  SELECT COALESCE(MAX(wk_sum), 0) INTO v_my_best_week
  FROM (
    SELECT SUM(steps) AS wk_sum
    FROM public.daily_steps
    WHERE user_id = v_me
    GROUP BY date_trunc('week', date::timestamp)
  ) t;

  SELECT COALESCE(MAX(wk_sum), 0) INTO v_bro_best_week
  FROM (
    SELECT SUM(steps) AS wk_sum
    FROM public.daily_steps
    WHERE user_id = p_bro_id
    GROUP BY date_trunc('week', date::timestamp)
  ) t;

  -- Daily win tally & longest consecutive win streak (completed or active days with >0 steps)
  FOR rec IN
    SELECT
      d.date,
      COALESCE(MAX(CASE WHEN d.user_id = v_me THEN d.steps END), 0) AS my_s,
      COALESCE(MAX(CASE WHEN d.user_id = p_bro_id THEN d.steps END), 0) AS bro_s
    FROM public.daily_steps d
    WHERE d.user_id IN (v_me, p_bro_id)
      AND d.date <= p_today
    GROUP BY d.date
    HAVING COALESCE(MAX(d.steps), 0) > 0
    ORDER BY d.date ASC
  LOOP
    IF rec.my_s > rec.bro_s THEN
      v_my_days_won := v_my_days_won + 1;
      IF v_prev_date IS NOT NULL AND rec.date = v_prev_date + 1 THEN
        v_cur_my := v_cur_my + 1;
      ELSE
        v_cur_my := 1;
      END IF;
      v_cur_bro := 0;
      IF v_cur_my > v_my_streak THEN v_my_streak := v_cur_my; END IF;
    ELSIF rec.bro_s > rec.my_s THEN
      v_bro_days_won := v_bro_days_won + 1;
      IF v_prev_date IS NOT NULL AND rec.date = v_prev_date + 1 THEN
        v_cur_bro := v_cur_bro + 1;
      ELSE
        v_cur_bro := 1;
      END IF;
      v_cur_my := 0;
      IF v_cur_bro > v_bro_streak THEN v_bro_streak := v_cur_bro; END IF;
    ELSE
      v_cur_my := 0;
      v_cur_bro := 0;
    END IF;
    v_prev_date := rec.date;
  END LOOP;

  RETURN QUERY SELECT
    COALESCE(v_my_today, 0),
    COALESCE(v_bro_today, 0),
    COALESCE(v_my_yesterday, 0),
    COALESCE(v_bro_yesterday, 0),
    COALESCE(v_my_7d_avg, 0),
    COALESCE(v_bro_7d_avg, 0),
    COALESCE(v_my_best_day, 0),
    COALESCE(v_bro_best_day, 0),
    COALESCE(v_my_best_week, 0),
    COALESCE(v_bro_best_week, 0),
    COALESCE(v_my_days_won, 0),
    COALESCE(v_bro_days_won, 0),
    COALESCE(v_my_streak, 0),
    COALESCE(v_bro_streak, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.get_gymbro_step_comparison(uuid, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_gymbro_step_comparison(uuid, date) TO authenticated;
