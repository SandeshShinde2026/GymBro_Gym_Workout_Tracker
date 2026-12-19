import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { ThemedText } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { formatShortDate } from '@/utils/dates';

export interface ChartPoint {
  date: string;
  value: number;
}

export function ProgressionChart({
  data,
  secondaryData,
  unitLabel,
  color,
  secondaryColor,
  primaryLabel = 'You',
  secondaryLabel = 'Bro',
  height = 190,
}: {
  data: ChartPoint[];
  secondaryData?: ChartPoint[];
  unitLabel: string;
  color?: string;
  secondaryColor?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  height?: number;
}) {
  const { colors, spacing, isDark } = useTheme();
  const [width, setWidth] = useState(320);
  const strokeColor = color ?? colors.accent;
  const secondStroke = secondaryColor ?? colors.success;
  const hasSecondary = Boolean(secondaryData && secondaryData.length > 0);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && w !== width) setWidth(w);
  };

  const chart = useMemo(() => {
    const secondList = secondaryData ?? [];
    if (data.length === 0 && secondList.length === 0) return null;
    const padLeft = 44;
    const padRight = 16;
    const padTop = 18;
    const padBottom = 28;
    const plotW = Math.max(40, width - padLeft - padRight);
    const plotH = Math.max(40, height - padTop - padBottom);

    const allPoints = [...data, ...secondList];
    const values = allPoints.map((d) => d.value);
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const span = rawMax - rawMin || Math.max(1, rawMax * 0.2);
    const minVal = Math.max(0, rawMin - span * 0.12);
    const maxVal = rawMax + span * 0.12;
    const range = maxVal - minVal || 1;

    const allTimestamps = allPoints.map((p) => new Date(`${p.date}T00:00:00Z`).getTime());
    const minTs = Math.min(...allTimestamps);
    const maxTs = Math.max(...allTimestamps);
    const tsSpan = maxTs - minTs;

    const mapCoords = (pts: ChartPoint[]) =>
      pts.map((pt, idx) => {
        let x: number;
        if (hasSecondary && tsSpan > 0) {
          const ts = new Date(`${pt.date}T00:00:00Z`).getTime();
          x = padLeft + ((ts - minTs) / tsSpan) * plotW;
        } else {
          x =
            pts.length === 1
              ? padLeft + plotW / 2
              : padLeft + (idx / (pts.length - 1)) * plotW;
        }
        const y = padTop + plotH - ((pt.value - minVal) / range) * plotH;
        return { x, y, ...pt };
      });

    const coords = mapCoords(data);
    const secondCoords = mapCoords(secondList);

    const buildPath = (pts: typeof coords) =>
      pts
        .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
        .join(' ');

    const linePath = buildPath(coords);
    const secondLinePath = buildPath(secondCoords);

    const areaPath =
      !hasSecondary && coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
        : '';

    const yTicks = [0, 0.5, 1].map((t) => {
      const val = minVal + (1 - t) * range;
      const y = padTop + t * plotH;
      return { y, label: Number.isInteger(val) ? String(val) : val.toFixed(1) };
    });

    const sortedDates = Array.from(new Set(allPoints.map((p) => p.date))).sort();
    const firstDate = sortedDates[0];
    const lastDate = sortedDates[sortedDates.length - 1];

    return {
      coords,
      secondCoords,
      linePath,
      secondLinePath,
      areaPath,
      yTicks,
      padLeft,
      padTop,
      plotW,
      plotH,
      firstDate,
      lastDate,
    };
  }, [data, secondaryData, hasSecondary, height, width]);

  if (!chart) {
    return (
      <View
        style={{
          height,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: spacing.lg,
        }}
      >
        <ThemedText variant="subheadline" color={colors.textSecondary}>
          Log completed workouts to see your progression graph.
        </ThemedText>
      </View>
    );
  }

  return (
    <View onLayout={onLayout} style={{ width: '100%', gap: 8 }}>
      {hasSecondary ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: strokeColor }} />
            <ThemedText variant="caption" color={colors.textSecondary}>
              {primaryLabel}
            </ThemedText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: secondStroke }} />
            <ThemedText variant="caption" color={colors.textSecondary}>
              {secondaryLabel}
            </ThemedText>
          </View>
        </View>
      ) : null}

      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={strokeColor} stopOpacity={isDark ? 0.38 : 0.25} />
            <Stop offset="65%" stopColor={isDark ? '#06132F' : colors.accentSoft} stopOpacity={0.14} />
            <Stop offset="100%" stopColor={colors.background} stopOpacity={0} />
          </LinearGradient>
        </Defs>

        {chart.yTicks.map((tick, idx) => (
          <React.Fragment key={idx}>
            <Line
              x1={chart.padLeft}
              y1={tick.y}
              x2={chart.padLeft + chart.plotW}
              y2={tick.y}
              stroke={colors.divider}
              strokeDasharray="3 4"
              strokeWidth={1}
            />
            <SvgText
              x={chart.padLeft - 6}
              y={tick.y + 4}
              fontSize={10}
              fill={colors.textSecondary}
              textAnchor="end"
            >
              {tick.label}
            </SvgText>
          </React.Fragment>
        ))}

        {chart.areaPath ? <Path d={chart.areaPath} fill="url(#areaGrad)" /> : null}

        {chart.coords.length > 1 ? (
          <>
            <Path
              d={chart.linePath}
              stroke={strokeColor}
              strokeWidth={6}
              strokeOpacity={0.22}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d={chart.linePath}
              stroke={hasSecondary ? strokeColor : '#38BDF8'}
              strokeWidth={2.5}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        ) : null}

        {chart.secondCoords.length > 1 ? (
          <Path
            d={chart.secondLinePath}
            stroke={secondStroke}
            strokeWidth={2.5}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {chart.coords.map((pt, idx) => {
          const isTerminal = !hasSecondary && idx === chart.coords.length - 1;
          if (isTerminal) {
            return (
              <React.Fragment key={`p-${pt.date}-${idx}`}>
                <Circle cx={pt.x} cy={pt.y} r={9} fill="#00A3FF" fillOpacity={0.26} />
                <Circle
                  cx={pt.x}
                  cy={pt.y}
                  r={4.5}
                  fill={colors.dotFill}
                  stroke={colors.accentText}
                  strokeWidth={2}
                />
              </React.Fragment>
            );
          }
          return (
            <Circle
              key={`p-${pt.date}-${idx}`}
              cx={pt.x}
              cy={pt.y}
              r={chart.coords.length <= 15 ? 3.5 : 2.5}
              fill={hasSecondary ? strokeColor : '#00A3FF'}
              stroke={colors.background}
              strokeWidth={1.5}
            />
          );
        })}

        {chart.secondCoords.map((pt, idx) => (
          <Circle
            key={`s-${pt.date}-${idx}`}
            cx={pt.x}
            cy={pt.y}
            r={chart.secondCoords.length <= 15 ? 4 : 2.5}
            fill={secondStroke}
            stroke={colors.background}
            strokeWidth={1.5}
          />
        ))}

        {chart.firstDate ? (
          <>
            <SvgText
              x={chart.padLeft}
              y={height - 6}
              fontSize={10}
              fill={colors.textSecondary}
              textAnchor="start"
            >
              {formatShortDate(chart.firstDate)}
            </SvgText>
            {chart.lastDate && chart.lastDate !== chart.firstDate ? (
              <SvgText
                x={chart.padLeft + chart.plotW}
                y={height - 6}
                fontSize={10}
                fill={colors.textSecondary}
                textAnchor="end"
              >
                {formatShortDate(chart.lastDate)} ({unitLabel})
              </SvgText>
            ) : (
              <SvgText
                x={chart.padLeft + chart.plotW}
                y={height - 6}
                fontSize={10}
                fill={colors.textSecondary}
                textAnchor="end"
              >
                {unitLabel}
              </SvgText>
            )}
          </>
        ) : null}
      </Svg>
    </View>
  );
}
