import React, { useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import {
  GRADIENT_PRESETS,
  type AmbientVariant,
  type GlowLayerConfig,
} from '@/theme/GradientPresets';
import { useTheme } from '@/theme/ThemeProvider';

function AnimatedGlowLayer({
  config,
  gradientId,
  reverse = false,
  reducedMotion,
}: {
  config: GlowLayerConfig;
  gradientId: string;
  reverse?: boolean;
  reducedMotion: boolean;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      progress.value = 0.35;
      return;
    }
    const half = Math.round(config.durationMs / 2);
    progress.value = withRepeat(
      withSequence(
        withTiming(1, { duration: half, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: half, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [config.durationMs, progress, reducedMotion]);

  const animStyle = useAnimatedStyle(() => {
    const t = progress.value;
    const dir = reverse ? -1 : 1;
    const translateX = (t - 0.5) * 2 * config.driftX * dir;
    const translateY = (Math.sin(t * Math.PI) - 0.3) * config.driftY * dir;
    const opacity = config.baseOpacity + (config.peakOpacity - config.baseOpacity) * t;
    return {
      opacity,
      transform: [{ translateX }, { translateY }],
    };
  });

  return (
    <Animated.View style={[styles.overscanLayer, animStyle]} pointerEvents="none">
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <RadialGradient
            id={gradientId}
            cx={config.cx}
            cy={config.cy}
            r={config.r}
            fx={config.cx}
            fy={config.cy}
          >
            <Stop offset="0%" stopColor={config.color} stopOpacity={1} />
            <Stop offset="38%" stopColor={config.midColor} stopOpacity={0.62} />
            <Stop offset="72%" stopColor={config.midColor} stopOpacity={0.18} />
            <Stop offset="100%" stopColor="#080A0D" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradientId})`} />
      </Svg>
    </Animated.View>
  );
}

export function AmbientGradientBackground({
  variant = 'home',
}: {
  variant?: AmbientVariant;
}) {
  const { isDark, colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const preset = GRADIENT_PRESETS[variant];

  if (!isDark) {
    return (
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.container, { backgroundColor: colors.background }]}
      >
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id={`light_top_${uid}`} cx="88%" cy="8%" r="64%">
              <Stop offset="0%" stopColor="#BFD8FF" stopOpacity={0.55} />
              <Stop offset="50%" stopColor="#DCEAFF" stopOpacity={0.28} />
              <Stop offset="100%" stopColor={colors.background} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id={`light_bot_${uid}`} cx="14%" cy="82%" r="58%">
              <Stop offset="0%" stopColor="#D6ECFF" stopOpacity={0.38} />
              <Stop offset="100%" stopColor={colors.background} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#light_top_${uid})`} />
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#light_bot_${uid})`} />
        </Svg>
      </View>
    );
  }

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.container, { backgroundColor: preset.baseColor }]}
    >
      {/* Layer 2: Upper-right primary electric blue ambient glow */}
      <AnimatedGlowLayer
        config={preset.primaryGlow}
        gradientId={`primary_${uid}`}
        reducedMotion={reducedMotion}
      />

      {/* Layer 3: Lower-right deep secondary blue glow */}
      <AnimatedGlowLayer
        config={preset.secondaryGlow}
        gradientId={`secondary_${uid}`}
        reverse
        reducedMotion={reducedMotion}
      />

      {/* Layer 4: Subtle center cyan ambient highlight */}
      <AnimatedGlowLayer
        config={preset.centerCyan}
        gradientId={`cyan_${uid}`}
        reducedMotion={reducedMotion}
      />

      {/* Layer 5: Dark vignette around edges to preserve high legibility */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id={`vig_${uid}`} cx="64%" cy="38%" r="74%">
              <Stop offset="0%" stopColor="#080A0D" stopOpacity={0} />
              <Stop offset="66%" stopColor="#080A0D" stopOpacity={0.18} />
              <Stop
                offset="100%"
                stopColor="#080A0D"
                stopOpacity={preset.vignetteOpacity}
              />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#vig_${uid})`} />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  overscanLayer: {
    position: 'absolute',
    top: '-12%',
    left: '-12%',
    right: '-12%',
    bottom: '-12%',
  },
});
