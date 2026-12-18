import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, Card, Divider, ThemedText } from '@/components/ui';
import { weeklyPlanRepository } from '@/database/repositories/weeklyPlanRepository';
import { useTheme } from '@/theme/ThemeProvider';
import type { WeeklyPlanDayWithExercises } from '@/types/models';
import { getWeekdayIndexMondayZero, WEEKDAY_NAMES } from '@/utils/dates';

export function LogWorkoutSheet({
  visible,
  userId,
  targetDateISO,
  onClose,
  onSelectPlanDay,
  onStartEmpty,
  onOpenWeeklyPlan,
}: {
  visible: boolean;
  userId: string;
  targetDateISO: string;
  onClose: () => void;
  onSelectPlanDay: (day: WeeklyPlanDayWithExercises) => void;
  onStartEmpty: () => void;
  onOpenWeeklyPlan: () => void;
}) {
  const { colors, radius, spacing } = useTheme();
  const [days, setDays] = useState<WeeklyPlanDayWithExercises[]>([]);

  useEffect(() => {
    if (!visible || !userId) return;
    let active = true;
    void weeklyPlanRepository.listWeekWithExercises(userId).then((list) => {
      if (active) setDays(list);
    });
    return () => {
      active = false;
    };
  }, [visible, userId]);

  const targetWeekday = getWeekdayIndexMondayZero(targetDateISO);
  const todayPlan = days.find((d) => d.dayOfWeek === targetWeekday);
  const otherTrainingDays = days.filter(
    (d) => d.dayOfWeek !== targetWeekday && !d.isRestDay && d.exercises.length > 0
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.45)',
          justifyContent: 'flex-end',
        }}
      >
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <SafeAreaView
          edges={['bottom']}
          style={{
            backgroundColor: colors.surfaceElevated,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            maxHeight: '82%',
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.md,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: colors.divider,
            }}
          >
            <ThemedText variant="headline">Log {WEEKDAY_NAMES[targetWeekday]}</ThemedText>
            <Pressable onPress={onClose} style={{ padding: 4 }}>
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={{
              padding: spacing.lg,
              gap: spacing.lg,
              paddingBottom: spacing.xxl,
            }}
          >
            {/* Today's Planned Routine */}
            <View style={{ gap: spacing.sm }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <ThemedText variant="caption" color={colors.textSecondary}>
                  TODAY’S PLAN
                </ThemedText>
                <Pressable
                  onPress={() => {
                    onClose();
                    onOpenWeeklyPlan();
                  }}
                >
                  <ThemedText variant="caption" color={colors.accent}>
                    Edit Weekly Plan
                  </ThemedText>
                </Pressable>
              </View>

              {todayPlan?.isRestDay ? (
                <Card style={{ gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <ThemedText variant="headline">{WEEKDAY_NAMES[targetWeekday]}</ThemedText>
                    <Badge label="Rest Day" tone="neutral" />
                  </View>
                  <ThemedText variant="subheadline" color={colors.textSecondary}>
                    Scheduled as a rest day. You can still pick another day’s split or log a custom workout below.
                  </ThemedText>
                </Card>
              ) : todayPlan && todayPlan.exercises.length > 0 ? (
                <Card
                  onPress={() => {
                    onClose();
                    onSelectPlanDay(todayPlan);
                  }}
                  style={{
                    backgroundColor: colors.accentSoft,
                    borderColor: colors.accent,
                    gap: 6,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <ThemedText variant="headline" color={colors.accent}>
                      {todayPlan.dayName || `${WEEKDAY_NAMES[targetWeekday]} Workout`}
                    </ThemedText>
                    <Ionicons name="arrow-forward-circle" size={22} color={colors.accent} />
                  </View>
                  <ThemedText variant="caption" color={colors.textSecondary} numberOfLines={2}>
                    {todayPlan.exercises.map((e) => e.exercise.name).join(' · ')}
                  </ThemedText>
                </Card>
              ) : (
                <Card
                  onPress={() => {
                    onClose();
                    onOpenWeeklyPlan();
                  }}
                  style={{ gap: 4 }}
                >
                  <ThemedText variant="bodyMedium">
                    No routine set for {WEEKDAY_NAMES[targetWeekday]}
                  </ThemedText>
                  <ThemedText variant="caption" color={colors.accent}>
                    Tap to configure your 7-day weekly split ›
                  </ThemedText>
                </Card>
              )}
            </View>

            {/* Swap to a Different Day's Routine */}
            {otherTrainingDays.length > 0 ? (
              <View style={{ gap: spacing.sm }}>
                <ThemedText variant="caption" color={colors.textSecondary}>
                  OR USE ANOTHER DAY’S ROUTINE
                </ThemedText>
                <Card style={{ paddingVertical: spacing.xs, paddingHorizontal: spacing.md }}>
                  {otherTrainingDays.map((d, idx) => (
                    <React.Fragment key={d.id}>
                      <Pressable
                        onPress={() => {
                          onClose();
                          onSelectPlanDay(d);
                        }}
                        style={({ pressed }) => ({
                          paddingVertical: 12,
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: spacing.sm,
                          opacity: pressed ? 0.65 : 1,
                        })}
                      >
                        <View style={{ flex: 1, gap: 2 }}>
                          <ThemedText variant="bodyMedium">
                            {d.dayName || WEEKDAY_NAMES[d.dayOfWeek]}
                          </ThemedText>
                          <ThemedText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                            {WEEKDAY_NAMES[d.dayOfWeek]} · {d.exercises.length} exercises
                          </ThemedText>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
                      </Pressable>
                      {idx < otherTrainingDays.length - 1 ? <Divider /> : null}
                    </React.Fragment>
                  ))}
                </Card>
              </View>
            ) : null}

            {/* Freestyle / Custom Workout */}
            <Button
              title="Empty / Custom Workout"
              variant="secondary"
              size="lg"
              onPress={() => {
                onClose();
                onStartEmpty();
              }}
            />
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
