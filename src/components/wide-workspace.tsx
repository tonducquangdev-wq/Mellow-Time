import { Image } from 'expo-image';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useMellowTimeAudio } from '@/audio/mellowtime-audio';
import { GlassPanel } from '@/components/glass-panel';
import RightPanel from '@/components/right-panel';
import LeftPanel from '@/components/timer/left-panel';
import { GMColors, GMRadii, GMSpacing } from '@/constants/mellowtime-theme';
import { useMellowTimeSelector } from '@/context/mellowtime-context';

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
    <View {...webLayout} style={[styles.workspace, tight && styles.workspaceShort]}>
      <View style={styles.header}>
        <View style={styles.brand}>
          <Image source={require('@/assets/images/mellow-brand.png')} style={styles.logo} contentFit="contain" accessible={false} />
          <Text accessibilityRole="header" style={styles.wordmark}>Mellow Time</Text>
        </View>
        <Pressable accessibilityRole="button" aria-pressed={deep}
          onPress={() => setDeep(!deep)} style={({ pressed }) => [styles.button, deep && styles.buttonActive, pressed && styles.pressed]}>
          <Text style={[styles.buttonLabel, deep && styles.buttonActiveLabel]}>{deep ? 'Thoát tập trung sâu' : 'Tập trung sâu'}</Text>
        </Pressable>
      </View>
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
          {deep ? <DeepCampfire /> : <RightPanel />}
        </View>
      </View>
    </View>
  );
}

function DeepCampfire() {
  const { ambientError, pendingSounds, toggleAmbient } = useMellowTimeAudio();
  const fire = useMellowTimeSelector((state) => state.sounds.find(sound => sound.id === 'sound-fireplace')?.playing ?? false);
  const loading = pendingSounds.includes('sound-fireplace');
  return (
    <GlassPanel style={styles.camp}>
      <View style={styles.scene}>
        <Suspense fallback={<View style={styles.sceneLoading}><Text style={styles.sceneHint}>Đang dựng cảnh lửa trại…</Text></View>}>
          <CampfireScene />
        </Suspense>
        <View pointerEvents="none" style={styles.campTitle}>
          <Text style={styles.campTitleText} accessibilityRole="header">Đêm bên lửa trại</Text>
        </View>
      </View>
      <View style={styles.campFooter}>
        {ambientError && <Text accessibilityLiveRegion="polite" style={styles.campError}>Không phát được {ambientError}.</Text>}
        <Pressable accessibilityRole="button" aria-pressed={fire} aria-busy={loading}
          onPress={() => toggleAmbient('sound-fireplace')} style={({ pressed }) => [styles.button, fire && styles.buttonActive, pressed && styles.pressed]}>
          <Text style={[styles.buttonLabel, fire && styles.buttonActiveLabel]}>{loading ? 'Hủy tải' : fire ? 'Tắt tiếng lửa' : 'Bật tiếng lửa'}</Text>
        </Pressable>
      </View>
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  workspace: { flex: 1, alignSelf: 'center', width: '100%', maxWidth: 1424, paddingHorizontal: 22, paddingBottom: 20, gap: 14 },
  workspaceShort: { paddingHorizontal: 14, paddingBottom: 10, gap: 8 },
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
  camp: { flex: 1, backgroundColor: '#101c1a', minHeight: 0 },
  scene: { flex: 1, minHeight: 0 },
  sceneLoading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sceneHint: { color: GMColors.textSecondary },
  campTitle: { position: 'absolute', left: 16, top: 14, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 12, backgroundColor: 'rgba(10,23,22,0.77)' },
  campTitleText: { color: GMColors.text, fontSize: 15, fontWeight: '700' },
  campFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8, padding: 7, borderTopWidth: 1, borderColor: GMColors.borderSoft },
  campError: { flex: 1, minWidth: 0, color: GMColors.textSecondary, fontSize: 12 },
});
