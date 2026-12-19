import React, { useMemo, useState } from 'react';
import { Modal, Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { Badge, Button, Card, ThemedText } from '@/components/ui';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import type { StepSummaryStats } from '@/services/stepFusion';
import type { StepAvailability } from '@/services/stepService';
import { useTheme } from '@/theme/ThemeProvider';
import type { DailyStepsEntry } from '@/types/models';
import { addDaysISO, formatShortDate, getLocalDateISO } from '@/utils/dates';

const QUICK_GOALS = [5000, 8000, 10000, 12000, 15000];

export function StepsAnalyticsView({
  todaySteps,
  goal,
  history,
  summary,
  availability,
  syncing,
  onRefresh,
  onRequestAccess,
  onUpdateGoal,
}: {
  todaySteps: number;
  goal: number;
  history: DailyStepsEntry[];
  summary: StepSummaryStats;
  availability: StepAvailability | null;
  syncing: boolean;
  onRefresh: () => void;
  onRequestAccess: () => void;
  onUpdateGoal: (nextGoal: number) => void;
}) {
  const { colors, radius, spacing } = useTheme();
  const { kpiColumns } = useResponsiveLayout();
  const kpiCardWidth = kpiColumns === 3 ? '31.8%' : '48.5%';

  const [daysRange, setDaysRange] = useState<7 | 30>(7);
  const [goalModal, setGoalModal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(goal));
  const [chartWidth, setChartWidth] = useState(320);

  const todayISO = getLocalDateISO();
  const safeGoal = Math.max(1, goal);
  const ratio = Math.min(1, todaySteps / safeGoal);
  const percent = Math.round(ratio * 100);

  const chartDays = useMemo(() => {
    const byDate = new Map<string, DailyStepsEntry>();
    for (const item of history) byDate.set(item.date, item);

    const out: Array<{ date: string; steps: number; hit: boolean }> = [];
    for (let i = daysRange - 1; i >= 0; i--) {
      const date = addDaysISO(todayISO, -i);
      const entry = byDate.get(date);
      const steps = i === 0 ? todaySteps : (entry?.steps ?? 0);
      out.push({ date, steps, hit: steps >= safeGoal });
    }
    return out;
  }, [daysRange, history, safeGoal, todayISO, todaySteps]);

  const maxChartVal = useMemo(() => {
    const maxData = Math.max(...chartDays.map((d) => d.steps), 0);
    return Math.max(safeGoal * 1.15, maxData * 1.1, 2000);
  }, [chartDays, safeGoal]);

  return (
    <View style={{ gap: spacing.lg }}>
      {availability && availability.permissionStatus !== 'granted' ? (
        <Card style={{ gap: 10 }}>
          <ThemedText variant="headline">Connect OS Step Tracking</ThemedText>
          <ThemedText variant="caption" color={colors.textSecondary}>
            Grant motion & health permissions so GymBro automatically records your daily steps even when closed.
          </ThemedText>
          <Button title="Enable Step Tracking" onPress={onRequestAccess} />
        </Card>
      ) : null}

      <Card style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ gap: 2 }}>
            <ThemedText variant="caption" color={colors.textSecondary}>
              TODAY'S MOVEMENT
            </ThemedText>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <ThemedText variant="title1" style={{ fontVariant: ['tabular-nums'] }}>
                {todaySteps.toLocaleString()}
              </ThemedText>
              <ThemedText variant="subheadline" color={colors.textSecondary}>
                / {safeGoal.toLocaleString()}
              </ThemedText>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={() => {
                setGoalDraft(String(goal));
                setGoalModal(true);
              }}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: radius.sm,
                backgroundColor: colors.surfaceElevated,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <ThemedText variant="caption" color={colors.accentText}>
                Edit Goal
              </ThemedText>
            </Pressable>
            <Pressable
              onPress={onRefresh}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: radius.sm,
                backgroundColor: colors.accentSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons
                name={syncing ? 'sync' : 'refresh'}
                size={15}
                color={colors.accentText}
              />
            </Pressable>
          </View>
        </View>

        <View
          style={{
            height: 10,
            borderRadius: radius.pill,
            backgroundColor: colors.chartTrack,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              height: '100%',
              width: `${percent}%`,
              borderRadius: radius.pill,
              backgroundColor: todaySteps >= safeGoal ? colors.success : colors.accent,
            }}
          />
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Badge
            label={todaySteps >= safeGoal ? 'Daily Goal Achieved' : `${percent}% of daily goal`}
            tone={todaySteps >= safeGoal ? 'success' : 'accent'}
          />
          <ThemedText variant="micro" color={colors.textTertiary}>
            Always-on OS tracking
          </ThemedText>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button
            title="Step Calendar"
            variant="secondary"
            size="sm"
            onPress={() => router.push('/steps/history' as never)}
            style={{ flex: 1 }}
          />
          <Button
            title="Bro Leaderboard"
            variant="secondary"
            size="sm"
            onPress={() => router.push('/bros/steps-leaderboard')}
            style={{ flex: 1 }}
          />
        </View>
      </Card>

      {/* KPI Grid */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <Card style={{ width: kpiCardWidth, gap: 4 }}>
          <ThemedText variant="caption" color={colors.textSecondary}>
            Daily Average
          </ThemedText>
          <ThemedText variant="title2" style={{ fontVariant: ['tabular-nums'] }}>
            {summary.averageSteps.toLocaleString()}
          </ThemedText>
        </Card>
        <Card style={{ width: kpiCardWidth, gap: 4 }}>
          <ThemedText variant="caption" color={colors.textSecondary}>
            Best Day
          </ThemedText>
          <ThemedText variant="title2" style={{ fontVariant: ['tabular-nums'] }}>
            {summary.bestDaySteps.toLocaleString()}
          </ThemedText>
          {summary.bestDayDate ? (
            <ThemedText variant="micro" color={colors.textTertiary}>
              {formatShortDate(summary.bestDayDate)}
            </ThemedText>
          ) : null}
        </Card>
        <Card style={{ width: kpiCardWidth, gap: 4 }}>
          <ThemedText variant="caption" color={colors.textSecondary}>
            Goal Streak
          </ThemedText>
          <ThemedText variant="title2" style={{ fontVariant: ['tabular-nums'] }}>
            {summary.streakDays}d
          </ThemedText>
        </Card>
        <Card style={{ width: kpiCardWidth, gap: 4 }}>
          <ThemedText variant="caption" color={colors.textSecondary}>
            Goal Days (30d)
          </ThemedText>
          <ThemedText variant="title2" style={{ fontVariant: ['tabular-nums'] }}>
            {summary.goalHits}
          </ThemedText>
        </Card>
      </View>

      {/* 7D / 30D Bar Chart */}
      <Card style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <ThemedText variant="headline">Step History</ThemedText>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {([7, 30] as const).map((d) => {
              const active = daysRange === d;
              return (
                <Pressable
                  key={d}
                  onPress={() => setDaysRange(d)}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: radius.pill,
                    backgroundColor: active ? colors.accent : colors.surfaceElevated,
                  }}
                >
                  <ThemedText
                    variant="caption"
                    color={active ? colors.onAccent : colors.textSecondary}
                  >
                    {d}D
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0 && w !== chartWidth) setChartWidth(w);
          }}
        >
          {(() => {
            const h = 160;
            const padBottom = 22;
            const padTop = 10;
            const plotH = h - padBottom - padTop;
            const barGap = daysRange === 7 ? 8 : 3;
            const barW = Math.max(
              3,
              (chartWidth - barGap * (chartDays.length - 1)) / chartDays.length
            );
            const goalY = padTop + plotH - (safeGoal / maxChartVal) * plotH;

            return (
              <Svg width={chartWidth} height={h}>
                {/* Goal Threshold Dashed Line */}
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
                {chartDays.map((day, idx) => {
                  const barH = Math.max(2, (day.steps / maxChartVal) * plotH);
                  const x = idx * (barW + barGap);
                  const y = padTop + plotH - barH;
                  const showLabel =
                    daysRange === 7 || idx === 0 || idx === 14 || idx === chartDays.length - 1;
                  return (
                    <React.Fragment key={day.date}>
                      <Rect
                        x={x}
                        y={y}
                        width={barW}
                        height={barH}
                        rx={Math.min(4, barW / 2)}
                        fill={
                          day.steps === 0
                            ? colors.chartTrack
                            : day.hit
                              ? colors.success
                              : colors.accent
                        }
                      />
                      {showLabel ? (
                        <SvgText
                          x={x + barW / 2}
                          y={h - 4}
                          fontSize={10}
                          fill={colors.textTertiary}
                          textAnchor="middle"
                        >
                          {day.date.slice(8)}
                        </SvgText>
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </Svg>
            );
          })()}
        </View>
      </Card>

      {/* Goal Editor Modal */}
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
                    onUpdateGoal(parsed);
                  }
                  setGoalModal(false);
                }}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </View>
  );
}
