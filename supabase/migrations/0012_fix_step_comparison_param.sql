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
