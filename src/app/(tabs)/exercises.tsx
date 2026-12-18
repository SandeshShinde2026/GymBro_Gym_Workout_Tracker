import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, EmptyState, ScreenContainer, ThemedText } from '@/components/ui';
import { exerciseRepository } from '@/database/repositories/exerciseRepository';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { Exercise } from '@/types/models';

const CATEGORIES = ['All', 'Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Full Body'];
const EQUIPMENTS = [
  'All',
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

export default function ExercisesTabScreen() {
  const { colors, radius, spacing } = useTheme();
  const user = useAuthStore((s) => s.user);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [equipment, setEquipment] = useState('All');
  const [customOnly, setCustomOnly] = useState(false);
  const [exercises, setExercises] = useState<Exercise[]>([]);

  const load = useCallback(async () => {
    if (!user) return;
    const rows = await exerciseRepository.list({
      userId: user.id,
      search,
      category: category === 'All' ? null : category,
      equipment: equipment === 'All' ? null : equipment,
      customOnly,
    });
    setExercises(rows);
  }, [user, search, category, equipment, customOnly]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  return (
    <ScreenContainer>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <ThemedText variant="largeTitle">Exercises</ThemedText>
          <Button
            title="+ Custom"
            size="sm"
            onPress={() => router.push('/exercises/create')}
          />
        </View>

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
            placeholder="Search exercises, muscle, or equipment..."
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
          keyExtractor={(i) => i}
          contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
          ListFooterComponent={
            <Pressable
              onPress={() => setCustomOnly((v) => !v)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 7,
                borderRadius: radius.pill,
                backgroundColor: customOnly ? colors.accentSoft : colors.surface,
                borderWidth: 1,
                borderColor: customOnly ? colors.accent : 'transparent',
              }}
            >
              <ThemedText
                variant="caption"
                color={customOnly ? colors.accent : colors.textSecondary}
              >
                Custom Only
              </ThemedText>
            </Pressable>
          }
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
          data={EQUIPMENTS}
          keyExtractor={(i) => i}
          contentContainerStyle={{ gap: 6, paddingBottom: 4 }}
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
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.sm,
          paddingBottom: spacing.xxxl,
        }}
        ItemSeparatorComponent={() => (
          <View style={{ height: 1, backgroundColor: colors.divider }} />
        )}
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              router.push({ pathname: '/exercises/[id]', params: { id: item.id } })
            }
            style={({ pressed }) => ({
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <ThemedText variant="bodyMedium">{item.name}</ThemedText>
                {item.isCustom ? <Badge label="Custom" tone="accent" /> : null}
              </View>
              <ThemedText variant="caption" color={colors.textSecondary}>
                {item.primaryMuscleGroup} · {item.equipment}
              </ThemedText>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={{ paddingTop: spacing.xl }}>
            <EmptyState
              title="No Exercises Found"
              description="Try another filter or create a custom exercise."
              actionLabel="Create Custom Exercise"
              onAction={() => router.push('/exercises/create')}
            />
          </View>
        }
      />
    </ScreenContainer>
  );
}
