import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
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
  const [sentEmail, setSentEmail] = useState<string | null>(null);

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
      setSentEmail(values.email.trim());
    } catch (err) {
      Alert.alert('Reset Failed', err instanceof Error ? err.message : 'Could not send reset email');
    } finally {
      setSending(false);
    }
  };

  const handleResend = async () => {
    if (!sentEmail) return;
    setSending(true);
    try {
      await resetPassword(sentEmail);
      Alert.alert('Link Resent', `A fresh password reset link was sent to ${sentEmail}.`);
    } catch (err) {
      Alert.alert('Resend Failed', err instanceof Error ? err.message : 'Could not resend reset email');
    } finally {
      setSending(false);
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
      <Pressable
        onPress={() => router.back()}
        hitSlop={10}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}
      >
        <Ionicons name="chevron-back" size={20} color={colors.accentText} />
        <ThemedText variant="subheadline" color={colors.accentText}>
          Back to Sign In
        </ThemedText>
      </Pressable>

      {sentEmail ? (
        <Card elevated style={{ gap: spacing.md, alignItems: 'center' }}>
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: colors.accentSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="mail-open-outline" size={28} color={colors.accentText} />
          </View>
          <ThemedText variant="title2" style={{ textAlign: 'center' }}>
            Check Your Inbox
          </ThemedText>
          <ThemedText variant="body" color={colors.textSecondary} style={{ textAlign: 'center' }}>
            We sent a password reset link to{' '}
            <ThemedText variant="bodyMedium" color={colors.textPrimary}>
              {sentEmail}
            </ThemedText>
            . Open the link on this device to set a new password.
          </ThemedText>
          <View style={{ width: '100%', gap: spacing.sm, marginTop: spacing.xs }}>
            <Button
              title="Back to Sign In"
              onPress={() => router.replace('/(auth)/sign-in')}
              size="lg"
            />
            <Button
              title="Resend Email"
              variant="secondary"
              loading={sending}
              onPress={handleResend}
            />
          </View>
        </Card>
      ) : (
        <>
          <View style={{ gap: spacing.xs }}>
            <ThemedText variant="largeTitle">Reset Password</ThemedText>
            <ThemedText variant="body" color={colors.textSecondary}>
              Enter the email associated with your GymBroz account and we&apos;ll send you a secure reset link.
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
                  autoComplete="email"
                  keyboardType="email-address"
                  returnKeyType="done"
                  placeholder="you@example.com"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  onSubmitEditing={() => void handleSubmit(onSubmit)()}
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
          </Card>
        </>
      )}
    </ScreenContainer>
  );
}
