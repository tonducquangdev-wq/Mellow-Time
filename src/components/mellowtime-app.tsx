import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Dimensions, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MellowTimeAudioProvider } from '@/audio/mellowtime-audio';
import { GlassPanel } from '@/components/glass-panel';
import MobileWorkspace, { useWorkspaceTab } from '@/components/mobile-workspace';
import DeepFocusScreen from '@/components/timer/deep-focus-screen';
import WideWorkspace from '@/components/wide-workspace';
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
  const activeTab = useWorkspaceTab();
  const isRunning = useMellowTimeSelector((state) => state.endsAt !== null);
  const [focusPreference, setFocusPreference] = useState<'open' | 'dismissed' | null>(null);
  const entryRef = useRef<ComponentRef<typeof Pressable>>(null);
  const actionRef = useRef<ComponentRef<typeof Pressable>>(null);
  const exitRef = useRef<ComponentRef<typeof Pressable>>(null);
  const nextFocus = useRef<'entry' | 'timer' | 'exit' | null>(null);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const availableWidth = width - insets.left - insets.right;
  const layoutWidth = Platform.OS === 'web' && !mounted ? 1100 : availableWidth;
  // Android can report a shorter window while the keyboard is open.
  const layoutHeight = Platform.OS === 'android'
    ? Dimensions.get('screen').height
    : Platform.OS === 'web' && !mounted ? 800 : height;
  const { isMobileLandscape, isDesktop, isWide } = getPanelLayoutProps(layoutWidth, layoutHeight);
  const flushWebNav = Platform.OS === 'web' && !isWide;
  const deep = focusPreference === 'open'
    || (focusPreference === null && !isWide && activeTab === 'focus' && isRunning);
  const webViewport = Platform.OS === 'web' ? {
    dataSet: { mellowViewport: deep ? 'focus' : isWide ? 'desktop' : 'mobile' },
  } : {};

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const target = nextFocus.current;
    nextFocus.current = null;
    if (target === 'entry') entryRef.current?.focus();
    if (target === 'timer') actionRef.current?.focus();
    if (target === 'exit') exitRef.current?.focus();
    if (deep) {
      const notify = () => document.dispatchEvent(new Event('mellow-focus-visibility'));
      notify();
      return () => { queueMicrotask(notify); };
    }
  }, [deep]);

  const openFocus = () => {
    nextFocus.current = 'exit';
    setFocusPreference('open');
  };

  const closeFocus = useCallback(() => {
    nextFocus.current = 'entry';
    setFocusPreference(isRunning ? 'dismissed' : null);
  }, [isRunning]);

  function onTimerAction() {
    if (focusPreference === 'open' || isWide) return;
    if (deep || !isRunning) nextFocus.current = 'timer';
    if (!isRunning) setFocusPreference(null);
  }

  return (
    <ViewportShell {...webViewport} style={[styles.safe, deep && styles.focusSafe]}>
      <StatusBar style="light" />
      {isWide && !deep && (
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
        {deep ? (
          <DeepFocusScreen width={layoutWidth} height={height - insets.top - insets.bottom}
            actionRef={actionRef} exitRef={exitRef} onAction={onTimerAction} onExit={closeFocus} />
        ) : (
          <>
            <PausedBanner />
            {isWide ? (
              <WideWorkspace width={layoutWidth} height={layoutHeight} stacked={!isDesktop}
                entryRef={entryRef} onOpenFocus={openFocus} />
            ) : (
              <MobileWorkspace active={activeTab} width={availableWidth} landscape={isMobileLandscape}
                flushWebNav={flushWebNav} entryRef={entryRef} onOpenFocus={openFocus}
                timerAction={actionRef} onTimerAction={onTimerAction} />
            )}
          </>
        )}
      </KeyboardAvoidingView>
    </ViewportShell>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: GMColors.background, overflow: 'hidden' },
  focusSafe: { backgroundColor: '#08151d' },
  fill: { flex: 1 },
  backgroundOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(12, 28, 23, 0.73)' },
  blob: { position: 'absolute', width: 240, height: 240, borderRadius: 120, backgroundColor: GMColors.blobForest },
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
