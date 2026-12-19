import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { LogWorkoutSheet } from '@/components/LogWorkoutSheet';
import { Badge, Button, Card, EmptyState, ScreenContainer, ThemedText } from '@/components/ui';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { workoutRepository } from '@/database/repositories/workoutRepository';
import { calculateSessionVolume, countCompletedSets } from '@/services/volumeService';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { WorkoutSessionWithDetails } from '@/types/models';
import { formatReadableDate, getLocalDateISO, getMonthBoundsISO, WEEKDAY_NAMES } from '@/utils/dates';
import { hapticLight } from '@/utils/haptics';
import { formatVolume } from '@/utils/units';

const CONTRIBUTION_GRADIENTS: Record<1 | 2 | 3 | 4, [string, string]> = {
  1: ['#09204A', '#0E397F'],
  2: ['#0A3580', '#1254CC'],
  3: ['#075BFF', '#1E82FF'],
  4: ['#146EFF', '#00B8FF'],
};

function getContributionLevel(activity?: { workouts: number; sets: number }): 0 | 1 | 2 | 3 | 4 {
  if (!activity || activity.workouts === 0) return 0;
  if (activity.sets >= 22) return 4;
  if (activity.sets >= 15) return 3;
  if (activity.sets >= 8) return 2;
  return 1;
}

