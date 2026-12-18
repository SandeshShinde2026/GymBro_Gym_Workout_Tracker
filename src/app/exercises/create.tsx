import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Input, ScreenContainer, ThemedText } from '@/components/ui';
import { exerciseRepository } from '@/database/repositories/exerciseRepository';
import { syncService } from '@/services/syncService';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';

const CATEGORIES = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Full Body'];
const EQUIPMENTS = [
  'Barbell',
  'Dumbbell',
  'Cable',
  'Machine',
  'Smith Machine',
  'Bodyweight',
  'Kettlebell',
  'EZ-Bar',
  'Trap Bar',
  'Resistance Band',
  'Other',
];

const schema = z.object({
  name: z.string().min(2, 'Enter exercise name'),
  primaryMuscleGroup: z.string().min(2, 'Enter primary muscle group'),
  instructions: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export default function CreateExerciseScreen() {
  const { colors, radius, spacing } = useTheme();
  const user = useAuthStore((s) => s.user);
  const [category, setCategory] = useState('Chest');
  const [equipment, setEquipment] = useState('Dumbbell');
  const [saving, setSaving] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', primaryMuscleGroup: 'Chest', instructions: '' },
  });

  const onSubmit = async (values: FormValues) => {
    if (!user) return;
    setSaving(true);
    try {
      await exerciseRepository.createCustom({
        userId: user.id,
        name: values.name,
        category,
        primaryMuscleGroup: values.primaryMuscleGroup,
        secondaryMuscleGroups: [],
        equipment,
        instructions: values.instructions ?? '',
      });
      void syncService.syncNow(user.id);
      router.back();
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Unable to save exercise');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer scroll contentContainerStyle={{ gap: spacing.lg, paddingTop: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable onPress={() => router.back()} style={{ padding: 6 }}>
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </Pressable>
        <ThemedText variant="headline">New Custom Exercise</ThemedText>
        <View style={{ width: 32 }} />
      </View>

      <Card style={{ gap: spacing.md }}>
        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Exercise Name"
              placeholder="e.g., Bulgarian Split Squat"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              error={errors.name?.message}
            />
          )}
        />

        <View style={{ gap: 8 }}>
          <ThemedText variant="subheadline" color={colors.textSecondary}>
            Category
          </ThemedText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {CATEGORIES.map((c) => {
              const selected = category === c;
              return (
                <Pressable
                  key={c}
                  onPress={() => setCategory(c)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: radius.pill,
                    backgroundColor: selected ? colors.accent : colors.background,
                    borderWidth: 1,
                    borderColor: selected ? colors.accent : colors.border,
                  }}
                >
                  <ThemedText
                    variant="caption"
                    color={selected ? colors.onAccent : colors.textSecondary}
                  >
                    {c}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Controller
          control={control}
          name="primaryMuscleGroup"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Primary Muscle Group"
              placeholder="Quads"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              error={errors.primaryMuscleGroup?.message}
            />
          )}
        />

        <View style={{ gap: 8 }}>
          <ThemedText variant="subheadline" color={colors.textSecondary}>
            Equipment
          </ThemedText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {EQUIPMENTS.map((eq) => {
              const selected = equipment === eq;
              return (
                <Pressable
                  key={eq}
                  onPress={() => setEquipment(eq)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: radius.pill,
                    backgroundColor: selected ? colors.accentSoft : colors.background,
                    borderWidth: 1,
                    borderColor: selected ? colors.accent : colors.border,
                  }}
                >
                  <ThemedText
                    variant="caption"
                    color={selected ? colors.accent : colors.textSecondary}
                  >
                    {eq}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Controller
          control={control}
          name="instructions"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Instructions (optional)"
              multiline
              placeholder="Form cues and setup..."
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              style={{ minHeight: 84, textAlignVertical: 'top' }}
            />
          )}
        />
      </Card>

      <Button
        title="Save Exercise"
        size="lg"
        loading={saving}
        onPress={handleSubmit(onSubmit)}
      />
    </ScreenContainer>
  );
}
