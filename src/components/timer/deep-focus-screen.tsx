import { SymbolView } from 'expo-symbols';
import { lazy, Suspense, useEffect, type ComponentRef, type Ref } from 'react';
import { ActivityIndicator, BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useMellowTimeAudio } from '@/audio/mellowtime-audio';
import { useMellowTimeSelector } from '@/context/mellowtime-context';
import { getFocusSoundLabel } from '@/context/mellowtime-mix-presets';
import { usePomodoro } from '@/hooks/use-pomodoro';
import { TIMER_MODES } from '@/types/mellowtime';

const CampfireScene = lazy(() => import('@/components/campfire-scene'));
const FIREPLACE = 'sound-fireplace';

export default function DeepFocusScreen({ width, height, actionRef, exitRef, onAction, onExit }: {
  width: number;
  height: number;
  actionRef: Ref<ComponentRef<typeof Pressable>>;
  exitRef: Ref<ComponentRef<typeof Pressable>>;
  onAction: () => void;
  onExit: () => void;
}) {
  const stacked = width < 660 || (width < 1000 && width < height);
  const short = height < 540;
  const inset = stacked ? Math.min(24, width * 0.033) : Math.min(52, width * 0.039);
  const verticalInset = short ? 8 : Math.min(stacked ? 22 : 36, height * 0.043);

  useEffect(() => {
    if (Platform.OS === 'android') {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        onExit();
        return true;
      });
      return () => subscription.remove();
    }
    if (Platform.OS === 'web') {
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape' && !event.defaultPrevented) onExit();
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }
  }, [onExit]);

  const webLayout = Platform.OS === 'web' ? {
    dataSet: { mellowLayout: stacked ? 'deep-stacked' : 'deep-split', mellowFocus: 'active' },
  } : {};

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.viewport, {
      paddingHorizontal: inset, paddingVertical: verticalInset,
    }]} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false}>
      <View {...webLayout} style={[
        styles.frame, stacked && styles.frameStacked, short && styles.frameShort,
        { minHeight: stacked ? 395 : 248 },
      ]}>
        <View style={[styles.header, short && styles.headerShort]}>
          <View style={styles.brand}>
            <View style={[styles.moon, stacked && styles.moonSmall]}>
              <SymbolView name={{ ios: 'moon.fill', android: 'bedtime', web: 'bedtime' }} size={19} tintColor="#ffe0a5" />
            </View>
            <Text accessibilityRole="header" numberOfLines={1} style={[styles.wordmark, stacked && styles.wordmarkSmall]}>
              Mellow Time
            </Text>
          </View>
          <Pressable ref={exitRef} accessibilityRole="button" accessibilityLabel="Thoát tập trung sâu" onPress={onExit}
            style={({ pressed }) => [styles.exit, stacked && styles.exitCompact, pressed && styles.pressed]}>
            <SymbolView name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }} size={17} tintColor="#49321c" />
            <Text style={styles.exitLabel}>{width < 480 ? 'Thoát' : 'Thoát tập trung sâu'}</Text>
          </Pressable>
        </View>

        <View style={[styles.stage, stacked && styles.stageStacked]}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Suspense fallback={
              <View style={styles.loading} accessibilityLiveRegion="polite" accessibilityLabel="Đang dựng cảnh lửa trại">
                <ActivityIndicator color="#eaba7a" />
              </View>
            }>
              <CampfireScene composition={stacked ? 'stacked' : 'side'} />
            </Suspense>
          </View>
          <FocusTimer width={width} stacked={stacked} short={short} actionRef={actionRef} onAction={onAction} />
          <CampfireSound />
        </View>
      </View>
    </ScrollView>
  );
}

