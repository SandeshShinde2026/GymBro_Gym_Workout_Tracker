import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AddGymBroModal } from '@/components/AddGymBroModal';
import { Badge, Button, Card, Divider, EmptyState, ScreenContainer, ThemedText } from '@/components/ui';
import { rankLeaderboard } from '@/services/comparisonMetrics';
import { gymBroService } from '@/services/gymBroService';
import { syncService } from '@/services/syncService';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import type {
  GymBroConnection,
  GymBroRange,
  LeaderboardMetric,
  RankedLeaderboardEntry,
  SquadMemberRawStats,
  WeightUnit,
} from '@/types/models';
import { hapticLight, hapticSuccess } from '@/utils/haptics';
import { formatVolume, formatWeight } from '@/utils/units';

const RANGES: { key: GymBroRange; label: string }[] = [
  { key: '7d', label: '7D' },
  { key: '30d', label: '30D' },
  { key: '90d', label: '90D' },
  { key: 'all', label: 'All' },
];

const METRICS: { key: LeaderboardMetric; label: string }[] = [
  { key: 'overall', label: 'Overall' },
  { key: 'strength', label: 'Strength' },
  { key: 'volume', label: 'Volume' },
  { key: 'consistency', label: 'Consistency' },
  { key: 'progression', label: 'Improved' },
];

function formatMetricBadge(
  entry: RankedLeaderboardEntry,
  metric: LeaderboardMetric,
  unit: WeightUnit
): string {
  switch (metric) {
    case 'overall':
      return `${entry.compositeScore} pts`;
    case 'strength':
      return entry.big3TotalKg > 0 ? formatWeight(entry.big3TotalKg, unit) : '0';
    case 'volume':
      return formatVolume(entry.totalVolumeKg, unit);
    case 'consistency':
      return `${entry.workoutsCount} ${entry.workoutsCount === 1 ? 'workout' : 'workouts'}`;
    case 'progression':
      return `${entry.avgProgressionPct > 0 ? '+' : ''}${entry.avgProgressionPct}%`;
  }
}

