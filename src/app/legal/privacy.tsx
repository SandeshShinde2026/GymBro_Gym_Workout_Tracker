import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Card, ScreenContainer, ThemedText } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';

const SECTIONS = [
  {
    title: '1. Data We Collect',
    body: 'Account email, display name, optional @username, workout logs (exercises, sets, reps, weights, PRs, templates, weekly plans), optional body weight, and daily step counts.',
  },
  {
    title: '2. Apple HealthKit & Android Health Connect',
    body: 'With your permission, GymBroz reads daily step counts from Apple HealthKit / CoreMotion (iOS) and reads/writes Steps in Android Health Connect alongside the built-in hardware step counter. Health data is used strictly for in-app fitness tracking and GymBro comparisons — never for advertising or sold to data brokers.',
  },
  {
    title: '3. GymBros Social Sharing',
    body: 'Your training metrics and step totals are visible only to GymBros you explicitly accept, and only while Share Stats is enabled in Profile. You can remove, block, or report any user anytime.',
  },
  {
    title: '4. Storage & Deletion',
    body: 'Workouts are stored locally in SQLite and synced over HTTPS to Supabase PostgreSQL protected by Row Level Security (RLS). You can export your JSON data or permanently delete your account and cloud records anytime from Settings.',
  },
];

export default function PrivacyPolicyScreen() {
  const { colors, spacing } = useTheme();

  return (
    <ScreenContainer scroll contentContainerStyle={{ gap: spacing.lg, paddingTop: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.accentText} />
        </Pressable>
        <ThemedText variant="title2">Privacy Policy</ThemedText>
      </View>

      <ThemedText variant="caption" color={colors.textSecondary}>
        Effective Date: December 23, 2026
      </ThemedText>

      {SECTIONS.map((s) => (
        <Card key={s.title} style={{ gap: 6 }}>
          <ThemedText variant="headline">{s.title}</ThemedText>
          <ThemedText variant="body" color={colors.textSecondary}>
            {s.body}
          </ThemedText>
        </Card>
      ))}
    </ScreenContainer>
  );
}
