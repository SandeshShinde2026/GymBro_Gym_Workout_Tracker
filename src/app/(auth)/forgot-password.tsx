import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Card, Input, ScreenContainer, ThemedText } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuthStore } from '@/store/useAuthStore';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
});

export default function ForgotPasswordScreen() {
  const { colors, spacing } = useTheme();
  const resetPassword = useAuthStore((s) => s.resetPassword);
  const [sending, setSending] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<{ email: string }>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: { email: string }) => {
    setSending(true);
    try {
      await resetPassword(values.email);
      Alert.alert(
        'Reset Email Sent',
        'Check your inbox for instructions to reset your password.',
        [{ text: 'Back to Sign In', onPress: () => router.back() }]
      );
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not send reset email');
    } finally {
      setSending(false);
    }
  };

  return (
    <ScreenContainer scroll contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: spacing.xl }}>
      <View style={{ gap: spacing.xs }}>
        <ThemedText variant="largeTitle">Reset Password</ThemedText>
        <ThemedText variant="body" color={colors.textSecondary}>
          Enter the email associated with your GymBro account.
        </ThemedText>
      </View>

      <Card elevated style={{ gap: spacing.md }}>
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Email"
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="you@example.com"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              error={errors.email?.message}
            />
          )}
        />

        <Button
          title="Send Reset Link"
          onPress={handleSubmit(onSubmit)}
          loading={sending}
          size="lg"
        />
        <Button title="Cancel" variant="ghost" onPress={() => router.back()} />
      </Card>
    </ScreenContainer>
  );
}
