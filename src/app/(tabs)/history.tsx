import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LogWorkoutSheet } from '@/components/LogWorkoutSheet';
import { Badge, Button, Card, EmptyState, ScreenContainer, ThemedText } from '@/components/ui';
import { workoutRepository } from '@/database/repositories/workoutRepository';
import { calculateSessionVolume, countCompletedSets } from '@/services/volumeService';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { WorkoutSessionWithDetails } from '@/types/models';
import { formatReadableDate, getLocalDateISO, getMonthBoundsISO, WEEKDAY_NAMES } from '@/utils/dates';
import { formatVolume } from '@/utils/units';

const DAY_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function HistoryTabScreen() {
  const { colors, radius, spacing } = useTheme();
  const user = useAuthStore((s) => s.user);

  const todayISO = user ? getLocalDateISO(new Date(), user.timezone) : getLocalDateISO();
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [viewMonth, setViewMonth] = useState(() => {
    const [y, m] = todayISO.split('-').map(Number);
    return { year: y, month: m - 1 };
  });
  const [completedCounts, setCompletedCounts] = useState<Record<string, number>>({});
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
    const [counts, sessions, recent] = await Promise.all([
      workoutRepository.listCompletedDatesInRange(user.id, bounds.start, bounds.end),
      workoutRepository.listSessionsByDate(user.id, selectedDate),
      workoutRepository.listRecentCompletedSessions(user.id, 10, 0),
    ]);
    setCompletedCounts(counts);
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

  const monthlyWorkoutsCount = Object.values(completedCounts).reduce((a, b) => a + b, 0);

  const calendarCells = useMemo(() => {
    const blanks = Array.from({ length: bounds.firstDayOfWeek }, () => null);
    const days = Array.from({ length: bounds.daysInMonth }, (_, i) => {
      const day = i + 1;
      const iso = `${viewMonth.year}-${String(viewMonth.month + 1).padStart(2, '0')}-${String(
        day
      ).padStart(2, '0')}`;
      return { day, iso };
    });
    return [...blanks, ...days];
  }, [bounds, viewMonth]);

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

        {/* Calendar Card */}
        <Card style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Pressable onPress={() => shiftMonth(-1)} style={{ padding: 6 }}>
              <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
            </Pressable>
            <ThemedText variant="headline">{monthLabel}</ThemedText>
            <Pressable onPress={() => shiftMonth(1)} style={{ padding: 6 }}>
              <Ionicons name="chevron-forward" size={20} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row' }}>
            {DAY_HEADERS.map((d, i) => (
              <View key={i} style={{ width: '14.285%', alignItems: 'center' }}>
                <ThemedText variant="micro" color={colors.textSecondary}>
                  {d}
                </ThemedText>
              </View>
            ))}
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <View key={`blank-${idx}`} style={{ width: '14.285%', height: 42 }} />;
              }
              const isSelected = cell.iso === selectedDate;
              const isToday = cell.iso === todayISO;
              const hasWorkout = (completedCounts[cell.iso] ?? 0) > 0;
              return (
                <Pressable
                  key={cell.iso}
                  onPress={() => setSelectedDate(cell.iso)}
                  style={{
                    width: '14.285%',
                    height: 42,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isSelected
                        ? colors.accent
                        : isToday
                          ? colors.accentSoft
                          : 'transparent',
                    }}
                  >
                    <ThemedText
                      variant="subheadline"
                      color={
                        isSelected
                          ? colors.onAccent
                          : isToday
                            ? colors.accent
                            : colors.textPrimary
                      }
                    >
                      {cell.day}
                    </ThemedText>
                  </View>
                  {hasWorkout ? (
                    <View
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: 2.5,
                        backgroundColor: isSelected ? colors.onAccent : colors.success,
                        marginTop: 2,
                      }}
                    />
                  ) : (
                    <View style={{ height: 7 }} />
                  )}
                </Pressable>
              );
            })}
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
