import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, ScreenContainer, ThemedText } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';

export default function HealthPermissionsRationaleScreen() {
  const { colors, spacing } = useTheme();

  return (
    <ScreenContainer scroll contentContainerStyle={{ gap: spacing.lg, paddingTop: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.accentText} />
        </Pressable>
        <ThemedText variant="title2">Health & Step Data</ThemedText>
      </View>

      <Card style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Ionicons name="footsteps" size={22} color={colors.accentText} />
          <ThemedText variant="headline">Why GymBroz Requests Step Access</ThemedText>
        </View>
        <ThemedText variant="body" color={colors.textSecondary}>
          GymBroz reads your daily step count from Apple HealthKit (iOS) or Android Health Connect
          and your device&apos;s hardware step sensor to display your daily movement goal, streaks,
          and step comparisons with accepted GymBros.
        </ThemedText>
        <ThemedText variant="body" color={colors.textSecondary}>
          On Android, GymBroz may also write hardware-recorded step buckets back to Health Connect
          so your daily activity stays synchronized without double-counting.
        </ThemedText>
        <ThemedText variant="bodyMedium">
          Your health and step data is never used for advertising or sold to third parties.
        </ThemedText>
      </Card>

      <Button
        title="Read Full Privacy Policy"
        variant="secondary"
        onPress={() => router.push('/legal/privacy' as never)}
      />
    </ScreenContainer>
  );
}
