export interface ColorPalette {
  background: string;
  surface: string;
  surfaceSolid: string;
  surfaceElevated: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  cyan: string;
  deepNavy: string;
  secondaryBlue: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  divider: string;
  border: string;
  borderActive: string;
  onAccent: string;
  tabBar: string;
  chartTrack: string;
  tileEmptyBg: string;
  tileEmptyBorder: string;
  dotFill: string;
}

export const lightColors: ColorPalette = {
  background: '#F4F7FC',
  surface: '#FFFFFF',
  surfaceSolid: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  textPrimary: '#0F172A',
  textSecondary: '#526075',
  textTertiary: '#8D99AE',
  accent: '#075BFF',
  accentText: '#075BFF',
  accentSoft: '#E5EEFF',
  cyan: '#0095EB',
  deepNavy: '#06132F',
  secondaryBlue: '#003B9E',
  success: '#16A368',
  successSoft: '#E4F7EE',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  divider: 'rgba(15, 23, 42, 0.07)',
  border: 'rgba(15, 23, 42, 0.09)',
  borderActive: '#075BFF',
  onAccent: '#FFFFFF',
  tabBar: '#FFFFFF',
  chartTrack: 'rgba(15, 23, 42, 0.08)',
  tileEmptyBg: 'rgba(15, 23, 42, 0.045)',
  tileEmptyBorder: 'rgba(15, 23, 42, 0.10)',
  dotFill: '#0F172A',
};

export const darkColors: ColorPalette = {
  background: '#080A0D',
  surface: 'rgba(20, 24, 32, 0.86)',
  surfaceSolid: '#141820',
  surfaceElevated: '#1A202B',
  textPrimary: '#F5F7FA',
  textSecondary: '#9CA3B2',
  textTertiary: '#646C7C',
  accent: '#075BFF',
  accentText: '#3B82F6',
  accentSoft: 'rgba(7, 91, 255, 0.16)',
  cyan: '#00A3FF',
  deepNavy: '#06132F',
  secondaryBlue: '#003B9E',
  success: '#26C985',
  successSoft: 'rgba(38, 201, 133, 0.16)',
  warning: '#FBBF24',
  warningSoft: 'rgba(251, 191, 36, 0.16)',
  danger: '#F87171',
  dangerSoft: 'rgba(248, 113, 113, 0.16)',
  divider: 'rgba(255, 255, 255, 0.08)',
  border: 'rgba(255, 255, 255, 0.10)',
  borderActive: 'rgba(7, 91, 255, 0.65)',
  onAccent: '#FFFFFF',
  tabBar: '#0B0E14',
  chartTrack: 'rgba(255, 255, 255, 0.08)',
  tileEmptyBg: 'rgba(255, 255, 255, 0.045)',
  tileEmptyBorder: 'rgba(255, 255, 255, 0.07)',
  dotFill: '#FFFFFF',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const typography = {
  largeTitle: { fontSize: 30, fontWeight: '700' as const, letterSpacing: -0.6, lineHeight: 36 },
  title1: { fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.4, lineHeight: 30 },
  title2: { fontSize: 20, fontWeight: '700' as const, letterSpacing: -0.3, lineHeight: 26 },
  headline: { fontSize: 17, fontWeight: '600' as const, letterSpacing: -0.2, lineHeight: 22 },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 21 },
  bodyMedium: { fontSize: 15, fontWeight: '500' as const, lineHeight: 21 },
  subheadline: { fontSize: 14, fontWeight: '500' as const, lineHeight: 19 },
  caption: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
  micro: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 0.4, lineHeight: 14 },
} as const;

export interface AppTheme {
  isDark: boolean;
  colors: ColorPalette;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
}
