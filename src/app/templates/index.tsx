import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, Card, ConfirmDialog, EmptyState, ScreenContainer, ThemedText } from '@/components/ui';
import { templateRepository } from '@/database/repositories/templateRepository';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { WorkoutTemplateWithExercises } from '@/types/models';

export default function TemplatesScreen() {
  const { colors, spacing } = useTheme();
  const user = useAuthStore((s) => s.user);
  const [templates, setTemplates] = useState<WorkoutTemplateWithExercises[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<WorkoutTemplateWithExercises | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    await templateRepository.ensureStarterTemplates(user.id);
    const list = await templateRepository.listWithExercises(user.id);
    setTemplates(list);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  return (
    <ScreenContainer>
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
        <Pressable
          onPress={() => router.back()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 40 }}
        >
          <Ionicons name="chevron-back" size={22} color={colors.accent} />
          <ThemedText variant="bodyMedium" color={colors.accent}>
            Back
          </ThemedText>
        </Pressable>
        <ThemedText variant="headline">Workout Templates</ThemedText>
        <Button
          title="+ New"
          size="sm"
          onPress={() => router.push('/templates/create')}
        />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          gap: spacing.md,
          paddingBottom: spacing.xxxl,
        }}
      >
        {templates.length === 0 ? (
          <EmptyState
            title="No Templates Yet"
            description="Create reusable routines like Push Day, Pull Day, or Upper Body."
            actionLabel="Create Template"
            onAction={() => router.push('/templates/create')}
          />
        ) : (
          templates.map((t) => (
            <Card key={t.id} style={{ gap: spacing.sm }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText variant="headline">{t.name}</ThemedText>
                  {t.description ? (
                    <ThemedText variant="caption" color={colors.textSecondary}>
                      {t.description}
                    </ThemedText>
                  ) : null}
                </View>
                <Pressable onPress={() => setDeleteTarget(t)} style={{ padding: 6 }}>
                  <Ionicons name="trash-outline" size={18} color={colors.textTertiary} />
                </Pressable>
              </View>

              <View style={{ gap: 4 }}>
                {t.exercises.map((ex) => (
                  <View
                    key={ex.id}
                    style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <ThemedText variant="subheadline">{ex.exercise.name}</ThemedText>
                    <Badge
                      label={`${ex.targetSets} × ${ex.targetReps ?? '—'}`}
                      tone="neutral"
                    />
                  </View>
                ))}
              </View>

              <Button
                title="Start Workout from Template"
                size="sm"
                onPress={() =>
                  router.replace({
                    pathname: '/workout/active',
                    params: { templateId: t.id, name: t.name },
                  })
                }
              />
            </Card>
          ))
        )}
      </ScrollView>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete Template?"
        message={`Remove "${deleteTarget?.name ?? ''}" from your saved templates?`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (user && deleteTarget) {
            await templateRepository.deleteTemplate(deleteTarget.id, user.id);
          }
          setDeleteTarget(null);
          await load();
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </ScreenContainer>
  );
}
