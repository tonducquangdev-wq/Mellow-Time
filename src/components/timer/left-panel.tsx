import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { GlassPanel } from '@/components/glass-panel';
import { GMColors, GMSpacing, GMType } from '@/constants/mellowtime-theme';
import { useMellowTimeDispatch, useMellowTimeSelector } from '@/context/mellowtime-context';
import { usePomodoro } from '@/hooks/use-pomodoro';

const marks = Array.from({ length: 40 }, (_, index) => {
  const angle = index * 9;
  const radians = angle * Math.PI / 180;
  return {
    left: `${50 + Math.sin(radians) * 46}%` as const,
    top: `${50 - Math.cos(radians) * 46}%` as const,
    transform: [{ rotate: `${angle}deg` as const }],
  };
});

export default function LeftPanel({ compact, dialSize, fillHeight = false, dense = false, minimal = false }: { compact: boolean; dialSize: number; fillHeight?: boolean; dense?: boolean; minimal?: boolean }) {
  const { mode, progress, isRunning, clock, completedFocusInCycle, cycleLength, toggle, reset, setMode, startRest } = usePomodoro();
  const taskTitle = useMellowTimeSelector((state) =>
    state.tasks.find((task) => task.id === state.activeTaskId)?.title,
  );
  const focus = useMellowTimeSelector(state => state.settings.focusMinutes);
  const rest = useMellowTimeSelector(state => state.settings.shortBreakMinutes);
  const dispatch = useMellowTimeDispatch();
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? String(rest);
  const valid = /^\d{1,3}$/.test(value) && Number(value) >= 1 && Number(value) <= 480;
  const [focusDraft, setFocusDraft] = useState<{ hours: string; minutes: string } | null>(null);
  const focusValue = focusDraft ?? { hours: String(Math.floor(focus / 60)), minutes: String(focus % 60) };
  const focusTotal = Number(focusValue.hours) * 60 + Number(focusValue.minutes);
  const validFocus = /^\d*$/.test(focusValue.hours) && /^\d*$/.test(focusValue.minutes) &&
    Number(focusValue.minutes) < 60 && Number.isInteger(focusTotal) && focusTotal >= 1 && focusTotal <= 480;
  const isRest = mode !== 'focus';

  function saveFocus() {
    if (focusDraft === null || !validFocus) return;
    if (focusTotal !== focus) {
      dispatch({ type: 'UPDATE_SETTINGS', now: Date.now(), settings: { focusMinutes: focusTotal } });
    }
    setFocusDraft(null);
  }
  function toggleTimer() {
    if (!isRunning && !isRest && !validFocus) return;
    saveFocus();
    saveRest();
    toggle();
  }
  function resetTimer() {
    saveFocus();
    if (!validFocus) setFocusDraft(null);
    saveRest();
    reset();
  }
  function saveRest() {
    if (draft === null) return;
    if (valid) {
      const minutes = Number(value);
      dispatch({ type: 'UPDATE_SETTINGS', now: Date.now(), settings: {
        shortBreakMinutes: minutes, longBreakMinutes: minutes,
      } });
    }
    setDraft(null);
  }
  function restAction() {
    saveFocus();
    if (isRest) { setMode('focus'); return; }
    if (!valid) return;
    startRest(Number(value));
    setDraft(null);
  }
  const percent = Math.round(progress * 100);
  const Panel = minimal ? View : GlassPanel;

  return (
    <Panel style={[styles.timerCard, compact && styles.compactCard, fillHeight && styles.grow, dense && styles.denseCard, minimal && styles.minimalCard]}>
      <View style={styles.durationBar}>
        <View style={styles.durationGroup}>
          <Text style={styles.durationLabel}>Tập trung</Text>
          <View style={styles.durationFields}>
            <TextInput accessibilityLabel="Thời gian tập trung (giờ)" accessibilityHint="Từ 0 đến 8 giờ"
              value={focusValue.hours} onChangeText={hours => setFocusDraft({ ...focusValue, hours })}
              onBlur={saveFocus} onSubmitEditing={saveFocus} maxLength={1} inputMode="numeric" selectTextOnFocus
              aria-invalid={!validFocus} style={[styles.focusInput, !validFocus && styles.invalidRestInput]} />
            <Text style={styles.restLabel}>giờ</Text>
            <TextInput accessibilityLabel="Thời gian tập trung (phút)" accessibilityHint="Từ 0 đến 59 phút. Tổng thời gian từ 1 đến 480 phút"
              value={focusValue.minutes} onChangeText={minutes => setFocusDraft({ ...focusValue, minutes })}
              onBlur={saveFocus} onSubmitEditing={saveFocus} maxLength={2} inputMode="numeric" selectTextOnFocus
              aria-invalid={!validFocus} style={[styles.focusInput, !validFocus && styles.invalidRestInput]} />
            <Text style={styles.restLabel}>phút</Text>
          </View>
        </View>
        <View style={styles.durationDivider} />
        <View style={styles.durationGroup}>
          <Text style={styles.durationLabel}>Nghỉ</Text>
          <View style={styles.durationFields}>
            <TextInput accessibilityLabel="Thời gian nghỉ (phút)" accessibilityHint="Từ 1 đến 480 phút"
              value={value} onChangeText={setDraft} onBlur={saveRest}
              onSubmitEditing={saveRest} maxLength={3} inputMode="numeric" selectTextOnFocus
              aria-invalid={!valid} style={[styles.restInput, !valid && styles.invalidRestInput]} />
            <Text style={styles.restLabel}>phút</Text>
          </View>
        </View>
      </View>

      <View style={[styles.timerBody, compact && styles.timerBodyCompact, fillHeight && styles.grow, dense && styles.denseBody, minimal && styles.minimalBody]}>
        <View style={fillHeight && styles.dialSlot}>
          <View style={[styles.dial, { width: dialSize, height: dialSize, borderRadius: dialSize / 2 }]}>
            {marks.map((mark, i) => <View key={i} pointerEvents="none"
              style={[styles.mark, mark, i < Math.round(progress * marks.length) && styles.markOn]} />)}
            <Text numberOfLines={1} accessibilityLabel={`Thời gian còn lại ${clock}`}
              style={[styles.clock, { fontSize: Math.floor(dialSize * (clock.length > 5 ? 0.22 : 0.265)) }]}>{clock}</Text>
            <Text style={styles.clockStatus}>{isRest ? (isRunning ? 'Đang nghỉ' : progress > 0 ? 'Nghỉ · Tạm dừng' : 'Sẵn sàng nghỉ') : isRunning ? 'Đang đếm ngược' : progress > 0 ? 'Đã tạm dừng' : 'Sẵn sàng'}</Text>
          </View>
        </View>

        <View style={[styles.details, compact && styles.detailsCompact]}>
          <View style={styles.controlsRow}>
            <Pressable style={({ pressed }) => [styles.btnStart, isRunning && styles.btnStartRunning, !isRunning && !isRest && !validFocus && styles.disabled, pressed && styles.pressed]}
              onPress={toggleTimer} disabled={!isRunning && !isRest && !validFocus} accessibilityRole="button">
              <Text style={styles.btnText}>{isRunning ? 'Tạm dừng' : progress > 0 ? 'Tiếp tục' : 'Bắt đầu'}</Text>
            </Pressable>
            <Pressable style={({ pressed }) => [styles.btnReset, pressed && styles.pressed]}
              onPress={resetTimer} accessibilityRole="button">
              <Text style={styles.btnTextReset}>Đặt lại</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={!isRest && !valid}
              onPress={restAction} style={({ pressed }) => [styles.restAction, pressed && styles.pressed, !isRest && !valid && styles.disabled]}>
              <Text style={styles.restActionText}>{isRest ? 'Về tập trung' : 'Nghỉ ngay'}</Text>
            </Pressable>
          </View>

          <View style={styles.summary}>
            <View style={styles.progressRow}>
              <Text style={[styles.secondary, styles.taskTitle]} numberOfLines={1}>{taskTitle ?? 'Chưa chọn công việc'}</Text>
              <Text style={styles.progressValue}>{percent}%</Text>
            </View>
            <View style={styles.progressTrack} accessibilityRole="progressbar" accessibilityLabel="Tiến độ phiên"
              accessibilityValue={{ min: 0, max: 100, now: percent }}>
              <View style={[styles.progressFill, { width: `${percent}%` }]} />
            </View>
            <View style={styles.progressRow}>
              <Text style={styles.secondary}>Chu kỳ tập trung</Text>
              <View style={styles.dotRow} accessibilityLabel={`${completedFocusInCycle}/${cycleLength} phiên tập trung`}>
                {Array.from({ length: cycleLength }, (_, index) => (
                  <View key={index} style={[styles.dot, index < completedFocusInCycle && styles.dotFilled]} />
                ))}
              </View>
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
  durationBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 11, alignSelf: 'center' },
  durationGroup: { alignItems: 'center', gap: 3 },
  durationLabel: { color: GMColors.textSecondary, fontSize: 12, fontWeight: '700' },
  durationFields: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  durationDivider: { width: 1, height: 36, backgroundColor: GMColors.borderSoft },
  restLabel: { color: GMColors.textSecondary, fontSize: 12, fontWeight: '600' },
  focusInput: { width: 44, height: 44, paddingHorizontal: 3, borderRadius: 11, borderWidth: 1,
    borderColor: GMColors.border, color: GMColors.text, backgroundColor: GMColors.surfaceSoft,
    textAlign: 'center', fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  restInput: { width: 52, height: 44, paddingHorizontal: 3, borderRadius: 11, borderWidth: 1,
    borderColor: GMColors.border, color: GMColors.text, backgroundColor: GMColors.surfaceSoft,
    textAlign: 'center', fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  invalidRestInput: { borderColor: '#EBA58C' },
  restAction: { minHeight: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 9, borderRadius: 15,
    borderWidth: 1, borderColor: GMColors.borderAccent, backgroundColor: GMColors.surfaceSoft },
  restActionText: { color: GMColors.accent, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  disabled: { opacity: 0.45 },
  timerBody: { alignItems: 'center', gap: GMSpacing.lg },
  timerBodyCompact: { flexDirection: 'row', gap: GMSpacing.md },
  dial: { position: 'relative', justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(61,94,76,0.26)', borderColor: 'rgba(175,204,177,0.29)', borderWidth: 1 },
  mark: { position: 'absolute', width: 2, height: 4, marginLeft: -1, marginTop: -2, borderRadius: 1, backgroundColor: 'rgba(208,226,208,0.27)' },
  markOn: { backgroundColor: GMColors.accent },
  clock: { color: GMColors.text, fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'], letterSpacing: -1.8, maxWidth: '90%' },
  clockStatus: { color: GMColors.textSecondary, fontSize: 12, marginTop: 4 },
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
  dotRow: { flexDirection: 'row', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: GMColors.border },
  dotFilled: { backgroundColor: GMColors.accent },
});
