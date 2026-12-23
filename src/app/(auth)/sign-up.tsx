import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Link, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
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

const signUpSchema = z.object({
  displayName: z.string().trim().min(2, 'Enter at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type SignUpForm = z.infer<typeof signUpSchema>;

export default function SignUpScreen() {
  const { colors, spacing } = useTheme();
  const signUp = useAuthStore((s) => s.signUp);
  const [submitting, setSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignUpForm>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { displayName: '', email: '', password: '' },
  });

  const onSubmit = async (values: SignUpForm) => {
    setSubmitting(true);
    try {
      const result = await signUp(values.email, values.password, values.displayName);
      if (result.needsEmailConfirmation) {
        Alert.alert(
          'Check Your Email',
          'We sent a confirmation link to verify your account before signing in.',
          [{ text: 'OK', onPress: () => router.replace('/(auth)/sign-in') }]
        );
      } else {
        router.replace('/(tabs)');
      }
    } catch (err) {
      Alert.alert('Registration Failed', err instanceof Error ? err.message : 'Unable to register');
    } finally {
      setSubmitting(false);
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
        gap: spacing.lg,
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

      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <GymBroLogo size={46} framed />
          <ThemedText variant="largeTitle">Create Account</ThemedText>
        </View>
        <ThemedText variant="body" color={colors.textSecondary}>
          Track sets, crush personal records, and sync across devices.
        </ThemedText>
      </View>

      <Card elevated style={{ gap: spacing.md }}>
        <Controller
          control={control}
          name="displayName"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Display Name"
              autoComplete="name"
              placeholder="Alex"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              error={errors.displayName?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Email"
              autoCapitalize="none"
              autoComplete="email"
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
            <PasswordInput
              label="Password"
              autoComplete="new-password"
              placeholder="Minimum 6 characters"
              hint="Use at least 6 characters"
              onBlur={onBlur}
              onChangeText={onChange}
              onSubmitEditing={() => void handleSubmit(onSubmit)()}
              value={value}
              error={errors.password?.message}
            />
          )}
        />

        <Button
          title="Create Account"
          onPress={handleSubmit(onSubmit)}
          loading={submitting}
          size="lg"
        />

        {isSupabaseConfigured ? (
          <SocialAuthButtons disabled={submitting} mode="signup" />
        ) : null}
      </Card>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4 }}>
        <ThemedText variant="caption" color={colors.textSecondary}>
          By creating an account, you agree to our
        </ThemedText>
        <Pressable onPress={() => router.push('/legal/terms' as never)}>
          <ThemedText variant="caption" color={colors.accentText}>
            Terms
          </ThemedText>
        </Pressable>
        <ThemedText variant="caption" color={colors.textSecondary}>
          and
        </ThemedText>
        <Pressable onPress={() => router.push('/legal/privacy' as never)}>
          <ThemedText variant="caption" color={colors.accentText}>
            Privacy Policy
          </ThemedText>
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
        <ThemedText variant="body" color={colors.textSecondary}>
          Already have an account?
        </ThemedText>
        <Link href="/(auth)/sign-in" asChild>
          <Pressable hitSlop={8}>
            <ThemedText variant="bodyMedium" color={colors.accentText}>
              Sign in
            </ThemedText>
          </Pressable>
        </Link>
      </View>
    </ScreenContainer>
  );
}
