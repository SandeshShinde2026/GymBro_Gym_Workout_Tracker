import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, Text, View } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import Svg, { Path } from 'react-native-svg';
import { router } from 'expo-router';
import { ThemedText } from '@/components/ui';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/theme/ThemeProvider';
import { hapticLight } from '@/utils/haptics';

function GoogleGIcon({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <Path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <Path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <Path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </Svg>
  );
}

export function SocialAuthButtons({
  disabled = false,
  mode = 'signin',
}: {
  disabled?: boolean;
  mode?: 'signin' | 'signup';
}) {
  const { colors, isDark, radius, spacing } = useTheme();
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const signInWithApple = useAuthStore((s) => s.signInWithApple);

  const [appleAvailable, setAppleAvailable] = useState(Platform.OS === 'ios');
  const [loadingProvider, setLoadingProvider] = useState<'google' | 'apple' | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    AppleAuthentication.isAvailableAsync()
      .then(setAppleAvailable)
      .catch(() => setAppleAvailable(false));
  }, []);

  const handleGoogle = async () => {
    if (disabled || loadingProvider) return;
    void hapticLight();
    setLoadingProvider('google');
    try {
      const ok = await signInWithGoogle();
      if (ok) router.replace('/(tabs)');
    } catch (err) {
      Alert.alert(
        'Google Sign-In Failed',
        err instanceof Error ? err.message : 'Unable to continue with Google.'
      );
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleApple = async () => {
    if (disabled || loadingProvider) return;
    void hapticLight();
    setLoadingProvider('apple');
    try {
      const ok = await signInWithApple();
      if (ok) router.replace('/(tabs)');
    } catch (err) {
      Alert.alert(
        'Apple Sign-In Failed',
        err instanceof Error ? err.message : 'Unable to continue with Apple.'
      );
    } finally {
      setLoadingProvider(null);
    }
  };

  const isBusy = disabled || loadingProvider !== null;

  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
        <ThemedText variant="caption" color={colors.textTertiary}>
          or continue with
        </ThemedText>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
      </View>

      <View style={{ gap: spacing.sm }}>
        {Platform.OS === 'ios' && appleAvailable ? (
          loadingProvider === 'apple' ? (
            <View
              style={{
                height: 50,
                borderRadius: radius.md,
                backgroundColor: isDark ? '#FFFFFF' : '#000000',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ActivityIndicator color={isDark ? '#000000' : '#FFFFFF'} />
            </View>
          ) : (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={
                mode === 'signup'
                  ? AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP
                  : AppleAuthentication.AppleAuthenticationButtonType.CONTINUE
              }
              buttonStyle={
                isDark
                  ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                  : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
              }
              cornerRadius={radius.md}
              style={{ width: '100%', height: 50 }}
              onPress={handleApple}
            />
          )
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue with Google"
          disabled={isBusy}
          onPress={handleGoogle}
          style={({ pressed }) => ({
            height: 50,
            borderRadius: radius.md,
            backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
            borderWidth: 1,
            borderColor: isDark ? 'rgba(255,255,255,0.14)' : colors.border,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            opacity: isBusy ? 0.55 : pressed ? 0.85 : 1,
          })}
        >
          {loadingProvider === 'google' ? (
            <ActivityIndicator size="small" color={colors.textPrimary} />
          ) : (
            <>
              <GoogleGIcon size={20} />
              <Text
                style={{
                  color: colors.textPrimary,
                  fontSize: 16,
                  fontWeight: '600',
                }}
              >
                Continue with Google
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}
