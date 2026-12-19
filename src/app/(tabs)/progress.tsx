import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StepsAnalyticsView } from '@/components/StepsAnalyticsView';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  ScreenContainer,
  ThemedText,
} from '@/components/ui';
import { ProgressionChart, type ChartPoint } from '@/components/charts/ProgressionChart';
import {
  DailyActivityBarChart,
  EquipmentBreakdownCard,
  MuscleDonutCard,
  RepRangeCard,
} from '@/components/charts/StatsCharts';
import {
  analyticsRepository,
  type PeriodTrainingStats,
} from '@/database/repositories/analyticsRepository';
import { bodyWeightRepository } from '@/database/repositories/bodyWeightRepository';
import { exerciseRepository } from '@/database/repositories/exerciseRepository';
import { goalRepository } from '@/database/repositories/goalRepository';
import { prRepository } from '@/database/repositories/prRepository';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useStepTracker } from '@/hooks/useStepTracker';
import { calculateGoalProgressPercent } from '@/services/goalEvaluationService';
import { syncService } from '@/services/syncService';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import type {
  AnalyticsRange,
  BodyWeightEntry,
  Exercise,
  FitnessGoal,
  GoalType,
  PersonalRecordWithExercise,
} from '@/types/models';
import { formatShortDate, getLocalDateISO } from '@/utils/dates';
import { formatVolume, formatWeight, toCanonicalKg, toDisplayWeight } from '@/utils/units';

const BW_RANGES: Array<{ key: AnalyticsRange; label: string }> = [
  { key: '7d', label: '7D' },
  { key: '30d', label: '30D' },
  { key: '3m', label: '3M' },
  { key: '6m', label: '6M' },
  { key: '1y', label: '1Y' },
  { key: 'all', label: 'All' },
];

const MUSCLE_GROUPS = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core'];

const PROGRESS_TABS = [
  { key: 'stats', label: 'Stats' },
  { key: 'steps', label: 'Steps' },
  { key: 'prs', label: 'PRs' },
  { key: 'goals', label: 'Goals' },
  { key: 'weight', label: 'Weight' },
] as const;

type ProgressSection = (typeof PROGRESS_TABS)[number]['key'];