function FocusTimer({ width, stacked, short, actionRef, onAction }: {
  width: number;
  stacked: boolean;
  short: boolean;
  actionRef: Ref<ComponentRef<typeof Pressable>>;
  onAction: () => void;
}) {
  const { mode, clock, isRunning, progress, toggle } = usePomodoro();
  const task = useMellowTimeSelector((state) => state.tasks.find(({ id }) => id === state.activeTaskId)?.title);
  const pausedByLeave = useMellowTimeSelector((state) => state.pausedByLeave);
  const percent = Math.min(100, Math.max(0, progress * 100));
  const phase = TIMER_MODES.find(({ id }) => id === mode)?.label;
  const fontSize = stacked
    ? Math.min(short ? 54 : 88, width * 0.20)
    : Math.min(short ? 65 : 104, width * 0.088);
  const clockSize = clock.length > 5 ? fontSize * 0.79 : fontSize;
  const timerLabel = isRunning ? 'Tạm dừng' : percent > 0 ? 'Tiếp tục' : 'Bắt đầu';

  return (
    <View pointerEvents="box-none" style={[
      styles.timer, stacked ? styles.timerStacked : styles.timerSide, short && styles.timerShort,
      stacked ? { paddingTop: short ? 18 : 34 } : { marginLeft: Math.min(114, width * 0.079) },
    ]}>
      <View style={styles.phase}>
        <View aria-hidden style={[styles.phaseDot, isRunning && styles.phaseDotActive]} />
        <Text accessibilityLiveRegion="polite" style={styles.phaseLabel}>{phase}</Text>
      </View>
      <Text numberOfLines={Platform.OS === 'web' ? undefined : 1} adjustsFontSizeToFit
        accessibilityLabel={`Thời gian còn lại ${clock}`}
        {...(Platform.OS === 'web' ? { dataSet: { mellowCampClock: 'true' } } : {})}
        style={[
          styles.clock,
          { fontSize: clockSize, lineHeight: Math.ceil(clockSize * 1.08), letterSpacing: -clockSize * 0.043 },
          stacked && styles.centered,
        ]}>
        {clock}
      </Text>
      {pausedByLeave ? (
        <Text accessibilityLiveRegion="polite" style={[styles.task, stacked && styles.centered]}>
          Đã tạm dừng vì bạn vừa rời ứng dụng
        </Text>
      ) : !!task && mode === 'focus' && (
        <Text numberOfLines={2} style={[styles.task, stacked && styles.centered]}>{task}</Text>
      )}
        <Pressable ref={actionRef} accessibilityRole="button" accessibilityLabel={timerLabel} onPress={() => { onAction(); toggle(); }}
        {...(Platform.OS === 'web' ? { dataSet: { mellowCampAction: 'true' } } : {})}
        style={({ pressed }) => [styles.action, short && styles.actionShort, pressed && styles.pressed]}>
        <SymbolView name={isRunning
          ? { ios: 'pause.fill', android: 'pause', web: 'pause' }
          : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }} size={16} tintColor="#422a17" />
        <Text style={styles.actionLabel}>{timerLabel}</Text>
      </Pressable>
      <View accessibilityRole="progressbar" accessibilityLabel="Tiến độ phiên"
        accessibilityValue={{ min: 0, max: 100, now: Math.floor(percent) }}
        style={[styles.track, short && styles.trackShort]}>
        <View style={[styles.trackFill, { width: `${percent}%` }]} />
      </View>
    </View>
  );
}

