import React, { useMemo, useState } from 'react';
import { Image, Modal, Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { Button, Card, ThemedText } from '@/components/ui';
import type { StepSummaryStats } from '@/services/stepFusion';
import type { StepAvailability } from '@/services/stepService';
import { useTheme } from '@/theme/ThemeProvider';
import type { DailyStepsEntry } from '@/types/models';
import { addDaysISO, formatShortDate, getLocalDateISO } from '@/utils/dates';

const WAVE_BG = require('../../assets/images/steps-wave-bg.webp');
const TROPHY_BG = require('../../assets/images/steps-trophy-bg.webp');
const QUICK_GOALS = [5000, 7500, 10000, 12000, 15000];

function getShortWeekday(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
  }).format(dt);
}

function formatAxisK(val: number): string {
  if (val <= 0) return '0';
  if (val >= 1000) {
    const k = val / 1000;
    return Number.isInteger(k) ? `${k}K` : `${k.toFixed(1)}K`;
  }
  return String(Math.round(val));
}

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

  const [daysRange, setDaysRange] = useState<7 | 30>(7);
  const [goalModal, setGoalModal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(goal));
  const [chartWidth, setChartWidth] = useState(320);

  const todayISO = getLocalDateISO();
  const safeGoal = Math.max(1, goal);
  const ratio = Math.min(1, todaySteps / safeGoal);
  const percent = Math.round(ratio * 100);
  const goalMet = todaySteps >= safeGoal;
  const remaining = Math.max(0, safeGoal - todaySteps);
  const estKm = ((todaySteps * 0.76) / 1000).toFixed(1);

  const chartDays = useMemo(() => {
    const byDate = new Map<string, DailyStepsEntry>();
    for (const item of history) byDate.set(item.date, item);

    const out: Array<{ date: string; label: string; steps: number; hit: boolean }> = [];
    for (let i = daysRange - 1; i >= 0; i--) {
      const date = addDaysISO(todayISO, -i);
      const entry = byDate.get(date);
      const steps = i === 0 ? todaySteps : (entry?.steps ?? 0);
      out.push({
        date,
        label: daysRange === 7 ? getShortWeekday(date) : date.slice(8),
        steps,
        hit: steps >= safeGoal,
      });
    }
    return out;
  }, [daysRange, history, safeGoal, todayISO, todaySteps]);

  const periodAverage = useMemo(() => {
    const total = chartDays.reduce((sum, d) => sum + d.steps, 0);
    return Math.round(total / Math.max(1, chartDays.length));
  }, [chartDays]);

  const maxChartVal = useMemo(() => {
    const maxData = Math.max(...chartDays.map((d) => d.steps), 0);
    return Math.max(safeGoal * 1.15, maxData * 1.1, 2000);
  }, [chartDays, safeGoal]);

  // Circular ring geometry
  const ringSize = 96;
  const strokeWidth = 8;
  const ringRadius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = circumference * (1 - ratio);

  return (
    <View style={{ gap: spacing.md }}>
      {availability && availability.permissionStatus !== 'granted' ? (
        <Card style={{ gap: 10 }}>
          <ThemedText variant="headline">Connect OS Step Tracking</ThemedText>
          <ThemedText variant="caption" color={colors.textSecondary}>
            Grant motion & health permissions so GymBro automatically records your daily steps even when closed.
          </ThemedText>
          <Button title="Enable Step Tracking" onPress={onRequestAccess} />
        </Card>
      ) : null}

      {/* TODAY'S MOVEMENT Hero Card */}
      <Card
        style={{
          borderRadius: 18,
          borderWidth: 1,
          borderColor: 'rgba(59, 130, 246, 0.28)',
          gap: spacing.md,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
          }}
        >
          {/* Left Column */}
          <View style={{ flex: 1, gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="footsteps" size={13} color={colors.accentText} />
                <ThemedText
                  variant="micro"
                  color={colors.textSecondary}
                  style={{ fontWeight: '700', letterSpacing: 0.8 }}
                >
                  TODAY'S MOVEMENT
                </ThemedText>
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <ThemedText
                variant="largeTitle"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{ fontSize: 34, lineHeight: 40, fontWeight: '800', fontVariant: ['tabular-nums'] }}
              >
                {todaySteps.toLocaleString()}
              </ThemedText>
              <ThemedText variant="caption" color={colors.textSecondary}>
                / {safeGoal.toLocaleString()}
              </ThemedText>
            </View>

            <View
              style={{
                height: 7,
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
                  backgroundColor: goalMet ? colors.success : '#3B82F6',
                }}
              />
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable
                onPress={() => {
                  setGoalDraft(String(goal));
                  setGoalModal(true);
                }}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: radius.pill,
                  backgroundColor: colors.surfaceElevated,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <ThemedText variant="micro" color={colors.accentText} style={{ fontWeight: '600' }}>
                  Edit Goal
                </ThemedText>
              </Pressable>
              <Pressable
                onPress={onRefresh}
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: radius.pill,
                  backgroundColor: colors.accentSoft,
                }}
              >
                <Ionicons
                  name={syncing ? 'sync' : 'refresh'}
                  size={13}
                  color={colors.accentText}
                />
              </Pressable>
            </View>
          </View>

          {/* Right Column: Circular SVG Ring */}
          <View
            style={{
              width: ringSize,
              height: ringSize,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Svg width={ringSize} height={ringSize} style={{ position: 'absolute' }}>
              <Circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={ringRadius}
                stroke={colors.chartTrack}
                strokeWidth={strokeWidth}
                fill="none"
              />
              <Circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={ringRadius}
                stroke={goalMet ? colors.success : '#3B82F6'}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={`${circumference} ${circumference}`}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                rotation="-90"
                origin={`${ringSize / 2}, ${ringSize / 2}`}
              />
            </Svg>
            <View style={{ alignItems: 'center', gap: 1 }}>
              <Ionicons
                name="footsteps"
                size={14}
                color={goalMet ? colors.success : '#60A5FA'}
              />
              <ThemedText
                variant="headline"
                style={{ fontWeight: '800', fontVariant: ['tabular-nums'] }}
              >
                {percent}%
              </ThemedText>
              <ThemedText variant="micro" color={colors.textTertiary} style={{ fontSize: 10 }}>
                of goal
              </ThemedText>
            </View>
          </View>
        </View>

        {/* Divider + Distance / Remaining / Streak Row */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingTop: 12,
            borderTopWidth: 1,
            borderTopColor: colors.divider,
          }}
        >
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="location" size={16} color="#60A5FA" />
            <View>
              <ThemedText variant="subheadline" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                {estKm} km
              </ThemedText>
              <ThemedText variant="micro" color={colors.textTertiary}>
                Distance
              </ThemedText>
            </View>
          </View>

          <View style={{ width: 1, height: 26, backgroundColor: colors.divider }} />

          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Ionicons name="flag" size={15} color={goalMet ? colors.success : '#60A5FA'} />
            <View>
              <ThemedText variant="subheadline" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                {goalMet ? 'Done' : remaining.toLocaleString()}
              </ThemedText>
              <ThemedText variant="micro" color={colors.textTertiary}>
                {goalMet ? 'Target met' : 'Remaining'}
              </ThemedText>
            </View>
          </View>

          <View style={{ width: 1, height: 26, backgroundColor: colors.divider }} />

          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
            <Ionicons name="flame" size={16} color="#F59E0B" />
            <View>
              <ThemedText variant="subheadline" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                {summary.streakDays} {summary.streakDays === 1 ? 'day' : 'days'}
              </ThemedText>
              <ThemedText variant="micro" color={colors.textTertiary}>
                Streak
              </ThemedText>
            </View>
          </View>
        </View>

        {/* Quick Navigation */}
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

      {/* 2-Column Visual Artwork KPI Cards (Daily Average + Best Day) */}
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <View
          style={{
            flex: 1,
            minHeight: 132,
            borderRadius: 16,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: '#06132F',
          }}
        >
          <Image
            source={WAVE_BG}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: '100%',
              height: '100%',
            }}
            resizeMode="cover"
          />
          <View style={{ padding: 14, gap: 6, flex: 1, justifyContent: 'space-between' }}>
            <Ionicons name="trending-up" size={20} color="#3B82F6" />
            <View style={{ gap: 2 }}>
              <ThemedText
                variant="title1"
                color="#FFFFFF"
                style={{ fontWeight: '800', fontVariant: ['tabular-nums'] }}
              >
                {summary.averageSteps.toLocaleString()}
              </ThemedText>
              <ThemedText variant="caption" color="#CBD5E1">
                Daily average
              </ThemedText>
              <ThemedText variant="micro" color="#60A5FA">
                Last 30 days
              </ThemedText>
            </View>
          </View>
        </View>

        <View
          style={{
            flex: 1,
            minHeight: 132,
            borderRadius: 16,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: '#06132F',
          }}
        >
          <Image
            source={TROPHY_BG}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: '100%',
              height: '100%',
            }}
            resizeMode="cover"
          />
          <View style={{ padding: 14, gap: 6, flex: 1, justifyContent: 'space-between' }}>
            <Ionicons name="trophy" size={20} color="#F59E0B" />
            <View style={{ gap: 2 }}>
              <ThemedText
                variant="title1"
                color="#FFFFFF"
                style={{ fontWeight: '800', fontVariant: ['tabular-nums'] }}
              >
                {summary.bestDaySteps.toLocaleString()}
              </ThemedText>
              <ThemedText variant="caption" color="#CBD5E1">
                Best day
              </ThemedText>
              <ThemedText variant="micro" color="#94A3B8">
                {summary.bestDayDate ? formatShortDate(summary.bestDayDate) : 'No data yet'}
              </ThemedText>
            </View>
          </View>
        </View>
      </View>

      {/* Compact Streak & Goal Days Strip */}
      <Card
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: 12,
          paddingHorizontal: 14,
        }}
      >
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="flame" size={16} color="#F59E0B" />
          <ThemedText variant="subheadline" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>
            {summary.streakDays}
          </ThemedText>
          <ThemedText variant="caption" color={colors.textSecondary}>
            Day Streak
          </ThemedText>
        </View>
        <View style={{ width: 1, height: 18, backgroundColor: colors.divider, marginHorizontal: 10 }} />
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
          <Ionicons name="disc" size={16} color="#3B82F6" />
          <ThemedText variant="subheadline" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>
            {summary.goalHits}
          </ThemedText>
          <ThemedText variant="caption" color={colors.textSecondary}>
            Goal Days (30d)
          </ThemedText>
        </View>
      </Card>

      {/* Step History Bar Chart */}
      <Card style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ gap: 2 }}>
            <ThemedText variant="headline">Step History</ThemedText>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
              <ThemedText
                variant="subheadline"
                color={colors.accentText}
                style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}
              >
                {periodAverage.toLocaleString()}
              </ThemedText>
              <ThemedText variant="caption" color={colors.textSecondary}>
                steps / day · {daysRange === 7 ? 'Weekly avg' : '30d avg'}
              </ThemedText>
            </View>
          </View>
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
                    style={{ fontWeight: '600' }}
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
            const h = 175;
            const padLeft = 36;
            const padBottom = 22;
            const padTop = 14;
            const plotW = Math.max(120, chartWidth - padLeft);
            const plotH = h - padBottom - padTop;
            const barGap = daysRange === 7 ? 10 : 3;
            const barW = Math.max(
              3,
              (plotW - barGap * (chartDays.length - 1)) / chartDays.length
            );
            const goalY = padTop + plotH - (safeGoal / maxChartVal) * plotH;
            const yTicks = [0, 0.25, 0.5, 0.75, 1];

            return (
              <Svg width={chartWidth} height={h}>
                <Defs>
                  <LinearGradient id="stepBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor="#60A5FA" />
                    <Stop offset="100%" stopColor="#1D4ED8" />
                  </LinearGradient>
                  <LinearGradient id="stepBarHitGrad" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor="#34D399" />
                    <Stop offset="100%" stopColor="#059669" />
                  </LinearGradient>
                </Defs>

                {/* Y-axis ticks */}
                {yTicks.map((t) => {
                  const y = padTop + plotH - t * plotH;
                  const val = t * maxChartVal;
                  return (
                    <React.Fragment key={t}>
                      <Line
                        x1={padLeft}
                        y1={y}
                        x2={chartWidth}
                        y2={y}
                        stroke={colors.divider}
                        strokeWidth={0.8}
                      />
                      <SvgText
                        x={padLeft - 6}
                        y={y + 3}
                        fontSize={9}
                        fill={colors.textTertiary}
                        textAnchor="end"
                      >
                        {formatAxisK(val)}
                      </SvgText>
                    </React.Fragment>
                  );
                })}

                {/* Goal Threshold Dashed Line */}
                <Line
                  x1={padLeft}
                  y1={goalY}
                  x2={chartWidth}
                  y2={goalY}
                  stroke={colors.accentText}
                  strokeWidth={1.2}
                  strokeDasharray="4,4"
                  opacity={0.7}
                />

                {chartDays.map((day, idx) => {
                  const barH = Math.max(3, (day.steps / maxChartVal) * plotH);
                  const x = padLeft + idx * (barW + barGap);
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
                        rx={Math.min(5, barW / 2)}
                        fill={
                          day.steps === 0
                            ? colors.chartTrack
                            : day.hit
                              ? 'url(#stepBarHitGrad)'
                              : 'url(#stepBarGrad)'
                        }
                      />
                      {showLabel ? (
                        <SvgText
                          x={x + barW / 2}
                          y={h - 4}
                          fontSize={10}
                          fill={idx === chartDays.length - 1 ? colors.accentText : colors.textTertiary}
                          fontWeight={idx === chartDays.length - 1 ? '700' : '400'}
                          textAnchor="middle"
                        >
                          {day.label}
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
