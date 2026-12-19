import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { Card, ThemedText } from '@/components/ui';
import type { DailyTrainingPoint } from '@/database/repositories/analyticsRepository';
import { useTheme } from '@/theme/ThemeProvider';
import type { WeightUnit } from '@/types/models';
import { formatVolume, toDisplayWeight } from '@/utils/units';

const DONUT_COLORS = ['#075BFF', '#00A3FF', '#38D996', '#7C5CFF', '#FFB547', '#FF6B8B'];

function shortDayLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'narrow' }).format(dt);
}

export function DailyActivityBarChart({
  points,
  unit,
}: {
  points: DailyTrainingPoint[];
  unit: WeightUnit;
}) {
  const { colors, radius, spacing } = useTheme();
  const [mode, setMode] = useState<'volume' | 'sets'>('volume');
  const [chartWidth, setChartWidth] = useState(280);

  const values = points.map((p) =>
    mode === 'volume' ? toDisplayWeight(p.volumeKg, unit, 0) : p.sets
  );
  const maxVal = Math.max(1, ...values);
  const chartHeight = 128;
  const barGap = points.length <= 7 ? 10 : 3;
  const barWidth = Math.max(4, (chartWidth - barGap * (points.length - 1)) / Math.max(1, points.length));
  const peakIdx = values.reduce((best, val, idx) => (val > values[best] ? idx : best), 0);

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText variant="headline">Daily Activity</ThemedText>
          <ThemedText variant="caption" color={colors.textSecondary}>
            {mode === 'volume'
              ? `Peak day: ${formatVolume(points[peakIdx]?.volumeKg ?? 0, unit)}`
              : `Peak day: ${values[peakIdx] ?? 0} sets`}
          </ThemedText>
        </View>

        <View
          style={{
            flexDirection: 'row',
            backgroundColor: colors.background,
            borderRadius: radius.pill,
            padding: 3,
            gap: 2,
          }}
        >
          {(['volume', 'sets'] as const).map((m) => {
            const active = mode === m;
            return (
              <Pressable
                key={m}
                onPress={() => setMode(m)}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: radius.pill,
                  backgroundColor: active ? colors.accent : 'transparent',
                }}
              >
                <ThemedText variant="micro" color={active ? colors.onAccent : colors.textSecondary}>
                  {m === 'volume' ? 'Volume' : 'Sets'}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View
        onLayout={(e) => setChartWidth(e.nativeEvent.layout.width)}
        style={{ height: chartHeight + 22 }}
      >
        <Svg width={chartWidth} height={chartHeight + 22}>
          <Defs>
            <LinearGradient id="statsBarGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#00A3FF" />
              <Stop offset="100%" stopColor="#075BFF" />
            </LinearGradient>
          </Defs>
          {points.map((pt, idx) => {
            const val = values[idx];
            const barH = val > 0 ? Math.max(8, (val / maxVal) * (chartHeight - 16)) : 4;
            const x = idx * (barWidth + barGap);
            const y = chartHeight - barH;
            const showLabel =
              points.length <= 7 || idx === 0 || idx === points.length - 1 || idx % 5 === 0;

            return (
              <React.Fragment key={pt.date}>
                <Rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barH}
                  rx={Math.min(6, barWidth / 2)}
                  fill={val > 0 ? 'url(#statsBarGrad)' : colors.chartTrack}
                />
                {showLabel ? (
                  <SvgText
                    x={x + barWidth / 2}
                    y={chartHeight + 16}
                    fontSize={10}
                    fill={colors.textTertiary}
                    textAnchor="middle"
                  >
                    {points.length <= 7 ? shortDayLabel(pt.date) : pt.date.slice(8)}
                  </SvgText>
                ) : null}
              </React.Fragment>
            );
          })}
        </Svg>
      </View>
    </Card>
  );
}

