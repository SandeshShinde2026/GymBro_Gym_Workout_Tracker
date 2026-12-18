-- Gym Bros Social Features: Usernames, Friendships, Privacy, Leaderboards & Head-to-Head RPCs

-- 1. Extend public.users with searchable @username handle and privacy toggle
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS username text,
  ADD COLUMN IF NOT EXISTS share_stats_with_bros boolean NOT NULL DEFAULT true;

-- Backfill clean unique usernames for existing accounts missing one
WITH ranked AS (
  SELECT
    id,
    COALESCE(
      NULLIF(regexp_replace(lower(split_part(email, '@', 1)), '[^a-z0-9_]', '', 'g'), ''),
      'athlete'
    ) AS base_slug,
    ROW_NUMBER() OVER (
      PARTITION BY COALESCE(
        NULLIF(regexp_replace(lower(split_part(email, '@', 1)), '[^a-z0-9_]', '', 'g'), ''),
        'athlete'
      )
      ORDER BY created_at ASC, id ASC
    ) AS rn
  FROM public.users
  WHERE username IS NULL
)
UPDATE public.users u
SET username = CASE
  WHEN r.rn = 1 THEN r.base_slug
  ELSE r.base_slug || '_' || substr(replace(u.id::text, '-', ''), 1, 4)
END
FROM ranked r
WHERE u.id = r.id;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower
  ON public.users (lower(username))
  WHERE username IS NOT NULL;

-- Update handle_new_user() trigger to assign a unique default @username on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_base text;
  v_candidate text;
BEGIN
  v_base := COALESCE(
    NULLIF(regexp_replace(lower(COALESCE(NEW.raw_user_meta_data->>'username', split_part(COALESCE(NEW.email, 'athlete'), '@', 1))), '[^a-z0-9_]', '', 'g'), ''),
    'athlete'
  );
  v_candidate := v_base;
  IF EXISTS (SELECT 1 FROM public.users WHERE lower(username) = lower(v_candidate)) THEN
    v_candidate := v_base || '_' || substr(replace(NEW.id::text, '-', ''), 1, 4);
  END IF;

  INSERT INTO public.users (id, email, display_name, username, preferred_unit, timezone)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(COALESCE(NEW.email, 'Athlete'), '@', 1)),
    v_candidate,
    COALESCE(NEW.raw_user_meta_data->>'preferred_unit', 'kg'),
    COALESCE(NEW.raw_user_meta_data->>'timezone', 'UTC')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- 2. Friendships Table & RLS
CREATE TABLE IF NOT EXISTS public.friendships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  addressee_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  CONSTRAINT friendships_not_self CHECK (requester_id <> addressee_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_friendships_pair
  ON public.friendships (LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id));

CREATE INDEX IF NOT EXISTS idx_friendships_requester
  ON public.friendships (requester_id, status);

CREATE INDEX IF NOT EXISTS idx_friendships_addressee
  ON public.friendships (addressee_id, status);

ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Select own friendships" ON public.friendships;
CREATE POLICY "Select own friendships" ON public.friendships
  FOR SELECT TO authenticated
  USING ((select auth.uid()) IN (requester_id, addressee_id));

DROP POLICY IF EXISTS "Create friend request" ON public.friendships;
CREATE POLICY "Create friend request" ON public.friendships
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = requester_id AND status = 'pending');

DROP POLICY IF EXISTS "Update own friendships" ON public.friendships;
CREATE POLICY "Update own friendships" ON public.friendships
  FOR UPDATE TO authenticated
  USING (
    (select auth.uid()) = addressee_id
    OR (select auth.uid()) = requester_id
  )
  WITH CHECK (
    (select auth.uid()) IN (requester_id, addressee_id)
  );

DROP POLICY IF EXISTS "Delete own friendships" ON public.friendships;
CREATE POLICY "Delete own friendships" ON public.friendships
  FOR DELETE TO authenticated
  USING ((select auth.uid()) IN (requester_id, addressee_id));

-- 3. Range cutoff helper
CREATE OR REPLACE FUNCTION public._range_start_date(p_range text)
RETURNS date
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_range
    WHEN '7d' THEN (CURRENT_DATE - INTERVAL '6 days')::date
    WHEN '30d' THEN (CURRENT_DATE - INTERVAL '29 days')::date
    WHEN '90d' THEN (CURRENT_DATE - INTERVAL '89 days')::date
    WHEN '1y' THEN (CURRENT_DATE - INTERVAL '364 days')::date
    ELSE NULL::date
  END;
