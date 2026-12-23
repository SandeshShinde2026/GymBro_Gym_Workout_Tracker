import { getSupabaseClient, isSupabaseConfigured } from '@/services/supabase';
import type {
  BroRelationStatus,
  BroTimelinePoint,
  GymBroConnection,
  GymBroRange,
  GymBroSearchResult,
  HeadToHeadComparison,
  SquadMemberRawStats,
} from '@/types/models';

function requireSupabase() {
  const client = getSupabaseClient();
  if (!client || !isSupabaseConfigured) {
    throw new Error('Sign in with cloud sync enabled to connect with Gym Bros.');
  }
  return client;
}

export const gymBroService = {
  async ensureSignedInUser(): Promise<boolean> {
    const client = getSupabaseClient();
    if (!client || !isSupabaseConfigured) return false;
    const { data } = await client.auth.getSession();
    return Boolean(data.session?.user);
  },

  async searchUsers(query: string): Promise<GymBroSearchResult[]> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('search_gym_bros', {
      p_query: query.trim(),
    });
    if (error) throw new Error(error.message);

    return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
      userId: String(row.user_id),
      displayName: String(row.display_name ?? 'Athlete'),
      username: row.username ? String(row.username) : null,
      friendshipId: row.friendship_id ? String(row.friendship_id) : null,
      relationStatus: String(row.relation_status ?? 'none') as BroRelationStatus,
    }));
  },

  async listConnections(): Promise<GymBroConnection[]> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('list_gym_bros');
    if (error) throw new Error(error.message);

    return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
      friendshipId: String(row.friendship_id),
      userId: String(row.user_id),
      displayName: String(row.display_name ?? 'Athlete'),
      username: row.username ? String(row.username) : null,
      shareStatsWithBros: Boolean(row.share_stats_with_bros ?? true),
      status: row.status === 'accepted' ? 'accepted' : 'pending',
      direction:
        row.direction === 'accepted'
          ? 'accepted'
          : row.direction === 'incoming'
            ? 'incoming'
            : 'outgoing',
      createdAt: String(row.created_at),
      respondedAt: row.responded_at ? String(row.responded_at) : null,
    }));
  },

  async sendRequest(targetUserId: string): Promise<BroRelationStatus> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('send_gym_bro_request', {
      p_target_user_id: targetUserId,
    });
    if (error) throw new Error(error.message);
    return String(data ?? 'pending_sent') as BroRelationStatus;
  },

  async respondToRequest(friendshipId: string, accept: boolean): Promise<'accepted' | 'rejected'> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('respond_gym_bro_request', {
      p_friendship_id: friendshipId,
      p_accept: accept,
    });
    if (error) throw new Error(error.message);
    return data === 'accepted' ? 'accepted' : 'rejected';
  },

  async removeFriendship(friendshipId: string): Promise<void> {
    const client = requireSupabase();
    const { error } = await client
      .from('friendships')
      .delete()
      .eq('id', friendshipId);
    if (error) throw new Error(error.message);
  },

  async getSquadLeaderboard(range: GymBroRange): Promise<SquadMemberRawStats[]> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('get_squad_leaderboard', {
      p_range: range,
    });
    if (error) throw new Error(error.message);

    return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
      userId: String(row.user_id),
      displayName: String(row.display_name ?? 'Athlete'),
      username: row.username ? String(row.username) : null,
      isSelf: Boolean(row.is_self),
      workoutsCount: Number(row.workouts_count ?? 0),
      totalVolumeKg: Number(row.total_volume_kg ?? 0),
      totalSets: Number(row.total_sets ?? 0),
      currentStreak: Number(row.current_streak ?? 0),
      prCount: Number(row.pr_count ?? 0),
      big3TotalKg: Number(row.big3_total_kg ?? 0),
      latestBodyweightKg:
        row.latest_bodyweight_kg != null ? Number(row.latest_bodyweight_kg) : null,
      avgProgressionPct: Number(row.avg_progression_pct ?? 0),
    }));
  },

  async getHeadToHead(broId: string, range: GymBroRange): Promise<HeadToHeadComparison> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('get_bro_head_to_head', {
      p_bro_id: broId,
      p_range: range,
    });
    if (error) throw new Error(error.message);

    const payload = (data ?? {}) as Record<string, unknown>;
    const rawBro = (payload.bro ?? {}) as Record<string, unknown>;
    const rawMy = payload.mySummary as Record<string, unknown> | null;
    const rawBroSummary = payload.broSummary as Record<string, unknown> | null;

    const mapSummary = (
      s: Record<string, unknown> | null,
      isSelf: boolean
    ): SquadMemberRawStats | null => {
      if (!s) return null;
      return {
        userId: String(s.userId),
        displayName: String(s.displayName ?? 'Athlete'),
        username: s.username ? String(s.username) : null,
        isSelf,
        workoutsCount: Number(s.workoutsCount ?? 0),
        totalVolumeKg: Number(s.totalVolumeKg ?? 0),
        totalSets: Number(s.totalSets ?? 0),
        currentStreak: Number(s.currentStreak ?? 0),
        prCount: Number(s.prCount ?? 0),
        big3TotalKg: Number(s.big3TotalKg ?? 0),
        latestBodyweightKg:
          s.latestBodyweightKg != null ? Number(s.latestBodyweightKg) : null,
        avgProgressionPct: Number(s.avgProgressionPct ?? 0),
      };
    };

    return {
      bro: {
        userId: String(rawBro.userId),
        displayName: String(rawBro.displayName ?? 'Gym Bro'),
        username: rawBro.username ? String(rawBro.username) : null,
        shareStatsWithBros: Boolean(rawBro.shareStatsWithBros ?? true),
      },
      mySummary: mapSummary(rawMy, true),
      broSummary: mapSummary(rawBroSummary, false),
      muscleSplit: Array.isArray(payload.muscleSplit)
        ? (payload.muscleSplit as Record<string, unknown>[]).map((m) => ({
            category: String(m.category),
            myVolumeKg: Number(m.myVolumeKg ?? 0),
            broVolumeKg: Number(m.broVolumeKg ?? 0),
            mySets: Number(m.mySets ?? 0),
            broSets: Number(m.broSets ?? 0),
          }))
        : [],
      exerciseBattles: Array.isArray(payload.exerciseBattles)
        ? (payload.exerciseBattles as Record<string, unknown>[]).map((b) => ({
            exerciseId: String(b.exerciseId),
            exerciseName: String(b.exerciseName),
            category: String(b.category),
            equipment: String(b.equipment),
            isCommon: Boolean(b.isCommon),
            myMaxWeightKg: Number(b.myMaxWeightKg ?? 0),
            myBestE1rmKg: Number(b.myBestE1rmKg ?? 0),
            myMaxReps: Number(b.myMaxReps ?? 0),
            myTotalVolumeKg: Number(b.myTotalVolumeKg ?? 0),
            mySetsCount: Number(b.mySetsCount ?? 0),
            broMaxWeightKg: Number(b.broMaxWeightKg ?? 0),
            broBestE1rmKg: Number(b.broBestE1rmKg ?? 0),
            broMaxReps: Number(b.broMaxReps ?? 0),
            broTotalVolumeKg: Number(b.broTotalVolumeKg ?? 0),
            broSetsCount: Number(b.broSetsCount ?? 0),
          }))
        : [],
    };
  },

  async getExerciseTimeline(
    broId: string,
    exerciseId: string,
    range: GymBroRange
  ): Promise<BroTimelinePoint[]> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('get_bro_exercise_timeline', {
      p_bro_id: broId,
      p_exercise_id: exerciseId,
      p_range: range,
    });
    if (error) throw new Error(error.message);

    return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
      workoutDate: String(row.workout_date),
      myBestE1rmKg: row.my_best_e1rm_kg != null ? Number(row.my_best_e1rm_kg) : null,
      broBestE1rmKg: row.bro_best_e1rm_kg != null ? Number(row.bro_best_e1rm_kg) : null,
      myMaxWeightKg: row.my_max_weight_kg != null ? Number(row.my_max_weight_kg) : null,
      broMaxWeightKg: row.bro_max_weight_kg != null ? Number(row.bro_max_weight_kg) : null,
    }));
  },

  async blockBro(targetUserId: string): Promise<void> {
    const client = requireSupabase();
    const { error } = await client.rpc('block_gym_bro', {
      p_target_id: targetUserId,
    });
    if (error) throw new Error(error.message);
  },

  async reportBro(targetUserId: string, reason: string, details = ''): Promise<void> {
    const client = requireSupabase();
    const { error } = await client.rpc('report_gym_bro', {
      p_target_id: targetUserId,
      p_reason: reason,
      p_details: details,
    });
    if (error) throw new Error(error.message);
  },
};
