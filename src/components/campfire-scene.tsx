import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

// Web loads the animated 3D scene. Native keeps a quiet, lightweight background.
export default function CampfireScene() {
  return (
    <View style={styles.scene}>
      <Image source={require('@/assets/images/background.png')} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      <View style={styles.tint} />
    </View>
  );
}
const styles = StyleSheet.create({
  scene: { flex: 1, backgroundColor: '#142620' },
  tint: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(10,22,26,0.42)' },
});
