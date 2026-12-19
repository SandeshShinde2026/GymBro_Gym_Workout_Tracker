import React from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, Card, ThemedText } from '@/components/ui';
import { stepService, type StepAvailability } from '@/services/stepService';
import { useTheme } from '@/theme/ThemeProvider';

export function StepCounterCard({
  steps,
  goal,
  availability,
  syncing,
  onRequestAccess,
  onPressCard,
}: {
  steps: number;
  goal: number;
  availability: StepAvailability | null;
  syncing?: boolean;
  onRequestAccess: () => void;
  onPressCard?: () => void;
}) {
  const { colors, radius } = useTheme();
  const safeGoal = Math.max(1, goal);
  const ratio = Math.min(1, steps / safeGoal);
  const percent = Math.round(ratio * 100);
  const remaining = Math.max(0, safeGoal - steps);
  const goalReached = steps >= safeGoal;

  if (availability && availability.permissionStatus !== 'granted') {
    const isNeedsHc = availability.permissionStatus === 'needs_health_connect_install';
    return (
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: colors.accentSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="footsteps-outline" size={17} color={colors.accentText} />
            </View>
            <View>
              <ThemedText variant="headline">Always-On Step Counter</ThemedText>
              <ThemedText variant="caption" color={colors.textSecondary}>
                {Platform.OS === 'ios'
                  ? 'Syncs automatically with Apple Health & Fitness'
                  : 'Uses built-in step sensor & Health Connect'}
              </ThemedText>
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button
            title={
              isNeedsHc
                ? 'Install Health Connect'
                : Platform.OS === 'ios'
                  ? 'Connect Apple Health'
                  : 'Enable Step Tracking'
            }
            size="sm"
            onPress={() => {
              if (isNeedsHc) {
                stepService.openHealthConnectStore();
              } else {
                onRequestAccess();
              }
            }}
            style={{ flex: 1 }}
          />
        </View>
      </Card>
    );
  }

  return (
    <Card onPress={onPressCard} style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: 15,
              backgroundColor: goalReached ? colors.successSoft : colors.accentSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons
              name="footsteps"
              size={16}
              color={goalReached ? colors.success : colors.accentText}
            />
          </View>
          <ThemedText variant="headline">Daily Steps</ThemedText>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Badge
            label={goalReached ? 'Goal Met' : `${percent}%`}
            tone={goalReached ? 'success' : 'accent'}
          />
          {onPressCard ? (
            <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
          ) : null}
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <ThemedText variant="title1" style={{ fontVariant: ['tabular-nums'] }}>
            {steps.toLocaleString()}
          </ThemedText>
          <ThemedText variant="caption" color={colors.textSecondary}>
            / {safeGoal.toLocaleString()} steps
          </ThemedText>
        </View>
        <ThemedText variant="caption" color={colors.textSecondary}>
          {syncing
            ? 'Syncing...'
            : goalReached
              ? 'Target achieved'
              : `${remaining.toLocaleString()} left`}
        </ThemedText>
      </View>

      <View
        style={{
          height: 8,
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
            backgroundColor: goalReached ? colors.success : colors.accent,
          }}
        />
      </View>
    </Card>
  );
}
