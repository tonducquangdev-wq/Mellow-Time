import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassPanel } from '@/components/glass-panel';
import TimerDial from './timer-dial';
import { GMColors, GMSpacing, GMType } from '@/constants/mellowtime-theme';
import { useMellowTimeSelector } from '@/context/mellowtime-context';
import { usePomodoro } from '@/hooks/use-pomodoro';

export default function LeftPanel({ compact, dialSize, fillHeight = false, dense = false, minimal = false }: { compact: boolean; dialSize: number; fillHeight?: boolean; dense?: boolean; minimal?: boolean }) {
  const { mode, progress, isRunning, canStart, canRest, allTasksDone, finished, clock, completedFocusInCycle, cycleLength, toggle, reset, setMode, startRest } = usePomodoro();
  const taskTitle = useMellowTimeSelector((state) =>
    state.tasks.find((task) => task.id === state.activeTaskId)?.title,
  );
  const isRest = mode !== 'focus';
  function restAction() {
    if (isRest) setMode('focus');
    else startRest();
  }
  const percent = Math.round(progress * 100);
  const Panel = minimal ? View : GlassPanel;

  return (
    <Panel style={[styles.timerCard, compact && styles.compactCard, fillHeight && styles.grow, dense && styles.denseCard, minimal && styles.minimalCard]}>
      <View style={[styles.timerBody, compact && styles.timerBodyCompact, fillHeight && styles.grow, dense && styles.denseBody, minimal && styles.minimalBody]}>
        <View style={fillHeight && styles.dialSlot}>
          <TimerDial size={dialSize} clock={clock} progress={progress} isRest={isRest} isRunning={isRunning} />
        </View>

        <View style={[styles.details, compact && styles.detailsCompact]}>
          <View style={styles.controlsRow}>
            <Pressable style={({ pressed }) => [styles.btnStart, isRunning && styles.btnStartRunning, !canStart && styles.disabled, pressed && styles.pressed]}
              onPress={toggle} disabled={!canStart} accessibilityRole="button">
              <Text style={styles.btnText}>{finished ? 'Hoàn thành' : isRunning ? 'Tạm dừng' : progress > 0 ? 'Tiếp tục' : 'Bắt đầu'}</Text>
            </Pressable>
            <Pressable style={({ pressed }) => [styles.btnReset, pressed && styles.pressed]}
              onPress={reset} accessibilityRole="button">
              <Text style={styles.btnTextReset}>Đặt lại</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={!canRest}
              onPress={restAction} style={({ pressed }) => [styles.restAction, pressed && styles.pressed, !canRest && styles.disabled]}>
              <Text style={styles.restActionText}>{isRest ? 'Về tập trung' : 'Nghỉ'}</Text>
            </Pressable>
          </View>

          <View style={styles.summary}>
            <View style={styles.progressRow}>
              <Text style={[styles.secondary, styles.taskTitle]} numberOfLines={1}>{taskTitle ?? (allTasksDone ? 'Đã hoàn thành mọi việc' : 'Chưa chọn công việc')}</Text>
              <Text style={styles.progressValue}>{percent}%</Text>
            </View>
            <View style={styles.progressTrack} accessibilityRole="progressbar" accessibilityLabel="Tiến độ phiên"
              accessibilityValue={{ min: 0, max: 100, now: percent }}>
              <View style={[styles.progressFill, { width: `${percent}%` }]} />
            </View>
            <View style={styles.progressRow}>
              <Text style={styles.secondary}>Công việc đã xong</Text>
              <Text style={styles.progressValue}>{completedFocusInCycle}/{cycleLength}</Text>
            </View>
          </View>
        </View>
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  timerCard: { padding: GMSpacing.lg, backgroundColor: 'rgba(13, 34, 28, 0.89)', gap: GMSpacing.lg },
  minimalCard: { borderWidth: 0, padding: 0, paddingHorizontal: 2, backgroundColor: 'transparent', gap: 11 },
  minimalBody: { gap: 12 },
  grow: { flexGrow: 1 },
  denseCard: { padding: 16, gap: 16 },
  denseBody: { gap: 16 },
  dialSlot: { flexGrow: 1, justifyContent: 'center' },
  compactCard: { padding: GMSpacing.sm, gap: GMSpacing.sm },
  restAction: { minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 9, borderRadius: 15,
    borderWidth: 1, borderColor: GMColors.borderAccent, backgroundColor: GMColors.surfaceSoft },
  restActionText: { color: GMColors.accent, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  disabled: { opacity: 0.45 },
  timerBody: { alignItems: 'center', gap: GMSpacing.lg },
  timerBodyCompact: { flexDirection: 'row', gap: GMSpacing.md },
  details: { width: '100%', minWidth: 0, gap: 10 },
  detailsCompact: { flex: 1, width: undefined },
  controlsRow: { flexDirection: 'row', gap: 8 },
  btnStart: { flex: 1, minHeight: 48, paddingHorizontal: 10, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: GMColors.accent },
  btnStartRunning: { backgroundColor: GMColors.primarySage },
  btnReset: { minWidth: 62, paddingHorizontal: 8, minHeight: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: GMColors.border, backgroundColor: GMColors.surfaceSoft },
  btnText: { fontSize: GMType.body, fontWeight: '800', color: GMColors.onAccent, textAlign: 'center' },
  btnTextReset: { fontSize: GMType.bodySmall, fontWeight: '700', color: GMColors.text },
  pressed: { opacity: 0.72 },
  summary: { borderWidth: 1, borderColor: GMColors.borderSoft, borderRadius: 13, padding: 10, gap: 7 },
  progressRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  taskTitle: { flex: 1, minWidth: 0 },
  secondary: { fontSize: GMType.bodySmall, color: GMColors.textSecondary },
  progressValue: { fontSize: GMType.bodySmall, fontWeight: '700', color: GMColors.accent },
  progressTrack: { height: 4, borderRadius: 3, backgroundColor: GMColors.borderSoft, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: GMColors.accent },

});
