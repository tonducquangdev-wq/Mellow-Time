import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useMellowTimeAudio } from '@/audio/mellowtime-audio';
import { GlassPanel } from '@/components/glass-panel';
import RightPanel from '@/components/right-panel';
import LeftPanel from '@/components/timer/left-panel';
import { GMColors, GMRadii, GMSpacing } from '@/constants/mellowtime-theme';
import { useMellowTimeSelector } from '@/context/mellowtime-context';
import { usePomodoro } from '@/hooks/use-pomodoro';

const CampfireScene = lazy(() => import('./campfire-scene'));

export default function WideWorkspace({ width, height, stacked }: { width: number; height: number; stacked: boolean }) {
  const [deep, setDeep] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'web' || !deep) return;
    document.dispatchEvent(new Event('mellow-focus-visibility'));
    return () => { document.dispatchEvent(new Event('mellow-focus-visibility')); };
  }, [deep]);
  const tight = height < 680;
  const timerWidth = Math.min(500, Math.max(330, Math.floor(width * 0.36)));
  const dialSize = stacked ? (tight ? 128 : 168) : Math.min(tight ? 180 : 274, timerWidth - 52);
  const webLayout = Platform.OS === 'web' ? {
    dataSet: {
      mellowLayout: deep ? (stacked ? 'deep-stacked' : 'deep-split') : (stacked ? 'stacked' : 'split'),
      ...(deep ? { mellowFocus: 'active' } : {}),
    },
  } : {};
  return (
    <View {...webLayout} style={[styles.workspace, tight && styles.workspaceShort, deep && styles.deepWorkspace, deep && tight && styles.deepWorkspaceShort]}>
      <View style={[styles.header, deep && styles.deepHeader]}>
        <View style={styles.brand}>
          {deep ? (
            <View style={styles.deepLogo}>
              <SymbolView name={{ ios: 'moon.fill', android: 'bedtime', web: 'bedtime' }} size={22} tintColor="#ffe4ae" />
            </View>
          ) : (
            <Image source={require('@/assets/images/mellow-brand.png')} style={styles.logo} contentFit="contain" accessible={false} />
          )}
          <Text accessibilityRole="header" style={[styles.wordmark, deep && styles.deepWordmark]}>Mellow Time</Text>
        </View>
        <Pressable accessibilityRole="button" aria-pressed={deep}
          onPress={() => setDeep(!deep)} style={({ pressed }) => [styles.button, deep && styles.deepExit, pressed && styles.pressed]}>
          {deep && <SymbolView name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }} size={15} tintColor="#452e1d" />}
          <Text style={[styles.buttonLabel, deep && styles.deepExitLabel]}>{deep ? 'Thoát tập trung sâu' : 'Tập trung sâu'}</Text>
        </Pressable>
      </View>
      {deep ? (
        <DeepCampfire stacked={stacked} tight={tight} />
      ) : (
      <View style={[styles.body, stacked && styles.stacked]}>
        {stacked ? (
          <View style={styles.stackedTimer}>
            <LeftPanel compact dialSize={dialSize} />
          </View>
        ) : (
          <View style={[styles.timerPane, { width: timerWidth }]} {...(Platform.OS === 'web' ? { dataSet: { mellowTimerPane: 'wide' } } : {})}>
            <ScrollView style={styles.timerViewport} contentContainerStyle={styles.timerScroll} contentInsetAdjustmentBehavior="never">
              <LeftPanel compact={false} dialSize={dialSize} />
            </ScrollView>
          </View>
        )}
        <View style={styles.tools}>
          <RightPanel />
        </View>
      </View>
      )}
    </View>
  );
}

