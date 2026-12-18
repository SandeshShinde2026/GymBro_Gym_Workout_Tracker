import React, { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { useRestTimerStore } from '@/store/useRestTimerStore';
import { formatDurationSeconds } from '@/utils/dates';

const PRESETS = [30, 60, 90, 120, 180];

export function RestTimerBanner() {
  const { colors, radius, spacing } = useTheme();
  const isActive = useRestTimerStore((s) => s.isActive);
  const remainingSeconds = useRestTimerStore((s) => s.remainingSeconds);
  const totalSeconds = useRestTimerStore((s) => s.totalSeconds);
  const adjustTimer = useRestTimerStore((s) => s.adjustTimer);
  const restartTimer = useRestTimerStore((s) => s.restartTimer);
  const skipTimer = useRestTimerStore((s) => s.skipTimer);
  const startTimer = useRestTimerStore((s) => s.startTimer);
  const tick = useRestTimerStore((s) => s.tick);

  useEffect(() => {
    if (!isActive) return;
    const id = setInterval(() => tick(), 500);
    return () => clearInterval(id);
  }, [isActive, tick]);

  if (!isActive) return null;

  const progress = totalSeconds > 0 ? Math.min(1, remainingSeconds / totalSeconds) : 0;

  return (
    <View
      style={{
        backgroundColor: colors.surfaceElevated,
        borderTopWidth: 1,
        borderColor: colors.divider,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        gap: spacing.sm,
      }}
    >
      <View
        style={{
          height: 4,
          backgroundColor: colors.surface,
          borderRadius: radius.pill,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            height: '100%',
            width: `${Math.round(progress * 100)}%`,
            backgroundColor: colors.accent,
          }}
        />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="timer-outline" size={20} color={colors.accent} />
          <ThemedText variant="title2" style={{ fontVariant: ['tabular-nums'] }}>
            {formatDurationSeconds(remainingSeconds)}
          </ThemedText>
          <ThemedText variant="caption" color={colors.textSecondary}>
            Rest
          </ThemedText>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            onPress={() => adjustTimer(-15)}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: radius.sm,
              backgroundColor: colors.surface,
            }}
          >
            <ThemedText variant="caption">-15s</ThemedText>
          </Pressable>
          <Pressable
            onPress={() => adjustTimer(15)}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: radius.sm,
              backgroundColor: colors.surface,
            }}
          >
            <ThemedText variant="caption">+15s</ThemedText>
          </Pressable>
          <Pressable
            onPress={restartTimer}
            accessibilityLabel="Restart rest timer"
            style={{
              paddingHorizontal: 8,
              paddingVertical: 6,
              borderRadius: radius.sm,
              backgroundColor: colors.surface,
            }}
          >
            <Ionicons name="refresh" size={16} color={colors.textPrimary} />
          </Pressable>
          <Pressable
            onPress={skipTimer}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: radius.sm,
              backgroundColor: colors.accentSoft,
            }}
          >
            <ThemedText variant="caption" color={colors.accent}>
              Skip
            </ThemedText>
          </Pressable>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 6 }}>
        {PRESETS.map((sec) => (
          <Pressable
            key={sec}
            onPress={() => startTimer(sec)}
            style={{
              flex: 1,
              paddingVertical: 5,
              borderRadius: radius.sm,
              alignItems: 'center',
              backgroundColor: totalSeconds === sec ? colors.accentSoft : colors.surface,
            }}
          >
            <ThemedText
              variant="micro"
              color={totalSeconds === sec ? colors.accent : colors.textSecondary}
            >
              {sec}s
            </ThemedText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
