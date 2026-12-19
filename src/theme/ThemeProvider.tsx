import React, { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import { LayoutAnimation, Platform, UIManager, useColorScheme } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { darkColors, lightColors, radius, spacing, typography, type AppTheme } from './tokens';
import { usePreferencesStore } from '@/store/usePreferencesStore';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const ThemeContext = createContext<AppTheme>({
  isDark: false,
  colors: lightColors,
  spacing,
  radius,
  typography,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const themePreference = usePreferencesStore((s) => s.themePreference);
  const reducedMotion = useReducedMotion();

  const isDark =
    themePreference === 'dark' || (themePreference === 'system' && systemScheme === 'dark');

  const darkProgress = useSharedValue(isDark ? 1 : 0);
  const firstRenderRef = useRef(true);

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      darkProgress.value = isDark ? 1 : 0;
      return;
    }

    if (!reducedMotion) {
      LayoutAnimation.configureNext(
        LayoutAnimation.create(240, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity)
      );
      darkProgress.value = withTiming(isDark ? 1 : 0, {
        duration: 280,
        easing: Easing.out(Easing.cubic),
      });
    } else {
      darkProgress.value = isDark ? 1 : 0;
    }
  }, [darkProgress, isDark, reducedMotion]);

  const containerStyle = useAnimatedStyle(() => ({
    flex: 1,
    backgroundColor: interpolateColor(
      darkProgress.value,
      [0, 1],
      [lightColors.background, darkColors.background]
    ),
  }));

  const value = useMemo<AppTheme>(
    () => ({
      isDark,
      colors: isDark ? darkColors : lightColors,
      spacing,
      radius,
      typography,
    }),
    [isDark]
  );

  return (
    <ThemeContext.Provider value={value}>
      <Animated.View style={containerStyle}>{children}</Animated.View>
    </ThemeContext.Provider>
  );
}

export function useTheme(): AppTheme {
  return useContext(ThemeContext);
}