export default function GymBrosScreen() {
  const { colors, radius, spacing } = useTheme();
  const user = useAuthStore((s) => s.user);
  const isOfflineMode = useAuthStore((s) => s.isOfflineMode);
  const unit = user?.preferredUnit ?? 'kg';

  const [range, setRange] = useState<GymBroRange>('30d');
  const [metric, setMetric] = useState<LeaderboardMetric>('overall');
  const [connections, setConnections] = useState<GymBroConnection[]>([]);
  const [squadRaw, setSquadRaw] = useState<SquadMemberRawStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);

  const loadData = useCallback(
    async (selectedRange = range) => {
      if (!user) return;
      if (isOfflineMode) {
        setLoading(false);
        setRefreshing(false);
        return;
      }

      try {
        setErrorMsg(null);
        await syncService.syncNow(user.id);
        const signedIn = await gymBroService.ensureSignedInUser();
        if (!signedIn) {
          setErrorMsg('Sign in to connect and compare with your Gym Bros.');
          return;
        }
        const [conns, squad] = await Promise.all([
          gymBroService.listConnections(),
          gymBroService.getSquadLeaderboard(selectedRange),
        ]);
        setConnections(conns);
        setSquadRaw(squad);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load Gym Bros right now.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isOfflineMode, range, user]
  );

  useFocusEffect(
    useCallback(() => {
      void loadData(range);
    }, [loadData, range])
  );

  const incomingRequests = useMemo(
    () => connections.filter((c) => c.status === 'pending' && c.direction === 'incoming'),
    [connections]
  );
  const outgoingRequests = useMemo(
    () => connections.filter((c) => c.status === 'pending' && c.direction === 'outgoing'),
    [connections]
  );
  const acceptedBros = useMemo(
    () => connections.filter((c) => c.status === 'accepted'),
    [connections]
  );

  const ranked = useMemo(() => rankLeaderboard(squadRaw, metric), [squadRaw, metric]);
  const squadByUserId = useMemo(
    () => new Map(squadRaw.map((m) => [m.userId, m])),
    [squadRaw]
  );

  const handleRespond = async (friendshipId: string, accept: boolean) => {
    void hapticLight();
    setActingId(friendshipId);
    try {
      await gymBroService.respondToRequest(friendshipId, accept);
      if (accept) void hapticSuccess();
      await loadData(range);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not update request.');
    } finally {
      setActingId(null);
    }
  };

  const handleCancelRequest = async (friendshipId: string) => {
    void hapticLight();
    setActingId(friendshipId);
    try {
      await gymBroService.removeFriendship(friendshipId);
      await loadData(range);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not cancel request.');
    } finally {
      setActingId(null);
    }
  };

  if (isOfflineMode) {
    return (
      <ScreenContainer scroll contentContainerStyle={{ paddingTop: spacing.lg, gap: spacing.lg }}>
        <ThemedText variant="largeTitle">Gym Bros</ThemedText>
        <EmptyState
          title="Cloud Account Needed"
          description="Sign in with an online account to add Gym Bros, share workouts, and view live leaderboards."
          actionLabel="Open Settings"
          onAction={() => router.push('/settings')}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: 110,
          gap: spacing.lg,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.accent}
            onRefresh={() => {
              setRefreshing(true);
              void loadData(range);
            }}
          />
        }
      >
        {/* Top Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ gap: 2 }}>
            <ThemedText variant="largeTitle">Gym Bros</ThemedText>
            {user?.username ? (
              <ThemedText variant="caption" color={colors.textSecondary}>
                Your handle: @{user.username}
              </ThemedText>
            ) : null}
          </View>
          <Button
            title="Add Bro"
            size="sm"
            icon={<Ionicons name="person-add-outline" size={16} color={colors.onAccent} />}
            onPress={() => setAddModalVisible(true)}
          />
        </View>

        {errorMsg ? (
          <Card style={{ backgroundColor: colors.dangerSoft, gap: 6 }}>
            <ThemedText variant="subheadline" color={colors.danger}>
              {errorMsg}
            </ThemedText>
          </Card>
        ) : null}

        {/* Incoming Requests */}
        {incomingRequests.length > 0 ? (
          <Card style={{ gap: spacing.md, borderWidth: 1, borderColor: colors.accent }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <ThemedText variant="headline">Friend Requests</ThemedText>
              <Badge label={`${incomingRequests.length} new`} tone="accent" />
            </View>
            <View style={{ gap: spacing.sm }}>
              {incomingRequests.map((req) => (
                <View
                  key={req.friendshipId}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    paddingVertical: 4,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <ThemedText variant="bodyMedium">{req.displayName}</ThemedText>
                    <ThemedText variant="caption" color={colors.textSecondary}>
                      {req.username ? `@${req.username}` : 'Wants to be Gym Bros'}
                    </ThemedText>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Button
                      title="Reject"
                      variant="secondary"
                      size="sm"
                      loading={actingId === req.friendshipId}
                      onPress={() => void handleRespond(req.friendshipId, false)}
                    />
                    <Button
                      title="Accept"
                      variant="success"
                      size="sm"
                      loading={actingId === req.friendshipId}
                      onPress={() => void handleRespond(req.friendshipId, true)}
                    />
                  </View>
                </View>
              ))}
            </View>
          </Card>
        ) : null}

        {/* Squad Leaderboard */}
        <View style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <ThemedText variant="title2">Squad Leaderboard</ThemedText>
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: colors.surface,
                borderRadius: radius.pill,
                padding: 3,
                gap: 2,
              }}
            >
              {RANGES.map((r) => {
                const active = range === r.key;
                return (
                  <Pressable
                    key={r.key}
                    onPress={() => {
                      void hapticLight();
                      setRange(r.key);
                      void loadData(r.key);
                    }}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: radius.pill,
                      backgroundColor: active ? colors.accent : 'transparent',
                    }}
                  >
                    <ThemedText
                      variant="micro"
                      color={active ? colors.onAccent : colors.textSecondary}
                    >
                      {r.label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Leaderboard Metric Pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            {METRICS.map((m) => {
              const selected = metric === m.key;
              return (
                <Pressable
                  key={m.key}
                  onPress={() => {
                    void hapticLight();
                    setMetric(m.key);
                  }}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                    borderRadius: radius.pill,
                    backgroundColor: selected ? colors.accent : colors.surface,
                  }}
                >
                  <ThemedText
                    variant="caption"
                    color={selected ? colors.onAccent : colors.textSecondary}
                  >
                    {m.label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </ScrollView>

          {loading ? (
            <Card style={{ paddingVertical: 32, alignItems: 'center' }}>
              <ActivityIndicator color={colors.accent} />
            </Card>
          ) : ranked.length > 0 ? (
            <Card style={{ gap: spacing.md }}>
              {/* Top 3 Podium */}
              {ranked.length >= 2 ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    gap: 10,
                    paddingTop: 4,
                    paddingBottom: 8,
                  }}
                >
                  {[ranked[1], ranked[0], ranked[2]].filter(Boolean).map((entry) => {
                    const isFirst = entry.rank === 1;
                    const podiumBg = isFirst
                      ? colors.warningSoft
                      : entry.isSelf
                        ? colors.accentSoft
                        : colors.surface;
                    const ringColor = isFirst ? colors.warning : colors.accent;
                    return (
                      <Pressable
                        key={entry.userId}
                        onPress={() => {
                          if (!entry.isSelf) router.push(`/bros/${entry.userId}`);
                        }}
                        style={{
                          flex: 1,
                          alignItems: 'center',
                          backgroundColor: podiumBg,
                          borderRadius: radius.md,
                          paddingVertical: isFirst ? 14 : 10,
                          paddingHorizontal: 6,
                          gap: 4,
                          borderWidth: entry.isSelf ? 1 : 0,
                          borderColor: colors.accent,
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          {isFirst ? (
                            <Ionicons name="trophy" size={14} color={ringColor} />
                          ) : null}
                          <ThemedText variant="caption" color={ringColor}>
                            #{entry.rank}
                          </ThemedText>
                        </View>
                        <ThemedText variant="subheadline" numberOfLines={1}>
                          {entry.isSelf ? 'You' : entry.displayName}
                        </ThemedText>
                        <ThemedText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                          {formatMetricBadge(entry, metric, unit)}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              {/* Full Ranked List with Gap Bars */}
              <View style={{ gap: spacing.sm }}>
                {ranked.map((entry, idx) => (
                  <React.Fragment key={entry.userId}>
                    {idx > 0 ? <Divider /> : null}
                    <Pressable
                      onPress={() => {
                        if (!entry.isSelf) router.push(`/bros/${entry.userId}`);
                      }}
                      style={{ paddingVertical: 6, gap: 6 }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                          <ThemedText
                            variant="headline"
                            color={entry.rank === 1 ? colors.warning : colors.textSecondary}
                            style={{ width: 24 }}
                          >
                            {entry.rank}
                          </ThemedText>
                          <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <ThemedText variant="bodyMedium" numberOfLines={1}>
                                {entry.isSelf ? `${entry.displayName} (You)` : entry.displayName}
                              </ThemedText>
                              {entry.currentStreak > 0 ? (
                                <Badge label={`${entry.currentStreak}d 🔥`} tone="warning" />
                              ) : null}
                            </View>
                            <ThemedText variant="micro" color={colors.textSecondary}>
                              {entry.workoutsCount} sessions · {formatVolume(entry.totalVolumeKg, unit)} · {entry.prCount} PRs
                            </ThemedText>
                          </View>
                        </View>

                        <View style={{ alignItems: 'flex-end', gap: 2 }}>
                          <ThemedText
                            variant="bodyMedium"
                            color={entry.isSelf ? colors.accent : colors.textPrimary}
                          >
                            {formatMetricBadge(entry, metric, unit)}
                          </ThemedText>
                          {!entry.isSelf ? (
                            <ThemedText variant="micro" color={colors.accent}>
                              Compare ›
                            </ThemedText>
                          ) : null}
                        </View>
                      </View>

                      <View
                        style={{
                          height: 6,
                          borderRadius: radius.pill,
                          backgroundColor: colors.surface,
                          overflow: 'hidden',
                        }}
                      >
                        <View
                          style={{
                            width: `${entry.percentOfLeader}%`,
                            height: '100%',
                            borderRadius: radius.pill,
                            backgroundColor: entry.isSelf ? colors.accent : colors.success,
                          }}
                        />
                      </View>
                    </Pressable>
                  </React.Fragment>
                ))}
              </View>
            </Card>
          ) : null}
        </View>

        {/* Accepted Gym Bros Section */}
        <View style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <ThemedText variant="title2">My Gym Bros ({acceptedBros.length})</ThemedText>
            <Pressable onPress={() => setAddModalVisible(true)}>
              <ThemedText variant="subheadline" color={colors.accent}>
                + Invite
              </ThemedText>
            </Pressable>
          </View>

          {acceptedBros.length === 0 ? (
            <EmptyState
              title="No Gym Bros Yet"
              description="Add your training partners by @username, name, or email to compare lifts, streaks, and progress charts."
              actionLabel="Add a Gym Bro"
              onAction={() => setAddModalVisible(true)}
            />
          ) : (
            <View style={{ gap: spacing.sm }}>
              {acceptedBros.map((bro) => {
                const stats = squadByUserId.get(bro.userId);
                return (
                  <Card
                    key={bro.friendshipId}
                    onPress={() => router.push(`/bros/${bro.userId}`)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                      <View
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: colors.successSoft,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <ThemedText variant="headline" color={colors.success}>
                          {(bro.displayName[0] ?? 'B').toUpperCase()}
                        </ThemedText>
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <ThemedText variant="bodyMedium" numberOfLines={1}>
                          {bro.displayName}
                        </ThemedText>
                        <ThemedText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                          {bro.username ? `@${bro.username}` : ''}
                          {!bro.shareStatsWithBros
                            ? ' · Private stats'
                            : stats
                              ? ` · ${stats.workoutsCount} workouts (${range})`
                              : ''}
                        </ThemedText>
                      </View>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <ThemedText variant="caption" color={colors.accent}>
                        VS
                      </ThemedText>
                      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
        </View>

        {/* Outgoing Pending Requests */}
        {outgoingRequests.length > 0 ? (
          <Card style={{ gap: spacing.sm }}>
            <ThemedText variant="subheadline" color={colors.textSecondary}>
              Sent Requests ({outgoingRequests.length})
            </ThemedText>
            {outgoingRequests.map((req) => (
              <View
                key={req.friendshipId}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 4,
                }}
              >
                <View>
                  <ThemedText variant="bodyMedium">{req.displayName}</ThemedText>
                  <ThemedText variant="caption" color={colors.textSecondary}>
                    {req.username ? `@${req.username}` : 'Pending acceptance'}
                  </ThemedText>
                </View>
                <Button
                  title="Cancel"
                  variant="ghost"
                  size="sm"
                  loading={actingId === req.friendshipId}
                  onPress={() => void handleCancelRequest(req.friendshipId)}
                />
              </View>
            ))}
          </Card>
        ) : null}
      </ScrollView>

      <AddGymBroModal
        visible={addModalVisible}
        myUsername={user?.username ?? null}
        onClose={() => setAddModalVisible(false)}
        onChanged={() => void loadData(range)}
      />
    </ScreenContainer>
  );
}
