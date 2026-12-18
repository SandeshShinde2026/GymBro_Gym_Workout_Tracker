import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, Card, ConfirmDialog, ScreenContainer, ThemedText } from '@/components/ui';
import { WorkoutEditor } from '@/components/WorkoutEditor';
import { goalRepository } from '@/database/repositories/goalRepository';
import { templateRepository } from '@/database/repositories/templateRepository';
import { workoutRepository } from '@/database/repositories/workoutRepository';
import { syncService } from '@/services/syncService';
import { calculateExerciseVolume, calculateSessionVolume, countCompletedSets } from '@/services/volumeService';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { WorkoutSessionWithDetails } from '@/types/models';
import { formatDurationCompact, formatReadableDate } from '@/utils/dates';
import { formatVolume, formatWeight } from '@/utils/units';

export default function WorkoutDetailScreen() {
  const { colors, spacing } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);
  const [session, setSession] = useState<WorkoutSessionWithDetails | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    const data = await workoutRepository.getSessionWithDetails(id);
    setSession(data);
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!user || !session) {
    return (
      <ScreenContainer scroll contentContainerStyle={{ paddingTop: spacing.xl }}>
        <ThemedText variant="body" color={colors.textSecondary}>
          Loading workout...
        </ThemedText>
      </ScreenContainer>
    );
  }

  if (isEditing) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
        <WorkoutEditor
          sessionId={session.id}
          userId={user.id}
          unit={user.preferredUnit}
          mode="edit"
          onFinished={async () => {
            await goalRepository.refreshGoalsProgress(user.id, user.timezone);
            void syncService.syncNow(user.id);
            setIsEditing(false);
            await load();
          }}
          onAbandonOrBack={() => setIsEditing(false)}
        />
      </SafeAreaView>
    );
  }

  const unit = user.preferredUnit;
  const durationSeconds = session.completedAt
    ? Math.max(
        0,
        (new Date(session.completedAt).getTime() - new Date(session.startedAt).getTime()) / 1000 -
          session.accumulatedPauseSeconds
      )
    : 0;

  const handleDelete = async () => {
    await workoutRepository.deleteSession(session.id);
    await goalRepository.refreshGoalsProgress(user.id, user.timezone);
    void syncService.syncNow(user.id);
    setConfirmDelete(false);
    router.back();
  };

  const handleSaveAsTemplate = async () => {
    await templateRepository.createTemplate({
      userId: user.id,
      name: session.workoutName,
      description: `From ${session.workoutDate}`,
      exercises: session.exercises.map((ex) => ({
        exerciseId: ex.exerciseId,
        targetSets: Math.max(1, ex.sets.length),
        targetReps: ex.sets[0]?.targetReps ?? ex.sets[0]?.actualReps ?? 10,
      })),
    });
    Alert.alert('Template Saved', `"${session.workoutName}" added to Workout Templates.`);
  };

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

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Pressable onPress={() => setIsEditing(true)} style={{ padding: 8 }}>
            <Ionicons name="create-outline" size={22} color={colors.accent} />
          </Pressable>
          <Pressable onPress={() => setConfirmDelete(true)} style={{ padding: 8 }}>
            <Ionicons name="trash-outline" size={22} color={colors.danger} />
          </Pressable>
        </View>
      </View>

      <View style={{ gap: 4 }}>
        <ThemedText variant="largeTitle">{session.workoutName}</ThemedText>
        <ThemedText variant="subheadline" color={colors.textSecondary}>
          {formatReadableDate(session.workoutDate)}
        </ThemedText>
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Card style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          <ThemedText variant="caption" color={colors.textSecondary}>
            Duration
          </ThemedText>
          <ThemedText variant="headline">{formatDurationCompact(durationSeconds)}</ThemedText>
        </Card>
        <Card style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          <ThemedText variant="caption" color={colors.textSecondary}>
            Volume
          </ThemedText>
          <ThemedText variant="headline">
            {formatVolume(calculateSessionVolume(session), unit)}
          </ThemedText>
        </Card>
        <Card style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          <ThemedText variant="caption" color={colors.textSecondary}>
            Sets
          </ThemedText>
          <ThemedText variant="headline">{countCompletedSets(session)}</ThemedText>
        </Card>
      </View>

      {session.notes ? (
        <Card style={{ gap: 4 }}>
          <ThemedText variant="caption" color={colors.textSecondary}>
            Session Notes
          </ThemedText>
          <ThemedText variant="body">{session.notes}</ThemedText>
        </Card>
      ) : null}

      {session.exercises.map((ex) => (
        <Card key={ex.id} style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <ThemedText variant="headline">{ex.exercise.name}</ThemedText>
            <ThemedText variant="caption" color={colors.textSecondary}>
              {formatVolume(calculateExerciseVolume(ex.sets, session.status), unit)}
            </ThemedText>
          </View>
          {ex.notes ? (
            <ThemedText variant="caption" color={colors.textSecondary}>
              Note: {ex.notes}
            </ThemedText>
          ) : null}
          {ex.sets.map((s) => (
            <View
              key={s.id}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingVertical: 4,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <ThemedText variant="subheadline" color={colors.textSecondary}>
                  Set {s.setNumber}
                </ThemedText>
                {s.setType !== 'normal' ? <Badge label={s.setType} tone="accent" /> : null}
              </View>
              <ThemedText variant="bodyMedium">
                {formatWeight(s.weight, unit)} × {s.actualReps} reps
              </ThemedText>
            </View>
          ))}
        </Card>
      ))}

      <Button title="Edit Workout" onPress={() => setIsEditing(true)} />
      <Button
        title="Save as Workout Template"
        variant="secondary"
        onPress={() => void handleSaveAsTemplate()}
      />

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete Workout?"
        message="This will remove the session and automatically recalculate your Personal Records."
        confirmLabel="Delete"
        destructive
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmDelete(false)}
      />
    </ScreenContainer>
  );
}
