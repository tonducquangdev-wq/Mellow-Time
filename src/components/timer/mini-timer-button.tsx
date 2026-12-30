import { Pressable, StyleSheet, View } from 'react-native';
import { GMColors } from '@/constants/mellowtime-theme';

export default function MiniTimerButton({ open, busy = false, onPress }: {
  open: boolean;
  busy?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button"
      accessibilityLabel={open ? 'Đóng đồng hồ mini' : 'Thu nhỏ đồng hồ'}
      accessibilityHint="Cửa sổ nổi nếu trình duyệt hỗ trợ"
      accessibilityState={{ disabled: busy, expanded: open }}
      disabled={busy} onPress={onPress}
      style={({ pressed }) => [styles.button, open && styles.active, (pressed || busy) && styles.pressed]}>
      <View pointerEvents="none" style={styles.outer}><View style={styles.inner} /></View>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  button: {
    width: 44, height: 44, borderRadius: 14, borderWidth: 1, borderColor: GMColors.borderSoft,
    backgroundColor: GMColors.surfaceSoft, alignItems: 'center', justifyContent: 'center',
  },
  active: { borderColor: GMColors.accent },
  pressed: { opacity: .68 },
  outer: { width: 23, height: 17, borderColor: GMColors.accent, borderWidth: 1.6, borderRadius: 4 },
  inner: { position: 'absolute', right: 2, bottom: 2, width: 10, height: 7, borderRadius: 2, backgroundColor: GMColors.accent },
});
