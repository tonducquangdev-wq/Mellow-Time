import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { GMColors } from '@/constants/mellowtime-theme';
import { useMellowTimeSelector } from '@/context/mellowtime-context';
import { usePomodoro } from '@/hooks/use-pomodoro';
import MiniTimerButton from './mini-timer-button';
import TimerDial from './timer-dial';

/** Native fallback is deliberately in-app; iOS/Android cannot promise a
 * system-wide arbitrary always-on-top window using web Picture-in-Picture. */
export default function MiniTimerControl() {
  const [open, setOpen] = useState(false);
  const timer = usePomodoro();
  const taskTitle = useMellowTimeSelector(state => state.tasks.find(task => task.id === state.activeTaskId && !task.completed)?.title);
  const restMinutes = timer.restMinutes;
  const isRest = timer.mode !== 'focus';
  const label = timer.finished ? 'Hoàn thành' : timer.isRunning ? 'Tạm dừng' : timer.progress > 0 ? 'Tiếp tục' : 'Bắt đầu';
  const restLabel = isRest ? 'Về tập trung' : 'Nghỉ';
  return (
    <>
      <MiniTimerButton open={open} onPress={() => setOpen((current) => !current)} />
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.shade}>
          <View style={styles.card} accessibilityViewIsModal>
            <Pressable accessibilityRole="button" accessibilityLabel="Đóng đồng hồ mini"
              onPress={() => setOpen(false)} style={styles.close}><Text style={styles.closeLabel}>×</Text></Pressable>
            <TimerDial size={184} clock={timer.clock} progress={timer.progress} isRest={timer.mode !== 'focus'} isRunning={timer.isRunning} />
            <Text numberOfLines={1} style={styles.taskTitle}>{taskTitle ?? (timer.allTasksDone ? 'Đã hoàn thành mọi việc' : 'Chưa chọn công việc')}</Text>
            <View style={styles.controls}>
              <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={!timer.canStart} onPress={timer.toggle}
                style={[styles.control, styles.primary, timer.isRunning && styles.running]}>
                <Text style={styles.primaryText}>{label}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={restLabel} disabled={!timer.canRest}
                onPress={() => isRest ? timer.setMode('focus') : timer.startRest(restMinutes)} style={styles.control}>
                <Text style={styles.secondaryText}>{restLabel}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
const styles = StyleSheet.create({
  shade: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0d1714d9' },
  card: { width: 238, height: 288, gap: 8, paddingHorizontal: 10, borderRadius: 26, backgroundColor: '#14221f', alignItems: 'center', justifyContent: 'center' },
  taskTitle: { width: '100%', color: '#B7D2C8', fontSize: 12, fontWeight: '600', textAlign: 'center' },
  controls: { width: '100%', flexDirection: 'row', gap: 6 },
  control: { flex: 1, minHeight: 42, paddingHorizontal: 5, justifyContent: 'center', alignItems: 'center', borderRadius: 12, backgroundColor: '#233e36', borderWidth: 1, borderColor: '#45645b' },
  primary: { backgroundColor: '#E8C78F' }, running: { backgroundColor: '#A6DDD0' },
  primaryText: { color: '#17322B', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  secondaryText: { color: '#F7EAD3', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  close: { position: 'absolute', right: 8, top: 8, zIndex: 1, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  closeLabel: { color: GMColors.text, fontSize: 20 },
});
