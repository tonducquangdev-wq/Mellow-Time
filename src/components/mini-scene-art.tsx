import { Image } from 'expo-image';
import type { MiniSceneId } from '@/types/mellowtime';

const artworks = {
  oasis: require('@/assets/images/mini-oasis.webp'),
  ocean: require('@/assets/images/mini-ocean.webp'),
};

export function MiniSceneArt({ scene, size }: { scene: MiniSceneId; size: number }) {
  return <Image source={artworks[scene]} contentFit="contain" style={{ width: size, height: size * 0.74 }} accessible={false} />;
}