$$;

-- 4. Current workout streak helper
CREATE OR REPLACE FUNCTION public._get_user_streak(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_dates date[];
  v_cursor date;
  v_streak integer := 0;
BEGIN
  SELECT ARRAY_AGG(DISTINCT workout_date ORDER BY workout_date DESC)
  INTO v_dates
  FROM public.workout_sessions
  WHERE user_id = p_user_id
    AND status = 'completed'
    AND deleted_at IS NULL;

  IF v_dates IS NULL OR array_length(v_dates, 1) IS NULL THEN
    RETURN 0;
  END IF;

  IF v_dates[1] = CURRENT_DATE THEN
    v_cursor := CURRENT_DATE;
  ELSIF v_dates[1] = CURRENT_DATE - 1 THEN
    v_cursor := CURRENT_DATE - 1;
  ELSE
    RETURN 0;
  END IF;

  WHILE v_cursor = ANY(v_dates) LOOP
    v_streak := v_streak + 1;
    v_cursor := v_cursor - 1;
  END LOOP;

  RETURN v_streak;
END;
$$;

-- 5. Search Gym Bros (matches username, display_name, or exact email without exposing user directory)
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

-- 6. List all Gym Bros and pending friend requests for current user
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

-- 7. Squad Leaderboard RPC (You + Accepted Gym Bros sharing stats)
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
DECLARE
  v_me uuid := (select auth.uid());
  v_start date := public._range_start_date(p_range);
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  RETURN QUERY
  WITH cohort AS (
    SELECT u.id, u.display_name, u.username, true AS is_self
    FROM public.users u
    WHERE u.id = v_me
    UNION
    SELECT u.id, u.display_name, u.username, false AS is_self
    FROM public.friendships f
    JOIN public.users u
      ON u.id = CASE WHEN f.requester_id = v_me THEN f.addressee_id ELSE f.requester_id END
    WHERE (f.requester_id = v_me OR f.addressee_id = v_me)
      AND f.status = 'accepted'
      AND u.share_stats_with_bros = true
  ),
  session_stats AS (
    SELECT
      ws.user_id,
      COUNT(DISTINCT ws.id)::integer AS workouts_count,
      COALESCE(SUM(CASE WHEN s.set_type <> 'warmup' AND s.is_completed THEN s.weight * s.actual_reps ELSE 0 END), 0)::numeric AS total_volume_kg,
      COUNT(CASE WHEN s.set_type <> 'warmup' AND s.is_completed THEN s.id END)::integer AS total_sets
    FROM public.workout_sessions ws
    LEFT JOIN public.workout_exercises we
      ON we.workout_session_id = ws.id AND we.deleted_at IS NULL
    LEFT JOIN public.workout_sets s
      ON s.workout_exercise_id = we.id AND s.deleted_at IS NULL
    WHERE ws.user_id IN (SELECT id FROM cohort)
      AND ws.status = 'completed'
      AND ws.deleted_at IS NULL
      AND (v_start IS NULL OR ws.workout_date >= v_start)
    GROUP BY ws.user_id
  ),
  pr_stats AS (
    SELECT
      pr.user_id,
      COUNT(*)::integer AS pr_count
    FROM public.personal_records pr
    WHERE pr.user_id IN (SELECT id FROM cohort)
      AND (v_start IS NULL OR pr.achieved_at::date >= v_start)
    GROUP BY pr.user_id
  ),
  big3_stats AS (
    SELECT
      pr.user_id,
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
    WHERE pr.user_id IN (SELECT id FROM cohort)
      AND pr.record_type = 'estimated_1rm'
    GROUP BY pr.user_id
  ),
  bw_latest AS (
    SELECT DISTINCT ON (bw.user_id)
      bw.user_id,
      bw.weight::numeric AS latest_bodyweight_kg
    FROM public.body_weight_entries bw
    WHERE bw.user_id IN (SELECT id FROM cohort)
      AND bw.deleted_at IS NULL
    ORDER BY bw.user_id, bw.recorded_at DESC, bw.created_at DESC
  ),
  ex_session_e1rm AS (
    SELECT
      ws.user_id,
      we.exercise_id,
      ws.workout_date,
      MAX(s.weight * (1.0 + LEAST(s.actual_reps, 30) / 30.0)) AS session_e1rm
    FROM public.workout_sessions ws
    JOIN public.workout_exercises we
      ON we.workout_session_id = ws.id AND we.deleted_at IS NULL
    JOIN public.workout_sets s
      ON s.workout_exercise_id = we.id AND s.deleted_at IS NULL
    WHERE ws.user_id IN (SELECT id FROM cohort)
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
      user_id,
      exercise_id,
      (ARRAY_AGG(session_e1rm ORDER BY workout_date ASC))[1] AS first_e1rm,
      (ARRAY_AGG(session_e1rm ORDER BY workout_date DESC))[1] AS last_e1rm,
      COUNT(*) AS session_cnt
    FROM ex_session_e1rm
    GROUP BY user_id, exercise_id
    HAVING COUNT(*) >= 2
  ),
  prog_stats AS (
    SELECT
      user_id,
      ROUND(AVG(CASE WHEN first_e1rm > 0 THEN ((last_e1rm - first_e1rm) / first_e1rm) * 100.0 ELSE 0 END), 1)::numeric AS avg_progression_pct
    FROM ex_progression
    GROUP BY user_id
  )
  SELECT
    c.id AS user_id,
    c.display_name,
    c.username,
    c.is_self,
    COALESCE(ss.workouts_count, 0) AS workouts_count,
    COALESCE(ss.total_volume_kg, 0) AS total_volume_kg,
    COALESCE(ss.total_sets, 0) AS total_sets,
    public._get_user_streak(c.id) AS current_streak,
    COALESCE(prs.pr_count, 0) AS pr_count,
    ROUND(COALESCE(b3.big3_total_kg, 0), 1) AS big3_total_kg,
    bwl.latest_bodyweight_kg,
    COALESCE(pg.avg_progression_pct, 0) AS avg_progression_pct
  FROM cohort c
  LEFT JOIN session_stats ss ON ss.user_id = c.id
  LEFT JOIN pr_stats prs ON prs.user_id = c.id
  LEFT JOIN big3_stats b3 ON b3.user_id = c.id
  LEFT JOIN bw_latest bwl ON bwl.user_id = c.id
  LEFT JOIN prog_stats pg ON pg.user_id = c.id;
END;
$$;

-- 8. 1-on-1 Head-to-Head Comparison RPC
CREATE OR REPLACE FUNCTION public.get_bro_head_to_head(
  p_bro_id uuid,
  p_range text DEFAULT '30d'
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me uuid := (select auth.uid());
  v_start date := public._range_start_date(p_range);
  v_bro record;
  v_my_summary jsonb;
  v_bro_summary jsonb;
  v_muscle_split jsonb;
  v_battles jsonb;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT u.id, u.display_name, u.username, u.share_stats_with_bros
  INTO v_bro
  FROM public.friendships f
  JOIN public.users u
    ON u.id = CASE WHEN f.requester_id = v_me THEN f.addressee_id ELSE f.requester_id END
  WHERE (f.requester_id = v_me OR f.addressee_id = v_me)
    AND f.status = 'accepted'
    AND u.id = p_bro_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Gym Bro friendship not found';
  END IF;

  IF NOT v_bro.share_stats_with_bros THEN
    RETURN jsonb_build_object(
      'bro', jsonb_build_object(
        'userId', v_bro.id,
        'displayName', v_bro.display_name,
        'username', v_bro.username,
        'shareStatsWithBros', false
      ),
      'mySummary', NULL,
      'broSummary', NULL,
      'muscleSplit', '[]'::jsonb,
      'exerciseBattles', '[]'::jsonb
    );
  END IF;

  SELECT jsonb_build_object(
    'userId', lb.user_id,
    'displayName', lb.display_name,
    'username', lb.username,
    'workoutsCount', lb.workouts_count,
    'totalVolumeKg', lb.total_volume_kg,
    'totalSets', lb.total_sets,
    'currentStreak', lb.current_streak,
    'prCount', lb.pr_count,
    'big3TotalKg', lb.big3_total_kg,
    'latestBodyweightKg', lb.latest_bodyweight_kg,
    'avgProgressionPct', lb.avg_progression_pct
  )
  INTO v_my_summary
  FROM public.get_squad_leaderboard(p_range) lb
  WHERE lb.user_id = v_me;

  SELECT jsonb_build_object(
    'userId', lb.user_id,
    'displayName', lb.display_name,
    'username', lb.username,
    'workoutsCount', lb.workouts_count,
    'totalVolumeKg', lb.total_volume_kg,
    'totalSets', lb.total_sets,
    'currentStreak', lb.current_streak,
    'prCount', lb.pr_count,
    'big3TotalKg', lb.big3_total_kg,
    'latestBodyweightKg', lb.latest_bodyweight_kg,
    'avgProgressionPct', lb.avg_progression_pct
  )
  INTO v_bro_summary
  FROM public.get_squad_leaderboard(p_range) lb
  WHERE lb.user_id = p_bro_id;

  WITH cats AS (
    SELECT unnest(ARRAY['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Full Body']) AS category
  ),
  raw_split AS (
    SELECT
      ex.category,
      ws.user_id,
      COALESCE(SUM(s.weight * s.actual_reps), 0)::numeric AS vol_kg,
      COUNT(s.id)::integer AS set_cnt
    FROM public.workout_sessions ws
    JOIN public.workout_exercises we ON we.workout_session_id = ws.id AND we.deleted_at IS NULL
    JOIN public.exercises ex ON ex.id = we.exercise_id
    JOIN public.workout_sets s ON s.workout_exercise_id = we.id AND s.deleted_at IS NULL
    WHERE ws.user_id IN (v_me, p_bro_id)
      AND ws.status = 'completed'
      AND ws.deleted_at IS NULL
      AND s.is_completed = true
      AND s.set_type <> 'warmup'
      AND (v_start IS NULL OR ws.workout_date >= v_start)
    GROUP BY ex.category, ws.user_id
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'category', c.category,
      'myVolumeKg', COALESCE((SELECT vol_kg FROM raw_split r WHERE r.category = c.category AND r.user_id = v_me), 0),
      'broVolumeKg', COALESCE((SELECT vol_kg FROM raw_split r WHERE r.category = c.category AND r.user_id = p_bro_id), 0),
      'mySets', COALESCE((SELECT set_cnt FROM raw_split r WHERE r.category = c.category AND r.user_id = v_me), 0),
      'broSets', COALESCE((SELECT set_cnt FROM raw_split r WHERE r.category = c.category AND r.user_id = p_bro_id), 0)
    )
  ), '[]'::jsonb)
  INTO v_muscle_split
  FROM cats c;

  WITH set_metrics AS (
    SELECT
      ws.user_id,
      we.exercise_id,
      MAX(s.weight)::numeric AS max_weight_kg,
      MAX(s.actual_reps)::integer AS max_reps,
      MAX(s.weight * (1.0 + LEAST(s.actual_reps, 30) / 30.0))::numeric AS best_e1rm_kg,
      COALESCE(SUM(s.weight * s.actual_reps), 0)::numeric AS total_volume_kg,
      COUNT(s.id)::integer AS sets_count
    FROM public.workout_sessions ws
    JOIN public.workout_exercises we ON we.workout_session_id = ws.id AND we.deleted_at IS NULL
    JOIN public.workout_sets s ON s.workout_exercise_id = we.id AND s.deleted_at IS NULL
    WHERE ws.user_id IN (v_me, p_bro_id)
      AND ws.status = 'completed'
      AND ws.deleted_at IS NULL
      AND s.is_completed = true
      AND s.set_type <> 'warmup'
      AND (v_start IS NULL OR ws.workout_date >= v_start)
    GROUP BY ws.user_id, we.exercise_id
  ),
  shared_ids AS (
    SELECT DISTINCT exercise_id FROM set_metrics
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'exerciseId', ex.id,
      'exerciseName', ex.name,
      'category', ex.category,
      'equipment', ex.equipment,
      'isCommon', (m.exercise_id IS NOT NULL AND b.exercise_id IS NOT NULL),
      'myMaxWeightKg', ROUND(COALESCE(m.max_weight_kg, 0), 1),
      'myBestE1rmKg', ROUND(COALESCE(m.best_e1rm_kg, 0), 1),
      'myMaxReps', COALESCE(m.max_reps, 0),
      'myTotalVolumeKg', ROUND(COALESCE(m.total_volume_kg, 0), 1),
      'mySetsCount', COALESCE(m.sets_count, 0),
      'broMaxWeightKg', ROUND(COALESCE(b.max_weight_kg, 0), 1),
      'broBestE1rmKg', ROUND(COALESCE(b.best_e1rm_kg, 0), 1),
      'broMaxReps', COALESCE(b.max_reps, 0),
      'broTotalVolumeKg', ROUND(COALESCE(b.total_volume_kg, 0), 1),
      'broSetsCount', COALESCE(b.sets_count, 0)
    )
    ORDER BY
      (m.exercise_id IS NOT NULL AND b.exercise_id IS NOT NULL) DESC,
      (COALESCE(m.sets_count, 0) + COALESCE(b.sets_count, 0)) DESC,
      ex.name ASC
  ), '[]'::jsonb)
  INTO v_battles
  FROM shared_ids sid
  JOIN public.exercises ex ON ex.id = sid.exercise_id AND ex.is_custom = false
  LEFT JOIN set_metrics m ON m.exercise_id = sid.exercise_id AND m.user_id = v_me
  LEFT JOIN set_metrics b ON b.exercise_id = sid.exercise_id AND b.user_id = p_bro_id;

  RETURN jsonb_build_object(
    'bro', jsonb_build_object(
      'userId', v_bro.id,
      'displayName', v_bro.display_name,
      'username', v_bro.username,
      'shareStatsWithBros', true
    ),
    'mySummary', v_my_summary,
    'broSummary', v_bro_summary,
    'muscleSplit', v_muscle_split,
    'exerciseBattles', v_battles
  );
