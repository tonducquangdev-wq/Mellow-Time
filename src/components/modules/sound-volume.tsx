import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GMColors } from '@/constants/mellowtime-theme';

export type SoundVolumeProps = { name: string; volume: number; tint: string; onChange: (volume: number) => void };

export default function SoundVolume({ name, volume, tint, onChange }: SoundVolumeProps) {
  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Giảm âm lượng ${name}`} style={styles.step}
        disabled={volume === 0} onPress={() => onChange(Math.max(0, volume - 10))}><Text style={styles.glyph}>−</Text></Pressable>
      <View style={styles.track}><View style={{ width: `${volume}%`, height: '100%', backgroundColor: tint }} /></View>
      <Text style={styles.value}>{volume}%</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`Tăng âm lượng ${name}`} style={styles.step}
        disabled={volume === 100} onPress={() => onChange(Math.min(100, volume + 10))}><Text style={styles.glyph}>+</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  track: { height: 4, flex: 1, borderRadius: 4, overflow: 'hidden', backgroundColor: GMColors.border },
  step: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  glyph: { color: GMColors.text, fontSize: 18 },
  value: { color: GMColors.textSecondary, fontSize: 12, minWidth: 35, textAlign: 'right', fontVariant: ['tabular-nums'] },
});
