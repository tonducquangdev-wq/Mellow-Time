import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { Dimensions, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MellowTimeAudioProvider } from '@/audio/mellowtime-audio';
import { GlassPanel } from '@/components/glass-panel';
import MobileWorkspace from '@/components/mobile-workspace';
import RightPanel from '@/components/right-panel';
import LeftPanel from '@/components/timer/left-panel';
import { GMColors, GMRadii, GMSpacing, GMType } from '@/constants/mellowtime-theme';
import { MellowTimeProvider, useMellowTimeDispatch, useMellowTimeSelector } from '@/context/mellowtime-context';
import { useHasMounted } from '@/hooks/use-has-mounted';
import { getPanelLayoutProps } from '@/types/layout';

const ViewportShell = Platform.OS === 'web' ? View : SafeAreaView;

const backgroundImage = Platform.OS === 'web' ? require('@/assets/images/background.png') : null;

export default function MellowTimeApp() {
  return (
    <MellowTimeProvider>
      <MellowTimeAudioProvider><Layout /></MellowTimeAudioProvider>
    </MellowTimeProvider>
  );
}

function PausedBanner() {
  const pausedByLeave = useMellowTimeSelector((state) => state.pausedByLeave);
  const dispatch = useMellowTimeDispatch();
  if (!pausedByLeave) return null;

  return (
    <GlassPanel style={styles.pauseBanner}>
      <Text accessibilityLiveRegion="polite" style={styles.pauseMessage}>
        Đã tạm dừng vì bạn vừa rời ứng dụng
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => dispatch({ type: 'TOGGLE_RUNNING', now: Date.now() })}
        style={({ pressed }) => [styles.resumeButton, pressed && styles.pressed]}
      >
        <Text style={styles.resumeLabel}>Tiếp tục</Text>
      </Pressable>
    </GlassPanel>
  );
}

function Layout() {
  const mounted = useHasMounted();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const availableWidth = width - insets.left - insets.right;
  const layoutWidth = Platform.OS === 'web' && !mounted ? 1100 : availableWidth;
  // Android can report a shorter window while the keyboard is open.
  const layoutHeight = Platform.OS === 'android'
    ? Dimensions.get('screen').height
    : Platform.OS === 'web' && !mounted ? 800 : height;
  const { isMobileLandscape, isDesktop } = getPanelLayoutProps(layoutWidth, layoutHeight);
  const flushWebNav = Platform.OS === 'web' && !isDesktop;
  const webViewport = Platform.OS === 'web' ? { dataSet: { mellowViewport: isDesktop ? 'desktop' : 'mobile' } } : {};

  return (
    <ViewportShell {...webViewport} style={styles.safe}>
      <StatusBar style="light" />
      {isDesktop && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {backgroundImage && (
            <Image source={backgroundImage} style={StyleSheet.absoluteFill} contentFit="cover" />
          )}
          <View style={styles.backgroundOverlay} />
          <View style={[styles.blob, { left: -70, top: -70 }]} />
          <View style={[styles.blob, { right: -90, top: -30 }]} />
          <View style={[styles.blob, { bottom: -50, left: -50 }]} />
        </View>
      )}
      <KeyboardAvoidingView
        style={styles.fill}
        enabled={Platform.OS === 'ios'}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <PausedBanner />
        {isDesktop ? (
          <DesktopWorkspace layoutWidth={layoutWidth} />
        ) : (
          <MobileWorkspace width={availableWidth} landscape={isMobileLandscape}
            flushWebNav={flushWebNav} />
        )}
      </KeyboardAvoidingView>
    </ViewportShell>
  );
}

function DesktopWorkspace({ layoutWidth }: { layoutWidth: number }) {
  const timerShare = layoutWidth >= 1100 ? 33 : 42;

  return (
    <View style={[styles.fill, styles.row]}>
      <View style={[styles.pane, { flexGrow: timerShare }]}>
        <ScrollView contentContainerStyle={styles.timerScroll} contentInsetAdjustmentBehavior="never">
          <LeftPanel />
        </ScrollView>
      </View>
      <View style={[styles.pane, { flexGrow: 100 - timerShare }]}>
        <RightPanel />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: GMColors.background, overflow: 'hidden' },
  fill: { flex: 1 },
  backgroundOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(23, 44, 41, 0.30)' },
  blob: { position: 'absolute', width: 240, height: 240, borderRadius: 120, backgroundColor: GMColors.blobForest },
  row: { flexDirection: 'row' },
  pane: { flexBasis: 0, minWidth: 0 },
  timerScroll: { padding: GMSpacing.md },
  pauseBanner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: GMSpacing.xs,
    marginHorizontal: GMSpacing.md,
    paddingHorizontal: GMSpacing.sm,
    paddingVertical: GMSpacing.xs,
  },
  pauseMessage: { flexGrow: 1, flexShrink: 1, color: GMColors.text, fontSize: GMType.bodySmall },
  resumeButton: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: GMRadii.pill,
    backgroundColor: GMColors.accent,
    paddingHorizontal: GMSpacing.sm,
  },
  resumeLabel: { color: GMColors.onAccent, fontWeight: '700' },
  pressed: { opacity: 0.72 },
});
