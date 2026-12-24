import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

const ticks = Array.from({ length: 60 }, (_, index) => {
  const angle = index * 6;
  const radians = angle * Math.PI / 180;
  return {
    left: `${50 + Math.sin(radians) * 42}%` as const,
    top: `${50 - Math.cos(radians) * 42}%` as const,
    transform: [{ rotate: `${angle}deg` as const }],
  };
});
const inner = (index: number) => {
  const angle = index * 6;
  const radians = angle * Math.PI / 180;
  return { left: `${50 + Math.sin(radians) * 34.7}%` as const, top: `${50 - Math.cos(radians) * 34.7}%` as const,
    transform: [{ rotate: `${angle}deg` as const }] };
};
const innerTicks = ticks.map((_, index) => inner(index));

export default memo(function DialRings({ progress, accent, running }: { progress: number; accent: string; running: boolean }) {
  return <View pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}>
    <View style={styles.bezel} />
    <View style={styles.innerRing} />
    {ticks.map((position, index) => <View key={index}
      style={[styles.mark, index % 5 === 0 && styles.major, position, index < progress * 60 && { backgroundColor: accent, opacity: .9 }]} />)}
    {innerTicks.map((position, index) => <View key={index}
      style={[styles.segment, position, index < progress * 60 && { backgroundColor: accent },
        running && index === Math.min(59, Math.floor(progress * 60)) && { backgroundColor: accent }]} />)}
  </View>;
});
const styles = StyleSheet.create({
  bezel: { position: 'absolute', top: '3%', left: '3%', width: '94%', height: '94%', borderWidth: 1, borderColor: '#52746F', borderRadius: 999 },
  innerRing: { position: 'absolute', top: '18%', left: '18%', width: '64%', height: '64%', borderWidth: 1, borderColor: '#415F5B', borderRadius: 999, backgroundColor: '#102A27' },
  mark: { position: 'absolute', width: 1, height: 5, marginLeft: -.5, marginTop: -2.5, borderRadius: 1, opacity: .4, backgroundColor: '#A0BEB4' },
  major: { width: 2, height: 8, marginLeft: -1, marginTop: -4, opacity: .76 },
  segment: { position: 'absolute', width: 5, height: 3, marginLeft: -2.5, marginTop: -1.5, borderRadius: 1.5, backgroundColor: '#42645D' },
});
