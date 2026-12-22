export type LayoutMode = 'mobilePortrait' | 'mobileLandscape' | 'tabletPortrait' | 'desktop';

export function getPanelLayoutProps(width: number, height: number) {
  // Short phone landscape keeps the existing focus UI. A wide but short
  // laptop window stays a workspace, and an upright tablet always stacks.
  const isMobileLandscape = width > height && height < 520 && width < 1000;
  const isMobilePortrait = width < 768 && !isMobileLandscape;
  const isWide = !isMobilePortrait && !isMobileLandscape;
  const isDesktop = isWide && (width >= 1100 || (width >= 900 && width >= height));
  const layoutMode: LayoutMode = isMobileLandscape ? 'mobileLandscape'
    : isMobilePortrait ? 'mobilePortrait'
    : isDesktop ? 'desktop' : 'tabletPortrait';
  return { layoutMode, isMobilePortrait, isMobileLandscape, isWide, isDesktop };
}
