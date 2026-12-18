import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { MuscleSplitChart, TugOfWarCard } from '@/components/charts/ComparisonBarsChart';
import { ProgressionChart } from '@/components/charts/ProgressionChart';
import { Badge, Card, ConfirmDialog, Divider, EmptyState, ScreenContainer, ThemedText } from '@/components/ui';
import {
  getRelativeStrengthRatio,
  summarizeBattleTally,
} from '@/services/comparisonMetrics';
import { gymBroService } from '@/services/gymBroService';
import { syncService } from '@/services/syncService';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import type {
  BroTimelinePoint,
  GymBroRange,
  HeadToHeadComparison,
} from '@/types/models';
import { hapticLight } from '@/utils/haptics';
import { formatVolume, formatWeight, toDisplayWeight } from '@/utils/units';

const RANGES: { key: GymBroRange; label: string }[] = [
  { key: '7d', label: '7D' },
  { key: '30d', label: '30D' },
  { key: '90d', label: '90D' },
  { key: 'all', label: 'All' },
];

export default function BroHeadToHeadScreen() {
  const { colors, radius, spacing } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);
  const unit = user?.preferredUnit ?? 'kg';

  const [range, setRange] = useState<GymBroRange>('30d');
  const [data, setData] = useState<HeadToHeadComparison | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [chartMetric, setChartMetric] = useState<'e1rm' | 'maxWeight'>('e1rm');
  const [timeline, setTimeline] = useState<BroTimelinePoint[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  const [splitMode, setSplitMode] = useState<'sets' | 'volume'>('sets');
  const [battleSearch, setBattleSearch] = useState('');
  const [commonOnly, setCommonOnly] = useState(true);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const loadComparison = useCallback(
    async (selectedRange = range) => {
      if (!id) return;
      setLoading(true);
      setErrorMsg(null);
      try {
        if (user) {
          await syncService.syncNow(user.id);
        }
        const res = await gymBroService.getHeadToHead(id, selectedRange);
        setData(res);
        if (res.exerciseBattles.length > 0 && !res.exerciseBattles.some((b) => b.isCommon)) {
          setCommonOnly(false);
        }
        setSelectedExerciseId((prev) => {
          if (prev && res.exerciseBattles.some((b) => b.exerciseId === prev)) {
            return prev;
          }
          return (
            res.exerciseBattles.find((b) => b.isCommon)?.exerciseId ??
            res.exerciseBattles[0]?.exerciseId ??
            null
          );
        });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load comparison.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id, range, user]
  );

  useEffect(() => {
    void loadComparison(range);
  }, [loadComparison, range]);

  useEffect(() => {
    if (!id || !selectedExerciseId || !data?.bro.shareStatsWithBros) {
      setTimeline([]);
      return;
    }
    let active = true;
    setTimelineLoading(true);
    void gymBroService
      .getExerciseTimeline(id, selectedExerciseId, range === '7d' ? '30d' : range)
      .then((pts) => {
        if (active) setTimeline(pts);
      })
      .finally(() => {
        if (active) setTimelineLoading(false);
      });
    return () => {
      active = false;
    };
  }, [data?.bro.shareStatsWithBros, id, range, selectedExerciseId]);

  const tally = useMemo(
    () => summarizeBattleTally(data?.exerciseBattles ?? []),
    [data?.exerciseBattles]
  );

  const filteredBattles = useMemo(() => {
    const rows = data?.exerciseBattles ?? [];
    const term = battleSearch.trim().toLowerCase();
    return rows.filter((r) => {
      if (commonOnly && !r.isCommon) return false;
      if (term) {
        return (
          r.exerciseName.toLowerCase().includes(term) ||
          r.category.toLowerCase().includes(term) ||
          r.equipment.toLowerCase().includes(term)
        );
      }
      return true;
    });
  }, [battleSearch, commonOnly, data?.exerciseBattles]);

  const { myChartData, broChartData } = useMemo(() => {
    const mine: { date: string; value: number }[] = [];
    const theirs: { date: string; value: number }[] = [];
    for (const pt of timeline) {
      const myRaw = chartMetric === 'e1rm' ? pt.myBestE1rmKg : pt.myMaxWeightKg;
      const broRaw = chartMetric === 'e1rm' ? pt.broBestE1rmKg : pt.broMaxWeightKg;
      if (myRaw !== null && myRaw > 0) {
        mine.push({ date: pt.workoutDate, value: toDisplayWeight(myRaw, unit, 1) });
      }
      if (broRaw !== null && broRaw > 0) {
        theirs.push({ date: pt.workoutDate, value: toDisplayWeight(broRaw, unit, 1) });
      }
    }
    return { myChartData: mine, broChartData: theirs };
  }, [chartMetric, timeline, unit]);

  const handleRemoveBro = async () => {
    if (!id) return;
    try {
      const conns = await gymBroService.listConnections();
      const match = conns.find((c) => c.userId === id);
      if (match) {
        await gymBroService.removeFriendship(match.friendshipId);
      }
      setConfirmRemove(false);
      router.back();
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Unable to remove Gym Bro.');
    }
  };

  const selectedBattle = data?.exerciseBattles.find((b) => b.exerciseId === selectedExerciseId);

  return (
    <ScreenContainer ambientVariant="home">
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

        <ThemedText variant="headline" numberOfLines={1} style={{ maxWidth: 190 }}>
          {data?.bro.displayName ?? 'Head to Head'}
        </ThemedText>

        <Pressable
          onPress={() => setConfirmRemove(true)}
          accessibilityLabel="Remove Gym Bro"
          style={{ padding: 6 }}
        >
          <Ionicons name="person-remove-outline" size={20} color={colors.danger} />
        </Pressable>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : errorMsg ? (
        <View style={{ padding: spacing.lg }}>
          <EmptyState
            title="Comparison Unavailable"
            description={errorMsg}
            actionLabel="Go Back"
            onAction={() => router.back()}
          />
        </View>
      ) : data && !data.bro.shareStatsWithBros ? (
        <View style={{ padding: spacing.lg }}>
          <EmptyState
            title={`${data.bro.displayName} Keeps Stats Private`}
            description="Your bro currently has stat sharing turned off in their Profile settings."
          />
        </View>
      ) : data && data.mySummary && data.broSummary ? (
        <ScrollView
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadComparison(range);
              }}
              tintColor={colors.accent}
            />
          }
          contentContainerStyle={{
            padding: spacing.lg,
            gap: spacing.lg,
            paddingBottom: 60,
          }}
        >
          {/* Timeframe Selector */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <ThemedText variant="caption" color={colors.textSecondary}>
              {data.bro.username ? `@${data.bro.username}` : 'Gym Bro'} · Comparison Window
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

          {/* Tale of the Tape Scoreboard */}
          <Card style={{ gap: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    backgroundColor: colors.accentSoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ThemedText variant="title2" color={colors.accent}>
                    {(data.mySummary.displayName[0] ?? 'Y').toUpperCase()}
                  </ThemedText>
                </View>
                <ThemedText variant="headline">You</ThemedText>
                <ThemedText variant="title1" color={colors.accent}>
                  {tally.myWins}
                </ThemedText>
                <ThemedText variant="micro" color={colors.textSecondary}>
                  Lifts Led
                </ThemedText>
              </View>

              <View style={{ alignItems: 'center', gap: 4, paddingHorizontal: 8 }}>
                <Badge label="VS" tone="neutral" />
                <ThemedText variant="micro" color={colors.textTertiary}>
                  {tally.commonCount} shared
                </ThemedText>
                {tally.ties > 0 ? (
                  <ThemedText variant="micro" color={colors.textTertiary}>
                    {tally.ties} tied
                  </ThemedText>
                ) : null}
              </View>

              <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    backgroundColor: colors.successSoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ThemedText variant="title2" color={colors.success}>
                    {(data.bro.displayName[0] ?? 'B').toUpperCase()}
                  </ThemedText>
                </View>
                <ThemedText variant="headline" numberOfLines={1}>
                  {data.bro.displayName}
                </ThemedText>
                <ThemedText variant="title1" color={colors.success}>
                  {tally.broWins}
                </ThemedText>
                <ThemedText variant="micro" color={colors.textSecondary}>
                  Lifts Led
                </ThemedText>
              </View>
            </View>
          </Card>

          {/* Tug-of-War Metric Comparison */}
          <TugOfWarCard
            myName="You"
            broName={data.bro.displayName}
            rows={[
              {
                label: 'Big-3 Est. Total',
                myValue: data.mySummary.big3TotalKg,
                broValue: data.broSummary.big3TotalKg,
                myFormatted: formatWeight(data.mySummary.big3TotalKg, unit),
                broFormatted: formatWeight(data.broSummary.big3TotalKg, unit),
              },
              {
                label: `Volume (${range.toUpperCase()})`,
                myValue: data.mySummary.totalVolumeKg,
                broValue: data.broSummary.totalVolumeKg,
                myFormatted: formatVolume(data.mySummary.totalVolumeKg, unit),
                broFormatted: formatVolume(data.broSummary.totalVolumeKg, unit),
              },
              {
                label: `Workouts (${range.toUpperCase()})`,
                myValue: data.mySummary.workoutsCount,
                broValue: data.broSummary.workoutsCount,
                myFormatted: `${data.mySummary.workoutsCount}`,
                broFormatted: `${data.broSummary.workoutsCount}`,
              },
              {
                label: 'Current Streak',
                myValue: data.mySummary.currentStreak,
                broValue: data.broSummary.currentStreak,
                myFormatted: `${data.mySummary.currentStreak}d`,
                broFormatted: `${data.broSummary.currentStreak}d`,
              },
              {
                label: 'New PRs Earned',
                myValue: data.mySummary.prCount,
                broValue: data.broSummary.prCount,
                myFormatted: `${data.mySummary.prCount}`,
                broFormatted: `${data.broSummary.prCount}`,
              },
              {
                label: 'Avg Strength Gain',
                myValue: Math.max(0, data.mySummary.avgProgressionPct),
                broValue: Math.max(0, data.broSummary.avgProgressionPct),
                myFormatted: `${data.mySummary.avgProgressionPct > 0 ? '+' : ''}${data.mySummary.avgProgressionPct}%`,
                broFormatted: `${data.broSummary.avgProgressionPct > 0 ? '+' : ''}${data.broSummary.avgProgressionPct}%`,
              },
              ...(getRelativeStrengthRatio(data.mySummary.big3TotalKg, data.mySummary.latestBodyweightKg) !== null ||
              getRelativeStrengthRatio(data.broSummary.big3TotalKg, data.broSummary.latestBodyweightKg) !== null
                ? [
                    {
                      label: 'Strength / BW',
                      myValue:
                        getRelativeStrengthRatio(
                          data.mySummary.big3TotalKg,
                          data.mySummary.latestBodyweightKg
                        ) ?? 0,
                      broValue:
                        getRelativeStrengthRatio(
                          data.broSummary.big3TotalKg,
                          data.broSummary.latestBodyweightKg
                        ) ?? 0,
                      myFormatted: `${getRelativeStrengthRatio(data.mySummary.big3TotalKg, data.mySummary.latestBodyweightKg) ?? 0}x`,
                      broFormatted: `${getRelativeStrengthRatio(data.broSummary.big3TotalKg, data.broSummary.latestBodyweightKg) ?? 0}x`,
                    },
                  ]
                : []),
            ]}
          />

          {/* Overlaid Dual-Line Exercise Progression Chart */}
          {data.exerciseBattles.length > 0 ? (
            <Card style={{ gap: spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText variant="headline">Lift Progression Duel</ThemedText>
                  <ThemedText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                    {selectedBattle?.exerciseName ?? 'Select exercise'}
                  </ThemedText>
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    backgroundColor: colors.surface,
                    borderRadius: radius.pill,
                    padding: 3,
                    gap: 2,
                  }}
                >
                  {(
                    [
                      { key: 'e1rm', label: 'Est. 1RM' },
                      { key: 'maxWeight', label: 'Max' },
                    ] as const
                  ).map((m) => {
                    const active = chartMetric === m.key;
                    return (
                      <Pressable
                        key={m.key}
                        onPress={() => setChartMetric(m.key)}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: radius.pill,
                          backgroundColor: active ? colors.accent : 'transparent',
                        }}
                      >
                        <ThemedText
                          variant="micro"
                          color={active ? colors.onAccent : colors.textSecondary}
                        >
                          {m.label}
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
                {data.exerciseBattles.slice(0, 15).map((b) => {
                  const active = b.exerciseId === selectedExerciseId;
                  return (
                    <Pressable
                      key={b.exerciseId}
                      onPress={() => {
                        void hapticLight();
                        setSelectedExerciseId(b.exerciseId);
                      }}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: radius.pill,
                        backgroundColor: active ? colors.accent : colors.surface,
                      }}
                    >
                      <ThemedText
                        variant="caption"
                        color={active ? colors.onAccent : colors.textSecondary}
                      >
                        {b.exerciseName}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {timelineLoading ? (
                <View style={{ height: 180, alignItems: 'center', justifyContent: 'center' }}>
                  <ActivityIndicator color={colors.accent} />
                </View>
              ) : (
                <ProgressionChart
                  data={myChartData}
                  secondaryData={broChartData}
                  primaryLabel="You"
                  secondaryLabel={data.bro.displayName}
                  unitLabel={unit}
                  height={200}
                />
              )}
            </Card>
          ) : null}

          {/* Muscle Split Comparison */}
          {data.muscleSplit.length > 0 ? (
            <View style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
                {(['sets', 'volume'] as const).map((m) => (
                  <Pressable
                    key={m}
                    onPress={() => setSplitMode(m)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 5,
                      borderRadius: radius.pill,
                      backgroundColor: splitMode === m ? colors.accentSoft : colors.surface,
                    }}
                  >
                    <ThemedText
                      variant="micro"
                      color={splitMode === m ? colors.accent : colors.textSecondary}
                    >
                      By {m === 'sets' ? 'Sets' : 'Volume'}
                    </ThemedText>
                  </Pressable>
                ))}
              </View>
              <MuscleSplitChart
                data={data.muscleSplit}
                myName="You"
                broName={data.bro.displayName}
                unit={unit}
                mode={splitMode}
              />
            </View>
          ) : null}

          {/* Exercise-by-Exercise Battle Table */}
          <Card style={{ gap: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <ThemedText variant="headline">Exercise Battles</ThemedText>
              <Pressable
                onPress={() => setCommonOnly((v) => !v)}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: radius.pill,
                  backgroundColor: commonOnly ? colors.accentSoft : colors.surface,
                }}
              >
                <ThemedText
                  variant="micro"
                  color={commonOnly ? colors.accent : colors.textSecondary}
                >
                  {commonOnly ? 'Common Lifts Only' : 'All Logged'}
                </ThemedText>
              </Pressable>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: colors.background,
                borderRadius: radius.md,
                paddingHorizontal: spacing.md,
                height: 40,
                gap: 8,
              }}
            >
              <Ionicons name="search" size={16} color={colors.textSecondary} />
              <TextInput
                value={battleSearch}
                onChangeText={setBattleSearch}
                placeholder="Filter exercises..."
                placeholderTextColor={colors.textTertiary}
                style={{ flex: 1, color: colors.textPrimary, fontSize: 14 }}
              />
            </View>

            {filteredBattles.length === 0 ? (
              <ThemedText variant="body" color={colors.textSecondary}>
                {commonOnly
                  ? 'No common exercises logged in this period yet. Tap "Common Lifts Only" to see all exercises.'
                  : 'No exercises found matching your filter.'}
              </ThemedText>
            ) : (
              <View style={{ gap: spacing.sm }}>
                {filteredBattles.map((row, idx) => {
                  const myScore = row.myBestE1rmKg > 0 ? row.myBestE1rmKg : row.myMaxReps;
                  const broScore = row.broBestE1rmKg > 0 ? row.broBestE1rmKg : row.broMaxReps;
                  const diffKg = Math.round((row.myBestE1rmKg - row.broBestE1rmKg) * 10) / 10;
                  const myLeads = myScore > broScore;
                  const broLeads = broScore > myScore;

                  return (
                    <React.Fragment key={row.exerciseId}>
                      {idx > 0 ? <Divider /> : null}
                      <Pressable
                        onPress={() => {
                          void hapticLight();
                          setSelectedExerciseId(row.exerciseId);
                        }}
                        style={{ paddingVertical: 8, gap: 6 }}
                      >
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                          }}
                        >
                          <View style={{ flex: 1 }}>
                            <ThemedText variant="bodyMedium">{row.exerciseName}</ThemedText>
                            <ThemedText variant="micro" color={colors.textSecondary}>
                              {row.category} · {row.equipment}
                            </ThemedText>
                          </View>
                          {row.isCommon && Math.abs(diffKg) >= 0.1 ? (
                            <Badge
                              label={
                                diffKg > 0
                                  ? `You +${formatWeight(diffKg, unit)}`
                                  : `${data.bro.displayName} +${formatWeight(Math.abs(diffKg), unit)}`
                              }
                              tone={diffKg > 0 ? 'accent' : 'success'}
                            />
                          ) : row.isCommon ? (
                            <Badge label="Tied" tone="neutral" />
                          ) : null}
                        </View>

                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                          <View style={{ flex: 1 }}>
                            <ThemedText
                              variant="caption"
                              color={myLeads ? colors.accent : colors.textSecondary}
                            >
                              You: {row.mySetsCount > 0 ? `${formatWeight(row.myBestE1rmKg, unit)} e1RM · Max ${formatWeight(row.myMaxWeightKg, unit)}` : '—'}
                            </ThemedText>
                          </View>
                          <View style={{ flex: 1, alignItems: 'flex-end' }}>
                            <ThemedText
                              variant="caption"
                              color={broLeads ? colors.success : colors.textSecondary}
                            >
                              {data.bro.displayName}: {row.broSetsCount > 0 ? `${formatWeight(row.broBestE1rmKg, unit)} e1RM · Max ${formatWeight(row.broMaxWeightKg, unit)}` : '—'}
                            </ThemedText>
                          </View>
                        </View>
                      </Pressable>
                    </React.Fragment>
                  );
                })}
              </View>
            )}
          </Card>
        </ScrollView>
      ) : null}

      <ConfirmDialog
        visible={confirmRemove}
        title="Remove Gym Bro?"
        message={`Remove ${data?.bro.displayName ?? 'this user'} from your Gym Bros? You can send another request anytime.`}
        confirmLabel="Remove"
        destructive
        onConfirm={() => void handleRemoveBro()}
        onCancel={() => setConfirmRemove(false)}
      />
    </ScreenContainer>
  );
}
