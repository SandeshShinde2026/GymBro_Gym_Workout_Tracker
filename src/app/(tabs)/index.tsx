import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { GymBroLogo } from '@/components/GymBroLogo';
import { LogWorkoutSheet } from '@/components/LogWorkoutSheet';
import { StepCounterCard } from '@/components/StepCounterCard';
import { WorkoutHeroBackground } from '@/components/WorkoutHeroBackground';
import { StrengthSparkline } from '@/components/charts/StrengthSparkline';
import type { ChartPoint } from '@/components/charts/ProgressionChart';
import { Card, Divider, ScreenContainer, ThemedText } from '@/components/ui';
import { workoutRepository } from '@/database/repositories/workoutRepository';
import { useStepTracker } from '@/hooks/useStepTracker';
import { syncService } from '@/services/syncService';
import { countCompletedSets } from '@/services/volumeService';
import { useAuthStore } from '@/store/useAuthStore';
import { useSyncStore } from '@/store/useSyncStore';
import { useTheme } from '@/theme/ThemeProvider';
import type {
  PersonalRecordWithExercise,
  WeeklyPlanDayWithExercises,
  WorkoutSessionWithDetails,
} from '@/types/models';
import { getLocalDateISO, WEEKDAY_NAMES } from '@/utils/dates';
import { hapticLight } from '@/utils/haptics';
import { formatVolume, formatWeight } from '@/utils/units';

const SHORT_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function formatEyebrowDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  })
    .format(dt)
    .toUpperCase();
}

