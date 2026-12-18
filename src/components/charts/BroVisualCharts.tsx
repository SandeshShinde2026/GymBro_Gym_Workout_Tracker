import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { Card, ThemedText } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import type { ExerciseBattleRow, MuscleSplitComparison, WeightUnit } from '@/types/models';
import { formatVolume, formatWeight, toDisplayWeight } from '@/utils/units';

export function BroSplitDonutCard({
  myName,
  broName,
  myVolumeKg,
  broVolumeKg,
  mySets,
  broSets,
  unit,
}: {
  myName: string;
  broName: string;
  myVolumeKg: number;
  broVolumeKg: number;
  mySets: number;
  broSets: number;
  unit: WeightUnit;
}) {
  const { colors, radius, spacing } = useTheme();
  const [metric, setMetric] = useState<'volume' | 'sets'>('volume');

  const myVal = metric === 'volume' ? myVolumeKg : mySets;
  const broVal = metric === 'volume' ? broVolumeKg : broSets;
  const total = myVal + broVal;
  const myPct = total > 0 ? Math.round((myVal / total) * 100) : 50;
  const broPct = total > 0 ? 100 - myPct : 50;

  const size = 120;
  const strokeWidth = 14;
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const myDash = total > 0 ? Math.max(0, (myVal / total) * circ - 3) : circ / 2 - 3;
  const broDash = total > 0 ? Math.max(0, (broVal / total) * circ - 3) : circ / 2 - 3;

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <ThemedText variant="headline">Squad Workload Share</ThemedText>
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
            const active = metric === m;
            return (
              <Pressable
                key={m}
                onPress={() => setMetric(m)}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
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

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={size} height={size}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth={strokeWidth}
              fill="none"
            />
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={colors.accent}
              strokeWidth={strokeWidth}
              strokeDasharray={`${myDash} ${circ}`}
              strokeLinecap="round"
              fill="none"
              origin={`${size / 2}, ${size / 2}`}
              rotation={-90}
            />
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={colors.success}
              strokeWidth={strokeWidth}
              strokeDasharray={`${broDash} ${circ}`}
              strokeLinecap="round"
              fill="none"
              origin={`${size / 2}, ${size / 2}`}
              rotation={(total > 0 ? (myVal / total) * 360 : 180) - 90}
            />
          </Svg>
          <View style={{ position: 'absolute', alignItems: 'center' }}>
            <ThemedText variant="subheadline">
              {myPct}% / {broPct}%
            </ThemedText>
            <ThemedText variant="micro" color={colors.textSecondary}>
              share
            </ThemedText>
          </View>
        </View>

        <View style={{ flex: 1, gap: 10 }}>
          <View style={{ gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} />
                <ThemedText variant="bodyMedium">{myName}</ThemedText>
              </View>
              <ThemedText variant="subheadline" color={colors.accent}>
                {myPct}%
              </ThemedText>
            </View>
            <ThemedText variant="caption" color={colors.textSecondary}>
              {metric === 'volume' ? formatVolume(myVolumeKg, unit) : `${mySets} sets`}
            </ThemedText>
          </View>

          <View style={{ gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success }} />
                <ThemedText variant="bodyMedium">{broName}</ThemedText>
              </View>
              <ThemedText variant="subheadline" color={colors.success}>
                {broPct}%
              </ThemedText>
            </View>
            <ThemedText variant="caption" color={colors.textSecondary}>
              {metric === 'volume' ? formatVolume(broVolumeKg, unit) : `${broSets} sets`}
            </ThemedText>
          </View>
        </View>
      </View>
    </Card>
  );
}

export function MuscleRadarCard({
  data,
  myName,
  broName,
}: {
  data: MuscleSplitComparison[];
  myName: string;
  broName: string;
}) {
  const { colors, spacing } = useTheme();
  const axes = data.slice(0, 7);
  if (axes.length < 3) return null;

  const maxSets = Math.max(1, ...axes.map((d) => Math.max(d.mySets, d.broSets)));
  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 78;

  const pointAt = (idx: number, fraction: number) => {
    const angle = (Math.PI * 2 * idx) / axes.length - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * radius * fraction,
      y: cy + Math.sin(angle) * radius * fraction,
    };
  };

  const toPolygonPoints = (vals: number[]) =>
    vals
      .map((v, i) => {
        const pt = pointAt(i, Math.max(0.06, v / maxSets));
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <Card style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <ThemedText variant="headline">Muscle Shape Radar</ThemedText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: colors.accent }} />
            <ThemedText variant="micro" color={colors.textSecondary}>
              {myName}
            </ThemedText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: colors.success }} />
            <ThemedText variant="micro" color={colors.textSecondary}>
              {broName}
            </ThemedText>
          </View>
        </View>
      </View>

      <View style={{ alignItems: 'center' }}>
        <Svg width={size} height={size}>
          {[0.33, 0.66, 1].map((ring) => (
            <Polygon
              key={ring}
              points={axes
                .map((_, i) => {
                  const pt = pointAt(i, ring);
                  return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                })
                .join(' ')}
              stroke="rgba(255,255,255,0.10)"
              strokeWidth={1}
              fill="none"
            />
          ))}

          {axes.map((ax, i) => {
            const outer = pointAt(i, 1);
            const labelPt = pointAt(i, 1.24);
            return (
              <React.Fragment key={ax.category}>
                <Line
                  x1={cx}
                  y1={cy}
                  x2={outer.x}
                  y2={outer.y}
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth={1}
                />
                <SvgText
                  x={labelPt.x}
                  y={labelPt.y + 3}
                  fontSize={10}
                  fill={colors.textSecondary}
                  textAnchor="middle"
                >
                  {ax.category === 'Shoulders' ? 'Delts' : ax.category === 'Full Body' ? 'Full' : ax.category}
                </SvgText>
              </React.Fragment>
            );
          })}

          <Polygon
            points={toPolygonPoints(axes.map((a) => a.broSets))}
            fill="rgba(56, 217, 150, 0.20)"
            stroke={colors.success}
            strokeWidth={2}
          />
          <Polygon
            points={toPolygonPoints(axes.map((a) => a.mySets))}
            fill="rgba(7, 91, 255, 0.26)"
            stroke={colors.accent}
            strokeWidth={2}
          />
        </Svg>
      </View>
    </Card>
  );
}

