import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { Button, Card, ScreenContainer, ThemedText } from '@/components/ui';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useStepTracker } from '@/hooks/useStepTracker';
import {
  aggregateStepCalendarMonths,
  formatCompactSteps,
} from '@/services/gymBroStepsService';
import { useTheme } from '@/theme/ThemeProvider';
import { addDaysISO, getTodayDeviceDateISO } from '@/utils/dates';
import { hapticLight } from '@/utils/haptics';

type HistoryViewMode = 'day' | 'week' | 'month' | 'calendar';

const WEEKDAYS_MON_FIRST = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const QUICK_GOALS = [5000, 7500, 10000, 12000, 15000];

export default function StepHistoryCalendarScreen() {
  const { colors, radius, spacing } = useTheme();
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const stepTracker = useStepTracker(120);

  const [viewMode, setViewMode] = useState<HistoryViewMode>('calendar');
  const [goalModal, setGoalModal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(stepTracker.dailyStepGoal));
  const [chartWidth, setChartWidth] = useState(320);

  const todayISO = getTodayDeviceDateISO();
  const safeGoal = Math.max(1, stepTracker.dailyStepGoal);

  const calendarSummary = useMemo(
    () =>
      aggregateStepCalendarMonths(
        stepTracker.history,
        safeGoal,
        todayISO,
        4
      ),
    [safeGoal, stepTracker.history, todayISO]
  );

  const barSeries = useMemo(() => {
    const byDate = new Map(stepTracker.history.map((e) => [e.date, e.steps]));
    if (viewMode === 'day') {
      const items: Array<{ label: string; steps: number; hit: boolean }> = [];
      for (let i = 13; i >= 0; i--) {
        const d = addDaysISO(todayISO, -i);
        const s = i === 0 ? stepTracker.todaySteps : (byDate.get(d) ?? 0);
        items.push({ label: d.slice(8), steps: s, hit: s >= safeGoal });
      }
      return items;
    }
    if (viewMode === 'week') {
      const items: Array<{ label: string; steps: number; hit: boolean }> = [];
      for (let w = 7; w >= 0; w--) {
        let sum = 0;
        for (let d = 0; d < 7; d++) {
          const date = addDaysISO(todayISO, -(w * 7 + d));
          sum += date === todayISO ? stepTracker.todaySteps : (byDate.get(date) ?? 0);
        }
        items.push({
          label: w === 0 ? 'Now' : `-${w}w`,
          steps: sum,
          hit: sum >= safeGoal * 7,
        });
      }
      return items;
    }
    return [...calendarSummary.months]
      .reverse()
      .map((m) => ({
        label: m.shortLabel.split(' ')[0],
        steps: m.totalSteps,
        hit: m.totalSteps >= safeGoal * 25,
      }));
  }, [calendarSummary.months, safeGoal, stepTracker.history, stepTracker.todaySteps, todayISO, viewMode]);

  const maxBarValue = useMemo(
    () => Math.max(...barSeries.map((b) => b.steps), safeGoal, 1000),
    [barSeries, safeGoal]
  );

  return (
    <ScreenContainer ambientVariant="analytics">
      {/* Top Bar */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: horizontalPadding,
          paddingVertical: spacing.md,
          borderBottomWidth: 1,
          borderBottomColor: colors.divider,
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 70 }}
        >
          <Ionicons name="chevron-back" size={22} color={colors.accent} />
          <ThemedText variant="bodyMedium" color={colors.accent}>
            Back
          </ThemedText>
        </Pressable>

        <ThemedText variant="headline">Step History</ThemedText>

        <Pressable
          onPress={() => {
            void hapticLight();
            router.push('/bros/steps-leaderboard');
          }}
          style={{ minWidth: 70, alignItems: 'flex-end' }}
        >
          <Ionicons name="people-outline" size={22} color={colors.accentText} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: spacing.lg,
          gap: spacing.lg,
          paddingBottom: spacing.xxxl,
          width: '100%',
          maxWidth: contentMaxWidth,
          alignSelf: 'center',
        }}
      >
        {/* Top Summary Card: Daily Goal, Longest Streak, Best Month */}
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <ThemedText variant="bodyMedium" color={colors.textSecondary}>
              Daily goal:
            </ThemedText>
            <Pressable
              onPress={() => {
                setGoalDraft(String(stepTracker.dailyStepGoal));
                setGoalModal(true);
              }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
            >
              <Ionicons name="pencil" size={14} color={colors.success} />
              <ThemedText
                variant="headline"
                color={colors.success}
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {stepTracker.dailyStepGoal.toLocaleString()} steps
              </ThemedText>
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <ThemedText variant="bodyMedium" color={colors.textSecondary}>
              Longest streak:
            </ThemedText>
            <ThemedText variant="headline" style={{ fontVariant: ['tabular-nums'] }}>
              {calendarSummary.longestStreak} {calendarSummary.longestStreak === 1 ? 'day' : 'days'}
            </ThemedText>
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <ThemedText variant="bodyMedium" color={colors.textSecondary}>
              Best month:
            </ThemedText>
            <ThemedText variant="headline" style={{ fontVariant: ['tabular-nums'] }}>
              {calendarSummary.bestMonthLabel
                ? `${calendarSummary.bestMonthLabel} · ${formatCompactSteps(calendarSummary.bestMonthSteps)} steps`
                : 'No data yet'}
            </ThemedText>
          </View>
        </Card>

        {/* View Mode Switcher: Day | Week | Month | Calendar */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: colors.surface,
            borderRadius: radius.md,
            padding: 4,
            gap: 4,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          {(
            [
              { key: 'day', label: 'Day' },
              { key: 'week', label: 'Week' },
              { key: 'month', label: 'Month' },
              { key: 'calendar', icon: 'calendar-outline' },
            ] as const
          ).map((tab) => {
            const active = viewMode === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  void hapticLight();
                  setViewMode(tab.key);
                }}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: radius.sm,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: active ? colors.accent : 'transparent',
                }}
              >
                {'icon' in tab ? (
                  <Ionicons
                    name={tab.icon}
                    size={18}
                    color={active ? colors.onAccent : colors.textSecondary}
                  />
                ) : (
                  <ThemedText
                    variant="caption"
                    color={active ? colors.onAccent : colors.textSecondary}
                    style={{ fontWeight: '600' }}
                  >
                    {tab.label}
                  </ThemedText>
                )}
              </Pressable>
            );
          })}
        </View>

        {viewMode === 'calendar' ? (
          <View style={{ gap: spacing.md }}>
            {calendarSummary.months.map((month) => (
              <Card key={month.monthKey} style={{ gap: 12 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <ThemedText variant="headline">{month.label}</ThemedText>
                  <ThemedText variant="caption" color={colors.textSecondary}>
                    {formatCompactSteps(month.totalSteps)} steps
                  </ThemedText>
                </View>

                {/* Weekday Headers */}
                <View style={{ flexDirection: 'row' }}>
                  {WEEKDAYS_MON_FIRST.map((w, i) => (
                    <View key={i} style={{ width: '14.285%', alignItems: 'center' }}>
                      <ThemedText variant="micro" color={colors.textTertiary}>
                        {w}
                      </ThemedText>
                    </View>
                  ))}
                </View>

                {/* Calendar Days Grid */}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {Array.from({ length: month.leadingEmptyCells }).map((_, idx) => (
                    <View key={`empty_${idx}`} style={{ width: '14.285%', height: 48 }} />
                  ))}
                  {month.days.map((day) => {
                    const stepColor = day.goalMet
                      ? colors.success
                      : day.steps > 0
                        ? colors.accentText
                        : colors.textTertiary;

                    return (
                      <View
                        key={day.date}
                        style={{
                          width: '14.285%',
                          height: 48,
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: radius.sm,
                          borderWidth: day.isToday ? 1.5 : 0,
                          borderColor: day.isToday ? colors.accent : 'transparent',
                        }}
                      >
                        <ThemedText
                          variant="caption"
                          color={day.isFuture ? colors.textTertiary : stepColor}
                          style={{
                            fontWeight: day.goalMet ? '700' : '600',
                            fontVariant: ['tabular-nums'],
                          }}
                        >
                          {day.isFuture || day.steps === 0 ? '—' : formatCompactSteps(day.steps)}
                        </ThemedText>
                        <ThemedText variant="micro" color={colors.textTertiary}>
                          {day.dayNumber}
                        </ThemedText>
                      </View>
                    );
                  })}
                </View>
              </Card>
            ))}
          </View>
        ) : (
          <Card style={{ gap: spacing.md }}>
            <ThemedText variant="headline">
              {viewMode === 'day'
                ? 'Last 14 Days'
                : viewMode === 'week'
                  ? 'Last 8 Weeks'
                  : 'Monthly Totals'}
            </ThemedText>
            <View
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                if (w > 0 && w !== chartWidth) setChartWidth(w);
              }}
            >
              {(() => {
                const h = 180;
                const padBottom = 24;
                const padTop = 10;
                const plotH = h - padBottom - padTop;
                const barGap = 8;
                const barW = Math.max(
                  6,
                  (chartWidth - barGap * Math.max(0, barSeries.length - 1)) /
                    Math.max(1, barSeries.length)
                );
                const goalTarget =
                  viewMode === 'day'
                    ? safeGoal
                    : viewMode === 'week'
                      ? safeGoal * 7
                      : safeGoal * 25;
                const goalY =
                  padTop + plotH - Math.min(1, goalTarget / maxBarValue) * plotH;

                return (
                  <Svg width={chartWidth} height={h}>
                    <Line
                      x1={0}
                      y1={goalY}
                      x2={chartWidth}
                      y2={goalY}
                      stroke={colors.accentText}
                      strokeWidth={1}
                      strokeDasharray="4,4"
                      opacity={0.55}
                    />
                    {barSeries.map((item, idx) => {
                      const barH = Math.max(3, (item.steps / maxBarValue) * plotH);
                      const x = idx * (barW + barGap);
                      const y = padTop + plotH - barH;
                      return (
                        <React.Fragment key={`${item.label}_${idx}`}>
                          <Rect
                            x={x}
                            y={y}
                            width={barW}
                            height={barH}
                            rx={Math.min(4, barW / 2)}
                            fill={
                              item.steps === 0
                                ? colors.chartTrack
                                : item.hit
                                  ? colors.success
                                  : colors.accent
                            }
                          />
                          <SvgText
                            x={x + barW / 2}
                            y={h - 6}
                            fontSize={10}
                            fill={colors.textTertiary}
                            textAnchor="middle"
                          >
                            {item.label}
                          </SvgText>
                        </React.Fragment>
                      );
                    })}
                  </Svg>
                );
              })()}
            </View>
          </Card>
        )}
      </ScrollView>

      {/* Edit Daily Step Goal Modal */}
      <Modal
        visible={goalModal}
        transparent
        animationType="fade"
        onRequestClose={() => setGoalModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            justifyContent: 'center',
            padding: spacing.xl,
          }}
        >
          <Card style={{ gap: spacing.md }}>
            <ThemedText variant="title2">Daily Step Goal</ThemedText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {QUICK_GOALS.map((preset) => (
                <Pressable
                  key={preset}
                  onPress={() => setGoalDraft(String(preset))}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: radius.pill,
                    backgroundColor:
                      Number(goalDraft) === preset ? colors.accent : colors.surfaceElevated,
                  }}
                >
                  <ThemedText
                    variant="caption"
                    color={Number(goalDraft) === preset ? colors.onAccent : colors.textPrimary}
                  >
                    {preset.toLocaleString()}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={goalDraft}
              onChangeText={setGoalDraft}
              keyboardType="number-pad"
              placeholder="10000"
              placeholderTextColor={colors.textTertiary}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radius.sm,
                paddingHorizontal: 12,
                paddingVertical: 10,
                color: colors.textPrimary,
                fontSize: 16,
              }}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setGoalModal(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Save Goal"
                onPress={() => {
                  const parsed = parseInt(goalDraft.replace(/[^0-9]/g, ''), 10);
                  if (parsed >= 1000) {
                    void stepTracker.updateStepGoal(parsed);
                  }
                  setGoalModal(false);
                }}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </ScreenContainer>
  );
}
