import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { Button, Card, ScreenContainer, ThemedText } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuthStore } from '@/store/useAuthStore';

const resetSchema = z
  .object({
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ResetForm = z.infer<typeof resetSchema>;

export default function ResetPasswordScreen() {
  const { colors, spacing } = useTheme();
  const updatePassword = useAuthStore((s) => s.updatePassword);
  const setPasswordRecovery = useAuthStore((s) => s.setPasswordRecovery);
  const [saving, setSaving] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetForm>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: ResetForm) => {
    setSaving(true);
    try {
      await updatePassword(values.password);
      Alert.alert('Password Updated', 'Your password has been updated successfully.', [
        { text: 'Continue', onPress: () => router.replace('/(tabs)') },
      ]);
    } catch (err) {
      Alert.alert('Update Failed', err instanceof Error ? err.message : 'Unable to update password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer
      scroll
      ambientVariant="home"
      edges={['top', 'bottom']}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: 'center',
        paddingVertical: spacing.xl,
        gap: spacing.xl,
      }}
    >
      <View style={{ gap: spacing.xs }}>
        <ThemedText variant="largeTitle">Set New Password</ThemedText>
        <ThemedText variant="body" color={colors.textSecondary}>
          Choose a strong password for your GymBroz account.
        </ThemedText>
      </View>

      <Card elevated style={{ gap: spacing.md }}>
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <PasswordInput
              label="New Password"
              autoComplete="new-password"
              placeholder="Minimum 6 characters"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              error={errors.password?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="confirmPassword"
          render={({ field: { onChange, onBlur, value } }) => (
            <PasswordInput
              label="Confirm Password"
              autoComplete="new-password"
              placeholder="Re-enter password"
              onBlur={onBlur}
              onChangeText={onChange}
              onSubmitEditing={() => void handleSubmit(onSubmit)()}
              value={value}
              error={errors.confirmPassword?.message}
            />
          )}
        />

        <Button
          title="Update Password"
          onPress={handleSubmit(onSubmit)}
          loading={saving}
          size="lg"
        />

        <Button
          title="Cancel"
          variant="ghost"
          onPress={() => {
            setPasswordRecovery(false);
            router.replace('/(auth)/sign-in');
          }}
        />
      </Card>
    </ScreenContainer>
  );
}
