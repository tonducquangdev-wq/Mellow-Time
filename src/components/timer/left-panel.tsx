import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassPanel } from '@/components/glass-panel';
import { GMColors, GMRadii, GMSpacing, GMType } from '@/constants/mellowtime-theme';
import { useMellowTimeSelector } from '@/context/mellowtime-context';
import { usePomodoro } from '@/hooks/use-pomodoro';
import { TIMER_MODES } from '@/types/mellowtime';

export default function LeftPanel() {
  const { mode, progress, isRunning, clock, completedFocusInCycle, cycleLength, toggle, reset, setMode } =
    usePomodoro();
  const taskTitle = useMellowTimeSelector((state) =>
    state.tasks.find((task) => task.id === state.activeTaskId)?.title ?? 'Chưa có nhiệm vụ',
  );
  const modeLabel = TIMER_MODES.find((item) => item.id === mode)?.label;

  return (
    <View style={styles.content}>
      <GlassPanel soft style={styles.logoPanel}>
        <View style={styles.logoRow}>
          <View style={styles.logoIcon}>
            <SymbolView name={{ ios: 'timer', android: 'timer', web: 'timer' }} size={20} weight="bold" tintColor={GMColors.deepSage} />
          </View>
          <View style={styles.logoTextGroup}>
            <Text style={styles.logo}>MellowTime</Text>
          </View>
        </View>
      </GlassPanel>

      <GlassPanel style={styles.timerCard}>
        <View style={styles.modeRow} accessibilityRole="tablist">
          {TIMER_MODES.map(({ id, label }) => (
            <Pressable
              key={id}
              style={({ pressed }) => [styles.modeChip, id === mode && styles.modeChipActive, pressed && styles.pressed]}
              onPress={() => setMode(id)}
              accessibilityRole="tab"
              aria-selected={id === mode}
            >
              <Text style={[styles.modeChipLabel, id === mode && styles.modeChipLabelActive]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <Text
          style={styles.clock}
          numberOfLines={1}
          adjustsFontSizeToFit
          accessibilityLabel={`Thời gian còn lại ${clock}`}
        >
          {clock}
        </Text>
        <Text style={styles.modeLabel}>{modeLabel}</Text>
        <View style={styles.controlsRow}>
          <Pressable
            style={({ pressed }) => [styles.btnStart, isRunning && styles.btnStartRunning, pressed && styles.pressed]}
            onPress={toggle}
            accessibilityRole="button"
          >
            <Text style={styles.btnText}>{isRunning ? 'Tạm dừng' : 'Bắt đầu'}</Text>
          </Pressable>
          <Pressable style={({ pressed }) => [styles.btnReset, pressed && styles.pressed]} onPress={reset} accessibilityRole="button">
            <Text style={styles.btnTextReset}>Đặt lại</Text>
          </Pressable>
        </View>
      </GlassPanel>

      <GlassPanel soft style={styles.taskProgressPanel}>
        <View style={styles.taskRow}>
          <Text style={[styles.secondary, styles.taskTitle]} numberOfLines={2} accessibilityLabel={taskTitle}>
            {taskTitle}
          </Text>
          <View style={styles.dotRow} accessibilityLabel={`${completedFocusInCycle}/${cycleLength} phiên tập trung`}>
            {Array.from({ length: cycleLength }, (_, index) => (
              <View key={index} style={[styles.dot, index < completedFocusInCycle && styles.dotFilled]} />
            ))}
          </View>
        </View>
        <View style={styles.progressRow}>
          <Text style={styles.secondary}>Tiến trình phiên</Text>
          <Text style={styles.progressValue}>{Math.round(progress * 100)}%</Text>
        </View>
      </GlassPanel>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: GMSpacing.md },
  logoPanel: { paddingVertical: GMSpacing.sm, paddingHorizontal: GMSpacing.md },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: GMSpacing.sm },
  logoIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: GMColors.accent, alignItems: 'center', justifyContent: 'center' },
  logoTextGroup: { flex: 1, minWidth: 0 },
  logo: { fontSize: 22, fontWeight: '700', color: GMColors.text },
  secondary: { fontSize: GMType.bodySmall, color: GMColors.textSecondary },
  timerCard: { padding: GMSpacing.md, alignItems: 'center' },
  modeRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: GMSpacing.xs },
  modeChip: { minWidth: 44, minHeight: 44, paddingHorizontal: GMSpacing.sm, paddingVertical: GMSpacing.xs, borderRadius: GMRadii.pill, backgroundColor: GMColors.surfaceSoft, borderWidth: 1, borderColor: GMColors.borderSoft, alignItems: 'center', justifyContent: 'center' },
  modeChipActive: { backgroundColor: GMColors.accent, borderColor: GMColors.accent },
  modeChipLabel: { fontSize: GMType.bodySmall, fontWeight: '600', color: GMColors.textSecondary, textAlign: 'center' },
  modeChipLabelActive: { color: GMColors.onAccent },
  clock: { width: '100%', textAlign: 'center', fontSize: 88, fontWeight: '800', color: GMColors.text, fontVariant: ['tabular-nums'] },
  modeLabel: { fontSize: GMType.body, color: GMColors.textSecondary, marginBottom: GMSpacing.sm },
  controlsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: GMSpacing.sm, width: '100%' },
  btnStart: { flexGrow: 1, minWidth: 44, minHeight: 44, padding: GMSpacing.sm, borderRadius: GMRadii.card, alignItems: 'center', justifyContent: 'center', backgroundColor: GMColors.accent },
  btnStartRunning: { backgroundColor: GMColors.primarySage },
  btnReset: { minWidth: 44, minHeight: 44, padding: GMSpacing.sm, borderRadius: GMRadii.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: GMColors.border, backgroundColor: GMColors.surfaceSoft },
  btnText: { fontSize: GMType.body, fontWeight: '700', color: GMColors.deepSage },
  btnTextReset: { fontSize: GMType.body, fontWeight: '600', color: GMColors.text },
  pressed: { opacity: 0.72 },
  taskProgressPanel: { padding: GMSpacing.md, gap: GMSpacing.sm, borderRadius: GMRadii.card },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: GMSpacing.sm },
  taskTitle: { flex: 1, minWidth: 0, fontWeight: '600' },
  progressRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: GMSpacing.xs },
  progressValue: { fontSize: GMType.bodySmall, fontWeight: '700', color: GMColors.accent },
  dotRow: { flexDirection: 'row', gap: GMSpacing.xs },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: GMColors.borderSoft },
  dotFilled: { backgroundColor: GMColors.accent },
});
