export type LayoutMode = 'mobilePortrait' | 'mobileLandscape' | 'desktop';

export interface PanelLayoutProps {
  layoutMode: LayoutMode;
  isMobilePortrait: boolean;
  isMobileLandscape: boolean;
  isDesktop: boolean;
}

export function getPanelLayoutProps(width: number, height: number): PanelLayoutProps {
  const isMobileLandscape = width > height && height < 520;
  const isMobilePortrait = width < 768 && !isMobileLandscape;
  const isDesktop = width >= 768 && !isMobileLandscape;
  const layoutMode: LayoutMode = isMobileLandscape
    ? 'mobileLandscape'
    : isMobilePortrait
      ? 'mobilePortrait'
      : 'desktop';
  return { layoutMode, isMobilePortrait, isMobileLandscape, isDesktop };
}
