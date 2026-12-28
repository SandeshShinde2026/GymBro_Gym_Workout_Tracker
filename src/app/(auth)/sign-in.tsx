import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Link, router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { GymBroLogo } from '@/components/GymBroLogo';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { SocialAuthButtons } from '@/components/auth/SocialAuthButtons';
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
      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <GymBroLogo size={52} framed />
          <View style={{ gap: 2 }}>
            <ThemedText variant="largeTitle">GymBroz</ThemedText>
            <ThemedText variant="caption" color={colors.accentText}>
              STRENGTH & STEP TRACKER
            </ThemedText>
          </View>
        </View>
        <ThemedText variant="body" color={colors.textSecondary}>
          Welcome back. Log your lifts, track your steps, and compete with your GymBros.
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
              returnKeyType="next"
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
            <PasswordInput
              label="Password"
              autoComplete="password"
              returnKeyType="done"
              placeholder="••••••••"
              onBlur={onBlur}
              onChangeText={onChange}
              onSubmitEditing={() => void handleSubmit(onSubmit)()}
              value={value}
              error={errors.password?.message}
            />
          )}
        />

        <Link href="/(auth)/forgot-password" asChild>
          <Pressable style={{ alignSelf: 'flex-end', paddingVertical: 2 }}>
            <ThemedText variant="subheadline" color={colors.accentText}>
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

        {isSupabaseConfigured ? (
          <SocialAuthButtons disabled={submitting} mode="signin" />
        ) : (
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
        )}
      </Card>

      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
        <ThemedText variant="body" color={colors.textSecondary}>
          New to GymBroz?
        </ThemedText>
        <Link href="/(auth)/sign-up" asChild>
          <Pressable hitSlop={8}>
            <ThemedText variant="bodyMedium" color={colors.accentText}>
              Create account
            </ThemedText>
          </Pressable>
        </Link>
      </View>
    </ScreenContainer>
  );
}
