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
import { TopLiftsColumnChart } from '@/components/charts/BroVisualCharts';
import { ProgressionChart } from '@/components/charts/ProgressionChart';
import { Badge, Card, ConfirmDialog, Divider, EmptyState, ScreenContainer, ThemedText } from '@/components/ui';
import { summarizeBattleTally } from '@/services/comparisonMetrics';
import { gymBroService } from '@/services/gymBroService';
import {
  gymBroStepsService,
  type GymBroStepComparison,
} from '@/services/gymBroStepsService';
import { syncService } from '@/services/syncService';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import type {
  BroTimelinePoint,
  GymBroRange,
  HeadToHeadComparison,
} from '@/types/models';
import { getLocalDateISO } from '@/utils/dates';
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
  const [timeline, setTimeline] = useState<BroTimelinePoint[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  const [splitMode, setSplitMode] = useState<'sets' | 'volume'>('sets');
  const [stepComparison, setStepComparison] = useState<GymBroStepComparison | null>(null);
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
        const todayISO = user ? getLocalDateISO(new Date(), user.timezone) : getLocalDateISO();
        const [res, stepRes] = await Promise.all([
          gymBroService.getHeadToHead(id, selectedRange),
          gymBroStepsService.getStepComparison(id, todayISO).catch(() => null),
        ]);
        setData(res);
        setStepComparison(stepRes);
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
      const myRaw = pt.myMaxWeightKg;
      const broRaw = pt.broMaxWeightKg;
      if (myRaw !== null && myRaw > 0) {
        mine.push({ date: pt.workoutDate, value: toDisplayWeight(myRaw, unit, 1) });
      }
      if (broRaw !== null && broRaw > 0) {
        theirs.push({ date: pt.workoutDate, value: toDisplayWeight(broRaw, unit, 1) });
      }
    }
    return { myChartData: mine, broChartData: theirs };
  }, [timeline, unit]);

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
          onPress={() => {
            if (!id) return;
            Alert.alert(
              data?.bro.displayName ?? 'GymBro Options',
              'Manage this GymBro connection',
              [
                {
                  text: 'Remove Gym Bro',
                  onPress: () => setConfirmRemove(true),
                },
                {
                  text: 'Report User',
                  onPress: () => {
                    void gymBroService
                      .reportBro(id, 'Inappropriate profile or activity')
                      .then(() => Alert.alert('Reported', 'Thank you. This user has been reported for review.'))
                      .catch((e) => Alert.alert('Error', e instanceof Error ? e.message : 'Unable to report user'));
                  },
                },
                {
                  text: 'Block User',
                  style: 'destructive',
                  onPress: () => {
                    Alert.alert(
                      'Block User?',
                      'This will remove them from your GymBros and prevent future interactions.',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Block',
                          style: 'destructive',
                          onPress: () => {
                            void gymBroService
                              .blockBro(id)
                              .then(() => router.back())
                              .catch((e) => Alert.alert('Error', e instanceof Error ? e.message : 'Unable to block user'));
                          },
                        },
                      ]
                    );
                  },
                },
                { text: 'Cancel', style: 'cancel' },
              ]
            );
          }}
          accessibilityLabel="GymBro Safety Options"
          style={{ padding: 6 }}
        >
          <Ionicons name="ellipsis-horizontal" size={20} color={colors.textSecondary} />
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
          {/* Handle & Timeframe Selector */}
          <View style={{ gap: 10 }}>
            {data.bro.username ? (
              <ThemedText variant="caption" color={colors.textSecondary}>
                @{data.bro.username}
              </ThemedText>
            ) : null}
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: colors.surface,
                borderRadius: radius.pill,
                padding: 4,
                gap: 4,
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
                      flex: 1,
                      alignItems: 'center',
                      paddingVertical: 7,
                      borderRadius: radius.pill,
                      backgroundColor: active ? colors.accent : 'transparent',
                    }}
                  >
                    <ThemedText
                      variant="caption"
                      color={active ? colors.onAccent : colors.textSecondary}
                    >
                      {r.label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Simple Scoreboard */}
          <Card style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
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
                  <ThemedText variant="headline" color={colors.accent}>
                    {(data.mySummary.displayName[0] ?? 'Y').toUpperCase()}
                  </ThemedText>
                </View>
                <ThemedText variant="subheadline">You</ThemedText>
                <ThemedText variant="title1" color={colors.accent}>
                  {tally.myWins}
                </ThemedText>
                <ThemedText variant="micro" color={colors.textSecondary}>
                  Heavier on
                </ThemedText>
              </View>

              <View style={{ alignItems: 'center', gap: 4, paddingHorizontal: 8 }}>
                <Badge label="VS" tone="neutral" />
                {tally.ties > 0 ? (
                  <ThemedText variant="micro" color={colors.textTertiary}>
                    {tally.ties} tied
                  </ThemedText>
                ) : null}
              </View>

              <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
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
                    {(data.bro.displayName[0] ?? 'B').toUpperCase()}
                  </ThemedText>
                </View>
                <ThemedText variant="subheadline" numberOfLines={1}>
                  {data.bro.displayName}
                </ThemedText>
                <ThemedText variant="title1" color={colors.success}>
                  {tally.broWins}
                </ThemedText>
                <ThemedText variant="micro" color={colors.textSecondary}>
                  Heavier on
                </ThemedText>
              </View>
            </View>

            <ThemedText
              variant="micro"
              color={colors.textTertiary}
              style={{ textAlign: 'center' }}
            >
              {tally.commonCount > 0
                ? `Out of ${tally.commonCount} ${tally.commonCount === 1 ? 'exercise' : 'exercises'} you both logged`
                : 'Log matching exercises to compare max weights head-to-head'}
            </ThemedText>
          </Card>

          {/* Step Battle (7-Metric Head-to-Head Comparison) */}
          {stepComparison ? (
            <Card style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="footsteps" size={18} color={colors.accentText} />
                  <ThemedText variant="headline">Step Battle</ThemedText>
                </View>
                <Pressable onPress={() => router.push('/bros/steps-leaderboard')}>
                  <ThemedText variant="caption" color={colors.accentText}>
                    Leaderboard
                  </ThemedText>
                </Pressable>
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 4 }}>
                <ThemedText variant="caption" color={colors.accentText} style={{ fontWeight: '700' }}>
                  You
                </ThemedText>
                <ThemedText variant="caption" color={colors.success} style={{ fontWeight: '700' }}>
                  {data.bro.displayName}
                </ThemedText>
              </View>

              {(
                [
                  {
                    label: 'steps today',
                    myVal: stepComparison.myToday,
                    broVal: stepComparison.broToday,
                    myText: stepComparison.myToday.toLocaleString(),
                    broText: stepComparison.broToday.toLocaleString(),
                  },
                  {
                    label: 'yesterday',
                    myVal: stepComparison.myYesterday,
                    broVal: stepComparison.broYesterday,
                    myText: stepComparison.myYesterday.toLocaleString(),
                    broText: stepComparison.broYesterday.toLocaleString(),
                  },
                  {
                    label: 'last 7 days avg',
                    myVal: stepComparison.my7dAvg,
                    broVal: stepComparison.bro7dAvg,
                    myText: stepComparison.my7dAvg.toLocaleString(),
                    broText: stepComparison.bro7dAvg.toLocaleString(),
                  },
                  {
                    label: 'best day',
                    myVal: stepComparison.myBestDay,
                    broVal: stepComparison.broBestDay,
                    myText: stepComparison.myBestDay.toLocaleString(),
                    broText: stepComparison.broBestDay.toLocaleString(),
                  },
                  {
                    label: 'best week',
                    myVal: stepComparison.myBestWeek,
                    broVal: stepComparison.broBestWeek,
                    myText: stepComparison.myBestWeek.toLocaleString(),
                    broText: stepComparison.broBestWeek.toLocaleString(),
                  },
                  {
                    label: 'days won',
                    myVal: stepComparison.myDaysWon,
                    broVal: stepComparison.broDaysWon,
                    myText: String(stepComparison.myDaysWon),
                    broText: String(stepComparison.broDaysWon),
                  },
                  {
                    label: 'longest win streak',
                    myVal: stepComparison.myLongestWinStreak,
                    broVal: stepComparison.broLongestWinStreak,
                    myText: String(stepComparison.myLongestWinStreak),
                    broText: String(stepComparison.broLongestWinStreak),
                  },
                ] as const
              ).map((row, idx) => {
                const myLeads = row.myVal > row.broVal;
                const broLeads = row.broVal > row.myVal;
                return (
                  <View
                    key={row.label}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 8,
                      borderTopWidth: idx === 0 ? 1 : 0,
                      borderBottomWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <ThemedText
                      variant="bodyMedium"
                      color={myLeads ? colors.accentText : colors.textPrimary}
                      style={{
                        flex: 1,
                        fontWeight: myLeads ? '700' : '500',
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {row.myText}
                    </ThemedText>

                    <ThemedText
                      variant="caption"
                      color={colors.textSecondary}
                      style={{ flex: 1.3, textAlign: 'center' }}
                    >
                      {row.label}
                    </ThemedText>

                    <ThemedText
                      variant="bodyMedium"
                      color={broLeads ? colors.success : colors.textPrimary}
                      style={{
                        flex: 1,
                        textAlign: 'right',
                        fontWeight: broLeads ? '700' : '500',
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {row.broText}
                    </ThemedText>
                  </View>
                );
              })}
            </Card>
          ) : null}

          {/* Simple Metric Comparison */}
          <TugOfWarCard
            myName="You"
            broName={data.bro.displayName}
            rows={[
              {
                label: 'Total Volume',
                myValue: data.mySummary.totalVolumeKg,
                broValue: data.broSummary.totalVolumeKg,
                myFormatted: formatVolume(data.mySummary.totalVolumeKg, unit),
                broFormatted: formatVolume(data.broSummary.totalVolumeKg, unit),
              },
              {
                label: 'Workouts',
                myValue: data.mySummary.workoutsCount,
                broValue: data.broSummary.workoutsCount,
                myFormatted: `${data.mySummary.workoutsCount}`,
                broFormatted: `${data.broSummary.workoutsCount}`,
              },
              {
                label: 'Streak',
                myValue: data.mySummary.currentStreak,
                broValue: data.broSummary.currentStreak,
                myFormatted: `${data.mySummary.currentStreak}d`,
                broFormatted: `${data.broSummary.currentStreak}d`,
              },
              {
                label: 'Personal Records',
                myValue: data.mySummary.prCount,
                broValue: data.broSummary.prCount,
                myFormatted: `${data.mySummary.prCount}`,
                broFormatted: `${data.broSummary.prCount}`,
              },
            ]}
          />

          {/* Lifts Side-by-Side Column Chart */}
          {data.exerciseBattles.length > 0 ? (
            <TopLiftsColumnChart
              battles={data.exerciseBattles}
              myName="You"
              broName={data.bro.displayName}
              unit={unit}
            />
          ) : null}

          {/* Exercise Max Weight Chart */}
          {data.exerciseBattles.length > 0 ? (
            <Card style={{ gap: spacing.md }}>
              <View style={{ gap: 2 }}>
                <ThemedText variant="headline">Exercise Progress</ThemedText>
                <ThemedText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                  {selectedBattle?.exerciseName ?? 'Select an exercise'} · Heaviest weight lifted
                </ThemedText>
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

          {/* Muscles Trained Comparison */}
          {data.muscleSplit.length > 0 ? (
            <MuscleSplitChart
              data={data.muscleSplit}
              myName="You"
              broName={data.bro.displayName}
              unit={unit}
              mode={splitMode}
              onModeChange={setSplitMode}
            />
          ) : null}

          {/* Lift-by-Lift Comparison */}
          <Card style={{ gap: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <ThemedText variant="headline">Lift-by-Lift</ThemedText>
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
                  {commonOnly ? 'Both Logged' : 'All Lifts'}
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
                placeholder="Search exercises..."
                placeholderTextColor={colors.textTertiary}
                style={{ flex: 1, color: colors.textPrimary, fontSize: 14 }}
              />
            </View>

            {filteredBattles.length === 0 ? (
              <ThemedText variant="body" color={colors.textSecondary}>
                {commonOnly
                  ? 'No shared exercises in this period. Tap "Both Logged" to view all lifts.'
                  : 'No exercises found matching your filter.'}
              </ThemedText>
            ) : (
              <View style={{ gap: spacing.sm }}>
                {filteredBattles.map((row, idx) => {
                  const myScore = row.myMaxWeightKg > 0 ? row.myMaxWeightKg : row.myMaxReps;
                  const broScore = row.broMaxWeightKg > 0 ? row.broMaxWeightKg : row.broMaxReps;
                  const diffKg = Math.round((row.myMaxWeightKg - row.broMaxWeightKg) * 10) / 10;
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
                              You:{' '}
                              {row.mySetsCount > 0
                                ? row.myMaxWeightKg > 0
                                  ? `${formatWeight(row.myMaxWeightKg, unit)} best · ${row.mySetsCount} sets`
                                  : `${row.myMaxReps} reps · ${row.mySetsCount} sets`
                                : '—'}
                            </ThemedText>
                          </View>
                          <View style={{ flex: 1, alignItems: 'flex-end' }}>
                            <ThemedText
                              variant="caption"
                              color={broLeads ? colors.success : colors.textSecondary}
                            >
                              {data.bro.displayName}:{' '}
                              {row.broSetsCount > 0
                                ? row.broMaxWeightKg > 0
                                  ? `${formatWeight(row.broMaxWeightKg, unit)} best · ${row.broSetsCount} sets`
                                  : `${row.broMaxReps} reps · ${row.broSetsCount} sets`
                                : '—'}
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
