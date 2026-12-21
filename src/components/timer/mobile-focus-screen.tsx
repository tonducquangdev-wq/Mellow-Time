import { SymbolView } from 'expo-symbols';
import { memo, useMemo, type ComponentRef, type Ref } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useMellowTimeAudio } from '@/audio/mellowtime-audio';
import { GMColors } from '@/constants/mellowtime-theme';
import { useMellowTimeSelector } from '@/context/mellowtime-context';
import { getFocusSoundLabel } from '@/context/mellowtime-mix-presets';
import { usePomodoro } from '@/hooks/use-pomodoro';
import { TIMER_MODES } from '@/types/mellowtime';

const GOLD = '#E9D7A8';
const TICKS = Array.from({ length: 60 }, (_, index) => {
  const angle = index * 6;
  const rad = angle * Math.PI / 180;
  return {
    left: `${50 + Math.sin(rad) * 47}%` as const,
    top: `${50 - Math.cos(rad) * 47}%` as const,
    transform: [{ rotate: `${angle}deg` }],
  };
});

const ProgressRing = memo(function ProgressRing({ filled }: { filled: number }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {TICKS.map((position, index) => (
        <View key={index} style={[
          styles.tick, position,
          index % 5 === 0 && styles.hour,
          index < filled && styles.filled,
          index === filled % TICKS.length && styles.marker,
        ]} />
      ))}
    </View>
  );
});

export default function MobileFocusScreen({ width, landscape, actionRef, onAction }: {
  width: number;
  landscape: boolean;
  actionRef: Ref<ComponentRef<typeof Pressable>>;
  onAction: () => void;
}) {
  const { mode, clock, progress, toggle } = usePomodoro();
  const { pendingSounds } = useMellowTimeAudio();
  const sounds = useMellowTimeSelector((state) => state.sounds);
  const presets = useMellowTimeSelector((state) => state.mixPresets);
  const sound = useMemo(() => getFocusSoundLabel(sounds, presets, pendingSounds.length > 0), [sounds, presets, pendingSounds]);
  const phase = TIMER_MODES.find(({ id }) => id === mode)?.label;
  const compact = landscape && width >= 480;
  const size = Math.max(140, Math.min(compact ? 208 : 320, width - 56));

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={styles.content}
      style={styles.screen}
    >
      <View style={[styles.frame, compact && styles.frameWide]}>
        <View style={styles.center}>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.phase}>{phase}</Text>
          <View style={[styles.dial, { width: size, height: size, borderRadius: size / 2 }]}>
            <ProgressRing filled={Math.max(0, Math.min(TICKS.length, Math.floor(progress * TICKS.length)))} />
            <View pointerEvents="none" style={styles.innerRim} />
            <Text
              accessibilityLabel={`Thời gian còn lại ${clock}`}
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.clock, { fontSize: Math.round(size * 0.255) }]}
            >{clock}</Text>
          </View>
        </View>
        <View style={[styles.footer, compact && styles.footerWide]} {...{ dataSet: { mellowFocusControls: 'true' } }}>
          {sound !== null && (
            <View style={styles.soundLine}>
              <SymbolView name={{ ios: 'waveform', android: 'graphic_eq', web: 'graphic_eq' }} size={16} tintColor="#C9C398" />
              <Text accessibilityLiveRegion="polite" numberOfLines={2} style={styles.sound}>{sound}</Text>
            </View>
          )}
          <Pressable
            ref={actionRef}
            accessibilityRole="button"
            onPress={() => { onAction(); toggle(); }}
            style={({ pressed }) => [styles.pause, pressed && styles.pressed]}
          >
            <SymbolView name={{ ios: 'pause.fill', android: 'pause', web: 'pause' }} size={20} tintColor={GMColors.onAccent} />
            <Text style={styles.pauseLabel}>Tạm dừng</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: GMColors.background },
  content: { flexGrow: 1, paddingHorizontal: 20 },
  frame: { flexGrow: 1, width: '100%', maxWidth: 600, alignSelf: 'center' },
  frameWide: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 20, paddingVertical: 20 },
  phase: {
    color: '#D1DCC9', fontSize: 13, fontWeight: '700',
    textTransform: 'uppercase', letterSpacing: 3.4, textAlign: 'center',
  },
  dial: {
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#142721',
    borderWidth: 1, borderColor: '#4D5C3F',
  },
  innerRim: { position: 'absolute', width: '86%', height: '86%', borderRadius: 999, borderWidth: 1, borderColor: '#283D30' },
  tick: {
    position: 'absolute', width: 1, height: 5, marginLeft: -0.5, marginTop: -2.5,
    backgroundColor: '#506251', borderRadius: 2,
  },
  hour: { height: 8, marginTop: -4, backgroundColor: '#85917A' },
  filled: { backgroundColor: GOLD },
  marker: { width: 3, height: 11, marginLeft: -1.5, marginTop: -5.5, backgroundColor: GOLD },
  clock: {
    width: '79%', textAlign: 'center', color: '#FFF8E4', letterSpacing: -2.4,
    fontWeight: '400', fontVariant: ['tabular-nums'],
  },
  footer: { width: '100%', maxWidth: 340, alignSelf: 'center', gap: 14, paddingTop: 4, paddingBottom: 22 },
  footerWide: { flex: 1, alignSelf: 'stretch', justifyContent: 'flex-end', paddingBottom: 28 },
  soundLine: { flexDirection: 'row', gap: 7, justifyContent: 'center', alignItems: 'center' },
  sound: { flexShrink: 1, color: '#CED8C6', fontSize: 13, textAlign: 'center' },
  pause: {
    minHeight: 54, padding: 10, borderRadius: 18, backgroundColor: GOLD,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  pauseLabel: { flexShrink: 1, color: GMColors.onAccent, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  pressed: { opacity: 0.75 },
});
