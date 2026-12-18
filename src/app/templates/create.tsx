import React, { useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Input, ScreenContainer, ThemedText } from '@/components/ui';
import { ExercisePickerModal } from '@/components/ExercisePickerModal';
import { templateRepository } from '@/database/repositories/templateRepository';
import { syncService } from '@/services/syncService';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { Exercise } from '@/types/models';

interface DraftTemplateExercise {
  exercise: Exercise;
  targetSets: string;
  targetReps: string;
}

export default function CreateTemplateScreen() {
  const { colors, radius, spacing } = useTheme();
  const user = useAuthStore((s) => s.user);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [items, setItems] = useState<DraftTemplateExercise[]>([]);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!user) return;
    if (!name.trim()) {
      Alert.alert('Missing Name', 'Give your workout template a name.');
      return;
    }
    if (items.length === 0) {
      Alert.alert('Add Exercises', 'Add at least one exercise to this template.');
      return;
    }
    setSaving(true);
    try {
      await templateRepository.createTemplate({
        userId: user.id,
        name: name.trim(),
        description: description.trim(),
        exercises: items.map((i) => ({
          exerciseId: i.exercise.id,
          targetSets: Math.max(1, parseInt(i.targetSets, 10) || 3),
          targetReps: i.targetReps.trim() ? Math.max(1, parseInt(i.targetReps, 10) || 10) : null,
        })),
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
        <Pressable onPress={() => router.back()} style={{ padding: 6 }}>
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </Pressable>
        <ThemedText variant="headline">New Template</ThemedText>
        <View style={{ width: 32 }} />
      </View>

      <Card style={{ gap: spacing.md }}>
        <Input
          label="Template Name"
          placeholder="e.g., Upper Body Strength"
          value={name}
          onChangeText={setName}
        />
        <Input
          label="Description (optional)"
          placeholder="Compound lifts + accessories"
          value={description}
          onChangeText={setDescription}
        />
      </Card>

      {items.map((item, idx) => (
        <Card key={`${item.exercise.id}-${idx}`} style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <ThemedText variant="headline">{item.exercise.name}</ThemedText>
            <Pressable
              onPress={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
            >
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1, gap: 4 }}>
              <ThemedText variant="caption" color={colors.textSecondary}>
                Target Sets
              </ThemedText>
              <TextInput
                value={item.targetSets}
                onChangeText={(val) =>
                  setItems((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, targetSets: val } : x))
                  )
                }
                keyboardType="number-pad"
                style={{
                  height: 40,
                  borderRadius: radius.sm,
                  backgroundColor: colors.background,
                  borderWidth: 1,
                  borderColor: colors.border,
                  textAlign: 'center',
                  color: colors.textPrimary,
                }}
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <ThemedText variant="caption" color={colors.textSecondary}>
                Target Reps
              </ThemedText>
              <TextInput
                value={item.targetReps}
                onChangeText={(val) =>
                  setItems((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, targetReps: val } : x))
                  )
                }
                keyboardType="number-pad"
                style={{
                  height: 40,
                  borderRadius: radius.sm,
                  backgroundColor: colors.background,
                  borderWidth: 1,
                  borderColor: colors.border,
                  textAlign: 'center',
                  color: colors.textPrimary,
                }}
              />
            </View>
          </View>
        </Card>
      ))}

      <Button
        title="+ Add Exercise"
        variant="secondary"
        onPress={() => setPickerVisible(true)}
      />

      <Button title="Save Template" size="lg" loading={saving} onPress={handleSave} />

      <ExercisePickerModal
        visible={pickerVisible}
        userId={user.id}
        existingExerciseIds={items.map((i) => i.exercise.id)}
        onSelect={(selected) =>
          setItems((prev) => [
            ...prev,
            ...selected.map((exercise) => ({ exercise, targetSets: '3', targetReps: '10' })),
          ])
        }
        onClose={() => setPickerVisible(false)}
      />
    </ScreenContainer>
  );
}
