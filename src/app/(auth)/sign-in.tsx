import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Link, router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { GymBroLogo } from '@/components/GymBroLogo';
import { Button, Card, Input, ScreenContainer, ThemedText } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuthStore } from '@/store/useAuthStore';
import { isSupabaseConfigured } from '@/services/supabase';

const signInSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type SignInForm = z.infer<typeof signInSchema>;

export default function SignInScreen() {
  const { colors, spacing } = useTheme();
  const signIn = useAuthStore((s) => s.signIn);
  const continueOfflineLocal = useAuthStore((s) => s.continueOfflineLocal);
  const [submitting, setSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInForm>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: SignInForm) => {
    setSubmitting(true);
    try {
      await signIn(values.email, values.password);
      router.replace('/(tabs)');
    } catch (err) {
      Alert.alert('Sign In Failed', err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOfflineStart = async () => {
    await continueOfflineLocal();
    router.replace('/(tabs)');
  };

  return (
    <ScreenContainer scroll contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: spacing.xl }}>
      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <GymBroLogo size={46} framed />
          <ThemedText variant="largeTitle">GymBro</ThemedText>
        </View>
        <ThemedText variant="body" color={colors.textSecondary}>
          Your personal digital strength journal. Every rep counts.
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

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Password"
              secureTextEntry
              placeholder="••••••••"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              error={errors.password?.message}
            />
          )}
        />

        <Link href="/(auth)/forgot-password" asChild>
          <Pressable style={{ alignSelf: 'flex-end', paddingVertical: 4 }}>
            <ThemedText variant="subheadline" color={colors.accent}>
              Forgot password?
            </ThemedText>
          </Pressable>
        </Link>

        <Button
          title="Sign In"
          onPress={handleSubmit(onSubmit)}
          loading={submitting}
          size="lg"
        />

        {!isSupabaseConfigured ? (
          <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
            <ThemedText variant="caption" color={colors.textSecondary} style={{ textAlign: 'center' }}>
              Supabase env keys not set yet — use Offline Local Mode to test all local features.
            </ThemedText>
            <Button
              title="Continue in Offline Mode"
              variant="secondary"
              onPress={handleOfflineStart}
            />
          </View>
        ) : null}
      </Card>

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
        <ThemedText variant="body" color={colors.textSecondary}>
          New to GymBro?
        </ThemedText>
        <Link href="/(auth)/sign-up" asChild>
          <Pressable>
            <ThemedText variant="bodyMedium" color={colors.accent}>
              Create account
            </ThemedText>
          </Pressable>
        </Link>
      </View>
    </ScreenContainer>
  );
}
