import React, { useId, useMemo, useState } from 'react';
import { LayoutChangeEvent, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import type { ChartPoint } from '@/components/charts/ProgressionChart';
import { useTheme } from '@/theme/ThemeProvider';

export function StrengthSparkline({
  data,
  height = 88,
}: {
  data: ChartPoint[];
  height?: number;
}) {
  const { colors, isDark } = useTheme();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [width, setWidth] = useState(220);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && w !== width) setWidth(w);
  };

  const geometry = useMemo(() => {
    const pts =
      data.length >= 2
        ? data
        : data.length === 1
          ? [
              { date: data[0].date, value: data[0].value * 0.96 },
              { date: data[0].date, value: data[0].value },
            ]
          : [];
    if (pts.length === 0) return null;

    const padX = 8;
    const padTop = 12;
    const padBottom = 10;
    const plotW = Math.max(40, width - padX * 2);
    const plotH = Math.max(24, height - padTop - padBottom);

    const vals = pts.map((p) => p.value);
    const minVal = Math.min(...vals);
    const maxVal = Math.max(...vals);
    const span = maxVal - minVal || Math.max(1, maxVal * 0.15);
    const low = minVal - span * 0.15;
    const high = maxVal + span * 0.12;
    const range = high - low || 1;

    const coords = pts.map((p, i) => ({
      x: padX + (i / Math.max(1, pts.length - 1)) * plotW,
      y: padTop + plotH - ((p.value - low) / range) * plotH,
    }));

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const last = coords[coords.length - 1];
    const first = coords[0];
    const areaPath = `${linePath} L ${last.x.toFixed(1)} ${(padTop + plotH + 6).toFixed(1)} L ${first.x.toFixed(1)} ${(padTop + plotH + 6).toFixed(1)} Z`;

    return { coords, linePath, areaPath, last };
  }, [data, height, width]);

  if (!geometry) return null;

  return (
    <View onLayout={onLayout} style={{ width: '100%', height }}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={`sparkGrad_${uid}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={colors.accent} stopOpacity={isDark ? 0.5 : 0.28} />
            <Stop offset="55%" stopColor={isDark ? '#003B9E' : colors.accentSoft} stopOpacity={0.22} />
            <Stop offset="100%" stopColor={colors.background} stopOpacity={0} />
          </LinearGradient>
        </Defs>

        <Path d={geometry.areaPath} fill={`url(#sparkGrad_${uid})`} />

        <Path
          d={geometry.linePath}
          stroke="#075BFF"
          strokeWidth={5}
          strokeOpacity={0.28}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <Path
          d={geometry.linePath}
          stroke="#38BDF8"
          strokeWidth={2.5}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {geometry.coords.map((pt, idx) => {
          const isLast = idx === geometry.coords.length - 1;
          if (isLast) {
            return (
              <React.Fragment key={idx}>
                <Circle cx={pt.x} cy={pt.y} r={9} fill="#00A3FF" fillOpacity={0.25} />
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
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r={3}
              fill={colors.accentText}
              stroke={colors.background}
              strokeWidth={1.2}
            />
          );
        })}
      </Svg>
    </View>
  );
}
