import React, { useEffect, useId } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

export function WorkoutHeroBackground({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const reducedMotion = useReducedMotion();
  const pulse = useSharedValue(0.3);

  useEffect(() => {
    if (reducedMotion) {
      pulse.value = 0.4;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(0.85, { duration: 5500, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.3, { duration: 5500, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [pulse, reducedMotion]);

  const glowAnim = useAnimatedStyle(() => ({
    opacity: 0.25 + pulse.value * 0.22,
  }));

  return (
    <View style={[styles.card, style]}>
      {/* Base Hero WebP Image */}
      <Image
        source={require('../../assets/gymbro-electric-blue-workout-hero.webp')}
        style={styles.image}
        resizeMode="cover"
        accessible={false}
      />

      {/* Directional Contrast Scrim + Bottom-Center Electric Glow */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id={`scrim_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#06132F" stopOpacity={0.92} />
              <Stop offset="48%" stopColor="#06132F" stopOpacity={0.62} />
              <Stop offset="78%" stopColor="#06132F" stopOpacity={0.18} />
              <Stop offset="100%" stopColor="#080A0D" stopOpacity={0.05} />
            </LinearGradient>
            <RadialGradient id={`rim_${uid}`} cx="42%" cy="95%" r="65%">
              <Stop offset="0%" stopColor="#075BFF" stopOpacity={0.5} />
              <Stop offset="55%" stopColor="#003B9E" stopOpacity={0.18} />
              <Stop offset="100%" stopColor="#06132F" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#scrim_${uid})`} />
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#rim_${uid})`} />
        </Svg>
      </View>

      {/* Subtle animated electric pulse accent */}
      <Animated.View style={[StyleSheet.absoluteFill, glowAnim]} pointerEvents="none">
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id={`pulse_${uid}`} cx="72%" cy="46%" r="54%">
              <Stop offset="0%" stopColor="#00A3FF" stopOpacity={0.35} />
              <Stop offset="60%" stopColor="#075BFF" stopOpacity={0.1} />
              <Stop offset="100%" stopColor="#06132F" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#pulse_${uid})`} />
        </Svg>
      </Animated.View>

      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#06132F',
    borderWidth: 1,
    borderColor: 'rgba(0, 163, 255, 0.30)',
    shadowColor: '#075BFF',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 22,
    elevation: 6,
  },
  image: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  content: {
    padding: 20,
    gap: 12,
  },
});
