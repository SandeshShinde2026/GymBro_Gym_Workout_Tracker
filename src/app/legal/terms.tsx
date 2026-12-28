import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Card, ScreenContainer, ThemedText } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';

const SECTIONS = [
  {
    title: '1. Fitness & Medical Disclaimer',
    body: 'GymBroz is a personal workout and step-tracking journal for informational purposes only. It does not provide medical advice, diagnosis, or treatment. Consult a qualified professional before starting any exercise program.',
  },
  {
    title: '2. Accounts & Community Conduct',
    body: 'Do not use offensive or impersonating usernames/display names, and do not abuse friend requests. You can block or report any user directly from their GymBro screen.',
  },
  {
    title: '3. Data Ownership & Deletion',
    body: 'You retain full ownership of the workouts and step data you record. You can export your data as JSON or permanently delete your account anytime in Settings.',
  },
];

export default function TermsOfServiceScreen() {
  const { colors, spacing } = useTheme();

  return (
    <ScreenContainer scroll contentContainerStyle={{ gap: spacing.lg, paddingTop: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.accentText} />
        </Pressable>
        <ThemedText variant="title2">Terms of Service</ThemedText>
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
