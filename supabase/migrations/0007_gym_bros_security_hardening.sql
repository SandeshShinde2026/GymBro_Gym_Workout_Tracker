-- Harden Gym Bros helper and RPC function permissions and search_path

ALTER FUNCTION public._range_start_date(text) SET search_path = public;

REVOKE ALL ON FUNCTION public._range_start_date(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._range_start_date(text) TO authenticated;

REVOKE ALL ON FUNCTION public._get_user_streak(uuid) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.search_gym_bros(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_gym_bros(text) TO authenticated;

REVOKE ALL ON FUNCTION public.list_gym_bros() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_gym_bros() TO authenticated;

REVOKE ALL ON FUNCTION public.get_squad_leaderboard(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_squad_leaderboard(text) TO authenticated;

REVOKE ALL ON FUNCTION public.get_bro_head_to_head(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_bro_head_to_head(uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.get_bro_exercise_timeline(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_bro_exercise_timeline(uuid, uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.send_gym_bro_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_gym_bro_request(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.respond_gym_bro_request(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.respond_gym_bro_request(uuid, boolean) TO authenticated;
