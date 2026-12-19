import { useWindowDimensions } from 'react-native';

export interface ResponsiveLayout {
  width: number;
  height: number;
  isLandscape: boolean;
  isCompact: boolean;
  isWide: boolean;
  isTablet: boolean;
  horizontalPadding: number;
  contentMaxWidth: number | undefined;
  kpiColumns: number;
  historyTileHeight: number;
}

export function useResponsiveLayout(): ResponsiveLayout {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const isCompact = width < 375;
  const isTablet = width >= 768;
  const isWide = width >= 600;

  return {
    width,
    height,
    isLandscape,
    isCompact,
    isWide,
    isTablet,
    horizontalPadding: isTablet ? 24 : isCompact ? 12 : 16,
    contentMaxWidth: isTablet ? 760 : isWide ? 620 : undefined,
    kpiColumns: isTablet ? 3 : 2,
    historyTileHeight: isTablet ? 42 : isCompact ? 30 : 34,
  };
}
