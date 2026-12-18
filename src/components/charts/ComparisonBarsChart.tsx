import React from 'react';
import { View } from 'react-native';
import { Card, ThemedText } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import type { MuscleSplitComparison, WeightUnit } from '@/types/models';
import { formatVolume } from '@/utils/units';

export interface TugOfWarRowItem {
  label: string;
  myValue: number;
  broValue: number;
  myFormatted: string;
  broFormatted: string;
}

export function TugOfWarCard({
  myName,
  broName,
  rows,
}: {
  myName: string;
  broName: string;
  rows: TugOfWarRowItem[];
}) {
  const { colors, radius, spacing } = useTheme();

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent }} />
          <ThemedText variant="subheadline">{myName}</ThemedText>
        </View>
        <ThemedText variant="caption" color={colors.textSecondary}>
          HEAD TO HEAD
        </ThemedText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <ThemedText variant="subheadline">{broName}</ThemedText>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.success }} />
        </View>
      </View>

      <View style={{ gap: spacing.md }}>
        {rows.map((row) => {
          const maxVal = Math.max(Math.abs(row.myValue), Math.abs(row.broValue), 1);
          const myPct = Math.max(0, Math.min(100, (Math.max(0, row.myValue) / maxVal) * 100));
          const broPct = Math.max(0, Math.min(100, (Math.max(0, row.broValue) / maxVal) * 100));
          const myLeads = row.myValue > row.broValue;
          const broLeads = row.broValue > row.myValue;

          return (
            <View key={row.label} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <ThemedText
                  variant="bodyMedium"
                  color={myLeads ? colors.accent : colors.textPrimary}
                  style={{ minWidth: 74 }}
                >
                  {row.myFormatted}
                </ThemedText>
                <ThemedText variant="caption" color={colors.textSecondary}>
                  {row.label}
                </ThemedText>
                <ThemedText
                  variant="bodyMedium"
                  color={broLeads ? colors.success : colors.textPrimary}
                  style={{ minWidth: 74, textAlign: 'right' }}
                >
                  {row.broFormatted}
                </ThemedText>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <View
                  style={{
                    flex: 1,
                    height: 8,
                    borderRadius: radius.pill,
                    backgroundColor: colors.surface,
                    overflow: 'hidden',
                    flexDirection: 'row',
                    justifyContent: 'flex-end',
                  }}
                >
                  <View
                    style={{
                      width: `${myPct}%`,
                      height: '100%',
                      borderRadius: radius.pill,
                      backgroundColor: myLeads ? colors.accent : colors.accentSoft,
                    }}
                  />
                </View>

                <View style={{ width: 2, height: 10, backgroundColor: colors.divider }} />

                <View
                  style={{
                    flex: 1,
                    height: 8,
                    borderRadius: radius.pill,
                    backgroundColor: colors.surface,
                    overflow: 'hidden',
                    flexDirection: 'row',
                    justifyContent: 'flex-start',
                  }}
                >
                  <View
                    style={{
                      width: `${broPct}%`,
                      height: '100%',
                      borderRadius: radius.pill,
                      backgroundColor: broLeads ? colors.success : colors.successSoft,
                    }}
                  />
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

export function MuscleSplitChart({
  data,
  myName,
  broName,
  unit,
  mode = 'sets',
}: {
  data: MuscleSplitComparison[];
  myName: string;
  broName: string;
  unit: WeightUnit;
  mode?: 'sets' | 'volume';
}) {
  const { colors, radius, spacing } = useTheme();
  const maxVal = Math.max(
    1,
    ...data.map((d) =>
      mode === 'sets' ? Math.max(d.mySets, d.broSets) : Math.max(d.myVolumeKg, d.broVolumeKg)
    )
  );

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <ThemedText variant="headline">Muscle Split ({mode === 'sets' ? 'Sets' : 'Volume'})</ThemedText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} />
            <ThemedText variant="micro" color={colors.textSecondary}>
              {myName}
            </ThemedText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success }} />
            <ThemedText variant="micro" color={colors.textSecondary}>
              {broName}
            </ThemedText>
          </View>
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        {data.map((item) => {
          const myVal = mode === 'sets' ? item.mySets : item.myVolumeKg;
          const broVal = mode === 'sets' ? item.broSets : item.broVolumeKg;
          const myW = Math.round((myVal / maxVal) * 100);
          const broW = Math.round((broVal / maxVal) * 100);

          return (
            <View key={item.category} style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <ThemedText variant="caption" color={colors.textPrimary}>
                  {item.category}
                </ThemedText>
                <ThemedText variant="micro" color={colors.textSecondary}>
                  {mode === 'sets'
                    ? `${item.mySets} vs ${item.broSets} sets`
                    : `${formatVolume(item.myVolumeKg, unit)} vs ${formatVolume(item.broVolumeKg, unit)}`}
                </ThemedText>
              </View>

              <View style={{ gap: 3 }}>
                <View
                  style={{
                    height: 6,
                    borderRadius: radius.pill,
                    backgroundColor: colors.surface,
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      width: `${myW}%`,
                      height: '100%',
                      borderRadius: radius.pill,
                      backgroundColor: colors.accent,
                    }}
                  />
                </View>
                <View
                  style={{
                    height: 6,
                    borderRadius: radius.pill,
                    backgroundColor: colors.surface,
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      width: `${broW}%`,
                      height: '100%',
                      borderRadius: radius.pill,
                      backgroundColor: colors.success,
                    }}
                  />
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </Card>
  );
}
