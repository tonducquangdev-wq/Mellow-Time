import { Image } from 'expo-image';
import { useKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MellowTimeAudioProvider, useMellowTimeAudio } from '@/audio/mellowtime-audio';
import MiniScene from '@/components/mini-scene';
import RightPanel from '@/components/right-panel';
import LeftPanel from '@/components/timer/left-panel';
import ToolsDrawer from '@/components/tools-drawer';
import { GMColors, GMRadii } from '@/constants/mellowtime-theme';
import { MellowTimeProvider, useMellowTimeDispatch, useMellowTimeSelector } from '@/context/mellowtime-context';
import { useHasMounted } from '@/hooks/use-has-mounted';
import { useDesktopWorkspace } from '@/hooks/use-desktop-workspace';
import { localDay } from '@/context/mellowtime-analytics';

import './mellowtime-desktop.css';

const ViewportShell = Platform.OS === 'web' ? View : SafeAreaView;
const backgroundImage = Platform.OS === 'web' ? require('@/assets/images/background.png') : null;

export default function MellowTimeApp() {
  return (
    <MellowTimeProvider>
      <MellowTimeAudioProvider><Layout /></MellowTimeAudioProvider>
    </MellowTimeProvider>
  );
}

function KeepAwake() {
  useKeepAwake('mellowtime-pomodoro', { suppressDeactivateWarnings: true });
  return null;
}

function PausedBanner() {
  const pausedByLeave = useMellowTimeSelector((state) => state.pausedByLeave);
  const dispatch = useMellowTimeDispatch();
  if (!pausedByLeave) return null;

  return (
    <View style={styles.pauseBanner}>
      <Text accessibilityLiveRegion="polite" style={styles.pauseMessage}>Đã tạm dừng khi bạn rời ứng dụng.</Text>
      <Pressable accessibilityRole="button" onPress={() => dispatch({ type: 'TOGGLE_RUNNING', now: Date.now() })}
        style={({ pressed }) => [styles.resumeButton, pressed && styles.pressed]}>
        <Text style={styles.resumeLabel}>Tiếp tục phiên</Text>
      </Pressable>
    </View>
  );
}

function PlayingBadge() {
  const count = useMellowTimeSelector(state => state.sounds.reduce((total, item) => total + Number(item.playing), 0));
  const { pendingSounds, stopAllAmbient } = useMellowTimeAudio();
  if (!count && !pendingSounds.length) return null;
  return <View style={styles.playingBadge}>
    <Text style={styles.playingLabel} accessibilityLiveRegion="polite">
      {count ? `♪  ${count} lớp đang phát` : 'Đang tải âm thanh…'}
    </Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Tắt tất cả âm thanh" style={styles.stop}
      onPress={stopAllAmbient}><Text style={styles.stopLabel}>Tắt</Text></Pressable>
  </View>;
}

function DesktopIntro() {
  const [day, setDay] = useState(() => localDay(new Date()));
  const minutes = useMellowTimeSelector(state => Math.floor((state.focusByDay[day] ?? 0) / 60_000));
  const tasks = useMellowTimeSelector(state => state.tasks.filter(task => !task.completed).length);

  useEffect(() => {
    const refreshDay = () => setDay(localDay(new Date()));
    const interval = setInterval(refreshDay, 15_000);
    document.addEventListener('visibilitychange', refreshDay);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', refreshDay);
    };
  }, []);

  return (
    <View {...{ dataSet: { desktopIntro: '' } }}>
      <View>
        <Text {...{ dataSet: { desktopKicker: '' } }}>MELLOW TIME · POMODORO</Text>
        <Text accessibilityRole="header" aria-level={2} {...{ dataSet: { desktopTitle: '' } }}>Góc tập trung</Text>
      </View>
      <View {...{ dataSet: { desktopStats: '' } }}>
        <View {...{ dataSet: { desktopStat: '' } }}>
          <Text {...{ dataSet: { desktopStatValue: '' } }}>{minutes} phút</Text>
          <Text {...{ dataSet: { desktopSmall: '' } }}>Tập trung hôm nay</Text>
        </View>
        <View {...{ dataSet: { desktopStat: '' } }}>
          <Text {...{ dataSet: { desktopStatValue: '' } }}>{tasks} việc</Text>
          <Text {...{ dataSet: { desktopSmall: '' } }}>Chưa hoàn thành</Text>
        </View>
      </View>
    </View>
  );
}

