import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

export default function CampfireScene({ composition = 'center' }: { composition?: 'center' | 'side' | 'stacked' }) {
  const stacked = composition === 'stacked';
  return (
    <View style={styles.scene}>
      <Image
        source={require('@/assets/images/campfire-dog.webp')}
        style={[StyleSheet.absoluteFill, stacked && styles.portraitImage]}
        contentFit="cover"
        contentPosition={stacked ? 'right bottom' : 'center'}
        accessible={false}
      />
      <View style={[StyleSheet.absoluteFill, stacked ? styles.portraitShade : styles.wideShade]} />
    </View>
  );
}
const styles = StyleSheet.create({
  scene: { flex: 1, backgroundColor: '#0a191e' },
  portraitImage: { top: '27%' },
  portraitShade: { backgroundImage: 'linear-gradient(180deg, #0a191e 26%, #0a191e94 37%, transparent 67%)' },
  wideShade: { backgroundImage: 'linear-gradient(90deg, #07161cd9 0%, #07161c66 36%, transparent 62%)' },
});