END;
$$;

-- 9. Dual Exercise Timeline RPC for Overlaid Progression Graph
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

-- 10. Atomic Send & Respond Friend Request RPCs (handles crossed requests & re-requests cleanly)
CREATE OR REPLACE FUNCTION public.send_gym_bro_request(p_target_user_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me uuid := (select auth.uid());
  v_existing public.friendships%ROWTYPE;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF p_target_user_id IS NULL OR p_target_user_id = v_me THEN
    RAISE EXCEPTION 'Invalid target user';
  END IF;

  SELECT *
  INTO v_existing
  FROM public.friendships
  WHERE LEAST(requester_id, addressee_id) = LEAST(v_me, p_target_user_id)
    AND GREATEST(requester_id, addressee_id) = GREATEST(v_me, p_target_user_id)
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.friendships (requester_id, addressee_id, status)
    VALUES (v_me, p_target_user_id, 'pending');
    RETURN 'pending_sent';
  END IF;

  IF v_existing.status = 'accepted' THEN
    RETURN 'accepted';
  END IF;

  IF v_existing.status = 'pending' THEN
    IF v_existing.requester_id = p_target_user_id THEN
      UPDATE public.friendships
      SET status = 'accepted', responded_at = now(), updated_at = now()
      WHERE id = v_existing.id;
      RETURN 'accepted';
    END IF;
    RETURN 'pending_sent';
  END IF;

  -- Re-request after rejection
  UPDATE public.friendships
  SET requester_id = v_me,
      addressee_id = p_target_user_id,
      status = 'pending',
      responded_at = NULL,
      updated_at = now()
  WHERE id = v_existing.id;
  RETURN 'pending_sent';
END;
$$;

CREATE OR REPLACE FUNCTION public.respond_gym_bro_request(
  p_friendship_id uuid,
  p_accept boolean
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me uuid := (select auth.uid());
  v_new_status text := CASE WHEN p_accept THEN 'accepted' ELSE 'rejected' END;
  v_updated_id uuid;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  UPDATE public.friendships
  SET status = v_new_status,
      responded_at = now(),
      updated_at = now()
  WHERE id = p_friendship_id
    AND addressee_id = v_me
    AND status = 'pending'
  RETURNING id INTO v_updated_id;

  IF v_updated_id IS NULL THEN
    RAISE EXCEPTION 'Pending friend request not found';
  END IF;

  RETURN v_new_status;
END;
$$;

REVOKE ALL ON FUNCTION public.search_gym_bros(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_gym_bros(text) TO authenticated;
REVOKE ALL ON FUNCTION public.list_gym_bros() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_gym_bros() TO authenticated;
REVOKE ALL ON FUNCTION public.get_squad_leaderboard(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_squad_leaderboard(text) TO authenticated;
REVOKE ALL ON FUNCTION public.get_bro_head_to_head(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_bro_head_to_head(uuid, text) TO authenticated;
REVOKE ALL ON FUNCTION public.get_bro_exercise_timeline(uuid, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_bro_exercise_timeline(uuid, uuid, text) TO authenticated;
REVOKE ALL ON FUNCTION public.send_gym_bro_request(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.send_gym_bro_request(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.respond_gym_bro_request(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.respond_gym_bro_request(uuid, boolean) TO authenticated;
