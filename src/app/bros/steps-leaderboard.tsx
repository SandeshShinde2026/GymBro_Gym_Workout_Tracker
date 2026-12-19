import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Card, EmptyState, ScreenContainer, ThemedText } from '@/components/ui';
import { useStepTracker } from '@/hooks/useStepTracker';
import {
  formatRelativeStepSync,
  gymBroStepsService,
  type GymBroStepLeaderboardRow,
  type StepLeaderboardPeriod,
} from '@/services/gymBroStepsService';
import { syncService } from '@/services/syncService';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import { getLocalDateISO } from '@/utils/dates';
import { hapticLight } from '@/utils/haptics';

const PERIODS: Array<{ key: StepLeaderboardPeriod; label: string; heroTitle: string }> = [
  { key: 'today', label: 'Today', heroTitle: 'steps today' },
  { key: 'yesterday', label: 'Yesterday', heroTitle: 'steps yesterday' },
  { key: 'week', label: 'Week', heroTitle: 'steps this week' },
  { key: 'month', label: 'Month', heroTitle: 'steps this month' },
];

export default function GymBroStepsLeaderboardScreen() {
  const { colors, radius, spacing } = useTheme();
  const user = useAuthStore((s) => s.user);
  const stepTracker = useStepTracker(30);

  const [period, setPeriod] = useState<StepLeaderboardPeriod>('today');
  const [rows, setRows] = useState<GymBroStepLeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const todayISO = user ? getLocalDateISO(new Date(), user.timezone) : getLocalDateISO();

  const loadLeaderboard = useCallback(
    async (selectedPeriod = period) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        if (user) {
          await stepTracker.refreshSteps();
          await syncService.syncNow(user.id);
        }
        const data = await gymBroStepsService.getStepsLeaderboard(selectedPeriod, todayISO);
        setRows(data);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load step leaderboard.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [period, stepTracker, todayISO, user]
  );

  useFocusEffect(
    useCallback(() => {
      void loadLeaderboard(period);
    }, [loadLeaderboard, period])
  );

  const myRow = useMemo(() => rows.find((r) => r.isMe) ?? null, [rows]);
  const mySteps =
    period === 'today'
      ? Math.max(stepTracker.todaySteps, myRow?.steps ?? 0)
      : (myRow?.steps ?? 0);
  const myGoal = stepTracker.dailyStepGoal;
  const estKm = ((mySteps * 0.76) / 1000).toFixed(1);
  const estKcal = Math.round(mySteps * 0.04);
  const activeHeroTitle =
    PERIODS.find((p) => p.key === period)?.heroTitle ?? 'steps today';

  const medalColor = (rank: number) => {
    if (rank === 1) return '#F59E0B';
    if (rank === 2) return '#94A3B8';
    if (rank === 3) return '#D97706';
    return colors.textTertiary;
  };

  return (
    <ScreenContainer ambientVariant="analytics">
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: spacing.sm,
          paddingBottom: spacing.md,
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 70 }}
        >
          <Ionicons name="chevron-back" size={22} color={colors.accent} />
          <ThemedText variant="bodyMedium" color={colors.accent}>
            Bros
          </ThemedText>
        </Pressable>

        <ThemedText variant="headline">Step Leaderboard</ThemedText>

        <Pressable
          onPress={() => {
            void hapticLight();
            router.push('/steps/history' as never);
          }}
          style={{
            minWidth: 70,
            alignItems: 'flex-end',
          }}
        >
          <Ionicons name="calendar-outline" size={22} color={colors.accentText} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.lg, paddingBottom: spacing.xxxl }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.accent}
            onRefresh={() => {
              setRefreshing(true);
              void loadLeaderboard(period);
            }}
          />
        }
      >
        {/* Period Switcher: Today | Yesterday | Week | Month */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: colors.surface,
            borderRadius: radius.md,
            padding: 4,
            gap: 4,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          {PERIODS.map((p) => {
            const active = period === p.key;
            return (
              <Pressable
                key={p.key}
                onPress={() => {
                  void hapticLight();
                  setPeriod(p.key);
                  void loadLeaderboard(p.key);
                }}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: radius.sm,
                  alignItems: 'center',
                  backgroundColor: active ? colors.accent : 'transparent',
                }}
              >
                <ThemedText
                  variant="caption"
                  color={active ? colors.onAccent : colors.textSecondary}
                  style={{ fontWeight: '600' }}
                >
                  {p.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        {/* Hero Step Count -> Taps to /steps/history */}
        <Card
          onPress={() => {
            void hapticLight();
            router.push('/steps/history' as never);
          }}
          style={{ alignItems: 'center', gap: 10, paddingVertical: spacing.xl }}
        >
          <ThemedText variant="caption" color={colors.textSecondary} style={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>
            {activeHeroTitle}
          </ThemedText>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {period === 'today' && mySteps >= myGoal ? (
              <Ionicons name="checkmark-circle" size={26} color={colors.success} />
            ) : null}
            <ThemedText
              variant="largeTitle"
              style={{ fontSize: 42, lineHeight: 48, fontVariant: ['tabular-nums'] }}
            >
              {mySteps.toLocaleString()}
            </ThemedText>
            <Ionicons name="chevron-forward" size={22} color={colors.textTertiary} />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="flame" size={14} color="#F59E0B" />
              <ThemedText variant="caption" color={colors.textSecondary}>
                {stepTracker.summary.streakDays}d streak
              </ThemedText>
            </View>
            <ThemedText variant="caption" color={colors.textTertiary}>
              ·
            </ThemedText>
            <ThemedText variant="caption" color={colors.textSecondary}>
              {estKm} km
            </ThemedText>
            <ThemedText variant="caption" color={colors.textTertiary}>
              ·
            </ThemedText>
            <ThemedText variant="caption" color={colors.textSecondary}>
              {estKcal.toLocaleString()} kcal
            </ThemedText>
          </View>
        </Card>

        {/* GymBros Section Label (Friends only, no groups) */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <ThemedText variant="headline">GymBros Ranking</ThemedText>
          <Badge label={`${rows.length} active`} tone="accent" />
        </View>

        {errorMsg ? (
          <Card style={{ backgroundColor: colors.dangerSoft }}>
            <ThemedText variant="caption" color={colors.danger}>
              {errorMsg}
            </ThemedText>
          </Card>
        ) : null}

        {loading && rows.length === 0 ? (
          <View style={{ paddingVertical: spacing.xxxl, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={colors.accent} />
          </View>
        ) : rows.length === 0 ? (
          <EmptyState
            title="No step data yet"
            description="Sync your daily steps and add GymBros to compete on the step leaderboard."
          />
        ) : (
          <Card style={{ gap: 2, paddingVertical: spacing.sm }}>
            {rows.map((entry, index) => {
              const rank = index + 1;
              const displaySteps =
                entry.isMe && period === 'today'
                  ? Math.max(stepTracker.todaySteps, entry.steps)
                  : entry.steps;
              const initials = (entry.displayName || 'GB')
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() ?? '')
                .join('');
              const syncLabel = formatRelativeStepSync(
                entry.updatedAt,
                period === 'yesterday'
              );

              return (
                <Pressable
                  key={entry.userId}
                  onPress={() => {
                    if (entry.isMe) {
                      router.push('/steps/history' as never);
                    } else {
                      void hapticLight();
                      router.push(`/bros/${entry.userId}`);
                    }
                  }}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 12,
                    paddingHorizontal: 8,
                    borderRadius: radius.sm,
                    backgroundColor: entry.isMe
                      ? colors.accentSoft
                      : pressed
                        ? colors.surfaceElevated
                        : 'transparent',
                    borderBottomWidth: index < rows.length - 1 ? 1 : 0,
                    borderBottomColor: colors.border,
                  })}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                    <View style={{ width: 26, alignItems: 'center' }}>
                      {rank <= 3 ? (
                        <Ionicons name="medal" size={20} color={medalColor(rank)} />
                      ) : (
                        <ThemedText
                          variant="subheadline"
                          color={colors.textTertiary}
                          style={{ fontVariant: ['tabular-nums'] }}
                        >
                          {rank}
                        </ThemedText>
                      )}
                    </View>

                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: entry.isMe ? colors.accent : colors.surfaceElevated,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <ThemedText
                        variant="subheadline"
                        color={entry.isMe ? colors.onAccent : colors.textPrimary}
                      >
                        {initials || 'GB'}
                      </ThemedText>
                    </View>

                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <ThemedText variant="bodyMedium" numberOfLines={1}>
                          {entry.displayName}
                        </ThemedText>
                        {entry.isMe ? <Badge label="You" tone="accent" /> : null}
                      </View>
                      {entry.username ? (
                        <ThemedText variant="micro" color={colors.textTertiary}>
                          @{entry.username}
                        </ThemedText>
                      ) : null}
                    </View>
                  </View>

                  <View style={{ alignItems: 'flex-end', gap: 2 }}>
                    <ThemedText
                      variant="headline"
                      color={entry.isMe ? colors.accentText : colors.textPrimary}
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {displaySteps.toLocaleString()}
                    </ThemedText>
                    {syncLabel ? (
                      <ThemedText variant="micro" color={colors.textTertiary}>
                        {syncLabel}
                      </ThemedText>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </Card>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
