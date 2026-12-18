export type AmbientVariant = 'home' | 'workout' | 'analytics' | 'minimal';

export interface GlowLayerConfig {
  color: string;
  midColor: string;
  cx: string;
  cy: string;
  r: string;
  baseOpacity: number;
  peakOpacity: number;
  driftX: number;
  driftY: number;
  durationMs: number;
}

export interface AmbientPresetConfig {
  baseColor: string;
  primaryGlow: GlowLayerConfig;
  secondaryGlow: GlowLayerConfig;
  centerCyan: GlowLayerConfig;
  vignetteOpacity: number;
}

export const ELECTRIC_PALETTE = {
  baseBackground: '#080A0D',
  deepNavy: '#06132F',
  electricBlue: '#075BFF',
  secondaryBlue: '#003B9E',
  cyanHighlight: '#00A3FF',
  surface: '#141820',
  surfaceTranslucent: 'rgba(20, 24, 32, 0.86)',
  surfaceElevated: '#1A202C',
  borderSubtle: 'rgba(255, 255, 255, 0.08)',
  borderActive: 'rgba(7, 91, 255, 0.65)',
  accentText: '#4D94FF',
} as const;

export const GRADIENT_PRESETS: Record<AmbientVariant, AmbientPresetConfig> = {
  home: {
    baseColor: '#080A0D',
    primaryGlow: {
      color: '#075BFF',
      midColor: '#06132F',
      cx: '78%',
      cy: '18%',
      r: '68%',
      baseOpacity: 0.42,
      peakOpacity: 0.56,
      driftX: 26,
      driftY: 18,
      durationMs: 14000,
    },
    secondaryGlow: {
      color: '#003B9E',
      midColor: '#06132F',
      cx: '82%',
      cy: '78%',
      r: '64%',
      baseOpacity: 0.34,
      peakOpacity: 0.46,
      driftX: -22,
      driftY: -20,
      durationMs: 18000,
    },
    centerCyan: {
      color: '#00A3FF',
      midColor: '#06132F',
      cx: '50%',
      cy: '44%',
      r: '52%',
      baseOpacity: 0.09,
      peakOpacity: 0.15,
      driftX: 16,
      driftY: -12,
      durationMs: 12000,
    },
    vignetteOpacity: 0.68,
  },
  workout: {
    baseColor: '#080A0D',
    primaryGlow: {
      color: '#075BFF',
      midColor: '#06132F',
      cx: '80%',
      cy: '22%',
      r: '72%',
      baseOpacity: 0.54,
      peakOpacity: 0.68,
      driftX: 30,
      driftY: 20,
      durationMs: 11000,
    },
    secondaryGlow: {
      color: '#003B9E',
      midColor: '#06132F',
      cx: '76%',
      cy: '76%',
      r: '66%',
      baseOpacity: 0.42,
      peakOpacity: 0.56,
      driftX: -24,
      driftY: -18,
      durationMs: 15000,
    },
    centerCyan: {
      color: '#00A3FF',
      midColor: '#06132F',
      cx: '54%',
      cy: '46%',
      r: '56%',
      baseOpacity: 0.12,
      peakOpacity: 0.19,
      driftX: 18,
      driftY: -14,
      durationMs: 10000,
    },
    vignetteOpacity: 0.6,
  },
  analytics: {
    baseColor: '#080A0D',
    primaryGlow: {
      color: '#075BFF',
      midColor: '#06132F',
      cx: '82%',
      cy: '14%',
      r: '62%',
      baseOpacity: 0.25,
      peakOpacity: 0.34,
      driftX: 20,
      driftY: 14,
      durationMs: 16000,
    },
    secondaryGlow: {
      color: '#003B9E',
      midColor: '#06132F',
      cx: '78%',
      cy: '82%',
      r: '58%',
      baseOpacity: 0.2,
      peakOpacity: 0.28,
      driftX: -18,
      driftY: -14,
      durationMs: 18000,
    },
    centerCyan: {
      color: '#00A3FF',
      midColor: '#06132F',
      cx: '50%',
      cy: '46%',
      r: '48%',
      baseOpacity: 0.05,
      peakOpacity: 0.09,
      driftX: 12,
      driftY: -10,
      durationMs: 15000,
    },
    vignetteOpacity: 0.76,
  },
  minimal: {
    baseColor: '#080A0D',
    primaryGlow: {
      color: '#075BFF',
      midColor: '#06132F',
      cx: '82%',
      cy: '12%',
      r: '55%',
      baseOpacity: 0.14,
      peakOpacity: 0.2,
      driftX: 14,
      driftY: 10,
      durationMs: 18000,
    },
    secondaryGlow: {
      color: '#003B9E',
      midColor: '#06132F',
      cx: '80%',
      cy: '86%',
      r: '52%',
      baseOpacity: 0.11,
      peakOpacity: 0.16,
      driftX: -12,
      driftY: -10,
      durationMs: 18000,
    },
    centerCyan: {
      color: '#00A3FF',
      midColor: '#06132F',
      cx: '50%',
      cy: '45%',
      r: '44%',
      baseOpacity: 0.03,
      peakOpacity: 0.05,
      driftX: 8,
      driftY: -8,
      durationMs: 16000,
    },
    vignetteOpacity: 0.84,
  },
};
