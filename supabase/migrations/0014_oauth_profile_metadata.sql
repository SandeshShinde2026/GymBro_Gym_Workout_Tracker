-- Support OAuth display name metadata (full_name / name) in handle_new_user()
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_base text;
  v_candidate text;
  v_display text;
BEGIN
  v_display := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'display_name'), ''),
    NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(trim(NEW.raw_user_meta_data->>'name'), ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    'Athlete'
  );

  v_base := COALESCE(
    NULLIF(
      regexp_replace(
        lower(COALESCE(NEW.raw_user_meta_data->>'username', split_part(COALESCE(NEW.email, v_display), '@', 1))),
        '[^a-z0-9_]',
        '',
        'g'
      ),
      ''
    ),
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
    v_display,
    v_candidate,
    COALESCE(NEW.raw_user_meta_data->>'preferred_unit', 'kg'),
    COALESCE(NEW.raw_user_meta_data->>'timezone', 'UTC')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;
