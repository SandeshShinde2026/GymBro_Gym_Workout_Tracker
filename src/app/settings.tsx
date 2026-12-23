import React, { useState } from 'react';
import { Alert, Pressable, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Button, Card, ConfirmDialog, ScreenContainer, ThemedText } from '@/components/ui';
import { userRepository } from '@/database/repositories/userRepository';
import { exportUserWorkoutData } from '@/services/exportService';
import { notificationService } from '@/services/notificationService';
import { syncService } from '@/services/syncService';
import { useAuthStore } from '@/store/useAuthStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { useSyncStore } from '@/store/useSyncStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { ThemePreference } from '@/types/models';

const REST_PRESETS = [30, 60, 90, 120, 180];

export default function SettingsScreen() {
  const { colors, radius, spacing } = useTheme();
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const saveThemePreference = useAuthStore((s) => s.saveThemePreference);
  const deleteAccount = useAuthStore((s) => s.deleteLocalAndRemoteAccount);

  const themePreference = usePreferencesStore((s) => s.themePreference);
  const defaultRestSeconds = usePreferencesStore((s) => s.defaultRestSeconds);
  const autoStartRestTimer = usePreferencesStore((s) => s.autoStartRestTimer);
  const notifications = usePreferencesStore((s) => s.notifications);
  const setDefaultRestSeconds = usePreferencesStore((s) => s.setDefaultRestSeconds);
  const setAutoStartRestTimer = usePreferencesStore((s) => s.setAutoStartRestTimer);
  const updateNotificationSettings = usePreferencesStore((s) => s.updateNotificationSettings);

  const syncStatus = useSyncStore((s) => s.status);
  const pendingCount = useSyncStore((s) => s.pendingCount);
  const lastSyncedAt = useSyncStore((s) => s.lastSyncedAt);
  const lastError = useSyncStore((s) => s.lastError);

  const [exporting, setExporting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSelectRest = async (seconds: number) => {
    setDefaultRestSeconds(seconds);
    await userRepository.setPreference('default_rest_seconds', String(seconds));
  };

  const handleToggleAutoRest = async (val: boolean) => {
    setAutoStartRestTimer(val);
    await userRepository.setPreference('auto_start_rest_timer', String(val));
  };

  const handleNotifToggle = async (
    key: 'restTimerAlerts' | 'workoutReminders' | 'goalAchievements' | 'activityReminders',
    val: boolean
  ) => {
    if (val) {
      await notificationService.requestPermissions();
    }
    const next = { ...notifications, [key]: val };
    updateNotificationSettings({ [key]: val });
    await userRepository.setPreference('notification_settings', JSON.stringify(next));
    if (key === 'workoutReminders') {
      await notificationService.scheduleDailyWorkoutReminder(
        next.reminderHour,
        next.reminderMinute,
        val
      );
    }
  };

  const handleExport = async () => {
    if (!user) return;
    setExporting(true);
    try {
      const path = await exportUserWorkoutData(user.id);
      Alert.alert('Export Ready', `Saved export to ${path}`);
    } catch (err) {
      Alert.alert('Export Failed', err instanceof Error ? err.message : 'Unable to export data');
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
      setConfirmDelete(false);
      router.replace('/(auth)/sign-in');
    } catch (err) {
      Alert.alert('Deletion Error', err instanceof Error ? err.message : 'Could not delete account');
    } finally {
      setDeleting(false);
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
        <ThemedText variant="headline">Settings</ThemedText>
        <View style={{ width: 56 }} />
      </View>

      {/* Appearance */}
      <Card style={{ gap: spacing.md }}>
        <ThemedText variant="headline">Appearance</ThemedText>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          {(['system', 'light', 'dark'] as ThemePreference[]).map((mode) => {
            const selected = themePreference === mode;
            return (
              <Pressable
                key={mode}
                onPress={() => void saveThemePreference(mode)}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: radius.md,
                  alignItems: 'center',
                  backgroundColor: selected ? colors.accent : colors.background,
                  borderWidth: 1,
                  borderColor: selected ? colors.accent : colors.border,
                }}
              >
                <ThemedText
                  variant="subheadline"
                  color={selected ? colors.onAccent : colors.textPrimary}
                >
                  {mode.charAt(0).toUpperCase() + mode.slice(1)}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {/* Rest Timer */}
      <Card style={{ gap: spacing.md }}>
        <ThemedText variant="headline">Rest Timer</ThemedText>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <ThemedText variant="body">Auto-start after set completion</ThemedText>
          <Switch
            value={autoStartRestTimer}
            onValueChange={(v) => void handleToggleAutoRest(v)}
            trackColor={{ true: colors.accent }}
          />
        </View>
        <ThemedText variant="caption" color={colors.textSecondary}>
          Default Rest Duration
        </ThemedText>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {REST_PRESETS.map((sec) => (
            <Pressable
              key={sec}
              onPress={() => void handleSelectRest(sec)}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: radius.sm,
                alignItems: 'center',
                backgroundColor: defaultRestSeconds === sec ? colors.accent : colors.background,
              }}
            >
              <ThemedText
                variant="caption"
                color={defaultRestSeconds === sec ? colors.onAccent : colors.textSecondary}
              >
                {sec}s
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </Card>

      {/* Notifications */}
      <Card style={{ gap: spacing.md }}>
        <ThemedText variant="headline">Notifications</ThemedText>
        {(
          [
            { key: 'restTimerAlerts', label: 'Rest Timer Alerts' },
            { key: 'goalAchievements', label: 'Goal Achievements' },
            { key: 'workoutReminders', label: 'Daily Workout Reminder' },
            { key: 'activityReminders', label: 'Activity Reminders' },
          ] as const
        ).map((item) => (
          <View
            key={item.key}
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <ThemedText variant="body">{item.label}</ThemedText>
            <Switch
              value={notifications[item.key]}
              onValueChange={(v) => void handleNotifToggle(item.key, v)}
              trackColor={{ true: colors.accent }}
            />
          </View>
        ))}
      </Card>

      {/* Synchronization */}
      <Card style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <ThemedText variant="headline">Cloud Sync</ThemedText>
          <Badge
            label={syncStatus.toUpperCase()}
            tone={syncStatus === 'synced' ? 'success' : syncStatus === 'error' ? 'danger' : 'neutral'}
          />
        </View>
        <ThemedText variant="caption" color={colors.textSecondary}>
          Pending offline changes: {pendingCount}
          {lastSyncedAt ? ` · Last synced ${lastSyncedAt.slice(0, 16).replace('T', ' ')}` : ''}
        </ThemedText>
        {lastError ? (
          <ThemedText variant="caption" color={colors.danger}>
            {lastError}
          </ThemedText>
        ) : null}
        <Button
          title="Sync Now"
          variant="secondary"
          size="sm"
          onPress={() => {
            if (user) void syncService.syncNow(user.id);
          }}
        />
        <Button
          title="Force Re-upload Local Data"
          variant="ghost"
          size="sm"
          onPress={async () => {
            if (!user) return;
            const queued = await syncService.requeueAllLocalData(user.id);
            Alert.alert('Cloud Sync', `Queued ${queued} local records for upload.`);
          }}
        />
      </Card>

      {/* Legal & Health Disclosures */}
      <Card style={{ gap: spacing.sm }}>
        <ThemedText variant="headline">Legal & Compliance</ThemedText>
        <Button
          title="Privacy Policy"
          variant="secondary"
          size="sm"
          onPress={() => router.push('/legal/privacy' as never)}
        />
        <Button
          title="Terms of Service"
          variant="secondary"
          size="sm"
          onPress={() => router.push('/legal/terms' as never)}
        />
        <Button
          title="Health & Step Data Usage"
          variant="ghost"
          size="sm"
          onPress={() => router.push('/steps/privacy-rationale' as never)}
        />
      </Card>

      {/* Data & Account */}
      <Card style={{ gap: spacing.md }}>
        <ThemedText variant="headline">Data & Privacy</ThemedText>
        <Button
          title="Export Personal Data (JSON)"
          variant="secondary"
          loading={exporting}
          onPress={() => void handleExport()}
        />
        <Button
          title="Sign Out"
          variant="secondary"
          onPress={async () => {
            await signOut();
            router.replace('/(auth)/sign-in');
          }}
        />
        <Button
          title="Delete Account"
          variant="danger"
          loading={deleting}
          onPress={() => setConfirmDelete(true)}
        />
      </Card>

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete Account?"
        message="This permanently removes your workouts, PRs, goals, and profile from this device and the cloud."
        confirmLabel="Delete Forever"
        destructive
        onConfirm={() => void handleDeleteAccount()}
        onCancel={() => setConfirmDelete(false)}
      />
    </ScreenContainer>
  );
}