function Layout() {
  const mounted = useHasMounted();
  const desktop = useDesktopWorkspace() && Platform.OS === 'web';
  const dispatch = useMellowTimeDispatch();
  const scene = useMellowTimeSelector(state => state.settings.miniScene ?? 'oasis');
  const animateScene = useMellowTimeSelector(state => state.settings.miniSceneMotion ?? true);
  const keepAwake = useMellowTimeSelector(state => state.settings.keepScreenAwake && state.endsAt !== null);
  const [open, setOpen] = useState(false);
  const { width, height } = useWindowDimensions();
  const layoutWidth = Platform.OS === 'web' && !mounted ? 1024 : width;
  const isWide = layoutWidth >= 760;
  const short = height > 0 && height < 545;
  const clockSize = desktop
    ? Math.round(Math.max(138, Math.min(286, height * 0.36 - (short ? 52 : 30))))
    : isWide ? short ? 176 : 258 : short ? 152 : 187;
  const sceneSize = desktop
    ? Math.round(Math.max(222, Math.min(320, width * 0.235, height * 0.43)))
    : isWide ? short ? 177 : 220 : short ? 128 : 151;
  const webViewport = Platform.OS === 'web' ? { dataSet: { mellowViewport: 'home', ...(desktop ? { desktopWorkspace: '' } : {}) } } : {};
  const closeTools = useCallback(() => setOpen(false), []);
  const showSettings = useCallback(() => {
    dispatch({ type: 'SET_MODULE', module: 'settings' });
    setOpen(true);
  }, [dispatch]);

  return (
    <ViewportShell {...webViewport} style={styles.safe}>
      <StatusBar style="light" />
      {Platform.OS !== 'web' && keepAwake && <KeepAwake />}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {backgroundImage && <Image source={backgroundImage} style={StyleSheet.absoluteFill} contentFit="cover" />}
        <View style={styles.backgroundOverlay} />
      </View>
      <View style={styles.header} {...(desktop ? { dataSet: { desktopHeader: '' } } : {})}>
        <View style={styles.brand}>
          <Image source={require('@/assets/images/mellow-brand.png')} style={styles.logo} contentFit="contain" accessible={false} />
          <Text accessibilityRole="header" style={styles.wordmark}>Mellow Time</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Mở công cụ và cài đặt"
          aria-haspopup="dialog" aria-expanded={open} onPress={showSettings}
          style={({ pressed }) => [styles.gear, pressed && styles.pressed]}>
          <SymbolView name={{ ios: 'gearshape', android: 'settings', web: 'settings' }} size={22} tintColor={GMColors.accent} />
        </Pressable>
      </View>
      <PausedBanner />
      <ScrollView style={styles.fill} contentContainerStyle={[styles.stageScroll, desktop && styles.desktopScroll, desktop && short && styles.shortDesktopScroll]}
        contentInsetAdjustmentBehavior="never">
        {desktop ? (
          <View {...{ dataSet: { desktopStage: '' } }}>
            <DesktopIntro />
            <View {...{ dataSet: { desktopGrid: '' } }}>
              <View {...{ dataSet: { desktopCard: 'timer' } }}>
                <Text {...{ dataSet: { desktopKicker: '' } }}>HẸN GIỜ</Text>
                <View {...{ dataSet: { desktopTimerInner: '' } }}>
                  <LeftPanel compact={false} minimal dialSize={clockSize} />
                  <PlayingBadge />
                </View>
              </View>
              <View {...{ dataSet: { desktopCard: 'island', sceneTheme: scene } }}>
                <View style={styles.sceneHeading}>
                  <Text {...{ dataSet: { desktopKicker: '' } }}>TIỂU CẢNH 3D</Text>
                  <Text accessibilityRole="header" aria-level={2} {...{ dataSet: { desktopSceneTitle: '' } }}>
                    {scene === 'oasis' ? 'Oasis' : 'Ocean'}
                  </Text>
                </View>
                <View {...{ dataSet: { desktopSceneCenter: '' } }}>
                  <MiniScene scene={scene} size={sceneSize} paused={open} animated={animateScene} />
                </View>
                <View {...{ dataSet: { desktopDelimit: '' } }}>
                  <Text {...{ dataSet: { desktopSmall: '' } }}>{scene === 'oasis' ? 'Đảo cọ' : 'Hải đăng'}</Text>
                  <Text {...{ dataSet: { desktopSmall: '', desktopSceneHint: '' } }}>↔ Kéo để xoay</Text>
                </View>
              </View>
            </View>
          </View>
        ) : (
          <View style={[styles.stage, isWide && styles.stageWide]}>
            <View style={[styles.timer, isWide && styles.timerWide]}>
              <LeftPanel compact={false} minimal dialSize={clockSize} />
              <PlayingBadge />
            </View>
            <View style={[styles.scene, isWide && styles.sceneWide]}>
              <MiniScene scene={scene} size={sceneSize} paused={open} animated={animateScene} />
            </View>
          </View>
        )}
      </ScrollView>
      <ToolsDrawer open={open} onClose={closeTools}>
        <RightPanel />
      </ToolsDrawer>
    </ViewportShell>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: GMColors.background, overflow: 'hidden' },
  fill: { flex: 1 },
  backgroundOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(12, 28, 23, 0.73)' },
  header: { minHeight: 54, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  brand: { minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 7 },
  logo: { width: 35, height: 35 },
  wordmark: { color: GMColors.text, fontSize: 20, letterSpacing: -0.6, fontWeight: '800' },
  gear: { width: 44, height: 44, borderRadius: GMRadii.pill, borderWidth: 1, borderColor: GMColors.border,
    alignItems: 'center', justifyContent: 'center', backgroundColor: GMColors.surfaceStrong },
  stageScroll: { flexGrow: 1, paddingHorizontal: 15, paddingVertical: 8, justifyContent: 'center' },
  desktopScroll: { paddingHorizontal: 32, paddingVertical: 14 },
  shortDesktopScroll: { paddingVertical: 8 },
  sceneHeading: { gap: 3 },
  stage: { alignSelf: 'center', alignItems: 'center', gap: 9, width: '100%' },
  stageWide: { flexDirection: 'row', justifyContent: 'center', gap: 32 },
  timer: { alignSelf: 'center', width: '100%', maxWidth: 340, gap: 8 },
  timerWide: { width: 350, maxWidth: 350 },
  scene: { alignItems: 'center', justifyContent: 'center' },
  sceneWide: { paddingBottom: 16 },
  playingBadge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  playingLabel: { color: GMColors.primarySage, fontSize: 13, fontWeight: '600' },
  stop: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  stopLabel: { color: GMColors.accent, fontSize: 13, fontWeight: '700' },
  pauseBanner: { flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'center', alignItems: 'center', gap: 8,
    borderRadius: 15, backgroundColor: GMColors.surfaceStrong, marginHorizontal: 12, paddingHorizontal: 12 },
  pauseMessage: { flexShrink: 1, color: GMColors.text, fontSize: 13 },
  resumeButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  resumeLabel: { color: GMColors.accent, fontWeight: '700' },
  pressed: { opacity: 0.72 },
});