function DeepCampfire({ stacked, tight }: { stacked: boolean; tight: boolean }) {
  const { ambientError, pendingSounds, toggleAmbient } = useMellowTimeAudio();
  const fire = useMellowTimeSelector((state) => state.sounds.find(sound => sound.id === 'sound-fireplace')?.playing ?? false);
  const taskTitle = useMellowTimeSelector((state) => state.tasks.find(task => task.id === state.activeTaskId)?.title);
  const { clock, isRunning, progress, toggle } = usePomodoro();
  const loading = pendingSounds.includes('sound-fireplace');
  const audioLabel = loading ? 'Hủy tải' : fire ? 'Tắt tiếng lửa' : 'Bật tiếng lửa';
  const timerLabel = isRunning ? 'Tạm dừng' : progress > 0 ? 'Tiếp tục' : 'Bắt đầu';
  const speaker = fire
    ? { ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' } as const
    : { ios: 'speaker.slash.fill', android: 'volume_off', web: 'volume_off' } as const;
  return (
    <GlassPanel style={styles.camp}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Suspense fallback={<View style={styles.sceneLoading}><Text style={styles.sceneHint}>Đang dựng cảnh lửa trại…</Text></View>}>
          <CampfireScene composition={stacked ? 'stacked' : 'side'} />
        </Suspense>
      </View>
      <View style={[styles.deepTimer, stacked && styles.deepTimerStacked, tight && styles.deepTimerTight]}>
        <Text numberOfLines={1} accessibilityLabel={`Thời gian còn lại ${clock}`}
          {...(Platform.OS === 'web' ? { dataSet: { mellowCampClock: 'true' } } : {})}
          style={[styles.deepClock, stacked && styles.deepClockStacked, tight && styles.deepClockTight,
            clock.length > 5 && (stacked || tight) && styles.deepClockLong]}>{clock}</Text>
        {!!taskTitle && <Text style={styles.deepTask} numberOfLines={2}>{taskTitle}</Text>}
        <Pressable accessibilityRole="button" onPress={toggle}
          {...(Platform.OS === 'web' ? { dataSet: { mellowCampAction: 'true' } } : {})}
          style={({ pressed }) => [styles.deepAction, pressed && styles.pressed]}>
          <Text style={styles.deepActionLabel}>{timerLabel}</Text>
        </Pressable>
      </View>
      <View pointerEvents="box-none" style={styles.sceneAudio}>
        {ambientError && <Text accessibilityLiveRegion="polite" style={styles.campError}>Không phát được {ambientError}.</Text>}
        <Pressable accessibilityRole="button" accessibilityLabel={audioLabel} aria-pressed={fire} aria-busy={loading}
          onPress={() => toggleAmbient('sound-fireplace')}
          style={({ pressed }) => [styles.speaker, fire && styles.buttonActive, pressed && styles.pressed]}>
          <SymbolView name={speaker} size={20} tintColor={fire ? GMColors.onAccent : GMColors.text} />
        </Pressable>
      </View>
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  workspace: { flex: 1, alignSelf: 'center', width: '100%', maxWidth: 1424, paddingHorizontal: 22, paddingBottom: 20, gap: 14 },
  workspaceShort: { paddingHorizontal: 14, paddingBottom: 10, gap: 8 },
  deepWorkspace: { width: '94%', maxWidth: 1360, marginVertical: 18, paddingHorizontal: 15, paddingBottom: 15, paddingTop: 7, gap: 2, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(172,197,205,0.24)', backgroundColor: 'rgba(30,48,54,0.72)' },
  deepWorkspaceShort: { marginVertical: 7, paddingHorizontal: 9, paddingBottom: 9, paddingTop: 3 },
  deepHeader: { minHeight: 62 },
  deepLogo: { width: 39, height: 39, borderRadius: 12, backgroundColor: 'rgba(193,208,209,0.13)', borderWidth: 1, borderColor: 'rgba(203,222,226,0.2)', alignItems: 'center', justifyContent: 'center' },
  deepWordmark: { color: '#fff0d6' },
  deepExit: { flexDirection: 'row', gap: 6, backgroundColor: '#ffe2b3', borderColor: '#ffedcb' },
  deepExitLabel: { color: '#452e1d' },
  header: { minHeight: 66, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: GMSpacing.sm },
  brand: { flexDirection: 'row', alignItems: 'center', minWidth: 0, gap: 9 },
  logo: { width: 41, height: 41 },
  wordmark: { color: GMColors.text, fontSize: 23, fontWeight: '800', letterSpacing: -0.6 },
  body: { flex: 1, minHeight: 0, flexDirection: 'row', gap: 14 },
  stacked: { flexDirection: 'column', gap: 10 },
  stackedTimer: { flexShrink: 0 },
  timerPane: { flexShrink: 0, minHeight: 0 },
  timerViewport: { flex: 1, minHeight: 0 },
  timerScroll: { paddingBottom: 4 },
  tools: { flex: 7, minWidth: 0, minHeight: 0 },
  button: { minHeight: 44, borderRadius: GMRadii.pill, paddingHorizontal: 14, backgroundColor: 'rgba(17,38,30,0.82)', borderColor: GMColors.border, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  buttonLabel: { fontSize: 13, fontWeight: '700', color: GMColors.text },
  buttonActive: { backgroundColor: GMColors.accent, borderColor: GMColors.accent },
  buttonActiveLabel: { color: GMColors.onAccent },
  pressed: { opacity: 0.73 },
  camp: { flex: 1, backgroundColor: '#111e28', minHeight: 0, borderRadius: 17, borderColor: 'rgba(187,216,227,0.22)' },
  sceneLoading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sceneHint: { color: GMColors.textSecondary },
  deepTimer: { flex: 1, width: '38%', maxWidth: 475, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center', gap: 12 },
  deepTimerStacked: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', width: '100%', maxWidth: '100%', paddingTop: 25, paddingBottom: 10 },
  deepTimerTight: { gap: 8 },
  deepClock: { fontSize: 78, letterSpacing: -3, color: '#fff3d4', fontWeight: '800', fontVariant: ['tabular-nums'], lineHeight: 85, maxWidth: '100%' },
  deepClockStacked: { fontSize: 62, lineHeight: 68 },
  deepClockTight: { fontSize: 54, lineHeight: 60 },
  deepClockLong: { fontSize: 48, lineHeight: 54 },
  deepTask: { fontSize: 15, textAlign: 'center', color: '#f1e5cb' },
  deepAction: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22, minWidth: 128, minHeight: 44, backgroundColor: '#fbd396', borderWidth: 1, borderColor: '#ffe6b9', borderRadius: GMRadii.pill },
  deepActionLabel: { color: '#422913', fontSize: 14, fontWeight: '800' },
  sceneAudio: { position: 'absolute', bottom: 13, right: 13, left: 13, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8 },
  speaker: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', borderColor: GMColors.border, borderWidth: 1, backgroundColor: 'rgba(9,24,24,0.83)' },
  campError: { color: GMColors.text, backgroundColor: '#142420', borderRadius: 10, padding: 8, fontSize: 12, flexShrink: 1 },
});
