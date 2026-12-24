import { Platform, StyleSheet, Text, View } from 'react-native';
import DialRings from './dial-rings';

type Props = {
  size: number;
  clock: string;
  progress: number;
  isRest: boolean;
  isRunning: boolean;
};

export default function TimerDial({ size, clock, progress, isRest, isRunning }: Props) {
  const ratio = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
  const accent = isRest ? '#E8C78F' : '#A6DDD0';
  const status = isRunning ? (isRest ? 'Đang nghỉ' : 'Đang đếm ngược') : ratio > 0 ? 'Đã tạm dừng' : 'Sẵn sàng';
  const fontSize = Math.floor(size * (clock.length > 5 ? .167 : .205));
  const labelSize = Math.max(9, Math.min(13, size * .052));
  return (
    <View style={[styles.dial, { width: size, height: size, borderRadius: size / 2 }]}
      {...(Platform.OS === 'web' ? { dataSet: { timerDial: 'tech', timerMode: isRest ? 'rest' : 'focus' } } : {})}>
      <DialRings progress={ratio} accent={accent} running={isRunning} />
      <View style={[styles.center, { gap: Math.max(3, Math.round(size * .022)) }]}>
        <View style={styles.phase}>
          <View aria-hidden style={[styles.indicator, { backgroundColor: accent, opacity: isRunning ? 1 : .55 }]} />
          <Text numberOfLines={1} style={[styles.phaseText, { color: accent, fontSize: labelSize }]}>
            {isRest ? 'NGHỈ' : 'TẬP TRUNG'}
          </Text>
        </View>
        <Text numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={`Thời gian còn lại ${clock}`}
          style={[styles.clock, { fontSize, lineHeight: Math.ceil(fontSize * 1.18) }]}>{clock}</Text>
        <Text numberOfLines={1} style={[styles.status, { fontSize: labelSize }]}>{status}</Text>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  dial: { position: 'relative', alignItems: 'center', justifyContent: 'center', backgroundColor: '#132E2B',
    boxShadow: '0 8px 24px #071D1A50' },
  center: { alignItems: 'center', width: '61%', justifyContent: 'center' },
  phase: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  indicator: { width: 5, height: 5, borderRadius: 3 },
  phaseText: { fontWeight: '700', letterSpacing: 1.25, textAlign: 'center' },
  clock: { width: '100%', color: '#EEF9F6', textAlign: 'center', fontWeight: '600',
    fontFamily: Platform.select({ web: 'ui-monospace, SFMono-Regular, Consolas, monospace', ios: 'Menlo', android: 'monospace' }),
    fontVariant: ['tabular-nums'], letterSpacing: -1.2 },
  status: { color: '#B7D2C8', textAlign: 'center', fontWeight: '500' },
});
