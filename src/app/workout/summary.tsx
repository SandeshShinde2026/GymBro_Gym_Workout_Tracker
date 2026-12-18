import React, { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, Card, ScreenContainer, ThemedText } from '@/components/ui';
import { templateRepository } from '@/database/repositories/templateRepository';
import { workoutRepository } from '@/database/repositories/workoutRepository';
import { calculateSessionVolume, countCompletedSets } from '@/services/volumeService';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { WorkoutSessionWithDetails } from '@/types/models';
import { formatDurationCompact, formatReadableDate } from '@/utils/dates';
import { formatVolume, formatWeight } from '@/utils/units';

export default function WorkoutSummaryScreen() {
  const { colors, spacing } = useTheme();
  const params = useLocalSearchParams<{
    sessionId: string;
    prCount?: string;
    goalsAchieved?: string;
  }>();
  const user = useAuthStore((s) => s.user);
  const [session, setSession] = useState<WorkoutSessionWithDetails | null>(null);
  const [savingTemplate, setSavingTemplate] = useState(false);

  useEffect(() => {
    if (!params.sessionId) return;
    void workoutRepository.getSessionWithDetails(params.sessionId).then(setSession);
  }, [params.sessionId]);

  const unit = user?.preferredUnit ?? 'kg';
  const prCount = Number(params.prCount ?? 0);
  const goalsAchieved = params.goalsAchieved
    ? params.goalsAchieved.split(' | ').filter(Boolean)
    : [];

  const durationSeconds = session
    ? Math.max(
        0,
        ((session.completedAt ? new Date(session.completedAt).getTime() : Date.now()) -
          new Date(session.startedAt).getTime()) /
          1000 -
          session.accumulatedPauseSeconds
      )
    : 0;

  const handleSaveAsTemplate = async () => {
    if (!user || !session) return;
    setSavingTemplate(true);
    try {
      await templateRepository.createTemplate({
        userId: user.id,
        name: session.workoutName,
        description: `Saved from ${session.workoutDate}`,
        exercises: session.exercises.map((ex) => ({
          exerciseId: ex.exerciseId,
          targetSets: Math.max(1, ex.sets.filter((s) => !s.deletedAt).length),
          targetReps: ex.sets.find((s) => s.targetReps || s.actualReps)?.targetReps ?? 10,
        })),
      });
      Alert.alert('Template Saved', `"${session.workoutName}" is now in your Workout Templates.`);
    } finally {
      setSavingTemplate(false);
    }
  };

  return (
    <ScreenContainer scroll ambientVariant="workout" contentContainerStyle={{ gap: spacing.lg, paddingTop: spacing.xl }}>
      <View style={{ alignItems: 'center', gap: spacing.sm }}>
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: colors.successSoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="checkmark-done" size={32} color={colors.success} />
        </View>
        <ThemedText variant="title1">Workout Complete</ThemedText>
        {session ? (
          <ThemedText variant="subheadline" color={colors.textSecondary}>
            {session.workoutName} · {formatReadableDate(session.workoutDate)}
          </ThemedText>
        ) : null}
      </View>

      {prCount > 0 ? (
        <Card
          style={{
            backgroundColor: colors.successSoft,
            borderColor: colors.success,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <Ionicons name="trophy" size={26} color={colors.success} />
          <View style={{ flex: 1 }}>
            <ThemedText variant="headline" color={colors.success}>
              {prCount} New Personal {prCount === 1 ? 'Record' : 'Records'}!
            </ThemedText>
            <ThemedText variant="caption" color={colors.textSecondary}>
              Saved to your exercise records and progress feed.
            </ThemedText>
          </View>
        </Card>
      ) : null}

      {goalsAchieved.length > 0 ? (
        <Card
          style={{
            backgroundColor: colors.accentSoft,
            borderColor: colors.accent,
            gap: 4,
          }}
        >
          <ThemedText variant="headline" color={colors.accent}>
            Fitness Goal Reached!
          </ThemedText>
          <ThemedText variant="subheadline" color={colors.textPrimary}>
            {goalsAchieved.join(', ')}
          </ThemedText>
        </Card>
      ) : null}

      {session ? (
        <>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Card style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <ThemedText variant="caption" color={colors.textSecondary}>
                Duration
              </ThemedText>
              <ThemedText variant="title2">{formatDurationCompact(durationSeconds)}</ThemedText>
            </Card>
            <Card style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <ThemedText variant="caption" color={colors.textSecondary}>
                Volume
              </ThemedText>
              <ThemedText variant="title2">
                {formatVolume(calculateSessionVolume(session), unit)}
              </ThemedText>
            </Card>
            <Card style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <ThemedText variant="caption" color={colors.textSecondary}>
                Sets
              </ThemedText>
              <ThemedText variant="title2">{countCompletedSets(session)}</ThemedText>
            </Card>
          </View>

          <Card style={{ gap: spacing.md }}>
            <ThemedText variant="headline">Exercises</ThemedText>
            {session.exercises.map((ex) => {
              const completed = ex.sets.filter((s) => s.isCompleted);
              return (
                <View key={ex.id} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <ThemedText variant="bodyMedium">{ex.exercise.name}</ThemedText>
                    <Badge label={`${completed.length} sets`} />
                  </View>
                  {completed.map((s) => (
                    <ThemedText key={s.id} variant="caption" color={colors.textSecondary}>
                      Set {s.setNumber}: {formatWeight(s.weight, unit)} × {s.actualReps} reps
                      {s.setType !== 'normal' ? ` (${s.setType})` : ''}
                    </ThemedText>
                  ))}
                </View>
              );
            })}
          </Card>

          <Button
            title="Save as Workout Template"
            variant="secondary"
            loading={savingTemplate}
            onPress={() => void handleSaveAsTemplate()}
          />
        </>
      ) : null}

      <Button title="Done" size="lg" onPress={() => router.replace('/(tabs)')} />
    </ScreenContainer>
  );
}