export default function ProgressTabScreen() {
  const { colors, radius, spacing } = useTheme();
  const { width: viewportWidth, horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const user = useAuthStore((s) => s.user);
  const params = useLocalSearchParams<{ section?: string }>();
  const stepTracker = useStepTracker(30);
  const pagerRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [section, setSection] = useState<ProgressSection>('stats');

  const selectSection = useCallback(
    (next: ProgressSection, animated = true) => {
      setSection(next);
      const idx = PROGRESS_TABS.findIndex((t) => t.key === next);
      if (idx >= 0) {
        pagerRef.current?.scrollTo({ x: idx * viewportWidth, animated });
      }
    },
    [viewportWidth]
  );

  useEffect(() => {
    if (
      params.section === 'steps' ||
      params.section === 'stats' ||
      params.section === 'prs' ||
      params.section === 'goals' ||
      params.section === 'weight'
    ) {
      selectSection(params.section, false);
    }
  }, [params.section, selectSection]);
  const [periodDays, setPeriodDays] = useState<7 | 30>(7);
  const [periodStats, setPeriodStats] = useState<PeriodTrainingStats | null>(null);
  const [allPRs, setAllPRs] = useState<PersonalRecordWithExercise[]>([]);
  const [goals, setGoals] = useState<FitnessGoal[]>([]);
  const [bwEntries, setBwEntries] = useState<BodyWeightEntry[]>([]);
  const [bwRange, setBwRange] = useState<AnalyticsRange>('3m');
  const [bwInput, setBwInput] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);

  // Goal creation modal state
  const [goalModal, setGoalModal] = useState(false);
  const [goalType, setGoalType] = useState<GoalType>('exercise_weight');
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalStart, setGoalStart] = useState('0');
  const [goalExerciseId, setGoalExerciseId] = useState<string>('');
  const [goalMuscle, setGoalMuscle] = useState('Back');
  const [goalTargetDate, setGoalTargetDate] = useState('');

  const todayISO = user ? getLocalDateISO(new Date(), user.timezone) : getLocalDateISO();
  const unit = user?.preferredUnit ?? 'kg';

  const load = useCallback(async () => {
    if (!user) return;
    await goalRepository.refreshGoalsProgress(user.id, user.timezone);
    const [stats, prs, goalList, bw, exList] = await Promise.all([
      analyticsRepository.getPeriodStats(user.id, periodDays, todayISO),
      prRepository.listAllWithExercise(user.id),
      goalRepository.list(user.id),
      bodyWeightRepository.list(user.id, bwRange, todayISO),
      exerciseRepository.list({ userId: user.id }),
    ]);
    setPeriodStats(stats);
    setAllPRs(prs);
    setGoals(goalList);
    setBwEntries(bw);
    setExercises(exList);
    if (!goalExerciseId && exList.length > 0) {
      setGoalExerciseId(exList[0].id);
    }
  }, [user, periodDays, todayISO, bwRange, goalExerciseId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  useEffect(() => {
    void load();
  }, [periodDays, bwRange, load]);

  const bwChartData = useMemo<ChartPoint[]>(() => {
    return [...bwEntries]
      .reverse()
      .map((e) => ({
        date: e.recordedAt.slice(0, 10),
        value: toDisplayWeight(e.weight, unit, 1),
      }));
  }, [bwEntries, unit]);

  const groupedPRs = useMemo(() => {
    const map = new Map<
      string,
      {
        exerciseId: string;
        exerciseName: string;
        exerciseCategory: string;
        latestDate: string;
        maxWeight?: PersonalRecordWithExercise;
        maxReps?: PersonalRecordWithExercise;
        bestVolume?: PersonalRecordWithExercise;
      }
    >();

    for (const pr of allPRs) {
      if (pr.recordType === 'estimated_1rm') continue;
      let entry = map.get(pr.exerciseId);
      if (!entry) {
        entry = {
          exerciseId: pr.exerciseId,
          exerciseName: pr.exerciseName,
          exerciseCategory: pr.exerciseCategory,
          latestDate: pr.achievedAt.slice(0, 10),
        };
        map.set(pr.exerciseId, entry);
      }
      if (pr.achievedAt.slice(0, 10) > entry.latestDate) {
        entry.latestDate = pr.achievedAt.slice(0, 10);
      }
      if (pr.recordType === 'max_weight') entry.maxWeight = pr;
      else if (pr.recordType === 'max_reps') entry.maxReps = pr;
      else if (pr.recordType === 'best_volume') entry.bestVolume = pr;
    }

    return Array.from(map.values()).filter(
      (g) => g.maxWeight || g.maxReps || g.bestVolume
    );
  }, [allPRs]);

  const bwDelta = useMemo(() => {
    if (bwEntries.length < 2) return null;
    const latest = bwEntries[0].weight;
    const oldest = bwEntries[bwEntries.length - 1].weight;
    return latest - oldest;
  }, [bwEntries]);

  const handleLogBodyWeight = async () => {
    if (!user) return;
    const parsed = parseFloat(bwInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      Alert.alert('Invalid Weight', `Enter a positive body weight in ${unit}.`);
      return;
    }
    const kg = toCanonicalKg(parsed, unit);
    await bodyWeightRepository.addEntry(user.id, kg);
    setBwInput('');
    await goalRepository.refreshGoalsProgress(user.id, user.timezone);
    void syncService.syncNow(user.id);
    await load();
  };

  const handleCreateGoal = async () => {
    if (!user) return;
    const targetNum = parseFloat(goalTarget);
    const startNum = parseFloat(goalStart) || 0;
    if (!goalTitle.trim()) {
      Alert.alert('Missing Title', 'Give your goal a clear name.');
      return;
    }
    if (!Number.isFinite(targetNum) || targetNum <= 0) {
      Alert.alert('Invalid Target', 'Enter a positive target value.');
      return;
    }

    const isWeightGoal = goalType === 'exercise_weight' || goalType === 'body_weight';
    const canonicalTarget = isWeightGoal ? toCanonicalKg(targetNum, unit) : targetNum;
    const canonicalStart = isWeightGoal ? toCanonicalKg(startNum, unit) : startNum;

    await goalRepository.create({
      userId: user.id,
      title: goalTitle.trim(),
      goalType,
      exerciseId:
        goalType === 'exercise_weight' || goalType === 'exercise_reps'
          ? goalExerciseId || null
          : null,
      muscleGroup: goalType === 'muscle_frequency' ? goalMuscle : null,
      startingValue: canonicalStart,
      targetValue: canonicalTarget,
      currentValue: canonicalStart,
      targetDate: goalTargetDate.trim() || null,
    });
    await goalRepository.refreshGoalsProgress(user.id, user.timezone);
    void syncService.syncNow(user.id);
    setGoalModal(false);
    setGoalTitle('');
    setGoalTarget('');
    setGoalStart('0');
    setGoalTargetDate('');
    await load();
  };

  const formatGoalValue = (g: FitnessGoal, val: number) => {
    if (g.goalType === 'exercise_weight' || g.goalType === 'body_weight') {
      return formatWeight(val, unit);
    }
    if (g.goalType === 'exercise_reps') return `${Math.round(val)} reps`;
    if (g.goalType === 'monthly_workouts') return `${Math.round(val)} sessions`;
    return `${Math.round(val)}x / wk`;
  };

  const maxMuscleSets = useMemo(() => {
    if (!periodStats || periodStats.muscleBreakdown.length === 0) return 1;
    return Math.max(...periodStats.muscleBreakdown.map((m) => m.sets), 1);
  }, [periodStats]);

  if (!user) return null;

  return (
    <ScreenContainer>
      {/* Sticky Header + Slideable Underline Subtabs */}
      <View
        style={{
          paddingHorizontal: horizontalPadding,
          paddingTop: spacing.md,
          gap: spacing.md,
          width: '100%',
          maxWidth: contentMaxWidth,
          alignSelf: 'center',
        }}
      >
        <ThemedText variant="largeTitle">Progress</ThemedText>

        {/* Sleek Underline Subtab Switcher */}
        <View
          style={{
            flexDirection: 'row',
            borderBottomWidth: 1,
            borderBottomColor: colors.divider,
          }}
        >
          {PROGRESS_TABS.map((t) => {
            const active = section === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => selectSection(t.key)}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ThemedText
                  variant="subheadline"
                  color={active ? colors.textPrimary : colors.textTertiary}
                  style={{ fontWeight: active ? '700' : '500' }}
                >
                  {t.label}
                </ThemedText>
                {active ? (
                  <View
                    style={{
                      position: 'absolute',
                      bottom: -1,
                      width: '62%',
                      height: 2.5,
                      borderRadius: radius.pill,
                      backgroundColor: colors.accent,
                    }}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Horizontal Slideable Pager */}
      <ScrollView
        ref={pagerRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, viewportWidth));
          const target = PROGRESS_TABS[idx]?.key;
          if (target && target !== section) {
            setSection(target);
          }
        }}
        style={{ flex: 1 }}
      >
        {/* 1. Stats Page */}
        <ScrollView
          style={{ width: viewportWidth }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingTop: spacing.md,
            paddingBottom: spacing.xxxl,
            gap: spacing.md,
            width: '100%',
            maxWidth: contentMaxWidth,
            alignSelf: 'center',
          }}
        >
          {periodStats ? (
            <>
            {/* Period Pill Switcher */}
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
              {([7, 30] as const).map((d) => {
                const selected = periodDays === d;
                return (
                  <Pressable
                    key={d}
                    onPress={() => setPeriodDays(d)}
                    style={{
                      flex: 1,
                      paddingVertical: 8,
                      borderRadius: radius.sm,
                      alignItems: 'center',
                      backgroundColor: selected ? colors.accent : 'transparent',
                    }}
                  >
                    <ThemedText
                      variant="caption"
                      color={selected ? colors.onAccent : colors.textSecondary}
                      style={{ fontWeight: '600' }}
                    >
                      Last {d} Days
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>

            {/* Sleek Training Summary Hero Card */}
            <Card
              style={{
                borderRadius: 18,
                borderWidth: 1,
                borderColor: 'rgba(59, 130, 246, 0.28)',
                gap: spacing.md,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="barbell" size={14} color={colors.accentText} />
                  <ThemedText
                    variant="micro"
                    color={colors.textSecondary}
                    style={{ fontWeight: '700', letterSpacing: 0.8 }}
                  >
                    TRAINING SUMMARY · {periodDays}D
                  </ThemedText>
                </View>
                <Badge
                  label={`${periodStats.totalSessions} ${periodStats.totalSessions === 1 ? 'workout' : 'workouts'}`}
                  tone="accent"
                />
              </View>

              <View style={{ gap: 2 }}>
                <ThemedText
                  variant="largeTitle"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{ fontSize: 34, lineHeight: 40, fontWeight: '800', fontVariant: ['tabular-nums'] }}
                >
                  {formatVolume(periodStats.totalVolumeKg, unit)}
                </ThemedText>
                <ThemedText variant="caption" color={colors.textSecondary}>
                  Total volume · Avg{' '}
                  {formatVolume(
                    periodStats.totalSessions > 0
                      ? periodStats.totalVolumeKg / periodStats.totalSessions
                      : 0,
                    unit
                  )}{' '}
                  / workout
                </ThemedText>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingTop: 12,
                  borderTopWidth: 1,
                  borderTopColor: colors.divider,
                }}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText variant="headline" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                    {periodStats.totalCompletedSets}
                  </ThemedText>
                  <ThemedText variant="micro" color={colors.textTertiary}>
                    Completed Sets
                  </ThemedText>
                </View>

                <View style={{ width: 1, height: 26, backgroundColor: colors.divider }} />

                <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
                  <ThemedText variant="headline" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                    {periodStats.totalReps.toLocaleString()}
                  </ThemedText>
                  <ThemedText variant="micro" color={colors.textTertiary}>
                    Total Reps
                  </ThemedText>
                </View>

                <View style={{ width: 1, height: 26, backgroundColor: colors.divider }} />

                <View style={{ flex: 1, alignItems: 'flex-end', gap: 2 }}>
                  <ThemedText variant="headline" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                    {periodStats.averageDurationMinutes}m
                  </ThemedText>
                  <ThemedText variant="micro" color={colors.textTertiary}>
                    Avg Duration
                  </ThemedText>
                </View>
              </View>
            </Card>

            <DailyActivityBarChart points={periodStats.dailyPoints} unit={unit} />

            <MuscleDonutCard breakdown={periodStats.muscleBreakdown} unit={unit} />

            <RepRangeCard ranges={periodStats.repRangeBreakdown} />

            <EquipmentBreakdownCard breakdown={periodStats.equipmentBreakdown} unit={unit} />
          </>
        ) : null}
        </ScrollView>

        {/* 2. Steps Page */}
        <ScrollView
          style={{ width: viewportWidth }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingTop: spacing.md,
            paddingBottom: spacing.xxxl,
            gap: spacing.md,
            width: '100%',
            maxWidth: contentMaxWidth,
            alignSelf: 'center',
          }}
        >
          <StepsAnalyticsView
            todaySteps={stepTracker.todaySteps}
            goal={stepTracker.dailyStepGoal}
            history={stepTracker.history}
            summary={stepTracker.summary}
            availability={stepTracker.availability}
            syncing={stepTracker.syncing}
            onRefresh={() => void stepTracker.refreshSteps()}
            onRequestAccess={() => void stepTracker.requestAccess()}
            onUpdateGoal={(nextGoal) => void stepTracker.updateStepGoal(nextGoal)}
          />
        </ScrollView>

        {/* 3. PRs Page */}
        <ScrollView
          style={{ width: viewportWidth }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingTop: spacing.md,
            paddingBottom: spacing.xxxl,
            gap: spacing.md,
            width: '100%',
            maxWidth: contentMaxWidth,
            alignSelf: 'center',
          }}
        >
            {groupedPRs.length === 0 ? (
              <EmptyState
                title="No Personal Records Yet"
                description="Complete working sets during a workout to record your personal bests."
              />
            ) : (
              groupedPRs.map((group) => (
                <Card
                  key={group.exerciseId}
                  onPress={() =>
                    router.push({ pathname: '/exercises/[id]', params: { id: group.exerciseId } })
                  }
                  style={{ borderRadius: 16, gap: spacing.md }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <ThemedText variant="headline">{group.exerciseName}</ThemedText>
                      <ThemedText variant="micro" color={colors.textSecondary}>
                        {group.exerciseCategory} · {formatShortDate(group.latestDate)}
                      </ThemedText>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="trophy" size={14} color="#F59E0B" />
                      <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
                    </View>
                  </View>

                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingTop: 10,
                      borderTopWidth: 1,
                      borderTopColor: colors.divider,
                    }}
                  >
                    {[
                      {
                        label: 'MAX WEIGHT',
                        value: group.maxWeight ? formatWeight(group.maxWeight.value, unit) : '—',
                        sub: group.maxWeight ? `${group.maxWeight.reps} reps` : ' ',
                      },
                      {
                        label: 'MAX REPS',
                        value: group.maxReps ? `${group.maxReps.value}` : '—',
                        sub:
                          group.maxReps && group.maxReps.weight > 0
                            ? formatWeight(group.maxReps.weight, unit)
                            : group.maxReps
                              ? 'reps'
                              : ' ',
                      },
                      {
                        label: 'BEST VOLUME',
                        value: group.bestVolume ? formatVolume(group.bestVolume.value, unit) : '—',
                        sub: group.bestVolume
                          ? `${formatWeight(group.bestVolume.weight, unit)} × ${group.bestVolume.reps}`
                          : ' ',
                      },
                    ].map((stat, idx) => (
                      <React.Fragment key={stat.label}>
                        {idx > 0 ? (
                          <View
                            style={{
                              width: 1,
                              height: 34,
                              backgroundColor: colors.divider,
                              marginHorizontal: 8,
                            }}
                          />
                        ) : null}
                        <View
                          style={{
                            flex: 1,
                            alignItems: idx === 0 ? 'flex-start' : idx === 1 ? 'center' : 'flex-end',
                            gap: 2,
                          }}
                        >
                          <ThemedText
                            variant="micro"
                            color={colors.textTertiary}
                            style={{ fontSize: 10, letterSpacing: 0.5 }}
                          >
                            {stat.label}
                          </ThemedText>
                          <ThemedText
                            variant="headline"
                            color={idx === 0 ? colors.accentText : colors.textPrimary}
                            style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}
                          >
                            {stat.value}
                          </ThemedText>
                          <ThemedText variant="micro" color={colors.textSecondary} numberOfLines={1}>
                            {stat.sub}
                          </ThemedText>
                        </View>
                      </React.Fragment>
                    ))}
                  </View>
                </Card>
              ))
            )}
        </ScrollView>

        {/* 4. Goals Page */}
        <ScrollView
          style={{ width: viewportWidth }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingTop: spacing.md,
            paddingBottom: spacing.xxxl,
            gap: spacing.md,
            width: '100%',
            maxWidth: contentMaxWidth,
            alignSelf: 'center',
          }}
        >
            <Button title="+ Create Fitness Goal" onPress={() => setGoalModal(true)} />
            {goals.length === 0 ? (
              <EmptyState
                title="Set Your First Goal"
                description="Track strength milestones, monthly workouts, or body weight targets."
              />
            ) : (
              goals.map((g) => {
                const pct = calculateGoalProgressPercent(g);
                return (
                  <Card key={g.id} style={{ gap: spacing.sm }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <ThemedText variant="headline" style={{ flex: 1 }}>
                        {g.title}
                      </ThemedText>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Badge
                          label={g.status === 'achieved' ? 'Achieved' : `${pct}%`}
                          tone={g.status === 'achieved' ? 'success' : 'accent'}
                        />
                        <Pressable
                          onPress={() =>
                            void goalRepository.delete(g.id, user.id).then(load)
                          }
                        >
                          <Ionicons name="trash-outline" size={18} color={colors.textTertiary} />
                        </Pressable>
                      </View>
                    </View>

                    <View
                      style={{
                        height: 8,
                        backgroundColor: colors.background,
                        borderRadius: radius.pill,
                        overflow: 'hidden',
                      }}
                    >
                      <View
                        style={{
                          height: '100%',
                          width: `${pct}%`,
                          backgroundColor: g.status === 'achieved' ? colors.success : colors.accent,
                        }}
                      />
                    </View>

                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <ThemedText variant="caption" color={colors.textSecondary}>
                        Current: {formatGoalValue(g, g.currentValue)}
                      </ThemedText>
                      <ThemedText variant="caption" color={colors.textSecondary}>
                        Target: {formatGoalValue(g, g.targetValue)}
                        {g.targetDate ? ` · by ${g.targetDate}` : ''}
                      </ThemedText>
                    </View>
                  </Card>
                );
              })
            )}
        </ScrollView>

        {/* 5. Body Weight Page */}
        <ScrollView
          style={{ width: viewportWidth }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingTop: spacing.md,
            paddingBottom: spacing.xxxl,
            gap: spacing.md,
            width: '100%',
            maxWidth: contentMaxWidth,
            alignSelf: 'center',
          }}
        >
            {/* Body Weight Hero Card */}
            <Card
              style={{
                borderRadius: 18,
                borderWidth: 1,
                borderColor: 'rgba(59, 130, 246, 0.28)',
                gap: spacing.md,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="scale-outline" size={14} color={colors.accentText} />
                  <ThemedText
                    variant="micro"
                    color={colors.textSecondary}
                    style={{ fontWeight: '700', letterSpacing: 0.8 }}
                  >
                    BODY WEIGHT
                  </ThemedText>
                </View>
                {bwDelta !== null ? (
                  <Badge
                    label={`${bwDelta >= 0 ? '+' : ''}${toDisplayWeight(bwDelta, unit, 1)} ${unit}`}
                    tone={bwDelta === 0 ? 'neutral' : 'accent'}
                  />
                ) : null}
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <ThemedText
                  variant="largeTitle"
                  style={{ fontSize: 34, lineHeight: 40, fontWeight: '800', fontVariant: ['tabular-nums'] }}
                >
                  {bwEntries.length > 0 ? formatWeight(bwEntries[0].weight, unit) : '—'}
                </ThemedText>
                <ThemedText variant="caption" color={colors.textSecondary}>
                  {bwEntries.length > 0
                    ? `Latest · ${formatShortDate(bwEntries[0].recordedAt.slice(0, 10))}`
                    : 'No entries yet'}
                </ThemedText>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  gap: spacing.sm,
                  alignItems: 'center',
                  paddingTop: 12,
                  borderTopWidth: 1,
                  borderTopColor: colors.divider,
                }}
              >
                <TextInput
                  value={bwInput}
                  onChangeText={setBwInput}
                  keyboardType="decimal-pad"
                  placeholder={`Log weight (${unit})`}
                  placeholderTextColor={colors.textTertiary}
                  style={{
                    flex: 1,
                    height: 42,
                    borderRadius: radius.md,
                    backgroundColor: colors.background,
                    borderWidth: 1,
                    borderColor: colors.border,
                    paddingHorizontal: spacing.md,
                    color: colors.textPrimary,
                    fontSize: 15,
                  }}
                />
                <Button title="Log" size="sm" onPress={() => void handleLogBodyWeight()} />
              </View>
            </Card>

            {/* Segmented Range Switcher */}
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
              {BW_RANGES.map((r) => {
                const selected = bwRange === r.key;
                return (
                  <Pressable
                    key={r.key}
                    onPress={() => setBwRange(r.key)}
                    style={{
                      flex: 1,
                      paddingVertical: 7,
                      borderRadius: radius.sm,
                      alignItems: 'center',
                      backgroundColor: selected ? colors.accent : 'transparent',
                    }}
                  >
                    <ThemedText
                      variant="caption"
                      color={selected ? colors.onAccent : colors.textSecondary}
                      style={{ fontWeight: '600' }}
                    >
                      {r.label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>

            <Card style={{ gap: spacing.md }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <ThemedText variant="headline">Body Weight Trend</ThemedText>
                <ThemedText variant="micro" color={colors.textTertiary}>
                  {bwEntries.length} {bwEntries.length === 1 ? 'entry' : 'entries'}
                </ThemedText>
              </View>
              <ProgressionChart data={bwChartData} unitLabel={unit} color={colors.success} />
            </Card>

            {bwEntries.length > 0 ? (
              <Card style={{ gap: 2 }}>
                <ThemedText variant="headline" style={{ marginBottom: 6 }}>
                  Measurements
                </ThemedText>
                {bwEntries.map((e, idx) => (
                  <View
                    key={e.id}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingVertical: 10,
                      borderBottomWidth: idx < bwEntries.length - 1 ? 0.5 : 0,
                      borderBottomColor: colors.divider,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
                      <ThemedText
                        variant="headline"
                        style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}
                      >
                        {formatWeight(e.weight, unit)}
                      </ThemedText>
                      <ThemedText variant="caption" color={colors.textSecondary}>
                        {formatShortDate(e.recordedAt.slice(0, 10))}
                      </ThemedText>
                    </View>
                    <Pressable
                      onPress={() =>
                        void bodyWeightRepository.deleteEntry(e.id, user.id).then(load)
                      }
                      hitSlop={8}
                    >
                      <Ionicons name="trash-outline" size={17} color={colors.textTertiary} />
                    </Pressable>
                  </View>
                ))}
              </Card>
            ) : null}
        </ScrollView>
      </ScrollView>

      {/* Create Goal Modal */}
      <Modal visible={goalModal} animationType="slide" onRequestClose={() => setGoalModal(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <ScrollView
            contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 40 }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <ThemedText variant="title2">New Fitness Goal</ThemedText>
              <Pressable onPress={() => setGoalModal(false)}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>

            <ThemedText variant="subheadline" color={colors.textSecondary}>
              Goal Type
            </ThemedText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {(
                [
                  { key: 'exercise_weight', label: 'Exercise Weight' },
                  { key: 'exercise_reps', label: 'Exercise Reps' },
                  { key: 'monthly_workouts', label: 'Monthly Sessions' },
                  { key: 'muscle_frequency', label: 'Muscle / Week' },
                  { key: 'body_weight', label: 'Body Weight' },
                ] as const
              ).map((t) => (
                <Pressable
                  key={t.key}
                  onPress={() => setGoalType(t.key)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: radius.pill,
                    backgroundColor: goalType === t.key ? colors.accent : colors.surface,
                  }}
                >
                  <ThemedText
                    variant="caption"
                    color={goalType === t.key ? colors.onAccent : colors.textSecondary}
                  >
                    {t.label}
                  </ThemedText>
                </Pressable>
              ))}
            </View>

            <Input
              label="Goal Name"
              placeholder="e.g., Reach 60 kg Bench Press"
              value={goalTitle}
              onChangeText={setGoalTitle}
            />

            {(goalType === 'exercise_weight' || goalType === 'exercise_reps') &&
            exercises.length > 0 ? (
              <View style={{ gap: 6 }}>
                <ThemedText variant="subheadline" color={colors.textSecondary}>
                  Exercise
                </ThemedText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  {exercises.slice(0, 20).map((ex) => (
                    <Pressable
                      key={ex.id}
                      onPress={() => setGoalExerciseId(ex.id)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                        borderRadius: radius.pill,
                        backgroundColor:
                          goalExerciseId === ex.id ? colors.accentSoft : colors.surface,
                        borderWidth: 1,
                        borderColor: goalExerciseId === ex.id ? colors.accent : 'transparent',
                      }}
                    >
                      <ThemedText
                        variant="caption"
                        color={goalExerciseId === ex.id ? colors.accent : colors.textSecondary}
                      >
                        {ex.name}
                      </ThemedText>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {goalType === 'muscle_frequency' ? (
              <View style={{ gap: 6 }}>
                <ThemedText variant="subheadline" color={colors.textSecondary}>
                  Muscle Group
                </ThemedText>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {MUSCLE_GROUPS.map((m) => (
                    <Pressable
                      key={m}
                      onPress={() => setGoalMuscle(m)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                        borderRadius: radius.pill,
                        backgroundColor: goalMuscle === m ? colors.accentSoft : colors.surface,
                      }}
                    >
                      <ThemedText
                        variant="caption"
                        color={goalMuscle === m ? colors.accent : colors.textSecondary}
                      >
                        {m}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}

            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Input
                label={`Starting (${goalType === 'exercise_weight' || goalType === 'body_weight' ? unit : 'value'})`}
                keyboardType="decimal-pad"
                value={goalStart}
                onChangeText={setGoalStart}
                containerStyle={{ flex: 1 }}
              />
              <Input
                label={`Target (${goalType === 'exercise_weight' || goalType === 'body_weight' ? unit : 'value'})`}
                keyboardType="decimal-pad"
                value={goalTarget}
                onChangeText={setGoalTarget}
                containerStyle={{ flex: 1 }}
              />
            </View>

            <Input
              label="Target Date (optional YYYY-MM-DD)"
              placeholder="2027-03-01"
              value={goalTargetDate}
              onChangeText={setGoalTargetDate}
            />

            <Button title="Save Goal" size="lg" onPress={() => void handleCreateGoal()} />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </ScreenContainer>
  );
}
