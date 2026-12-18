import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Card, Divider, ScreenContainer, ThemedText } from '@/components/ui';
import { weeklyPlanRepository } from '@/database/repositories/weeklyPlanRepository';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { WeeklyPlanDayWithExercises } from '@/types/models';
import { getLocalDateISO, getWeekdayIndexMondayZero, WEEKDAY_NAMES } from '@/utils/dates';

export default function WeeklyPlanScreen() {
  const { colors, spacing } = useTheme();
  const user = useAuthStore((s) => s.user);
  const [days, setDays] = useState<WeeklyPlanDayWithExercises[]>([]);

  const todayISO = user ? getLocalDateISO(new Date(), user.timezone) : getLocalDateISO();
  const todayDayIdx = getWeekdayIndexMondayZero(todayISO);

  const load = useCallback(async () => {
    if (!user) return;
    const list = await weeklyPlanRepository.listWeekWithExercises(user.id);
    setDays(list);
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
        <ThemedText variant="headline">Weekly Plan</ThemedText>
        <View style={{ width: 56 }} />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          gap: spacing.lg,
          paddingBottom: spacing.xxxl,
        }}
      >
        <ThemedText variant="subheadline" color={colors.textSecondary}>
          Set your custom split for each day of the week or mark a day as Rest Day.
        </ThemedText>

        <Card style={{ paddingVertical: spacing.xs, paddingHorizontal: spacing.lg }}>
          {days.map((day, idx) => {
            const isToday = day.dayOfWeek === todayDayIdx;
            const title = day.isRestDay
              ? 'Rest Day'
              : day.dayName || 'Tap to set exercises';
            return (
              <React.Fragment key={day.id}>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/weekly-plan/[day]',
                      params: { day: String(day.dayOfWeek) },
                    })
                  }
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 14,
                    gap: spacing.md,
                    opacity: pressed ? 0.65 : 1,
                  })}
                >
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <ThemedText variant="headline">{WEEKDAY_NAMES[day.dayOfWeek]}</ThemedText>
                      {isToday ? <Badge label="Today" tone="accent" /> : null}
                      {day.isRestDay ? <Badge label="Rest" tone="neutral" /> : null}
                    </View>
                    <ThemedText
                      variant="subheadline"
                      color={
                        day.isRestDay || !day.dayName ? colors.textSecondary : colors.textPrimary
                      }
                      numberOfLines={1}
                    >
                      {title}
                    </ThemedText>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {!day.isRestDay ? (
                      <ThemedText variant="caption" color={colors.textSecondary}>
                        {day.exercises.length} {day.exercises.length === 1 ? 'exercise' : 'exercises'}
                      </ThemedText>
                    ) : null}
                    <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
                  </View>
                </Pressable>
                {idx < days.length - 1 ? <Divider /> : null}
              </React.Fragment>
            );
          })}
        </Card>
      </ScrollView>
    </ScreenContainer>
  );
}