export default function HistoryTabScreen() {
  const { colors, radius, spacing } = useTheme();
  const { historyTileHeight } = useResponsiveLayout();
  const user = useAuthStore((s) => s.user);

  const todayISO = user ? getLocalDateISO(new Date(), user.timezone) : getLocalDateISO();
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [viewMonth, setViewMonth] = useState(() => {
    const [y, m] = todayISO.split('-').map(Number);
    return { year: y, month: m - 1 };
  });
  const [activityMap, setActivityMap] = useState<Record<string, { workouts: number; sets: number }>>({});
  const [daySessions, setDaySessions] = useState<WorkoutSessionWithDetails[]>([]);
  const [recentSessions, setRecentSessions] = useState<WorkoutSessionWithDetails[]>([]);
  const [hasMoreRecent, setHasMoreRecent] = useState(false);
  const [logSheetVisible, setLogSheetVisible] = useState(false);

  const bounds = useMemo(
    () => getMonthBoundsISO(viewMonth.year, viewMonth.month),
    [viewMonth]
  );

  const loadMonthAndDay = useCallback(async () => {
    if (!user) return;
    const [activity, sessions, recent] = await Promise.all([
      workoutRepository.listCompletedActivityInRange(user.id, bounds.start, bounds.end),
      workoutRepository.listSessionsByDate(user.id, selectedDate),
      workoutRepository.listRecentCompletedSessions(user.id, 10, 0),
    ]);
    setActivityMap(activity);
    setDaySessions(sessions);
    setRecentSessions(recent);
    setHasMoreRecent(recent.length === 10);
  }, [user, bounds, selectedDate]);

  useFocusEffect(
    useCallback(() => {
      void loadMonthAndDay();
    }, [loadMonthAndDay])
  );

  const loadMoreRecent = async () => {
    if (!user) return;
    const next = await workoutRepository.listRecentCompletedSessions(
      user.id,
      10,
      recentSessions.length
    );
    setRecentSessions((prev) => [...prev, ...next]);
    setHasMoreRecent(next.length === 10);
  };

  const monthLabel = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(viewMonth.year, viewMonth.month, 1)));

  const monthlyWorkoutsCount = Object.values(activityMap).reduce((a, b) => a + b.workouts, 0);
  const monthlySetsCount = Object.values(activityMap).reduce((a, b) => a + b.sets, 0);
  const activeDaysCount = Object.values(activityMap).filter((a) => a.workouts > 0).length;

  const monthRows = useMemo(() => {
    const days = Array.from({ length: bounds.daysInMonth }, (_, i) => {
      const day = i + 1;
      const iso = `${viewMonth.year}-${String(viewMonth.month + 1).padStart(2, '0')}-${String(
        day
      ).padStart(2, '0')}`;
      return { day, iso };
    });
    const rows: Array<Array<{ day: number; iso: string } | null>> = [];
    for (let i = 0; i < days.length; i += 8) {
      const slice: Array<{ day: number; iso: string } | null> = days.slice(i, i + 8);
      while (slice.length < 8) slice.push(null);
      rows.push(slice);
    }
    return rows;
  }, [bounds.daysInMonth, viewMonth]);

  const shiftMonth = (delta: number) => {
    setViewMonth((prev) => {
      const dt = new Date(Date.UTC(prev.year, prev.month + delta, 1));
      return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() };
    });
  };

  const unit = user?.preferredUnit ?? 'kg';

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: spacing.xxxl,
          gap: spacing.lg,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <ThemedText variant="largeTitle">History</ThemedText>
          <Badge label={`${monthlyWorkoutsCount} this month`} tone="accent" />
        </View>

        {/* GitHub-Style Monthly Contribution Grid */}
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Pressable onPress={() => shiftMonth(-1)} style={{ padding: 4 }}>
              <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
            </Pressable>
            <ThemedText variant="headline">{monthLabel}</ThemedText>
            <Pressable onPress={() => shiftMonth(1)} style={{ padding: 4 }}>
              <Ionicons name="chevron-forward" size={20} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View style={{ gap: 6 }}>
            {monthRows.map((row, rowIdx) => (
              <View key={`row-${rowIdx}`} style={{ flexDirection: 'row', gap: 6 }}>
                {row.map((cell, colIdx) => {
                  if (!cell) {
                    return (
                      <View
                        key={`empty-${rowIdx}-${colIdx}`}
                        style={{ flex: 1, height: historyTileHeight }}
                      />
                    );
                  }
                  const isSelected = cell.iso === selectedDate;
                  const isToday = cell.iso === todayISO;
                  const level = getContributionLevel(activityMap[cell.iso]);
                  const grad = level === 0 ? null : CONTRIBUTION_GRADIENTS[level];
                  const gradId = `hist_tile_${cell.day}`;

                  return (
                    <Pressable
                      key={cell.iso}
                      onPress={() => {
                        void hapticLight();
                        setSelectedDate(cell.iso);
                      }}
                      style={{
                        flex: 1,
                        height: historyTileHeight,
                        borderRadius: 7,
                        overflow: 'hidden',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: grad
                          ? 'transparent'
                          : isSelected || isToday
                            ? colors.accentSoft
                            : colors.tileEmptyBg,
                        borderWidth: isSelected ? 1.75 : isToday ? 1.5 : 1,
                        borderColor:
                          isSelected || isToday
                            ? colors.accent
                            : grad
                              ? 'rgba(0, 163, 255, 0.45)'
                              : colors.tileEmptyBorder,
                      }}
                    >
                      {grad ? (
                        <View style={StyleSheet.absoluteFill} pointerEvents="none">
                          <Svg width="100%" height="100%">
                            <Defs>
                              <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                                <Stop offset="0%" stopColor={grad[0]} />
                                <Stop offset="100%" stopColor={grad[1]} />
                              </LinearGradient>
                            </Defs>
                            <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradId})`} />
                          </Svg>
                        </View>
                      ) : null}
                      <ThemedText
                        variant="caption"
                        color={
                          grad
                            ? '#FFFFFF'
                            : isSelected || isToday
                              ? colors.accentText
                              : colors.textSecondary
                        }
                        style={{
                          fontSize: 12,
                          lineHeight: 16,
                          textAlign: 'center',
                          fontVariant: ['tabular-nums'],
                          fontWeight: grad || isSelected || isToday ? '700' : '500',
                        }}
                      >
                        {cell.day}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <ThemedText variant="micro" color={colors.textSecondary}>
              {activeDaysCount} {activeDaysCount === 1 ? 'day' : 'days'} · {monthlySetsCount} sets
            </ThemedText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <ThemedText variant="micro" color={colors.textTertiary}>
                Less
              </ThemedText>
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 3,
                  backgroundColor: colors.tileEmptyBg,
                  borderWidth: 1,
                  borderColor: colors.tileEmptyBorder,
                }}
              />
              {([1, 2, 3, 4] as const).map((lvl) => (
                <View
                  key={lvl}
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 3,
                    backgroundColor: CONTRIBUTION_GRADIENTS[lvl][1],
                  }}
                />
              ))}
              <ThemedText variant="micro" color={colors.textTertiary}>
                More
              </ThemedText>
            </View>
          </View>
        </Card>

        {/* Selected Day Sessions */}
        <View style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <ThemedText variant="headline">{formatReadableDate(selectedDate)}</ThemedText>
            <Button
              title="+ Log Workout"
              size="sm"
              onPress={() => setLogSheetVisible(true)}
            />
          </View>
          {daySessions.length > 0 ? (
            daySessions.map((sess) => (
              <Card
                key={sess.id}
                onPress={() =>
                  router.push({ pathname: '/workout/[id]', params: { id: sess.id } })
                }
                style={{ gap: 6 }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <ThemedText variant="headline">{sess.workoutName}</ThemedText>
                  <Badge
                    label={sess.status === 'completed' ? 'Completed' : 'In Progress'}
                    tone={sess.status === 'completed' ? 'success' : 'accent'}
                  />
                </View>
                <ThemedText variant="caption" color={colors.textSecondary}>
                  {sess.exercises.map((e) => e.exercise.name).join(', ') || 'No exercises yet'}
                </ThemedText>
                <ThemedText variant="subheadline" color={colors.textSecondary}>
                  {countCompletedSets(sess)} sets · {formatVolume(calculateSessionVolume(sess), unit)}
                </ThemedText>
              </Card>
            ))
          ) : (
            <EmptyState
              title="Rest Day"
              description="No workouts logged on this date."
            />
          )}
        </View>

        {/* Paginated Recent Workouts */}
        {recentSessions.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            <ThemedText variant="headline">Recent Sessions</ThemedText>
            {recentSessions.map((sess) => (
              <Card
                key={`recent-${sess.id}`}
                onPress={() =>
                  router.push({ pathname: '/workout/[id]', params: { id: sess.id } })
                }
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText variant="bodyMedium">{sess.workoutName}</ThemedText>
                  <ThemedText variant="caption" color={colors.textSecondary}>
                    {formatReadableDate(sess.workoutDate)} · {countCompletedSets(sess)} sets
                  </ThemedText>
                </View>
                <ThemedText variant="subheadline" color={colors.accent}>
                  {formatVolume(calculateSessionVolume(sess), unit)}
                </ThemedText>
              </Card>
            ))}
            {hasMoreRecent ? (
              <Button title="Load More" variant="secondary" onPress={loadMoreRecent} />
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      {user ? (
        <LogWorkoutSheet
          visible={logSheetVisible}
          userId={user.id}
          targetDateISO={selectedDate}
          onClose={() => setLogSheetVisible(false)}
          onSelectPlanDay={(day) =>
            router.push({
              pathname: '/workout/active',
              params: {
                weeklyPlanDayId: day.id,
                name: day.dayName || `${WEEKDAY_NAMES[day.dayOfWeek]} Workout`,
                date: selectedDate,
              },
            })
          }
          onStartEmpty={() =>
            router.push({
              pathname: '/workout/active',
              params: { date: selectedDate },
            })
          }
          onOpenWeeklyPlan={() => router.push('/weekly-plan')}
        />
      ) : null}
    </ScreenContainer>
  );
}
