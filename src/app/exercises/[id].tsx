import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  Badge,
  Card,
  ConfirmDialog,
  EmptyState,
  ScreenContainer,
  ThemedText,
} from '@/components/ui';
import { ProgressionChart, type ChartPoint } from '@/components/charts/ProgressionChart';
import {
  analyticsRepository,
  type ExerciseAnalyticsSummary,
} from '@/database/repositories/analyticsRepository';
import { exerciseRepository } from '@/database/repositories/exerciseRepository';
import { prRepository } from '@/database/repositories/prRepository';
import { workoutRepository } from '@/database/repositories/workoutRepository';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { AnalyticsRange, Exercise, PersonalRecord, WorkoutSet } from '@/types/models';
import { formatReadableDate, getLocalDateISO } from '@/utils/dates';
import { formatVolume, formatWeight, toDisplayWeight } from '@/utils/units';

const RANGES: Array<{ key: AnalyticsRange; label: string }> = [
  { key: '7d', label: '7D' },
  { key: '30d', label: '30D' },
  { key: '3m', label: '3M' },
  { key: '6m', label: '6M' },
  { key: '1y', label: '1Y' },
  { key: 'all', label: 'All' },
];

export default function ExerciseDetailScreen() {
  const { colors, radius, spacing } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);

  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [tab, setTab] = useState<'analytics' | 'history' | 'overview'>('analytics');
  const [range, setRange] = useState<AnalyticsRange>('3m');
  const [metric, setMetric] = useState<'maxWeight' | 'estimated1RM' | 'totalVolume'>('maxWeight');
  const [analytics, setAnalytics] = useState<ExerciseAnalyticsSummary | null>(null);
  const [records, setRecords] = useState<PersonalRecord[]>([]);
  const [history, setHistory] = useState<
    Array<{
      sessionId: string;
      workoutName: string;
      workoutDate: string;
      notes: string;
      sets: WorkoutSet[];
    }>
  >([]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    if (!user || !id) return;
    const todayISO = getLocalDateISO(new Date(), user.timezone);
    const [ex, summary, prs, hist] = await Promise.all([
      exerciseRepository.getById(id),
      analyticsRepository.getExerciseAnalytics(user.id, id, range, todayISO),
      prRepository.getByExercise(user.id, id),
      workoutRepository.getExerciseHistory(user.id, id, 30, 0),
    ]);
    setExercise(ex);
    setAnalytics(summary);
    setRecords(prs);
    setHistory(hist);
  }, [user, id, range]);

  useEffect(() => {
    void load();
  }, [load]);

  const unit = user?.preferredUnit ?? 'kg';

  const chartData = useMemo<ChartPoint[]>(() => {
    if (!analytics) return [];
    return analytics.points
      .map((p) => {
        const raw =
          metric === 'maxWeight'
            ? p.maxWeight
            : metric === 'estimated1RM'
              ? p.estimated1RM
              : p.totalVolume;
        if (raw === null) return null;
        return {
          date: p.date,
          value: toDisplayWeight(raw, unit, 1),
        };
      })
      .filter((x): x is ChartPoint => x !== null);
  }, [analytics, metric, unit]);

  if (!exercise) {
    return (
      <ScreenContainer scroll contentContainerStyle={{ paddingTop: spacing.xl }}>
        <ThemedText variant="body" color={colors.textSecondary}>
          Loading exercise...
        </ThemedText>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scroll contentContainerStyle={{ gap: spacing.lg, paddingTop: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable
          onPress={() => router.back()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 }}
        >
          <Ionicons name="chevron-back" size={22} color={colors.accent} />
          <ThemedText variant="bodyMedium" color={colors.accent}>
            Back
          </ThemedText>
        </Pressable>
        {exercise.isCustom ? (
          <Pressable onPress={() => setConfirmDelete(true)} style={{ padding: 6 }}>
            <Ionicons name="trash-outline" size={20} color={colors.danger} />
          </Pressable>
        ) : (
          <View style={{ width: 32 }} />
        )}
      </View>

      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <ThemedText variant="title1">{exercise.name}</ThemedText>
          {exercise.isCustom ? <Badge label="Custom" tone="accent" /> : null}
        </View>
        <ThemedText variant="subheadline" color={colors.textSecondary}>
          {exercise.primaryMuscleGroup} · {exercise.equipment} · {exercise.category}
        </ThemedText>
      </View>

      {/* Segmented Tabs */}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: colors.surface,
          borderRadius: radius.md,
          padding: 4,
          gap: 4,
        }}
      >
        {(
          [
            { key: 'analytics', label: 'Analytics' },
            { key: 'history', label: 'History' },
            { key: 'overview', label: 'Overview' },
          ] as const
        ).map((t) => {
          const active = tab === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => setTab(t.key)}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: radius.sm,
                alignItems: 'center',
                backgroundColor: active ? colors.surfaceElevated : 'transparent',
              }}
            >
              <ThemedText
                variant="subheadline"
                color={active ? colors.textPrimary : colors.textSecondary}
              >
                {t.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>

      {tab === 'analytics' && analytics ? (
        <View style={{ gap: spacing.lg }}>
          {/* Time Range Filters */}
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {RANGES.map((r) => {
              const selected = range === r.key;
              return (
                <Pressable
                  key={r.key}
                  onPress={() => setRange(r.key)}
                  style={{
                    flex: 1,
                    paddingVertical: 7,
                    borderRadius: radius.sm,
                    alignItems: 'center',
                    backgroundColor: selected ? colors.accent : colors.surface,
                  }}
                >
                  <ThemedText
                    variant="caption"
                    color={selected ? colors.onAccent : colors.textSecondary}
                  >
                    {r.label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>

          {/* Strength Progression Chart */}
          <Card style={{ gap: spacing.md }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <ThemedText variant="headline">Strength Progression</ThemedText>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {(
                  [
                    { key: 'maxWeight', label: 'Weight' },
                    { key: 'estimated1RM', label: '1RM*' },
                    { key: 'totalVolume', label: 'Vol' },
                  ] as const
                ).map((m) => (
                  <Pressable
                    key={m.key}
                    onPress={() => setMetric(m.key)}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: radius.sm,
                      backgroundColor: metric === m.key ? colors.accentSoft : colors.background,
                    }}
                  >
                    <ThemedText
                      variant="micro"
                      color={metric === m.key ? colors.accent : colors.textSecondary}
                    >
                      {m.label}
                    </ThemedText>
                  </Pressable>
                ))}
              </View>
            </View>

            <ProgressionChart data={chartData} unitLabel={unit} />

            {metric === 'estimated1RM' ? (
              <ThemedText variant="micro" color={colors.textSecondary}>
                *Estimated 1RM (Epley formula) calculated for sets up to 12 reps.
              </ThemedText>
            ) : null}
          </Card>

          {/* KPI Summary Grid */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            <Card style={{ width: '48.5%', gap: 2 }}>
              <ThemedText variant="caption" color={colors.textSecondary}>
                Highest Weight
              </ThemedText>
              <ThemedText variant="title2">
                {formatWeight(analytics.highestWeight, unit)}
              </ThemedText>
            </Card>
            <Card style={{ width: '48.5%', gap: 2 }}>
              <ThemedText variant="caption" color={colors.textSecondary}>
                Maximum Reps
              </ThemedText>
              <ThemedText variant="title2">{analytics.maxReps}</ThemedText>
            </Card>
            <Card style={{ width: '48.5%', gap: 2 }}>
              <ThemedText variant="caption" color={colors.textSecondary}>
                Best Set Volume
              </ThemedText>
              <ThemedText variant="title2">
                {formatVolume(analytics.bestSetVolume, unit)}
              </ThemedText>
            </Card>
            <Card style={{ width: '48.5%', gap: 2 }}>
              <ThemedText variant="caption" color={colors.textSecondary}>
                Est. 1RM
              </ThemedText>
              <ThemedText variant="title2">
                {analytics.estimated1RM !== null
                  ? formatWeight(analytics.estimated1RM, unit)
                  : '—'}
              </ThemedText>
            </Card>
            <Card style={{ width: '48.5%', gap: 2 }}>
              <ThemedText variant="caption" color={colors.textSecondary}>
                Completed Sets
              </ThemedText>
              <ThemedText variant="title2">{analytics.totalCompletedSets}</ThemedText>
            </Card>
            <Card style={{ width: '48.5%', gap: 2 }}>
              <ThemedText variant="caption" color={colors.textSecondary}>
                Sessions · Total Vol
              </ThemedText>
              <ThemedText variant="headline">
                {analytics.totalSessions} · {formatVolume(analytics.totalTrainingVolume, unit)}
              </ThemedText>
            </Card>
          </View>

          {/* All-Time Personal Records */}
          <Card style={{ gap: spacing.sm }}>
            <ThemedText variant="headline">All-Time Personal Records</ThemedText>
            {records.length === 0 ? (
              <ThemedText variant="subheadline" color={colors.textSecondary}>
                No records logged yet for this exercise.
              </ThemedText>
            ) : (
              records.map((r) => (
                <View
                  key={r.id}
                  style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <View>
                    <ThemedText variant="bodyMedium">
                      {r.recordType.replace('_', ' ').toUpperCase()}
                    </ThemedText>
                    <ThemedText variant="caption" color={colors.textSecondary}>
                      {formatWeight(r.weight, unit)} × {r.reps} reps · {r.achievedAt.slice(0, 10)}
                    </ThemedText>
                  </View>
                  <Badge
                    label={
                      r.recordType === 'max_reps'
                        ? `${r.value} reps`
                        : r.recordType === 'best_volume'
                          ? formatVolume(r.value, unit)
                          : formatWeight(r.value, unit)
                    }
                    tone="success"
                  />
                </View>
              ))
            )}
          </Card>
        </View>
      ) : null}

      {tab === 'history' ? (
        <View style={{ gap: spacing.md }}>
          {history.length === 0 ? (
            <EmptyState
              title="No Exercise History"
              description="Complete a workout containing this exercise to view past sets."
            />
          ) : (
            history.map((h) => (
              <Card
                key={h.sessionId}
                onPress={() =>
                  router.push({ pathname: '/workout/[id]', params: { id: h.sessionId } })
                }
                style={{ gap: 6 }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <ThemedText variant="headline">{h.workoutName}</ThemedText>
                  <ThemedText variant="caption" color={colors.textSecondary}>
                    {formatReadableDate(h.workoutDate)}
                  </ThemedText>
                </View>
                {h.notes ? (
                  <ThemedText variant="caption" color={colors.textSecondary}>
                    Note: {h.notes}
                  </ThemedText>
                ) : null}
                {h.sets.map((s) => (
                  <ThemedText key={s.id} variant="subheadline">
                    Set {s.setNumber}: {formatWeight(s.weight, unit)} × {s.actualReps} reps
                    {s.setType !== 'normal' ? ` (${s.setType})` : ''}
                  </ThemedText>
                ))}
              </Card>
            ))
          )}
        </View>
      ) : null}

      {tab === 'overview' ? (
        <Card style={{ gap: spacing.md }}>
          <View style={{ gap: 4 }}>
            <ThemedText variant="caption" color={colors.textSecondary}>
              Target Muscles
            </ThemedText>
            <ThemedText variant="bodyMedium">
              Primary: {exercise.primaryMuscleGroup}
            </ThemedText>
            {exercise.secondaryMuscleGroups.length > 0 ? (
              <ThemedText variant="subheadline" color={colors.textSecondary}>
                Secondary: {exercise.secondaryMuscleGroups.join(', ')}
              </ThemedText>
            ) : null}
          </View>
          <View style={{ gap: 4 }}>
            <ThemedText variant="caption" color={colors.textSecondary}>
              Instructions
            </ThemedText>
            <ThemedText variant="body">
              {exercise.instructions || 'No instructions added for this exercise.'}
            </ThemedText>
          </View>
        </Card>
      ) : null}

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete Custom Exercise?"
        message="This hides the custom exercise from future workouts while preserving historical logs."
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (user) {
            await exerciseRepository.deleteCustom(exercise.id, user.id);
          }
          setConfirmDelete(false);
          router.back();
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </ScreenContainer>
  );
}
