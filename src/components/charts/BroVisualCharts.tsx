import React from 'react';
import { ScrollView, View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { Card, ThemedText } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import type { ExerciseBattleRow, WeightUnit } from '@/types/models';
import { formatWeight, toDisplayWeight } from '@/utils/units';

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

  const items = battles.filter((b) => b.myMaxWeightKg > 0 || b.broMaxWeightKg > 0);
  if (items.length === 0) return null;

  const maxKg = Math.max(
    1,
    ...items.map((b) =>
      Math.max(toDisplayWeight(b.myMaxWeightKg, unit, 1), toDisplayWeight(b.broMaxWeightKg, unit, 1))
    )
  );
  const chartHeight = 136;
  const groupWidth = 76;
  const barWidth = 18;
  const totalWidth = Math.max(280, items.length * groupWidth);

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ gap: 2 }}>
          <ThemedText variant="headline">Lifts Side-by-Side</ThemedText>
          <ThemedText variant="caption" color={colors.textSecondary}>
            Best weight per exercise ({unit}) · {items.length} total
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

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Svg width={totalWidth} height={chartHeight + 28}>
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
      </ScrollView>
    </Card>
  );
}
