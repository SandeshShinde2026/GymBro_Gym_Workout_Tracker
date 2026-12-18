-- Fix PL/pgSQL ambiguous column references in RETURNS TABLE functions (#variable_conflict use_column + explicit aliases)

CREATE OR REPLACE FUNCTION public.search_gym_bros(p_query text)
RETURNS TABLE (
  user_id uuid,
  display_name text,
  username text,
  friendship_id uuid,
  relation_status text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_me uuid := (select auth.uid());
  v_clean text := lower(ltrim(trim(COALESCE(p_query, '')), '@'));
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF length(v_clean) < 2 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    u.id AS user_id,
    u.display_name,
    u.username,
    f.id AS friendship_id,
    CASE
      WHEN f.id IS NULL THEN 'none'
      WHEN f.status = 'accepted' THEN 'accepted'
      WHEN f.status = 'rejected' THEN 'rejected'
      WHEN f.status = 'pending' AND f.requester_id = v_me THEN 'pending_sent'
      WHEN f.status = 'pending' AND f.addressee_id = v_me THEN 'pending_received'
      ELSE 'none'
    END AS relation_status
  FROM public.users u
  LEFT JOIN public.friendships f
    ON LEAST(f.requester_id, f.addressee_id) = LEAST(v_me, u.id)
   AND GREATEST(f.requester_id, f.addressee_id) = GREATEST(v_me, u.id)
  WHERE u.id <> v_me
    AND (
      lower(COALESCE(u.username, '')) LIKE '%' || v_clean || '%'
      OR lower(COALESCE(u.display_name, '')) LIKE '%' || v_clean || '%'
      OR lower(COALESCE(u.email, '')) = v_clean
    )
  ORDER BY
    CASE
      WHEN lower(COALESCE(u.username, '')) = v_clean OR lower(COALESCE(u.email, '')) = v_clean THEN 0
      WHEN lower(COALESCE(u.username, '')) LIKE v_clean || '%' THEN 1
      ELSE 2
    END,
    u.display_name ASC
  LIMIT 20;
END;
$$;

CREATE OR REPLACE FUNCTION public.list_gym_bros()
RETURNS TABLE (
  friendship_id uuid,
  user_id uuid,
  display_name text,
  username text,
  share_stats_with_bros boolean,
  status text,
  direction text,
  created_at timestamptz,
  responded_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_me uuid := (select auth.uid());
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  RETURN QUERY
  SELECT
    f.id AS friendship_id,
    u.id AS user_id,
    u.display_name,
    u.username,
    u.share_stats_with_bros,
    f.status,
    CASE
      WHEN f.status = 'accepted' THEN 'accepted'
      WHEN f.requester_id = v_me THEN 'outgoing'
      ELSE 'incoming'
    END AS direction,
    f.created_at,
    f.responded_at
  FROM public.friendships f
  JOIN public.users u
    ON u.id = CASE WHEN f.requester_id = v_me THEN f.addressee_id ELSE f.requester_id END
  WHERE (f.requester_id = v_me OR f.addressee_id = v_me)
    AND f.status IN ('pending', 'accepted')
  ORDER BY f.updated_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_squad_leaderboard(p_range text DEFAULT '30d')
RETURNS TABLE (
  user_id uuid,
  display_name text,
  username text,
  is_self boolean,
  workouts_count integer,
  total_volume_kg numeric,
  total_sets integer,
  current_streak integer,
  pr_count integer,
  big3_total_kg numeric,
  latest_bodyweight_kg numeric,
  avg_progression_pct numeric
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_me uuid := (select auth.uid());
  v_start date := public._range_start_date(p_range);
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  RETURN QUERY
  WITH cohort AS (
    SELECT u.id AS member_id, u.display_name AS member_name, u.username AS member_username, true AS member_is_self
    FROM public.users u
    WHERE u.id = v_me
    UNION
    SELECT u.id AS member_id, u.display_name AS member_name, u.username AS member_username, false AS member_is_self
    FROM public.friendships f
    JOIN public.users u
      ON u.id = CASE WHEN f.requester_id = v_me THEN f.addressee_id ELSE f.requester_id END
    WHERE (f.requester_id = v_me OR f.addressee_id = v_me)
      AND f.status = 'accepted'
      AND u.share_stats_with_bros = true
  ),
  session_stats AS (
    SELECT
      ws.user_id AS member_id,
      COUNT(DISTINCT ws.id)::integer AS workouts_count,
      COALESCE(SUM(CASE WHEN s.set_type <> 'warmup' AND s.is_completed THEN s.weight * s.actual_reps ELSE 0 END), 0)::numeric AS total_volume_kg,
      COUNT(CASE WHEN s.set_type <> 'warmup' AND s.is_completed THEN s.id END)::integer AS total_sets
    FROM public.workout_sessions ws
    LEFT JOIN public.workout_exercises we
      ON we.workout_session_id = ws.id AND we.deleted_at IS NULL
    LEFT JOIN public.workout_sets s
      ON s.workout_exercise_id = we.id AND s.deleted_at IS NULL
    WHERE ws.user_id IN (SELECT c2.member_id FROM cohort c2)
      AND ws.status = 'completed'
      AND ws.deleted_at IS NULL
      AND (v_start IS NULL OR ws.workout_date >= v_start)
    GROUP BY ws.user_id
  ),
  pr_stats AS (
    SELECT
      pr.user_id AS member_id,
      COUNT(*)::integer AS pr_count
    FROM public.personal_records pr
    WHERE pr.user_id IN (SELECT c2.member_id FROM cohort c2)
      AND (v_start IS NULL OR pr.achieved_at::date >= v_start)
    GROUP BY pr.user_id
  ),
  big3_stats AS (
    SELECT
      pr.user_id AS member_id,
      (
        COALESCE(MAX(CASE WHEN pr.exercise_id IN (
          '10000000-0000-4000-8000-000000000040',
          '10000000-0000-4000-8000-000000000291',
          '10000000-0000-4000-8000-000000000297'
        ) THEN pr.value END), 0)
        + COALESCE(MAX(CASE WHEN pr.exercise_id IN (
          '10000000-0000-4000-8000-000000000001',
          '10000000-0000-4000-8000-000000000101',
          '10000000-0000-4000-8000-000000000106'
        ) THEN pr.value END), 0)
        + COALESCE(MAX(CASE WHEN pr.exercise_id IN (
          '10000000-0000-4000-8000-000000000013',
          '10000000-0000-4000-8000-000000000168',
          '10000000-0000-4000-8000-000000000169'
        ) THEN pr.value END), 0)
      )::numeric AS big3_total_kg
    FROM public.personal_records pr
    WHERE pr.user_id IN (SELECT c2.member_id FROM cohort c2)
      AND pr.record_type = 'estimated_1rm'
    GROUP BY pr.user_id
  ),
  bw_latest AS (
    SELECT DISTINCT ON (bw.user_id)
      bw.user_id AS member_id,
      bw.weight::numeric AS latest_bodyweight_kg
    FROM public.body_weight_entries bw
    WHERE bw.user_id IN (SELECT c2.member_id FROM cohort c2)
      AND bw.deleted_at IS NULL
    ORDER BY bw.user_id, bw.recorded_at DESC, bw.created_at DESC
  ),
  ex_session_e1rm AS (
    SELECT
      ws.user_id AS member_id,
      we.exercise_id,
      ws.workout_date,
      MAX(s.weight * (1.0 + LEAST(s.actual_reps, 30) / 30.0)) AS session_e1rm
    FROM public.workout_sessions ws
    JOIN public.workout_exercises we
      ON we.workout_session_id = ws.id AND we.deleted_at IS NULL
    JOIN public.workout_sets s
      ON s.workout_exercise_id = we.id AND s.deleted_at IS NULL
    WHERE ws.user_id IN (SELECT c2.member_id FROM cohort c2)
      AND ws.status = 'completed'
      AND ws.deleted_at IS NULL
      AND s.is_completed = true
      AND s.set_type <> 'warmup'
      AND s.weight > 0
      AND s.actual_reps > 0
      AND (v_start IS NULL OR ws.workout_date >= v_start)
    GROUP BY ws.user_id, we.exercise_id, ws.workout_date
  ),
  ex_progression AS (
    SELECT
      es.member_id,
      es.exercise_id,
      (ARRAY_AGG(es.session_e1rm ORDER BY es.workout_date ASC))[1] AS first_e1rm,
      (ARRAY_AGG(es.session_e1rm ORDER BY es.workout_date DESC))[1] AS last_e1rm
    FROM ex_session_e1rm es
    GROUP BY es.member_id, es.exercise_id
    HAVING COUNT(*) >= 2
  ),
  prog_stats AS (
    SELECT
      ep.member_id,
      ROUND(AVG(CASE WHEN ep.first_e1rm > 0 THEN ((ep.last_e1rm - ep.first_e1rm) / ep.first_e1rm) * 100.0 ELSE 0 END), 1)::numeric AS avg_progression_pct
    FROM ex_progression ep
    GROUP BY ep.member_id
  )
  SELECT
    c.member_id AS user_id,
    c.member_name AS display_name,
    c.member_username AS username,
    c.member_is_self AS is_self,
    COALESCE(ss.workouts_count, 0) AS workouts_count,
    COALESCE(ss.total_volume_kg, 0) AS total_volume_kg,
    COALESCE(ss.total_sets, 0) AS total_sets,
    public._get_user_streak(c.member_id) AS current_streak,
    COALESCE(prs.pr_count, 0) AS pr_count,
    ROUND(COALESCE(b3.big3_total_kg, 0), 1) AS big3_total_kg,
    bwl.latest_bodyweight_kg,
    COALESCE(pg.avg_progression_pct, 0) AS avg_progression_pct
  FROM cohort c
  LEFT JOIN session_stats ss ON ss.member_id = c.member_id
  LEFT JOIN pr_stats prs ON prs.member_id = c.member_id
  LEFT JOIN big3_stats b3 ON b3.member_id = c.member_id
  LEFT JOIN bw_latest bwl ON bwl.member_id = c.member_id
  LEFT JOIN prog_stats pg ON pg.member_id = c.member_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_bro_exercise_timeline(
  p_bro_id uuid,
  p_exercise_id uuid,
  p_range text DEFAULT '90d'
)
RETURNS TABLE (
  workout_date date,
  my_best_e1rm_kg numeric,
  bro_best_e1rm_kg numeric,
  my_max_weight_kg numeric,
  bro_max_weight_kg numeric
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_me uuid := (select auth.uid());
  v_start date := public._range_start_date(p_range);
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.friendships f
    JOIN public.users u
      ON u.id = CASE WHEN f.requester_id = v_me THEN f.addressee_id ELSE f.requester_id END
    WHERE (f.requester_id = v_me OR f.addressee_id = v_me)
      AND f.status = 'accepted'
      AND u.id = p_bro_id
      AND u.share_stats_with_bros = true
  ) THEN
    RETURN;
  END IF;

  RETURN QUERY
  WITH points AS (
    SELECT
      ws.user_id,
      ws.workout_date,
      MAX(s.weight * (1.0 + LEAST(s.actual_reps, 30) / 30.0))::numeric AS best_e1rm,
      MAX(s.weight)::numeric AS max_weight
    FROM public.workout_sessions ws
    JOIN public.workout_exercises we ON we.workout_session_id = ws.id AND we.deleted_at IS NULL
    JOIN public.workout_sets s ON s.workout_exercise_id = we.id AND s.deleted_at IS NULL
    WHERE ws.user_id IN (v_me, p_bro_id)
      AND we.exercise_id = p_exercise_id
      AND ws.status = 'completed'
      AND ws.deleted_at IS NULL
      AND s.is_completed = true
      AND s.set_type <> 'warmup'
      AND s.weight > 0
      AND s.actual_reps > 0
      AND (v_start IS NULL OR ws.workout_date >= v_start)
    GROUP BY ws.user_id, ws.workout_date
  ),
  all_dates AS (
    SELECT DISTINCT p.workout_date FROM points p
  )
  SELECT
    d.workout_date,
    ROUND(m.best_e1rm, 1) AS my_best_e1rm_kg,
    ROUND(b.best_e1rm, 1) AS bro_best_e1rm_kg,
    ROUND(m.max_weight, 1) AS my_max_weight_kg,
    ROUND(b.max_weight, 1) AS bro_max_weight_kg
  FROM all_dates d
  LEFT JOIN points m ON m.workout_date = d.workout_date AND m.user_id = v_me
  LEFT JOIN points b ON b.workout_date = d.workout_date AND b.user_id = p_bro_id
  ORDER BY d.workout_date ASC;
END;
$$;
