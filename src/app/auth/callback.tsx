import React, { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { useAuthStore } from '@/store/useAuthStore';

export default function AuthCallbackScreen() {
  const { colors } = useTheme();
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const isLoading = useAuthStore((s) => s.isLoading);
  const isPasswordRecovery = useAuthStore((s) => s.isPasswordRecovery);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (!isInitialized) return;
    if (isPasswordRecovery) {
      router.replace('/(auth)/reset-password' as never);
      return;
    }
    if (user) {
      router.replace('/(tabs)');
    } else if (!isLoading) {
      router.replace('/(auth)/sign-in');
    }
  }, [isInitialized, isLoading, isPasswordRecovery, user]);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
      }}
    >
      <ActivityIndicator size="large" color={colors.accent} />
      <Text style={{ color: colors.textSecondary, fontSize: 14, fontWeight: '500' }}>
        Signing you in...
      </Text>
    </View>
  );
}
