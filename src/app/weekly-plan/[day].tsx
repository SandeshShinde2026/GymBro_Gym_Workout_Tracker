import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Switch, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Input, ScreenContainer, ThemedText } from '@/components/ui';
import { ExercisePickerModal } from '@/components/ExercisePickerModal';
import { weeklyPlanRepository } from '@/database/repositories/weeklyPlanRepository';
import { syncService } from '@/services/syncService';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { Exercise } from '@/types/models';
import { WEEKDAY_NAMES } from '@/utils/dates';

export default function EditWeeklyPlanDayScreen() {
  const { colors, spacing } = useTheme();
  const { day } = useLocalSearchParams<{ day: string }>();
  const dayOfWeek = Math.min(6, Math.max(0, Number(day ?? 0)));
  const user = useAuthStore((s) => s.user);

  const [dayName, setDayName] = useState('');
  const [isRestDay, setIsRestDay] = useState(false);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void weeklyPlanRepository.getDayWithExercises(user.id, dayOfWeek).then((data) => {
      if (!active) return;
      setDayName(data.dayName);
      setIsRestDay(data.isRestDay);
      setExercises(data.exercises.map((e) => e.exercise));
    });
    return () => {
      active = false;
    };
  }, [user, dayOfWeek]);

  const moveExercise = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= exercises.length) return;
    setExercises((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const handleSave = async () => {
    if (!user) return;
    if (!isRestDay && exercises.length > 0 && !dayName.trim()) {
      Alert.alert('Name Required', `Give ${WEEKDAY_NAMES[dayOfWeek]} a split name (e.g., Chest & Biceps).`);
      return;
    }
    setSaving(true);
    try {
      await weeklyPlanRepository.saveDayConfig({
        userId: user.id,
        dayOfWeek,
        dayName: isRestDay ? dayName.trim() || 'Rest Day' : dayName.trim(),
        isRestDay,
        exerciseIds: exercises.map((e) => e.id),
      });
      void syncService.syncNow(user.id);
      router.back();
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <ScreenContainer scroll contentContainerStyle={{ gap: spacing.lg, paddingTop: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable
          onPress={() => router.back()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 40 }}
        >
          <Ionicons name="chevron-back" size={22} color={colors.accent} />
          <ThemedText variant="bodyMedium" color={colors.accent}>
            Back
          </ThemedText>
        </Pressable>
        <ThemedText variant="headline">{WEEKDAY_NAMES[dayOfWeek]}</ThemedText>
        <Button title="Save" size="sm" loading={saving} onPress={() => void handleSave()} />
      </View>

      <Card style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <ThemedText variant="headline">Rest Day</ThemedText>
            <ThemedText variant="caption" color={colors.textSecondary}>
              Mark {WEEKDAY_NAMES[dayOfWeek]} as a scheduled recovery day.
            </ThemedText>
          </View>
          <Switch
            value={isRestDay}
            onValueChange={setIsRestDay}
            trackColor={{ true: colors.accent }}
          />
        </View>
      </Card>

      {!isRestDay ? (
        <>
          <Input
            label="Workout Name"
            placeholder="e.g., Chest & Biceps, Push, Upper Body"
            value={dayName}
            onChangeText={setDayName}
          />

          <View style={{ gap: spacing.sm }}>
            <ThemedText variant="headline">Exercises ({exercises.length})</ThemedText>
            {exercises.length === 0 ? (
              <ThemedText
                variant="subheadline"
                color={colors.textSecondary}
                style={{ paddingVertical: spacing.xs }}
              >
                No exercises added for {WEEKDAY_NAMES[dayOfWeek]} yet.
              </ThemedText>
            ) : (
              exercises.map((ex, idx) => (
                <Card
                  key={`${ex.id}-${idx}`}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: spacing.sm,
                  }}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <ThemedText variant="bodyMedium">{ex.name}</ThemedText>
                    <ThemedText variant="caption" color={colors.textSecondary}>
                      {ex.primaryMuscleGroup} · {ex.equipment}
                    </ThemedText>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {idx > 0 ? (
                      <Pressable onPress={() => moveExercise(idx, -1)} style={{ padding: 6 }}>
                        <Ionicons name="arrow-up" size={16} color={colors.textSecondary} />
                      </Pressable>
                    ) : null}
                    {idx < exercises.length - 1 ? (
                      <Pressable onPress={() => moveExercise(idx, 1)} style={{ padding: 6 }}>
                        <Ionicons name="arrow-down" size={16} color={colors.textSecondary} />
                      </Pressable>
                    ) : null}
                    <Pressable
                      onPress={() =>
                        setExercises((prev) => prev.filter((_, i) => i !== idx))
                      }
                      style={{ padding: 6 }}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    </Pressable>
                  </View>
                </Card>
              ))
            )}
          </View>

          <Button
            title="+ Add Exercise"
            variant="primary"
            size="lg"
            onPress={() => setPickerVisible(true)}
          />
        </>
      ) : (
        <Card style={{ gap: 6 }}>
          <ThemedText variant="headline">Recovery Day</ThemedText>
          <ThemedText variant="subheadline" color={colors.textSecondary}>
            When logging on {WEEKDAY_NAMES[dayOfWeek]}, you’ll still be able to log a different day’s routine or a freestyle workout anytime.
          </ThemedText>
        </Card>
      )}

      <ExercisePickerModal
        visible={pickerVisible}
        userId={user.id}
        existingExerciseIds={exercises.map((e) => e.id)}
        onSelect={(selected) => setExercises((prev) => [...prev, ...selected])}
        onClose={() => setPickerVisible(false)}
      />
    </ScreenContainer>
  );
}