export function TopLiftsColumnChart({
  battles,
  myName,
  broName,
  unit,
}: {
  battles: ExerciseBattleRow[];
  myName: string;
  broName: string;
  unit: WeightUnit;
}) {
  const { colors, spacing } = useTheme();
  const [chartWidth, setChartWidth] = useState(280);

  const items = battles.filter((b) => b.myMaxWeightKg > 0 || b.broMaxWeightKg > 0).slice(0, 5);
  if (items.length === 0) return null;

  const maxKg = Math.max(
    1,
    ...items.map((b) => Math.max(toDisplayWeight(b.myMaxWeightKg, unit, 1), toDisplayWeight(b.broMaxWeightKg, unit, 1)))
  );
  const chartHeight = 132;
  const groupWidth = chartWidth / items.length;
  const barWidth = Math.min(18, Math.max(10, groupWidth * 0.24));

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ gap: 2 }}>
          <ThemedText variant="headline">Top Lifts Side-by-Side</ThemedText>
          <ThemedText variant="caption" color={colors.textSecondary}>
            Best weight per exercise ({unit})
          </ThemedText>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: colors.accent }} />
            <ThemedText variant="micro" color={colors.textSecondary}>
              {myName}
            </ThemedText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: colors.success }} />
            <ThemedText variant="micro" color={colors.textSecondary}>
              {broName}
            </ThemedText>
          </View>
        </View>
      </View>

      <View
        onLayout={(e) => setChartWidth(e.nativeEvent.layout.width)}
        style={{ height: chartHeight + 28 }}
      >
        <Svg width={chartWidth} height={chartHeight + 28}>
          {items.map((item, idx) => {
            const myVal = toDisplayWeight(item.myMaxWeightKg, unit, 1);
            const broVal = toDisplayWeight(item.broMaxWeightKg, unit, 1);
            const myH = myVal > 0 ? Math.max(8, (myVal / maxKg) * (chartHeight - 24)) : 3;
            const broH = broVal > 0 ? Math.max(8, (broVal / maxKg) * (chartHeight - 24)) : 3;
            const centerX = idx * groupWidth + groupWidth / 2;
            const myX = centerX - barWidth - 2;
            const broX = centerX + 2;
            const shortName =
              item.exerciseName.length > 10
                ? `${item.exerciseName.slice(0, 9)}…`
                : item.exerciseName;

            return (
              <React.Fragment key={item.exerciseId}>
                {myVal > 0 ? (
                  <SvgText
                    x={myX + barWidth / 2}
                    y={chartHeight - myH - 4}
                    fontSize={9}
                    fill={colors.accentText}
                    textAnchor="middle"
                  >
                    {formatWeight(item.myMaxWeightKg, unit, false)}
                  </SvgText>
                ) : null}
                <Rect
                  x={myX}
                  y={chartHeight - myH}
                  width={barWidth}
                  height={myH}
                  rx={4}
                  fill={myVal > 0 ? colors.accent : 'rgba(255,255,255,0.08)'}
                />

                {broVal > 0 ? (
                  <SvgText
                    x={broX + barWidth / 2}
                    y={chartHeight - broH - 4}
                    fontSize={9}
                    fill={colors.success}
                    textAnchor="middle"
                  >
                    {formatWeight(item.broMaxWeightKg, unit, false)}
                  </SvgText>
                ) : null}
                <Rect
                  x={broX}
                  y={chartHeight - broH}
                  width={barWidth}
                  height={broH}
                  rx={4}
                  fill={broVal > 0 ? colors.success : 'rgba(255,255,255,0.08)'}
                />

                <SvgText
                  x={centerX}
                  y={chartHeight + 16}
                  fontSize={9.5}
                  fill={colors.textSecondary}
                  textAnchor="middle"
                >
                  {shortName}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      </View>
    </Card>
  );
}
