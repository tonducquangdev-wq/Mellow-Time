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
import MiniTimerControl from '@/components/timer/mini-timer-control';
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
  const phone = !desktop && !isWide && height >= width;
  const clockSize = desktop
    ? Math.round(Math.max(138, Math.min(286, height * 0.36 - (short ? 52 : 30))))
    : phone ? Math.round(Math.max(154, Math.min(232, width - 84, height * 0.275)))
    : isWide ? short ? 176 : 258 : short ? 152 : 187;
  const sceneSize = desktop
    ? Math.round(Math.max(222, Math.min(320, width * 0.235, height * 0.43)))
    : phone ? Math.round(Math.max(116, Math.min(172, width * 0.45, height * 0.205)))
    : isWide ? short ? 177 : 220 : short ? 128 : 151;
  const webViewport = Platform.OS === 'web' ? { dataSet: { mellowViewport: 'home', ...(desktop ? { desktopWorkspace: '' } : {}), ...(phone ? { mobileHome: '' } : {}) } } : {};
  const closeTools = useCallback(() => setOpen(false), []);
  const showSettings = useCallback(() => {
    dispatch({ type: 'SET_MODULE', module: 'settings' });
    setOpen(true);
  }, [dispatch]);

  const showTasks = useCallback(() => {
    dispatch({ type: 'SET_MODULE', module: 'tasks' });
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
      <View style={[styles.header, phone && styles.phoneHeader]} {...(desktop ? { dataSet: { desktopHeader: '' } } : {})}>
        <View style={styles.brand}>
          <Image source={require('@/assets/images/mellow-brand.png')} style={styles.logo} contentFit="contain" accessible={false} />
          <Text accessibilityRole="header" style={[styles.wordmark, phone && styles.phoneWordmark]}>Mellow Time</Text>
        </View>
        <View style={styles.headerActions}>
          <MiniTimerControl />
          <Pressable accessibilityRole="button" accessibilityLabel="Mở công cụ và cài đặt"
            aria-haspopup="dialog" aria-expanded={open} onPress={showSettings}
            style={({ pressed }) => [styles.gear, pressed && styles.pressed]}>
            <SymbolView name={{ ios: 'gearshape', android: 'settings', web: 'settings' }} size={22} tintColor={GMColors.accent} />
          </Pressable>
        </View>
      </View>
      <ScrollView style={styles.fill} contentContainerStyle={[styles.stageScroll, phone && styles.phoneScroll, desktop && styles.desktopScroll, desktop && short && styles.shortDesktopScroll]}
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
              <View {...{ dataSet: { desktopCard: 'island', sceneTheme: scene, islandGlass: scene } }}>
                <View style={styles.sceneHeading}>
                  <Text accessibilityRole="header" aria-level={2} {...{ dataSet: { desktopSceneTitle: '' } }}>
                    {scene === 'oasis' ? 'Oasis' : 'Ocean'}
                  </Text>
                </View>
                <View {...{ dataSet: { desktopSceneCenter: '' } }}>
                  <MiniScene scene={scene} size={sceneSize} paused={open} animated={animateScene} />
                </View>
                <View {...{ dataSet: { desktopDelimit: '' } }}>
                  <Text {...{ dataSet: { desktopSmall: '' } }}>{scene === 'oasis' ? 'Đảo cọ' : 'Hải đăng'}</Text>
                </View>
              </View>
            </View>
          </View>
        ) : (
          <View style={[styles.stage, isWide && styles.stageWide, phone && styles.phoneStage]} {...(phone ? { dataSet: { mobileStage: '' } } : {})}>
            <View style={[styles.timer, isWide && styles.timerWide, phone && styles.phoneTimer]}>
              <LeftPanel compact={false} minimal={!phone} phone={phone} dialSize={clockSize} onOpenTasks={phone ? showTasks : undefined} />
              <PlayingBadge />
            </View>
            <View style={[styles.scene, isWide && styles.sceneWide, phone && styles.phoneScene]}
              {...(Platform.OS === 'web' ? { dataSet: { islandGlass: scene, islandGlassCompact: '', ...(phone ? { mobileScene: '' } : {}) } } : {})}>
              {phone && <View style={styles.phoneSceneCopy}>
                <Text style={styles.phoneSceneEyebrow}>TIỂU CẢNH</Text>
                <Text style={styles.phoneSceneTitle}>{scene === 'oasis' ? 'Oasis' : 'Ocean'}</Text>
                <Text style={styles.phoneSceneSubtitle}>{scene === 'oasis' ? 'Đảo cọ' : 'Hải đăng'}</Text>
              </View>}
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
  phoneHeader: { paddingHorizontal: 18, minHeight: 60 },
  phoneWordmark: { fontSize: 19 },
  phoneScroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 86, justifyContent: 'flex-start' },
  phoneStage: { maxWidth: 440, gap: 12, alignItems: 'stretch' },
  phoneTimer: { maxWidth: 440, gap: 7 },
  phoneScene: { width: '100%', borderRadius: 22, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1, borderColor: GMColors.borderSoft, backgroundColor: GMColors.surfaceSoft, gap: 4 },
  phoneSceneCopy: { flex: 1, minWidth: 0, gap: 2 },
  phoneSceneEyebrow: { color: GMColors.primarySage, fontSize: 9, fontWeight: '700', letterSpacing: 1.4 },
  phoneSceneTitle: { color: GMColors.text, fontSize: 25, letterSpacing: -0.8, fontWeight: '600' },
  phoneSceneSubtitle: { color: GMColors.textSecondary, fontSize: 12 },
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
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pressed: { opacity: 0.72 },
});
