import React, { useState } from 'react';
import { Alert, Pressable, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Input, ScreenContainer, ThemedText } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuthStore } from '@/store/useAuthStore';
import { isValidUsername, normalizeUsername } from '@/services/comparisonMetrics';
import type { WeightUnit } from '@/types/models';

const COMMON_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

export default function ProfileScreen() {
  const { colors, spacing, radius } = useTheme();
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [shareStatsWithBros, setShareStatsWithBros] = useState(user?.shareStatsWithBros ?? true);
  const [preferredUnit, setPreferredUnit] = useState<WeightUnit>(user?.preferredUnit ?? 'kg');
  const [heightCm, setHeightCm] = useState(user?.heightCm ? String(user.heightCm) : '');
  const [timezone, setTimezone] = useState(user?.timezone ?? 'UTC');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const trimmedName = displayName.trim();
    if (trimmedName.length < 2) {
      Alert.alert('Invalid Name', 'Please enter at least 2 characters.');
      return;
    }
    const cleanUsername = normalizeUsername(username);
    if (username.trim().length > 0 && !isValidUsername(cleanUsername)) {
      Alert.alert(
        'Invalid Username',
        'Username must be 3–24 characters using only letters, numbers, and underscores.'
      );
      return;
    }
    const parsedHeight = heightCm.trim() ? Number(heightCm) : null;
    if (parsedHeight !== null && (!Number.isFinite(parsedHeight) || parsedHeight <= 0)) {
      Alert.alert('Invalid Height', 'Enter height in cm as a positive number.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        displayName: trimmedName,
        username: cleanUsername || user?.username || null,
        shareStatsWithBros,
        preferredUnit,
        heightCm: parsedHeight,
        timezone,
      });
      Alert.alert('Saved', 'Your fitness profile has been updated.');
      router.back();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer scroll contentContainerStyle={{ gap: spacing.lg, paddingTop: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable
          onPress={() => router.back()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 }}
        >
          <Ionicons name="chevron-back" size={22} color={colors.accent} />
          <ThemedText variant="bodyMedium" color={colors.accent}>
            Back
          </ThemedText>
        </Pressable>
        <ThemedText variant="headline">Profile</ThemedText>
        <Pressable
          onPress={() => router.push('/settings')}
          accessibilityLabel="App Settings"
          style={{
            minWidth: 44,
            minHeight: 44,
            alignItems: 'flex-end',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="settings-outline" size={22} color={colors.textPrimary} />
        </Pressable>
      </View>

      <Card style={{ gap: spacing.md }}>
        <Input label="Email" value={user?.email ?? ''} editable={false} />
        <Input
          label="Display Name"
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Athlete"
        />
        <Input
          label="GymBro Handle (@username)"
          value={username}
          onChangeText={(text) => setUsername(text.replace(/^@+/, '').toLowerCase())}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="e.g. sandesh_lifts"
        />
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: 4,
            gap: spacing.md,
          }}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <ThemedText variant="subheadline">Share Stats with Gym Bros</ThemedText>
            <ThemedText variant="caption" color={colors.textSecondary}>
              Allow accepted Gym Bros to compare your workouts, PRs, and streaks.
            </ThemedText>
          </View>
          <Switch
            value={shareStatsWithBros}
            onValueChange={setShareStatsWithBros}
            trackColor={{ false: colors.border, true: colors.accent }}
          />
        </View>
        <Input
          label="Height (cm)"
          value={heightCm}
          onChangeText={setHeightCm}
          keyboardType="decimal-pad"
          placeholder="178"
        />

        <View style={{ gap: 6 }}>
          <ThemedText variant="subheadline" color={colors.textSecondary}>
            Preferred Weight Unit
          </ThemedText>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {(['kg', 'lbs'] as const).map((unit) => {
              const selected = preferredUnit === unit;
              return (
                <Pressable
                  key={unit}
                  onPress={() => setPreferredUnit(unit)}
                  style={{
                    flex: 1,
                    height: 44,
                    borderRadius: radius.md,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: selected ? colors.accent : colors.background,
                    borderWidth: 1,
                    borderColor: selected ? colors.accent : colors.border,
                  }}
                >
                  <ThemedText
                    variant="bodyMedium"
                    color={selected ? colors.onAccent : colors.textPrimary}
                  >
                    {unit.toUpperCase()}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <ThemedText variant="subheadline" color={colors.textSecondary}>
            Timezone ({timezone})
          </ThemedText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {Array.from(new Set([timezone, ...COMMON_TIMEZONES])).map((tz) => {
              const selected = timezone === tz;
              return (
                <Pressable
                  key={tz}
                  onPress={() => setTimezone(tz)}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    borderRadius: radius.pill,
                    backgroundColor: selected ? colors.accentSoft : colors.background,
                    borderWidth: 1,
                    borderColor: selected ? colors.accent : colors.border,
                  }}
                >
                  <ThemedText
                    variant="caption"
                    color={selected ? colors.accent : colors.textSecondary}
                  >
                    {tz}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Card>

      <Button title="Save Profile" onPress={handleSave} loading={saving} size="lg" />

      <Button
        title="7-Day Weekly Plan"
        variant="secondary"
        onPress={() => router.push('/weekly-plan')}
      />
    </ScreenContainer>
  );
}