export function MuscleDonutCard({
  breakdown,
  unit,
}: {
  breakdown: Array<{ category: string; sets: number; volumeKg: number }>;
  unit: WeightUnit;
}) {
  const { colors, spacing } = useTheme();
  const totalSets = breakdown.reduce((sum, item) => sum + item.sets, 0);
  const size = 122;
  const strokeWidth = 14;
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;

  let cumulativeFraction = 0;

  return (
    <Card style={{ gap: spacing.md }}>
      <ThemedText variant="headline">Muscle Distribution</ThemedText>
      {breakdown.length === 0 || totalSets === 0 ? (
        <ThemedText variant="subheadline" color={colors.textSecondary}>
          Complete workouts in this period to view muscle distribution.
        </ThemedText>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={size} height={size}>
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                stroke={colors.chartTrack}
                strokeWidth={strokeWidth}
                fill="none"
              />
              {breakdown.map((item, idx) => {
                const fraction = item.sets / totalSets;
                const dash = Math.max(0, fraction * circumference - 3);
                const rotation = cumulativeFraction * 360 - 90;
                cumulativeFraction += fraction;
                return (
                  <Circle
                    key={item.category}
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
                    strokeWidth={strokeWidth}
                    strokeDasharray={`${dash} ${circumference}`}
                    strokeLinecap="round"
                    fill="none"
                    origin={`${size / 2}, ${size / 2}`}
                    rotation={rotation}
                  />
                );
              })}
            </Svg>
            <View style={{ position: 'absolute', alignItems: 'center' }}>
              <ThemedText variant="title2">{totalSets}</ThemedText>
              <ThemedText variant="micro" color={colors.textSecondary}>
                sets
              </ThemedText>
            </View>
          </View>

          <View style={{ flex: 1, gap: 8 }}>
            {breakdown.slice(0, 5).map((item, idx) => {
              const pct = Math.round((item.sets / totalSets) * 100);
              return (
                <View
                  key={item.category}
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
                    <View
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length],
                      }}
                    />
                    <ThemedText variant="caption" numberOfLines={1}>
                      {item.category}
                    </ThemedText>
                  </View>
                  <ThemedText variant="micro" color={colors.textSecondary}>
                    {pct}% · {formatVolume(item.volumeKg, unit)}
                  </ThemedText>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </Card>
  );
}

export function RepRangeCard({
  ranges,
}: {
  ranges: Array<{ label: string; range: string; sets: number }>;
}) {
  const { colors, radius, spacing } = useTheme();
  const totalSets = ranges.reduce((sum, r) => sum + r.sets, 0);
  const barColors = ['#7C5CFF', '#075BFF', '#00A3FF'];

  return (
    <Card style={{ gap: spacing.md }}>
      <ThemedText variant="headline">Rep Zone Split</ThemedText>
      {totalSets === 0 ? (
        <ThemedText variant="subheadline" color={colors.textSecondary}>
          Log working sets to see your Strength, Hypertrophy, and Endurance balance.
        </ThemedText>
      ) : (
        <>
          <View
            style={{
              flexDirection: 'row',
              height: 12,
              borderRadius: radius.pill,
              overflow: 'hidden',
              backgroundColor: colors.background,
              gap: 2,
            }}
          >
            {ranges.map((r, idx) => {
              if (r.sets === 0) return null;
              return (
                <View
                  key={r.label}
                  style={{
                    flex: r.sets,
                    backgroundColor: barColors[idx % barColors.length],
                  }}
                />
              );
            })}
          </View>

          <View>
            {ranges.map((r, idx) => {
              const pct = Math.round((r.sets / totalSets) * 100);
              return (
                <View
                  key={r.label}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 10,
                    borderBottomWidth: idx < ranges.length - 1 ? 0.5 : 0,
                    borderBottomColor: colors.divider,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: 4.5,
                        backgroundColor: barColors[idx % barColors.length],
                      }}
                    />
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                      <ThemedText variant="bodyMedium" style={{ fontWeight: '600' }}>
                        {r.label}
                      </ThemedText>
                      <ThemedText variant="micro" color={colors.textTertiary}>
                        {r.range}
                      </ThemedText>
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                    <ThemedText
                      variant="subheadline"
                      style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}
                    >
                      {r.sets} sets
                    </ThemedText>
                    <ThemedText
                      variant="caption"
                      color={colors.textSecondary}
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      · {pct}%
                    </ThemedText>
                  </View>
                </View>
              );
            })}
          </View>
        </>
      )}
    </Card>
  );
}

export function EquipmentBreakdownCard({
  breakdown,
  unit,
}: {
  breakdown: Array<{ equipment: string; sets: number; volumeKg: number }>;
  unit: WeightUnit;
}) {
  const { colors, radius, spacing } = useTheme();
  const maxSets = Math.max(1, ...breakdown.map((b) => b.sets));

  if (breakdown.length === 0) return null;

  return (
    <Card style={{ gap: spacing.md }}>
      <ThemedText variant="headline">Equipment Breakdown</ThemedText>
      <View style={{ gap: 10 }}>
        {breakdown.slice(0, 5).map((item) => (
          <View key={item.equipment} style={{ gap: 5 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <ThemedText variant="bodyMedium">{item.equipment}</ThemedText>
              <ThemedText variant="caption" color={colors.textSecondary}>
                {item.sets} sets · {formatVolume(item.volumeKg, unit)}
              </ThemedText>
            </View>
            <View
              style={{
                height: 7,
                borderRadius: radius.pill,
                backgroundColor: colors.background,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  width: `${Math.round((item.sets / maxSets) * 100)}%`,
                  height: '100%',
                  borderRadius: radius.pill,
                  backgroundColor: colors.accentText,
                }}
              />
            </View>
          </View>
        ))}
      </View>
    </Card>
  );
}