function CampfireSound() {
  const { ambientError, pendingSounds, toggleAmbient } = useMellowTimeAudio();
  const sounds = useMellowTimeSelector((state) => state.sounds);
  const presets = useMellowTimeSelector((state) => state.mixPresets);
  const fire = sounds.some(({ id, playing }) => id === FIREPLACE && playing);
  const loading = pendingSounds.includes(FIREPLACE);
  const sound = getFocusSoundLabel(sounds, presets, pendingSounds.length > 0);
  const label = loading ? 'Hủy tải tiếng lửa' : fire ? 'Tắt tiếng lửa' : 'Bật tiếng lửa';

  return (
    <View pointerEvents="box-none" style={styles.audio}>
      {(ambientError || sound) && (
        <Text numberOfLines={2} accessibilityLiveRegion="polite" style={styles.audioCaption}>
          {ambientError ? `Không phát được ${ambientError}.` : sound}
        </Text>
      )}
      <Pressable accessibilityRole="button" accessibilityLabel={label} aria-pressed={fire} aria-busy={loading}
        onPress={() => toggleAmbient(FIREPLACE)}
        style={({ pressed }) => [styles.speaker, (fire || loading) && styles.speakerActive, pressed && styles.pressed]}>
        {loading ? <ActivityIndicator size="small" color="#ffdb9d" /> : (
          <SymbolView name={fire
            ? { ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' }
            : { ios: 'speaker.slash.fill', android: 'volume_off', web: 'volume_off' }}
            size={20} tintColor={fire ? '#ffdb9d' : '#f4e9d3'} />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1, backgroundColor: '#08151d',
    backgroundImage: 'radial-gradient(ellipse at 75% 25%, #24404a 0%, #112630 38%, #08151d 72%, #060f15 100%)',
  },
  viewport: { flexGrow: 1 },
  frame: {
    flex: 1, width: '100%', maxWidth: 1500, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: 16,
    paddingTop: 4, gap: 10, borderRadius: 25, borderWidth: 1, borderColor: '#7e9ca149',
    backgroundColor: '#22343dc9', boxShadow: '0 20px 72px #02070bbf, inset 0 1px #e2f4ff1c',
  },
  frameStacked: { paddingHorizontal: 8, paddingBottom: 8, paddingTop: 3, gap: 6, borderRadius: 22 },
  frameShort: { paddingHorizontal: 8, paddingBottom: 8, paddingTop: 1, gap: 3, borderRadius: 18 },
  header: { minHeight: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 3 },
  headerShort: { minHeight: 48 },
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 },
  moon: {
    width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1,
    borderColor: '#dff0f23a', backgroundColor: '#d4e7e51d',
  },
  moonSmall: { height: 34, width: 34, borderRadius: 10 },
  wordmark: { flexShrink: 1, color: '#fff0d9', fontSize: 22, fontWeight: '700', letterSpacing: -0.55 },
  wordmarkSmall: { fontSize: 18 },
  exit: {
    minHeight: 44, flexShrink: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
    paddingHorizontal: 16, paddingVertical: 5, borderRadius: 99, borderWidth: 1, borderColor: '#fff0d4',
    backgroundColor: '#ffe5b7', backgroundImage: 'linear-gradient(180deg, #fff1d7, #f6d6a6)',
    boxShadow: '0 2px 14px #e4b47025',
  },
  exitCompact: { paddingHorizontal: 12, gap: 5 },
  exitLabel: { color: '#49321c', fontSize: 13, fontWeight: '700' },
  stage: {
    flex: 1, minHeight: 0, overflow: 'hidden', borderRadius: 18,
    borderWidth: 1, borderColor: '#bad7dd3d', backgroundColor: '#0b1b24',
  },
  stageStacked: { borderRadius: 15 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  timer: { gap: 6 },
  timerSide: { flex: 1, width: '40%', maxWidth: 510, alignItems: 'flex-start', justifyContent: 'center' },
  timerStacked: {
    flexShrink: 0, width: '100%', maxWidth: 470, alignSelf: 'center',
    alignItems: 'center', paddingHorizontal: 14, gap: 5,
  },
  timerShort: { gap: 3 },
  phase: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  phaseDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#d8b387' },
  phaseDotActive: { backgroundColor: '#ffcc82', boxShadow: '0 0 10px #ffc175a6' },
  phaseLabel: { color: '#f5dcb7', fontSize: 11, fontWeight: '700', letterSpacing: 2.2, textTransform: 'uppercase' },
  clock: {
    flexShrink: 0, maxWidth: '100%', color: '#fff3da', fontWeight: '800', fontVariant: ['tabular-nums'],
    includeFontPadding: false, textShadowColor: '#f4b36b66', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 22,
  },
  task: {
    maxWidth: 340, flexShrink: 1, color: '#fff0d8', fontSize: 15, fontWeight: '500',
    textShadowColor: '#050c11', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 8,
  },
  centered: { textAlign: 'center' },
  action: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, minWidth: 143,
    marginTop: 10, paddingHorizontal: 18, paddingVertical: 5, borderRadius: 99, borderWidth: 1, borderColor: '#ffe6b6',
    backgroundColor: '#ffd18e', backgroundImage: 'linear-gradient(180deg, #ffedc8, #f3bf78)',
    boxShadow: '0 0 0 3px #ffcf8239, 0 3px 22px #f1a9545c, inset 0 1px #ffffff96',
  },
  actionShort: { minHeight: 44, marginTop: 7 },
  actionLabel: { color: '#422a17', fontSize: 14, fontWeight: '800', textAlign: 'center' },
  track: { width: '100%', maxWidth: 143, height: 2, marginTop: 12, borderRadius: 2, overflow: 'hidden', backgroundColor: '#ffe5b855' },
  trackShort: { marginTop: 7 },
  trackFill: { height: '100%', borderRadius: 2, backgroundColor: '#ffd495' },
  audio: { position: 'absolute', right: 12, bottom: 12, left: 12, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8 },
  audioCaption: {
    flexShrink: 1, color: '#f5e5c9', fontSize: 12, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 12,
    backgroundColor: '#0b181ddb',
  },
  speaker: {
    width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: '#e0ece853', backgroundColor: '#16282cd9',
  },
  speakerActive: { backgroundColor: '#342d24ed', borderColor: '#e2b36f9f' },
  pressed: { opacity: 0.72 },
});
