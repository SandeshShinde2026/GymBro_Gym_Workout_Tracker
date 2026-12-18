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
import { Badge, Card, Divider, EmptyState, ScreenContainer, ThemedText } from '@/components/ui';
import { rankLeaderboard } from '@/services/comparisonMetrics';
import { gymBroService } from '@/services/gymBroService';
import { syncService } from '@/services/syncService';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import type {
  GymBroRange,
  LeaderboardMetric,
  RankedLeaderboardEntry,
  SquadMemberRawStats,
  WeightUnit,
} from '@/types/models';
import { hapticLight } from '@/utils/haptics';
import { formatVolume, formatWeight } from '@/utils/units';

const RANGES: { key: GymBroRange; label: string }[] = [
  { key: '7d', label: '7D' },
  { key: '30d', label: '30D' },
  { key: '90d', label: '90D' },
  { key: 'all', label: 'All' },
];

const METRICS: { key: LeaderboardMetric; label: string; hint: string }[] = [
  {
    key: 'overall',
    label: 'Overall',
    hint: 'Weighted 0–1000 score across Strength, Volume, Consistency & Progression.',
  },
  {
    key: 'strength',
    label: 'Strength',
    hint: 'Combined Big-3 estimated 1RM total (Squat + Bench + Deadlift).',
  },
  {
    key: 'volume',
    label: 'Volume',
    hint: 'Total completed working volume lifted in the selected window.',
  },
  {
    key: 'consistency',
    label: 'Consistency',
    hint: 'Completed workouts logged in the selected window.',
  },
  {
    key: 'progression',
    label: 'Improved',
    hint: 'Average % estimated 1RM gain across multi-session exercises.',
  },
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

export default function SquadLeaderboardScreen() {
  const { colors, radius, spacing } = useTheme();
  const user = useAuthStore((s) => s.user);
  const unit = user?.preferredUnit ?? 'kg';

  const [range, setRange] = useState<GymBroRange>('30d');
  const [metric, setMetric] = useState<LeaderboardMetric>('overall');
  const [squadRaw, setSquadRaw] = useState<SquadMemberRawStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadLeaderboard = useCallback(
    async (selectedRange = range) => {
      if (!user) return;
      try {
        setErrorMsg(null);
        await syncService.syncNow(user.id);
        const rows = await gymBroService.getSquadLeaderboard(selectedRange);
        setSquadRaw(rows);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load leaderboard.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [range, user]
  );

  useFocusEffect(
    useCallback(() => {
      void loadLeaderboard(range);
    }, [loadLeaderboard, range])
  );

  const ranked = useMemo(() => rankLeaderboard(squadRaw, metric), [squadRaw, metric]);
  const activeMetricMeta = METRICS.find((m) => m.key === metric) ?? METRICS[0];

  return (
    <ScreenContainer ambientVariant="workout">
      {/* Top Nav Bar */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          borderBottomWidth: 1,
          borderBottomColor: colors.divider,
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 40 }}
        >
          <Ionicons name="chevron-back" size={22} color={colors.accent} />
          <ThemedText variant="bodyMedium" color={colors.accent}>
            Bros
          </ThemedText>
        </Pressable>

        <ThemedText variant="headline">Squad Leaderboard</ThemedText>

        <View style={{ width: 52 }} />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: 80,
          gap: spacing.lg,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.accent}
            onRefresh={() => {
              setRefreshing(true);
              void loadLeaderboard(range);
            }}
          />
        }
      >
        {/* Range & Category Controls */}
        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <ThemedText variant="subheadline" color={colors.textSecondary}>
              Timeframe
            </ThemedText>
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
                      void loadLeaderboard(r.key);
                    }}
                    style={{
                      paddingHorizontal: 12,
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
                    paddingVertical: 8,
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

          <ThemedText variant="caption" color={colors.textTertiary}>
            {activeMetricMeta.hint}
          </ThemedText>
        </View>

        {errorMsg ? (
          <Card style={{ backgroundColor: colors.dangerSoft }}>
            <ThemedText variant="subheadline" color={colors.danger}>
              {errorMsg}
            </ThemedText>
          </Card>
        ) : loading ? (
          <Card style={{ paddingVertical: 40, alignItems: 'center' }}>
            <ActivityIndicator color={colors.accent} />
          </Card>
        ) : ranked.length === 0 ? (
          <EmptyState
            title="No Squad Data Yet"
            description="Complete a workout or add your Gym Bros to compete on the leaderboard."
          />
        ) : (
          <Card style={{ gap: spacing.lg }}>
            {/* Visual Podium */}
            {ranked.length >= 2 ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  gap: 10,
                  paddingTop: 6,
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
                        paddingVertical: isFirst ? 18 : 12,
                        paddingHorizontal: 8,
                        gap: 5,
                        borderWidth: entry.isSelf ? 1 : 0,
                        borderColor: colors.accent,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        {isFirst ? <Ionicons name="trophy" size={16} color={ringColor} /> : null}
                        <ThemedText variant="caption" color={ringColor}>
                          #{entry.rank}
                        </ThemedText>
                      </View>
                      <ThemedText variant="headline" numberOfLines={1}>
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

            {/* Ranked Squad Table with Progress Gap Bars */}
            <View style={{ gap: spacing.sm }}>
              {ranked.map((entry, idx) => (
                <React.Fragment key={entry.userId}>
                  {idx > 0 ? <Divider /> : null}
                  <Pressable
                    onPress={() => {
                      if (!entry.isSelf) router.push(`/bros/${entry.userId}`);
                    }}
                    style={{ paddingVertical: 8, gap: 8 }}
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
                          variant="title2"
                          color={entry.rank === 1 ? colors.warning : colors.textSecondary}
                          style={{ width: 26 }}
                        >
                          {entry.rank}
                        </ThemedText>
                        <View style={{ flex: 1, gap: 2 }}>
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
                            {entry.relativeStrengthRatio ? ` · ${entry.relativeStrengthRatio}x BW` : ''}
                          </ThemedText>
                        </View>
                      </View>

                      <View style={{ alignItems: 'flex-end', gap: 2 }}>
                        <ThemedText
                          variant="headline"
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
                        height: 7,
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
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
