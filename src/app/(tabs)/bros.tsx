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
import { Badge, Button, Card, EmptyState, ScreenContainer, ThemedText } from '@/components/ui';
import { rankLeaderboard } from '@/services/comparisonMetrics';
import { gymBroService } from '@/services/gymBroService';
import { syncService } from '@/services/syncService';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import type {
  GymBroConnection,
  SquadMemberRawStats,
} from '@/types/models';
import { hapticLight, hapticSuccess } from '@/utils/haptics';

export default function GymBrosScreen() {
  const { colors, spacing } = useTheme();
  const user = useAuthStore((s) => s.user);
  const isOfflineMode = useAuthStore((s) => s.isOfflineMode);

  const [connections, setConnections] = useState<GymBroConnection[]>([]);
  const [squadRaw, setSquadRaw] = useState<SquadMemberRawStats[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    if (isOfflineMode) {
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
        gymBroService.getSquadLeaderboard('30d'),
      ]);
      setConnections(conns);
      setSquadRaw(squad);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load Gym Bros right now.');
    } finally {
      setRefreshing(false);
    }
  }, [isOfflineMode, user]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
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

  const ranked = useMemo(() => rankLeaderboard(squadRaw, 'overall'), [squadRaw]);
  const myRankEntry = useMemo(() => ranked.find((r) => r.isSelf) ?? null, [ranked]);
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
      await loadData();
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
      await loadData();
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
    <ScreenContainer ambientVariant="home">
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
              void loadData();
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

        {/* Squad Leaderboard Card -> Dedicated Screen */}
        <Card
          onPress={() => {
            void hapticLight();
            router.push('/bros/leaderboard');
          }}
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
                backgroundColor: colors.warningSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="trophy" size={22} color={colors.warning} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText variant="headline">Squad Leaderboard</ThemedText>
              <ThemedText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                {myRankEntry
                  ? `Your 30d rank: #${myRankEntry.rank} · ${myRankEntry.compositeScore} pts`
                  : 'Rankings across Strength, Volume, Consistency & Gains'}
              </ThemedText>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Card>

        {/* Step Leaderboard Card -> Dedicated Screen */}
        <Card
          onPress={() => {
            void hapticLight();
            router.push('/bros/steps-leaderboard');
          }}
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
                backgroundColor: colors.accentSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="footsteps" size={22} color={colors.accentText} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText variant="headline">Step Leaderboard</ThemedText>
              <ThemedText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                Compare Today, Yesterday, Week & Month steps with GymBros
              </ThemedText>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
        </Card>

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
                              ? ` · ${stats.workoutsCount} workouts (30d)`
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
        onChanged={() => void loadData()}
      />
    </ScreenContainer>
  );
}