function getGreetingWord(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeDashboardScreen() {
  const { colors, radius, spacing } = useTheme();
  const user = useAuthStore((s) => s.user);
  const syncStatus = useSyncStore((s) => s.status);
  const stepTracker = useStepTracker(30);

  const [refreshing, setRefreshing] = useState(false);
  const [logSheetVisible, setLogSheetVisible] = useState(false);
  const [inProgress, setInProgress] = useState<WorkoutSessionWithDetails | null>(null);
  const [stats, setStats] = useState<{
    todaySessions: WorkoutSessionWithDetails[];
    streak: number;
    weekDates: string[];
    weeklyActiveDates: string[];
    weeklyWorkouts: number;
    weeklyVolumeKg: number;
    weeklyCompletedSets: number;
    monthlyWorkouts: number;
    monthlyPRCount: number;
    weekPlanDays: WeeklyPlanDayWithExercises[];
    todayPlan: WeeklyPlanDayWithExercises | null;
    strengthPoints: ChartPoint[];
    strengthDeltaPct: number;
    recentPRs: PersonalRecordWithExercise[];
  } | null>(null);

  const todayISO = user ? getLocalDateISO(new Date(), user.timezone) : getLocalDateISO();

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    const [activeSession, dashStats] = await Promise.all([
      workoutRepository.getInProgressSession(user.id),
      workoutRepository.getDashboardStats(user.id, todayISO),
    ]);
    setInProgress(activeSession);
    setStats(dashStats);
    void syncService.refreshPendingCount();
  }, [user, todayISO]);

  useFocusEffect(
    useCallback(() => {
      void loadDashboard();
    }, [loadDashboard])
  );

  const onRefresh = async () => {
    if (!user) return;
    setRefreshing(true);
    try {
      await Promise.all([syncService.syncNow(user.id), stepTracker.refreshSteps()]);
      await loadDashboard();
    } finally {
      setRefreshing(false);
    }
  };

  if (!user) return null;

  const unit = user.preferredUnit;
  const activeDateSet = new Set(stats?.weeklyActiveDates ?? []);
  const showOfflineDot = syncStatus === 'offline' || syncStatus === 'error';
  const firstName = (user.displayName || 'Athlete').trim().split(/\s+/)[0];
  const greetingWord = getGreetingWord();

  const todayPlan = stats?.todayPlan ?? null;
  const hasPlannedWorkout = Boolean(
    todayPlan && !todayPlan.isRestDay && todayPlan.exercises.length > 0
  );
  const plannedExerciseCount = todayPlan?.exercises.length ?? 0;
  const plannedEstSets = plannedExerciseCount * 3;
  const plannedEstMins = Math.max(25, plannedExerciseCount * 10);

  const handlePrimaryHeroPress = () => {
    void hapticLight();
    if (inProgress) {
      router.push({
        pathname: '/workout/active',
        params: { sessionId: inProgress.id },
      });
      return;
    }
    if (hasPlannedWorkout && todayPlan) {
      router.push({
        pathname: '/workout/active',
        params: {
          weeklyPlanDayId: todayPlan.id,
          name: todayPlan.dayName || `${WEEKDAY_NAMES[todayPlan.dayOfWeek]} Workout`,
          date: todayISO,
        },
      });
      return;
    }
    setLogSheetVisible(true);
  };

  return (
    <ScreenContainer ambientVariant="home">
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.accentText}
            onRefresh={onRefresh}
          />
        }
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.xs,
          paddingBottom: 96,
          gap: 12,
        }}
      >
        {/* Top Brand Bar + Avatar */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <GymBroLogo size={24} />
            <ThemedText variant="headline" style={{ fontSize: 19, letterSpacing: -0.4 }}>
              Gym<ThemedText variant="headline" color={colors.accentText} style={{ fontSize: 19 }}>Broz</ThemedText>
            </ThemedText>
          </View>

          <Pressable
            onPress={() => router.push('/profile')}
            accessibilityLabel="Profile and settings"
            style={({ pressed }) => ({
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <ThemedText variant="caption" color={colors.textPrimary}>
              {(firstName[0] ?? 'A').toUpperCase()}
            </ThemedText>
            {showOfflineDot ? (
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: colors.warning,
                  borderWidth: 1.5,
                  borderColor: colors.background,
                }}
              />
            ) : null}
          </Pressable>
        </View>

        {/* Eyebrow Date + Greeting */}
        <View style={{ gap: 1 }}>
          <ThemedText
            variant="micro"
            color={colors.textSecondary}
            style={{ letterSpacing: 0.7 }}
          >
            {formatEyebrowDate(todayISO)}
          </ThemedText>
          <ThemedText variant="title1" style={{ fontSize: 25, lineHeight: 30 }}>
            {greetingWord},{' '}
            <ThemedText variant="title1" color={colors.accentText} style={{ fontSize: 25, lineHeight: 30 }}>
              {firstName}
            </ThemedText>
          </ThemedText>
        </View>

        {/* 7-Day Week Strip */}
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <ThemedText variant="micro" color={colors.textTertiary} style={{ letterSpacing: 0.7 }}>
              THIS WEEK
            </ThemedText>
            <Pressable
              onPress={() => {
                void hapticLight();
                router.push('/weekly-plan');
              }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
              hitSlop={8}
            >
              <Ionicons name="create-outline" size={13} color={colors.accentText} />
              <ThemedText variant="caption" color={colors.accentText} style={{ fontWeight: '600' }}>
                Edit weekly plan
              </ThemedText>
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 6 }}>
          {(stats?.weekDates ?? []).map((date, idx) => {
            const trained = activeDateSet.has(date);
            const isToday = date === todayISO;
            const planDay = stats?.weekPlanDays?.[idx];
            const isScheduled = Boolean(
              planDay && !planDay.isRestDay && planDay.exercises.length > 0
            );

            return (
              <Pressable
                key={date}
                disabled={!trained}
                onPress={async () => {
                  if (!trained) return;
                  void hapticLight();
                  const sessions = await workoutRepository.listSessionsByDate(user.id, date);
                  const completed = sessions.find((s) => s.status === 'completed') ?? sessions[0];
                  if (completed) {
                    router.push(`/workout/${completed.id}`);
                  }
                }}
                style={({ pressed }) => ({
                  flex: 1,
                  paddingVertical: 6,
                  borderRadius: radius.md,
                  alignItems: 'center',
                  gap: 2,
                  backgroundColor: isToday ? 'rgba(7, 91, 255, 0.16)' : colors.surface,
                  borderWidth: isToday ? 1.5 : 1,
                  borderColor: isToday ? colors.accent : colors.border,
                  opacity: trained && pressed ? 0.72 : 1,
                })}
              >
                <ThemedText
                  variant="micro"
                  color={isToday ? colors.textPrimary : colors.textSecondary}
                  style={{ fontSize: 10 }}
                >
                  {SHORT_WEEKDAYS[idx]}
                </ThemedText>
                <ThemedText
                  variant="subheadline"
                  color={colors.textPrimary}
                  style={{ fontVariant: ['tabular-nums'], fontWeight: '700' }}
                >
                  {Number(date.slice(8))}
                </ThemedText>
                <View style={{ height: 12, justifyContent: 'center', alignItems: 'center' }}>
                  {trained ? (
                    <Ionicons name="checkmark" size={12} color={colors.success} />
                  ) : isToday || isScheduled ? (
                    <View
                      style={{
                        width: 4.5,
                        height: 4.5,
                        borderRadius: 2.25,
                        backgroundColor: colors.accentText,
                      }}
                    />
                  ) : (
                    <View
                      style={{
                        width: 3.5,
                        height: 3.5,
                        borderRadius: 2,
                        backgroundColor: colors.textTertiary,
                        opacity: 0.4,
                      }}
                    />
                  )}
                </View>
              </Pressable>
            );
          })}
          </View>
        </View>

        {/* Hero Section Headline */}
        <View style={{ gap: 1 }}>
          <ThemedText variant="title2" style={{ fontSize: 21, lineHeight: 26 }}>
            Ready to get stronger?
          </ThemedText>
          <ThemedText variant="caption" color={colors.textSecondary}>
            Consistency beats intensity.
          </ThemedText>
        </View>

        {/* Today's Workout Hero Card with Dumbbell Artwork */}
        <WorkoutHeroBackground>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="calendar-outline" size={13} color={colors.cyan} />
            <ThemedText
              variant="micro"
              color={colors.cyan}
              style={{ letterSpacing: 0.8 }}
            >
              {inProgress
                ? 'ACTIVE WORKOUT'
                : todayPlan?.isRestDay
                  ? 'REST DAY'
                  : "TODAY'S WORKOUT"}
            </ThemedText>
          </View>

          <ThemedText
            variant="title1"
            color="#FFFFFF"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ maxWidth: '64%', fontSize: 24, lineHeight: 29 }}
          >
            {inProgress
              ? inProgress.workoutName
              : hasPlannedWorkout && todayPlan
                ? todayPlan.dayName || `${WEEKDAY_NAMES[todayPlan.dayOfWeek]} Workout`
                : todayPlan?.isRestDay
                  ? todayPlan.dayName || 'Recovery Day'
                  : 'Custom Workout'}
          </ThemedText>

          <ThemedText variant="caption" color="rgba(245, 247, 250, 0.80)">
            {inProgress
              ? `${inProgress.exercises.length} exercises · ${countCompletedSets(inProgress)} sets logged`
              : hasPlannedWorkout
                ? `${plannedExerciseCount} exercises · ${plannedEstSets} sets · ~${plannedEstMins} min`
                : todayPlan?.isRestDay
                  ? 'Scheduled rest day · Log anytime if training'
                  : 'Pick a saved day or log any workout'}
          </ThemedText>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 4 }}>
            <Pressable
              onPress={handlePrimaryHeroPress}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 7,
                backgroundColor: '#256EFF',
                paddingHorizontal: 16,
                paddingVertical: 9,
                borderRadius: radius.sm,
                opacity: pressed ? 0.85 : 1,
                shadowColor: '#075BFF',
                shadowOffset: { width: 0, height: 5 },
                shadowOpacity: 0.45,
                shadowRadius: 10,
                elevation: 5,
              })}
            >
              <Ionicons
                name={inProgress || hasPlannedWorkout ? 'play' : 'add'}
                size={14}
                color="#FFFFFF"
              />
              <ThemedText variant="subheadline" color="#FFFFFF" style={{ fontWeight: '600' }}>
                {inProgress
                  ? 'Resume workout'
                  : hasPlannedWorkout
                    ? 'Start workout'
                    : 'Log workout'}
              </ThemedText>
            </Pressable>

            {hasPlannedWorkout && !inProgress ? (
              <Pressable
                onPress={() => {
                  void hapticLight();
                  setLogSheetVisible(true);
                }}
                style={({ pressed }) => ({
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  borderRadius: radius.sm,
                  backgroundColor: 'rgba(8, 10, 13, 0.50)',
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.16)',
                  opacity: pressed ? 0.75 : 1,
                })}
              >
                <ThemedText variant="caption" color="#F5F7FA">
                  Switch
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        </WorkoutHeroBackground>

        {/* 3-Column Quick Stats Row */}
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Card
            style={{ flex: 1, padding: 12, gap: 6 }}
            onPress={() => router.push('/(tabs)/history')}
          >
            <Ionicons name="barbell-outline" size={18} color={colors.accentText} />
            <View style={{ gap: 1 }}>
              <ThemedText variant="title2" style={{ fontVariant: ['tabular-nums'] }}>
                {stats?.monthlyWorkouts ?? 0}
              </ThemedText>
              <ThemedText variant="micro" color={colors.textSecondary} style={{ fontWeight: '500', letterSpacing: 0 }}>
                Workouts this month
              </ThemedText>
            </View>
          </Card>

          <Card
            style={{ flex: 1, padding: 12, gap: 6 }}
            onPress={() => router.push('/(tabs)/progress')}
          >
            <Ionicons name="layers-outline" size={18} color={colors.accentText} />
            <View style={{ gap: 1 }}>
              <ThemedText
                variant="title2"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {formatVolume(stats?.weeklyVolumeKg ?? 0, unit)}
              </ThemedText>
              <ThemedText variant="micro" color={colors.textSecondary} style={{ fontWeight: '500', letterSpacing: 0 }}>
                Volume this week
              </ThemedText>
            </View>
          </Card>

          <Card
            style={{ flex: 1, padding: 12, gap: 6 }}
            onPress={() => router.push('/(tabs)/progress')}
          >
            <Ionicons name="trophy-outline" size={18} color={colors.accentText} />
            <View style={{ gap: 1 }}>
              <ThemedText variant="title2" style={{ fontVariant: ['tabular-nums'] }}>
                {stats?.monthlyPRCount ?? 0}
              </ThemedText>
              <ThemedText variant="micro" color={colors.textSecondary} style={{ fontWeight: '500', letterSpacing: 0 }}>
                New PRs
              </ThemedText>
            </View>
          </Card>
        </View>

        {/* Always-On OS Step Counter */}
        <StepCounterCard
          steps={stepTracker.todaySteps}
          goal={stepTracker.dailyStepGoal}
          availability={stepTracker.availability}
          syncing={stepTracker.syncing}
          onRequestAccess={() => void stepTracker.requestAccess()}
          onPressCard={() =>
            router.push({ pathname: '/(tabs)/progress', params: { section: 'steps' } })
          }
        />

        {/* Recent Personal Records */}
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <ThemedText variant="headline">Recent personal records</ThemedText>
            <Pressable
              onPress={() => router.push('/(tabs)/progress')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
            >
              <ThemedText variant="caption" color={colors.accentText}>
                See all
              </ThemedText>
              <Ionicons name="arrow-forward" size={13} color={colors.accentText} />
            </Pressable>
          </View>

          {stats && stats.recentPRs.length > 0 ? (
            <Card style={{ paddingVertical: 4, paddingHorizontal: spacing.md }}>
              {stats.recentPRs.slice(0, 2).map((pr, index) => (
                <React.Fragment key={pr.id}>
                  {index > 0 ? <Divider style={{ marginVertical: 2 }} /> : null}
                  <Pressable
                    onPress={() =>
                      router.push({ pathname: '/exercises/[id]', params: { id: pr.exerciseId } })
                    }
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 8,
                      gap: 10,
                      opacity: pressed ? 0.75 : 1,
                    })}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                      <View
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: radius.sm,
                          backgroundColor: colors.surfaceElevated,
                          borderWidth: 1,
                          borderColor: colors.border,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="barbell" size={16} color={colors.textSecondary} />
                      </View>
                      <View style={{ flex: 1, gap: 1 }}>
                        <ThemedText variant="subheadline" numberOfLines={1} style={{ fontWeight: '600' }}>
                          {pr.exerciseName}
                        </ThemedText>
                        <ThemedText variant="caption" color={colors.textSecondary}>
                          {pr.weight > 0
                            ? `${formatWeight(pr.weight, unit)} × ${pr.reps} reps`
                            : `${pr.reps} reps`}
                        </ThemedText>
                      </View>
                    </View>

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 4,
                          backgroundColor: colors.accentSoft,
                          paddingHorizontal: 9,
                          paddingVertical: 4,
                          borderRadius: radius.pill,
                        }}
                      >
                        <Ionicons name="trending-up" size={11} color={colors.accentText} />
                        <ThemedText variant="micro" color={colors.accentText}>
                          New PR
                        </ThemedText>
                      </View>
                      <Ionicons name="chevron-forward" size={15} color={colors.textTertiary} />
                    </View>
                  </Pressable>
                </React.Fragment>
              ))}
            </Card>
          ) : (
            <Card>
              <ThemedText variant="subheadline" color={colors.textSecondary}>
                Complete working sets to unlock automatic personal records.
              </ThemedText>
            </Card>
          )}
        </View>

        {/* Your Progress Sparkline Card */}
        <Card
          onPress={() => router.push('/(tabs)/progress')}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 14,
            gap: 10,
          }}
        >
          <View style={{ gap: 4, maxWidth: '46%' }}>
            <ThemedText variant="headline">Your progress</ThemedText>
            <ThemedText variant="caption" color={colors.textSecondary}>
              Estimated strength
            </ThemedText>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                alignSelf: 'flex-start',
                gap: 4,
                backgroundColor: colors.accentSoft,
                paddingHorizontal: 9,
                paddingVertical: 4,
                borderRadius: radius.pill,
                marginTop: 2,
              }}
            >
              <Ionicons
                name={stats && stats.strengthDeltaPct < 0 ? 'trending-down' : 'trending-up'}
                size={12}
                color={colors.cyan}
              />
              <ThemedText variant="caption" color={colors.accentText}>
                {stats
                  ? `${stats.strengthDeltaPct > 0 ? '+' : ''}${stats.strengthDeltaPct}%`
                  : '0%'}
              </ThemedText>
            </View>
          </View>

          <View style={{ flex: 1 }}>
            {stats && stats.strengthPoints.length > 0 ? (
              <StrengthSparkline data={stats.strengthPoints} height={74} />
            ) : (
              <View style={{ height: 74, alignItems: 'flex-end', justifyContent: 'center' }}>
                <ThemedText variant="caption" color={colors.textTertiary}>
                  Log workouts to chart
                </ThemedText>
              </View>
            )}
          </View>
        </Card>
      </ScrollView>

      <LogWorkoutSheet
        visible={logSheetVisible}
        userId={user.id}
        targetDateISO={todayISO}
        onClose={() => setLogSheetVisible(false)}
        onSelectPlanDay={(day) =>
          router.push({
            pathname: '/workout/active',
            params: {
              weeklyPlanDayId: day.id,
              name: day.dayName || `${WEEKDAY_NAMES[day.dayOfWeek]} Workout`,
              date: todayISO,
            },
          })
        }
        onStartEmpty={() =>
          router.push({
            pathname: '/workout/active',
            params: { date: todayISO },
          })
        }
        onOpenWeeklyPlan={() => router.push('/weekly-plan')}
      />
    </ScreenContainer>
  );
}
