import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { memo, type ComponentRef, type Ref } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GMColors } from '@/constants/mellowtime-theme';
import { useMellowTimeSelector } from '@/context/mellowtime-context';
import { usePomodoro } from '@/hooks/use-pomodoro';
import { TIMER_MODES } from '@/types/mellowtime';

const landscapeImage = require('@/assets/images/background.png');
const dialMarks = Array.from({ length: 48 }, (_, index) => {
  const angle = index * 360 / 48;
  const radians = angle * Math.PI / 180;
  return {
    left: `${50 + Math.sin(radians) * 46}%` as const,
    top: `${50 - Math.cos(radians) * 46}%` as const,
    transform: [{ rotate: `${angle}deg` }],
  };
});

export default function MobileTimer({ width, landscape, onOpenTasks, actionRef, onAction }: {
  width: number;
  landscape: boolean;
  onOpenTasks: () => void;
  actionRef: Ref<ComponentRef<typeof Pressable>>;
  onAction: () => void;
}) {
  const { mode, progress, isRunning, clock, completedFocusInCycle, cycleLength, toggle, reset, setMode } = usePomodoro();
  const taskTitle = useMellowTimeSelector((state) =>
    state.tasks.find((task) => task.id === state.activeTaskId)?.title,
  );
  const percent = Math.round(progress * 100);
  const dialSize = Math.min(landscape ? 156 : 244, width - 72);
  const split = landscape && width >= 560;
  const actionLabel = isRunning ? 'Tạm dừng' : progress > 0 ? 'Tiếp tục' : 'Bắt đầu';

  return (
    <View style={styles.stack}>
      <View style={styles.modeRow} accessibilityRole="tablist">
        {TIMER_MODES.map(({ id, label }) => {
          const selected = id === mode;
          return (
            <Pressable
              key={id}
              onPress={() => setMode(id)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              style={({ pressed }) => [styles.mode, selected && styles.modeSelected, pressed && styles.pressed]}
            >
              <Text style={[styles.modeLabel, selected && styles.modeLabelSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.hero, split && styles.heroSplit]}>
        <Image source={landscapeImage} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
        <View pointerEvents="none" style={styles.heroTint} />
        <View style={[styles.dial, { width: dialSize, height: dialSize, borderRadius: dialSize / 2 }]}>
          <DialMarks filled={Math.round(progress * dialMarks.length)} />
          <View style={styles.dialCenter}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              accessibilityLabel={`Thời gian còn lại ${clock}`}
              style={[styles.clock, { fontSize: Math.round(dialSize * 0.25) }]}
            >
              {clock}
            </Text>
            <Text style={styles.clockLabel}>{isRunning ? 'Đang đếm ngược' : progress > 0 ? 'Đã tạm dừng' : 'Sẵn sàng'}</Text>
          </View>
        </View>
        <View style={[styles.controls, split && styles.controlsSplit]}>
          <Pressable
            style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            ref={actionRef}
            onPress={() => { onAction(); toggle(); }}
          >
            <SymbolView
              name={isRunning
                ? { ios: 'pause.fill', android: 'pause', web: 'pause' }
                : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }}
              size={18}
              tintColor={GMColors.onAccent}
            />
            <Text style={styles.primaryLabel}>{actionLabel}</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.reset, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Đặt lại đồng hồ"
            onPress={reset}
          >
            <SymbolView
              name={{ ios: 'arrow.counterclockwise', android: 'restart_alt', web: 'restart_alt' }}
              size={20}
              weight="semibold"
              tintColor={GMColors.text}
            />
          </Pressable>
        </View>
      </View>
      <View style={styles.summary}>
        <Pressable
          style={({ pressed }) => [styles.task, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={taskTitle ? `Công việc đang chọn, ${taskTitle}` : 'Chọn công việc tập trung'}
          onPress={onOpenTasks}
        >
          <View style={styles.taskIcon}>
            <SymbolView
              name={{ ios: 'list.bullet', android: 'checklist', web: 'checklist' }}
              size={18}
              tintColor={GMColors.primarySage}
            />
          </View>
          <View style={styles.taskText}>
            <Text style={styles.meta}>Công việc đang chọn</Text>
            <Text style={styles.taskTitle} numberOfLines={2}>{taskTitle ?? 'Chọn công việc'}</Text>
          </View>
          <SymbolView
            name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
            size={16}
            tintColor={GMColors.textSecondary}
          />
        </Pressable>
        <View
          style={styles.cycle}
          accessibilityRole="progressbar"
          accessibilityLabel="Số phiên đã hoàn thành trong chu kỳ"
          accessibilityValue={{ min: 0, max: cycleLength, now: completedFocusInCycle }}
        >
          <View style={styles.cycleLabels}>
            <Text style={styles.meta}>Chu kỳ tập trung</Text>
            <Text style={styles.cycleCount}>{completedFocusInCycle}/{cycleLength} phiên</Text>
          </View>
          <View style={styles.cycleTrack}>
            {Array.from({ length: cycleLength }, (_, index) => (
              <View key={index} style={styles.cycleSegment}>
                <View style={[
                  styles.cycleFill,
                  { width: `${index < completedFocusInCycle ? 100 : index === completedFocusInCycle && mode === 'focus' ? percent : 0}%` },
                ]} />
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

const DialMarks = memo(function DialMarks({ filled }: { filled: number }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {dialMarks.map((position, index) => (
        <View key={index} style={[
          styles.mark,
          position,
          index % 4 === 0 && styles.markMajor,
          index < filled && styles.markFilled,
          index === filled % dialMarks.length && styles.markCurrent,
        ]} />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  stack: { gap: 14 },
  modeRow: {
    flexDirection: 'row', gap: 4, padding: 4, borderRadius: 17,
    backgroundColor: '#10231E', borderWidth: 1, borderColor: GMColors.borderSoft,
  },
  mode: { flex: 1, minWidth: 0, minHeight: 44, padding: 4, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  modeSelected: { backgroundColor: '#334A3E' },
  modeLabel: { color: GMColors.textSecondary, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  modeLabelSelected: { color: GMColors.text, fontWeight: '700' },
  hero: {
    alignItems: 'center', justifyContent: 'center', gap: 18, padding: 18, borderRadius: 28, overflow: 'hidden',
    backgroundColor: '#243A30', borderWidth: 1, borderColor: '#57705B',
  },
  heroSplit: { flexDirection: 'row', gap: 28, padding: 12 },
  heroTint: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(13, 33, 24, 0.63)' },
  dial: {
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(9, 28, 21, 0.74)',
    borderWidth: 1, borderColor: 'rgba(219, 228, 196, 0.38)',
  },
  dialCenter: { width: '81%', alignItems: 'center', gap: 2 },
  mark: {
    position: 'absolute', width: 1, height: 4, marginLeft: -0.5, marginTop: -2,
    backgroundColor: 'rgba(220, 228, 199, 0.38)', borderRadius: 1,
  },
  markMajor: { height: 7, marginTop: -3.5, backgroundColor: 'rgba(220, 228, 199, 0.68)' },
  markFilled: { backgroundColor: GMColors.accent },
  markCurrent: { width: 3, marginLeft: -1.5, height: 10, marginTop: -5, backgroundColor: '#F1DE9C' },
  clock: { width: '100%', textAlign: 'center', color: '#FFF9E8', letterSpacing: -2, fontWeight: '400', fontVariant: ['tabular-nums'] },
  clockLabel: { color: '#D1DECB', fontSize: 12, letterSpacing: 0.6, textAlign: 'center' },
  controls: { width: '100%', flexDirection: 'row', gap: 10 },
  controlsSplit: { width: 'auto', flex: 1, maxWidth: 300 },
  primary: {
    flex: 1, minHeight: 52, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, padding: 8, backgroundColor: '#E9D7A8',
  },
  primaryLabel: { flexShrink: 1, textAlign: 'center', color: GMColors.onAccent, fontSize: 16, fontWeight: '700' },
  reset: {
    width: 52, minHeight: 52, borderRadius: 16, justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#20392E', borderWidth: 1, borderColor: '#768772',
  },
  summary: { borderWidth: 1, borderColor: GMColors.borderSoft, borderRadius: 22, backgroundColor: '#203731' },
  task: { flexDirection: 'row', alignItems: 'center', padding: 13, gap: 10 },
  taskIcon: { width: 38, height: 38, borderRadius: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: '#2C493D' },
  taskText: { flex: 1, gap: 3 },
  meta: { color: GMColors.textSecondary, fontSize: 12, fontWeight: '600' },
  taskTitle: { color: GMColors.text, fontSize: 15, fontWeight: '700' },
  cycle: { gap: 8, padding: 13, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: GMColors.borderSoft },
  cycleLabels: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 },
  cycleCount: { color: GMColors.accent, fontSize: 12, fontWeight: '700' },
  cycleTrack: { flexDirection: 'row', gap: 5 },
  cycleSegment: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden', backgroundColor: '#3C5448' },
  cycleFill: { height: '100%', backgroundColor: GMColors.accent },
  pressed: { opacity: 0.72 },
});
