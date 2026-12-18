import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LogWorkoutSheet } from '@/components/LogWorkoutSheet';
import { Badge, Button, Card, Divider, ScreenContainer, ThemedText } from '@/components/ui';
import { workoutRepository } from '@/database/repositories/workoutRepository';
import { syncService } from '@/services/syncService';
import { calculateSessionVolume, countCompletedSets } from '@/services/volumeService';
import { useAuthStore } from '@/store/useAuthStore';
import { useSyncStore } from '@/store/useSyncStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { PersonalRecordWithExercise, WorkoutSessionWithDetails } from '@/types/models';
import { getLocalDateISO, WEEKDAY_NAMES } from '@/utils/dates';
import { formatVolume, formatWeight } from '@/utils/units';

const WEEKDAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function formatHeaderDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(dt);
}

export default function HomeDashboardScreen() {
  const { colors, spacing } = useTheme();
  const user = useAuthStore((s) => s.user);
  const syncStatus = useSyncStore((s) => s.status);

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
      await syncService.syncNow(user.id);
      await loadDashboard();
    } finally {
      setRefreshing(false);
    }
  };

  if (!user) return null;

  const unit = user.preferredUnit;
  const activeDateSet = new Set(stats?.weeklyActiveDates ?? []);
  const showOfflineDot = syncStatus === 'offline' || syncStatus === 'error';

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: spacing.xxxl,
          gap: spacing.xl,
        }}
      >
        {/* Header A: Plain Borderless Date + Profile Icon */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            minHeight: 36,
          }}
        >
          <Pressable
            onPress={() => router.push('/(tabs)/history')}
            accessibilityLabel="Open workout calendar"
            style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1, paddingVertical: 4 })}
          >
            <ThemedText
              style={{
                fontSize: 18,
                fontWeight: '600',
                letterSpacing: -0.3,
                color: colors.textPrimary,
              }}
            >
              {formatHeaderDate(todayISO)}
            </ThemedText>
          </Pressable>

          <Pressable
            onPress={() => router.push('/profile')}
            accessibilityLabel="Profile and settings"
            style={({ pressed }) => ({
              width: 36,
              height: 36,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.65 : 1,
            })}
          >
            <Ionicons name="person-circle-outline" size={28} color={colors.textSecondary} />
            {showOfflineDot ? (
              <View
                style={{
                  position: 'absolute',
                  top: 3,
                  right: 3,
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

        {/* Solo Primary CTA */}
        {inProgress ? (
          <Card
            elevated
            style={{
              backgroundColor: colors.accent,
              gap: spacing.md,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ gap: 2 }}>
                <ThemedText variant="micro" color="rgba(255,255,255,0.8)">
                  UNSAVED WORKOUT DRAFT
                </ThemedText>
                <ThemedText variant="title2" color="#FFFFFF">
                  {inProgress.workoutName}
                </ThemedText>
              </View>
              <Ionicons name="create-outline" size={22} color="#FFFFFF" />
            </View>
            <Button
              title="Continue Logging"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: '/workout/active',
                  params: { sessionId: inProgress.id },
                })
              }
            />
          </Card>
        ) : (
          <Button
            title="Log Workout"
            size="lg"
            icon={<Ionicons name="add" size={20} color={colors.onAccent} />}
            onPress={() => setLogSheetVisible(true)}
          />
        )}

        {/* This Week: Clean Single-Surface Card with Divider-Separated KPIs */}
        <Card style={{ gap: spacing.lg }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <ThemedText variant="headline">This Week</ThemedText>
              <Pressable onPress={() => router.push('/weekly-plan')}>
                <ThemedText variant="caption" color={colors.accent}>
                  Weekly Plan ›
                </ThemedText>
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Ionicons name="flame" size={16} color={colors.warning} />
              <ThemedText
                variant="subheadline"
                color={colors.textSecondary}
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {stats?.streak ?? 0} day streak
              </ThemedText>
            </View>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {(stats?.weekDates ?? []).map((date, idx) => {
              const trained = activeDateSet.has(date);
              const isToday = date === todayISO;
              return (
                <View key={date} style={{ alignItems: 'center', gap: 6 }}>
                  <ThemedText variant="micro" color={colors.textSecondary}>
                    {WEEKDAY_LETTERS[idx]}
                  </ThemedText>
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: trained
                        ? colors.success
                        : isToday
                          ? colors.accentSoft
                          : 'transparent',
                      borderWidth: isToday && !trained ? 1.5 : StyleSheet.hairlineWidth,
                      borderColor: isToday || trained ? (trained ? colors.success : colors.accent) : colors.divider,
                    }}
                  >
                    {trained ? (
                      <Ionicons name="checkmark" size={17} color="#FFFFFF" />
                    ) : (
                      <ThemedText
                        variant="caption"
                        color={isToday ? colors.accent : colors.textSecondary}
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        {date.slice(8)}
                      </ThemedText>
                    )}
                  </View>
                </View>
              );
            })}
          </View>

          <Divider />

          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
              <ThemedText variant="title2" style={{ fontVariant: ['tabular-nums'] }}>
                {stats?.weeklyWorkouts ?? 0}
              </ThemedText>
              <ThemedText variant="caption" color={colors.textSecondary}>
                Workouts
              </ThemedText>
            </View>

            <View style={{ width: StyleSheet.hairlineWidth, height: 28, backgroundColor: colors.divider }} />

            <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
              <ThemedText variant="title2" style={{ fontVariant: ['tabular-nums'] }}>
                {formatVolume(stats?.weeklyVolumeKg ?? 0, unit)}
              </ThemedText>
              <ThemedText variant="caption" color={colors.textSecondary}>
                Volume
              </ThemedText>
            </View>

            <View style={{ width: StyleSheet.hairlineWidth, height: 28, backgroundColor: colors.divider }} />

            <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
              <ThemedText variant="title2" style={{ fontVariant: ['tabular-nums'] }}>
                {stats?.weeklyCompletedSets ?? 0}
              </ThemedText>
              <ThemedText variant="caption" color={colors.textSecondary}>
                Sets
              </ThemedText>
            </View>
          </View>
        </Card>

        {/* Today's Workouts */}
        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <ThemedText variant="headline">Today's Workouts</ThemedText>
            <Pressable onPress={() => router.push('/(tabs)/history')}>
              <ThemedText variant="subheadline" color={colors.accent}>
                History
              </ThemedText>
            </Pressable>
          </View>

          {stats && stats.todaySessions.length > 0 ? (
            stats.todaySessions.map((sess) => (
              <Card
                key={sess.id}
                onPress={() =>
                  router.push(
                    sess.status === 'in_progress'
                      ? { pathname: '/workout/active', params: { sessionId: sess.id } }
                      : { pathname: '/workout/[id]', params: { id: sess.id } }
                  )
                }
                style={{ gap: 6 }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <ThemedText variant="headline">{sess.workoutName}</ThemedText>
                  <Badge
                    label={sess.status === 'completed' ? 'Saved' : 'Draft'}
                    tone={sess.status === 'completed' ? 'success' : 'accent'}
                  />
                </View>
                <ThemedText variant="caption" color={colors.textSecondary}>
                  {sess.exercises.length} exercises · {countCompletedSets(sess)} sets ·{' '}
                  {formatVolume(calculateSessionVolume(sess), unit)}
                </ThemedText>
              </Card>
            ))
          ) : (
            <View style={{ paddingVertical: spacing.md }}>
              <ThemedText variant="subheadline" color={colors.textSecondary}>
                No sessions logged yet today.
              </ThemedText>
            </View>
          )}
        </View>

        {/* Recent Personal Records */}
        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <ThemedText variant="headline">Recent Personal Records</ThemedText>
            <Pressable onPress={() => router.push('/(tabs)/progress')}>
              <ThemedText variant="subheadline" color={colors.accent}>
                All PRs
              </ThemedText>
            </Pressable>
          </View>

          {stats && stats.recentPRs.length > 0 ? (
            <Card style={{ gap: spacing.md }}>
              {stats.recentPRs.map((pr) => (
                <Pressable
                  key={pr.id}
                  onPress={() =>
                    router.push({ pathname: '/exercises/[id]', params: { id: pr.exerciseId } })
                  }
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <ThemedText variant="bodyMedium">{pr.exerciseName}</ThemedText>
                    <ThemedText variant="caption" color={colors.textSecondary}>
                      {pr.recordType.replace('_', ' ').toUpperCase()} · {pr.achievedAt.slice(0, 10)}
                    </ThemedText>
                  </View>
                  <Badge
                    label={
                      pr.recordType === 'max_reps'
                        ? `${pr.value} reps`
                        : pr.recordType === 'best_volume'
                          ? formatVolume(pr.value, unit)
                          : formatWeight(pr.value, unit)
                    }
                    tone="success"
                  />
                </Pressable>
              ))}
            </Card>
          ) : (
            <View style={{ paddingVertical: spacing.md }}>
              <ThemedText variant="subheadline" color={colors.textSecondary}>
                Complete working sets to unlock automatic personal records.
              </ThemedText>
            </View>
          )}
        </View>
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
