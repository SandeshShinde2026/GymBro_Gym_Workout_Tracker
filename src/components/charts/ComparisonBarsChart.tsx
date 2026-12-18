import React from 'react';
import { Pressable, View } from 'react-native';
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
          <View style={{ width: 9, height: 9, borderRadius: 4.5, backgroundColor: colors.accent }} />
          <ThemedText variant="subheadline" numberOfLines={1}>
            {myName}
          </ThemedText>
        </View>
        <ThemedText variant="micro" color={colors.textTertiary} style={{ letterSpacing: 0.6 }}>
          OVERVIEW
        </ThemedText>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6, flex: 1 }}>
          <ThemedText variant="subheadline" numberOfLines={1}>
            {broName}
          </ThemedText>
          <View style={{ width: 9, height: 9, borderRadius: 4.5, backgroundColor: colors.success }} />
        </View>
      </View>

      <View style={{ gap: 14 }}>
        {rows.map((row) => {
          const maxVal = Math.max(Math.abs(row.myValue), Math.abs(row.broValue), 1);
          const myPct = Math.max(0, Math.min(100, (Math.max(0, row.myValue) / maxVal) * 100));
          const broPct = Math.max(0, Math.min(100, (Math.max(0, row.broValue) / maxVal) * 100));
          const myLeads = row.myValue > row.broValue;
          const broLeads = row.broValue > row.myValue;

          return (
            <View key={row.label} style={{ gap: 7 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <ThemedText
                  variant="headline"
                  color={myLeads ? colors.accent : colors.textPrimary}
                  style={{ minWidth: 72, fontSize: 16 }}
                >
                  {row.myFormatted}
                </ThemedText>
                <ThemedText variant="caption" color={colors.textSecondary}>
                  {row.label}
                </ThemedText>
                <ThemedText
                  variant="headline"
                  color={broLeads ? colors.success : colors.textPrimary}
                  style={{ minWidth: 72, textAlign: 'right', fontSize: 16 }}
                >
                  {row.broFormatted}
                </ThemedText>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View
                  style={{
                    flex: 1,
                    height: 7,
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

                <View
                  style={{
                    flex: 1,
                    height: 7,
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
  onModeChange,
}: {
  data: MuscleSplitComparison[];
  myName: string;
  broName: string;
  unit: WeightUnit;
  mode?: 'sets' | 'volume';
  onModeChange?: (nextMode: 'sets' | 'volume') => void;
}) {
  const { colors, radius, spacing } = useTheme();
  const activeRows = data.filter((d) =>
    mode === 'sets' ? d.mySets > 0 || d.broSets > 0 : d.myVolumeKg > 0 || d.broVolumeKg > 0
  );
  const emptyMuscles = data
    .filter((d) => !(mode === 'sets' ? d.mySets > 0 || d.broSets > 0 : d.myVolumeKg > 0 || d.broVolumeKg > 0))
    .map((d) => d.category);
  const rowsToShow = activeRows.length > 0 ? activeRows : data;
  const maxVal = Math.max(
    1,
    ...rowsToShow.map((d) =>
      mode === 'sets' ? Math.max(d.mySets, d.broSets) : Math.max(d.myVolumeKg, d.broVolumeKg)
    )
  );

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flex: 1, gap: 3 }}>
          <ThemedText variant="headline">Muscles Trained</ThemedText>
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

        {onModeChange ? (
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: colors.background,
              borderRadius: radius.pill,
              padding: 3,
              gap: 2,
            }}
          >
            {(['sets', 'volume'] as const).map((m) => {
              const active = mode === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => onModeChange(m)}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: radius.pill,
                    backgroundColor: active ? colors.accent : 'transparent',
                  }}
                >
                  <ThemedText
                    variant="micro"
                    color={active ? colors.onAccent : colors.textSecondary}
                  >
                    {m === 'sets' ? 'Sets' : 'Volume'}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>

      <View style={{ gap: spacing.sm }}>
        {rowsToShow.map((item) => {
          const myVal = mode === 'sets' ? item.mySets : item.myVolumeKg;
          const broVal = mode === 'sets' ? item.broSets : item.broVolumeKg;
          const myW = Math.round((myVal / maxVal) * 100);
          const broW = Math.round((broVal / maxVal) * 100);

          return (
            <View key={item.category} style={{ gap: 5 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <ThemedText variant="bodyMedium" color={colors.textPrimary}>
                  {item.category}
                </ThemedText>
                <ThemedText variant="caption" color={colors.textSecondary}>
                  {mode === 'sets'
                    ? `${item.mySets} vs ${item.broSets} sets`
                    : `${formatVolume(item.myVolumeKg, unit)} vs ${formatVolume(item.broVolumeKg, unit)}`}
                </ThemedText>
              </View>

              <View style={{ gap: 4 }}>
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

      {activeRows.length > 0 && emptyMuscles.length > 0 ? (
        <ThemedText variant="micro" color={colors.textTertiary}>
          Not trained yet: {emptyMuscles.join(' · ')}
        </ThemedText>
      ) : null}
    </Card>
  );
}
