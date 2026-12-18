export interface ColorPalette {
  background: string;
  surface: string;
  surfaceElevated: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  accent: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  divider: string;
  border: string;
  onAccent: string;
  tabBar: string;
}

export const lightColors: ColorPalette = {
  background: '#FFFFFF',
  surface: '#F5F5F7',
  surfaceElevated: '#FFFFFF',
  textPrimary: '#111111',
  textSecondary: '#777777',
  textTertiary: '#A1A1A6',
  accent: '#2F6BFF',
  accentSoft: '#EBF1FF',
  success: '#20B978',
  successSoft: '#E7F8F0',
  warning: '#F59E0B',
  warningSoft: '#FEF3C7',
  danger: '#EF4444',
  dangerSoft: '#FEE2E2',
  divider: '#EAEAEA',
  border: '#E2E2E6',
  onAccent: '#FFFFFF',
  tabBar: '#FFFFFF',
};

export const darkColors: ColorPalette = {
  background: '#0B0B0D',
  surface: '#16161A',
  surfaceElevated: '#1F1F25',
  textPrimary: '#F5F5F7',
  textSecondary: '#9A9AA3',
  textTertiary: '#63636B',
  accent: '#4D82FF',
  accentSoft: '#162547',
  success: '#26C985',
  successSoft: '#113325',
  warning: '#FBBF24',
  warningSoft: '#3A2B0C',
  danger: '#F87171',
  dangerSoft: '#3D1719',
  divider: '#26262C',
  border: '#2E2E36',
  onAccent: '#FFFFFF',
  tabBar: '#121216',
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
