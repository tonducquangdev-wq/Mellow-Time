import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { GMColors, GMRadii } from '@/constants/mellowtime-theme';

interface GlassPanelProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  soft?: boolean;
}

const hasNativeGlass = Platform.OS === 'ios' && Number.parseInt(String(Platform.Version), 10) >= 26 &&
  isGlassEffectAPIAvailable() && isLiquidGlassAvailable();

export function GlassPanel({ children, style, soft = false }: GlassPanelProps) {
  const surface = soft ? styles.soft : styles.surface;
  return (
    <View style={[styles.panel, surface, Platform.OS === 'web' && styles.blur, style]}>
      {hasNativeGlass && (
        <GlassView
          pointerEvents="none"
          accessible={false}
          glassEffectStyle="regular"
          colorScheme="dark"
          tintColor={soft ? GMColors.surfaceDarkSoft : GMColors.surfaceDark}
          style={StyleSheet.absoluteFill}
        />
      )}
      {children}
    </View>
  );
}

const webBlur: ViewStyle & { backdropFilter: string } = { backdropFilter: 'blur(20px)' };

const styles = StyleSheet.create({
  panel: {
    borderWidth: 1,
    borderRadius: GMRadii.panel,
    overflow: 'hidden',
  },
  surface: { backgroundColor: GMColors.surfaceDark, borderColor: GMColors.border },
  soft: { backgroundColor: GMColors.surfaceDarkSoft, borderColor: GMColors.borderSoft },
  blur: webBlur,
});
