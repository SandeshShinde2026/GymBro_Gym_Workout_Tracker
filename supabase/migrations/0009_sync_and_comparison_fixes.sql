-- Fix weekly_plan_days -> weekly_plan_exercises FK update cascade & Gym Bros comparison timezone/custom-exercise support

-- 1. Allow syncing weekly_plan_days with onConflict(user_id, day_of_week) even when local/remote UUIDs differ
ALTER TABLE public.weekly_plan_exercises
  DROP CONSTRAINT IF EXISTS weekly_plan_exercises_weekly_plan_day_id_fkey,
  ADD CONSTRAINT weekly_plan_exercises_weekly_plan_day_id_fkey
    FOREIGN KEY (weekly_plan_day_id)
    REFERENCES public.weekly_plan_days(id)
    ON UPDATE CASCADE
    ON DELETE CASCADE;

-- 2. Timezone-aware workout streak helper so IST/local-midnight workouts count accurately
CREATE OR REPLACE FUNCTION public._get_user_streak(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tz text;
  v_today date;
  v_dates date[];
  v_cursor date;
  v_streak integer := 0;
BEGIN
  SELECT COALESCE(NULLIF(timezone, ''), 'UTC')
  INTO v_tz
  FROM public.users
  WHERE id = p_user_id;

  BEGIN
    v_today := (now() AT TIME ZONE COALESCE(v_tz, 'UTC'))::date;
  EXCEPTION WHEN OTHERS THEN
    v_today := CURRENT_DATE;
  END;

  SELECT ARRAY_AGG(DISTINCT workout_date ORDER BY workout_date DESC)
  INTO v_dates
  FROM public.workout_sessions
  WHERE user_id = p_user_id
    AND status = 'completed'
    AND deleted_at IS NULL;

  IF v_dates IS NULL OR array_length(v_dates, 1) IS NULL THEN
    RETURN 0;
  END IF;

  IF v_dates[1] >= v_today THEN
    v_cursor := v_dates[1];
  ELSIF v_dates[1] = v_today - 1 THEN
    v_cursor := v_today - 1;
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

-- 3. Include custom exercises in get_bro_head_to_head exerciseBattles so all logged lifts remain visible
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
  JOIN public.exercises ex ON ex.id = sid.exercise_id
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

REVOKE ALL ON FUNCTION public._get_user_streak(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_bro_head_to_head(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_bro_head_to_head(uuid, text) TO authenticated;
