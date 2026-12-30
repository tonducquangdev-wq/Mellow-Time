import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { GMColors } from '@/constants/mellowtime-theme';
import { usePomodoro } from '@/hooks/use-pomodoro';
import MiniTimerButton from './mini-timer-button';

/** Native fallback is deliberately in-app; iOS/Android cannot promise a
 * system-wide arbitrary always-on-top window using web Picture-in-Picture. */
export default function MiniTimerControl() {
  const [open, setOpen] = useState(false);
  const timer = usePomodoro();
  const color = timer.mode === 'focus' ? '#a6e2c3' : '#efb76b';
  return (
    <>
      <MiniTimerButton open={open} onPress={() => setOpen((current) => !current)} />
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.shade}>
          <View style={styles.card} accessibilityViewIsModal>
            <Pressable accessibilityRole="button" accessibilityLabel="Đóng đồng hồ mini"
              onPress={() => setOpen(false)} style={styles.close}><Text style={styles.closeLabel}>×</Text></Pressable>
            <View style={[styles.dial, { borderColor: color }]}>
              <Text style={[styles.phase, { color }]}>{timer.mode === 'focus' ? 'TẬP TRUNG' : 'NGHỈ'}</Text>
              <Text style={styles.clock} accessibilityLabel={`Thời gian còn lại ${timer.clock}`}>{timer.clock}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={timer.isRunning ? 'Tạm dừng' : 'Tiếp tục'}
                onPress={timer.toggle} style={styles.control}><Text style={styles.closeLabel}>{timer.isRunning ? 'Ⅱ' : '▶'}</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
const styles = StyleSheet.create({
  shade: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0d1714d9' },
  card: { width: 228, height: 228, borderRadius: 26, backgroundColor: '#14221f', alignItems: 'center', justifyContent: 'center' },
  dial: { width: 178, height: 178, borderRadius: 89, borderWidth: 4, alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: '#1b3029' },
  phase: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5 },
  clock: { color: GMColors.text, fontSize: 36, fontWeight: '700', fontVariant: ['tabular-nums'] },
  control: { minWidth: 38, minHeight: 38, justifyContent: 'center', alignItems: 'center', borderRadius: 14, backgroundColor: '#233e36' },
  close: { position: 'absolute', right: 8, top: 8, zIndex: 1, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  closeLabel: { color: GMColors.text, fontSize: 20 },
});
