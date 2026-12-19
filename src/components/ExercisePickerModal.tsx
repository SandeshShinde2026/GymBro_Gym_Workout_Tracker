import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AmbientGradientBackground } from '@/components/AmbientGradientBackground';
import { Badge, Button, Input, ThemedText } from '@/components/ui';
import { exerciseRepository } from '@/database/repositories/exerciseRepository';
import { syncService } from '@/services/syncService';
import { useTheme } from '@/theme/ThemeProvider';
import type { Exercise } from '@/types/models';
import { hapticLight, hapticSuccess } from '@/utils/haptics';

const CATEGORIES = ['All', 'Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Full Body'];
const CREATE_CATEGORIES = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Full Body'];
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
const FILTER_EQUIPMENTS = ['All', ...EQUIPMENTS];

export function ExercisePickerModal({
  visible,
  userId,
  existingExerciseIds = [],
  onSelect,
  onClose,
}: {
  visible: boolean;
  userId: string;
  existingExerciseIds?: string[];
  onSelect: (exercises: Exercise[]) => void;
  onClose: () => void;
}) {
  const { colors, isDark, radius, spacing } = useTheme();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [equipment, setEquipment] = useState<string>('All');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selectedExercises, setSelectedExercises] = useState<Exercise[]>([]);

  // Inline custom exercise creation state
  const [isCreating, setIsCreating] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState('Chest');
  const [customMuscle, setCustomMuscle] = useState('Chest');
  const [customEquipment, setCustomEquipment] = useState('Dumbbell');
  const [customInstructions, setCustomInstructions] = useState('');
  const [savingCustom, setSavingCustom] = useState(false);

  const selectedIds = useMemo(
    () => new Set(selectedExercises.map((e) => e.id)),
    [selectedExercises]
  );
  const existingIds = useMemo(() => new Set(existingExerciseIds), [existingExerciseIds]);

  useEffect(() => {
    if (!visible) {
      setIsCreating(false);
      setSelectedExercises([]);
      setSearch('');
      setEquipment('All');
      return;
    }
    if (isCreating) return;
    let active = true;
    void exerciseRepository
      .list({
        userId,
        search,
        category: category === 'All' ? null : category,
        equipment: equipment === 'All' ? null : equipment,
      })
      .then((list) => {
        if (active) setExercises(list);
      });
    return () => {
      active = false;
    };
  }, [visible, isCreating, userId, search, category, equipment]);

  const toggleExercise = (exercise: Exercise) => {
    void hapticLight();
    setSelectedExercises((prev) => {
      const exists = prev.some((e) => e.id === exercise.id);
      if (exists) {
        return prev.filter((e) => e.id !== exercise.id);
      }
      return [...prev, exercise];
    });
  };

  const handleConfirmAdd = () => {
    if (selectedExercises.length === 0) return;
    void hapticSuccess();
    onSelect(selectedExercises);
    onClose();
  };

  const openCreateForm = (prefillName = '') => {
    const initialCat = category !== 'All' ? category : 'Chest';
    setCustomName(prefillName);
    setCustomCategory(initialCat);
    setCustomMuscle(initialCat);
    setCustomEquipment('Dumbbell');
    setCustomInstructions('');
    setIsCreating(true);
  };

  const handleCreateCustom = async () => {
    const trimmed = customName.trim();
    if (trimmed.length < 2) {
      Alert.alert('Invalid Name', 'Enter at least 2 characters for the exercise name.');
      return;
    }
    if (customMuscle.trim().length < 2) {
      Alert.alert('Invalid Muscle Group', 'Enter the primary muscle group.');
      return;
    }
    setSavingCustom(true);
    try {
      const created = await exerciseRepository.createCustom({
        userId,
        name: trimmed,
        category: customCategory,
        primaryMuscleGroup: customMuscle.trim(),
        secondaryMuscleGroups: [],
        equipment: customEquipment,
        instructions: customInstructions.trim(),
      });
      void syncService.syncNow(userId);
      setSelectedExercises((prev) => [...prev, created]);
      setIsCreating(false);
      setSearch('');
      setCategory(CREATE_CATEGORIES.includes(customCategory) ? customCategory : 'All');
      setEquipment('All');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Unable to save exercise');
    } finally {
      setSavingCustom(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <AmbientGradientBackground variant="minimal" />
        <SafeAreaView style={{ flex: 1 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
            borderBottomWidth: 1,
            borderBottomColor: colors.divider,
          }}
        >
          {isCreating ? (
            <Pressable
              onPress={() => setIsCreating(false)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36 }}
            >
              <Ionicons name="chevron-back" size={20} color={colors.accent} />
              <ThemedText variant="bodyMedium" color={colors.accent}>
                Back
              </ThemedText>
            </Pressable>
          ) : (
            <ThemedText variant="title2">Add Exercise</ThemedText>
          )}

          {isCreating ? (
            <ThemedText variant="headline">New Custom Exercise</ThemedText>
          ) : null}

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {!isCreating ? (
              <Button title="+ Custom" size="sm" onPress={() => openCreateForm(search.trim())} />
            ) : null}
            <Pressable onPress={onClose} style={{ padding: 6 }}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </Pressable>
          </View>
        </View>

        {isCreating ? (
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: 40 }}
            >
              <Input
                label="Exercise Name"
                placeholder="e.g., Straight Dumbbell Press"
                value={customName}
                onChangeText={setCustomName}
                autoFocus
              />

              <View style={{ gap: 8 }}>
                <ThemedText variant="subheadline" color={colors.textSecondary}>
                  Category
                </ThemedText>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {CREATE_CATEGORIES.map((c) => {
                    const selected = customCategory === c;
                    return (
                      <Pressable
                        key={c}
                        onPress={() => {
                          setCustomCategory(c);
                          setCustomMuscle(c);
                        }}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 7,
                          borderRadius: radius.pill,
                          backgroundColor: selected ? colors.accent : colors.surface,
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

              <Input
                label="Primary Muscle Group"
                placeholder="Chest"
                value={customMuscle}
                onChangeText={setCustomMuscle}
              />

              <View style={{ gap: 8 }}>
                <ThemedText variant="subheadline" color={colors.textSecondary}>
                  Equipment
                </ThemedText>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {EQUIPMENTS.map((eq) => {
                    const selected = customEquipment === eq;
                    return (
                      <Pressable
                        key={eq}
                        onPress={() => setCustomEquipment(eq)}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 7,
                          borderRadius: radius.pill,
                          backgroundColor: selected ? colors.accentSoft : colors.surface,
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

              <Input
                label="Instructions (optional)"
                multiline
                placeholder="Form cues and setup..."
                value={customInstructions}
                onChangeText={setCustomInstructions}
                style={{ minHeight: 80, textAlignVertical: 'top' }}
              />

              <Button
                title="Create & Select Exercise"
                size="lg"
                loading={savingCustom}
                onPress={() => void handleCreateCustom()}
              />
            </ScrollView>
          </KeyboardAvoidingView>
        ) : (
          <>
            <View style={{ padding: spacing.lg, gap: spacing.md }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: colors.surface,
                  borderRadius: radius.md,
                  paddingHorizontal: spacing.md,
                  height: 44,
                  gap: 8,
                }}
              >
                <Ionicons name="search" size={18} color={colors.textSecondary} />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search exercises, muscle, or gear..."
                  placeholderTextColor={colors.textTertiary}
                  style={{ flex: 1, color: colors.textPrimary, fontSize: 15 }}
                />
                {search ? (
                  <Pressable onPress={() => setSearch('')}>
                    <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
                  </Pressable>
                ) : null}
              </View>

              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={CATEGORIES}
                keyExtractor={(item) => item}
                contentContainerStyle={{ gap: 8 }}
                renderItem={({ item }) => {
                  const selected = category === item;
                  return (
                    <Pressable
                      onPress={() => setCategory(item)}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 7,
                        borderRadius: radius.pill,
                        backgroundColor: selected ? colors.accent : colors.surface,
                      }}
                    >
                      <ThemedText
                        variant="caption"
                        color={selected ? colors.onAccent : colors.textSecondary}
                      >
                        {item}
                      </ThemedText>
                      </Pressable>
                    );
                  }}
                />

              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={FILTER_EQUIPMENTS}
                keyExtractor={(item) => item}
                contentContainerStyle={{ gap: 6 }}
                renderItem={({ item }) => {
                  const selected = equipment === item;
                  return (
                    <Pressable
                      onPress={() => setEquipment(item)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 5,
                        borderRadius: radius.pill,
                        backgroundColor: selected ? colors.accentSoft : colors.surface,
                        borderWidth: 1,
                        borderColor: selected ? colors.accent : 'transparent',
                      }}
                    >
                      <ThemedText
                        variant="caption"
                        color={selected ? colors.accent : colors.textSecondary}
                      >
                        {item === 'All' ? 'All Gear' : item}
                      </ThemedText>
                    </Pressable>
                  );
                }}
              />
            </View>

            <FlatList
              data={exercises}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{
                paddingBottom: selectedExercises.length > 0 ? 112 : 32,
              }}
              ItemSeparatorComponent={() => (
                <View
                  style={{
                    height: StyleSheet.hairlineWidth,
                    backgroundColor: colors.divider,
                    marginHorizontal: spacing.lg,
                  }}
                />
              )}
              renderItem={({ item }) => {
                const isSelected = selectedIds.has(item.id);
                const alreadyAdded = existingIds.has(item.id);
                const selectedBg = isDark
                  ? 'rgba(77, 130, 255, 0.08)'
                  : 'rgba(47, 107, 255, 0.05)';
                return (
                  <Pressable
                    onPress={() => toggleExercise(item)}
                    style={({ pressed }) => ({
                      paddingVertical: 15,
                      paddingHorizontal: spacing.lg,
                      backgroundColor: isSelected ? selectedBg : 'transparent',
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: spacing.md,
                      opacity: pressed ? 0.72 : 1,
                    })}
                  >
                    {isSelected ? (
                      <View
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: 8,
                          bottom: 8,
                          width: 3,
                          borderTopRightRadius: 3,
                          borderBottomRightRadius: 3,
                          backgroundColor: colors.accent,
                        }}
                      />
                    ) : null}

                    <View style={{ flex: 1, gap: 3 }}>
                      <ThemedText
                        variant="bodyMedium"
                        color={isSelected ? colors.textPrimary : colors.textPrimary}
                        style={{ fontWeight: isSelected ? '600' : '500' }}
                      >
                        {item.name}
                      </ThemedText>
                      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                        <ThemedText variant="caption" color={colors.textSecondary}>
                          {item.primaryMuscleGroup} · {item.equipment}
                          {item.isCustom ? ' · Custom' : ''}
                        </ThemedText>
                        {alreadyAdded ? <Badge label="Added" tone="neutral" /> : null}
                      </View>
                    </View>

                    <Pressable
                      onPress={() => toggleExercise(item)}
                      hitSlop={10}
                      accessibilityLabel={
                        isSelected ? `Deselect ${item.name}` : `Select ${item.name}`
                      }
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 13,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: isSelected ? colors.accent : 'transparent',
                        borderWidth: isSelected ? 0 : 1.5,
                        borderColor: colors.border,
                      }}
                    >
                      <Ionicons
                        name={isSelected ? 'checkmark' : 'add'}
                        size={16}
                        color={isSelected ? colors.onAccent : colors.textSecondary}
                      />
                    </Pressable>
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <View style={{ padding: spacing.xxl, alignItems: 'center', gap: spacing.sm }}>
                  <ThemedText variant="body" color={colors.textSecondary}>
                    No exercises matched your search.
                  </ThemedText>
                  <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                    <Button
                      title={search.trim() ? `+ Create "${search.trim()}"` : '+ Create Custom'}
                      size="sm"
                      onPress={() => openCreateForm(search.trim())}
                    />
                    <Button
                      title="Clear Filters"
                      variant="secondary"
                      size="sm"
                      onPress={() => {
                        setSearch('');
                        setCategory('All');
                      }}
                    />
                  </View>
                </View>
              }
            />

            {selectedExercises.length > 0 ? (
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: colors.surfaceElevated,
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: colors.divider,
                  paddingHorizontal: spacing.lg,
                  paddingTop: spacing.md,
                  paddingBottom: spacing.xl,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                }}
              >
                <Button
                  title="Clear"
                  variant="secondary"
                  size="lg"
                  onPress={() => setSelectedExercises([])}
                  style={{ paddingHorizontal: 18 }}
                />
                <Button
                  title={`Add ${selectedExercises.length} ${
                    selectedExercises.length === 1 ? 'Exercise' : 'Exercises'
                  }`}
                  size="lg"
                  style={{ flex: 1 }}
                  onPress={handleConfirmAdd}
                />
              </View>
            ) : null}
          </>
        )}
        </SafeAreaView>
      </View>
    </Modal>
  );
}
