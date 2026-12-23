import { MiniSceneArt } from './mini-scene-art';
import type { MiniSceneId } from '@/types/mellowtime';

export default function MiniScene({ scene, size }: { scene: MiniSceneId; size: number; paused?: boolean; animated?: boolean }) {
  return <MiniSceneArt scene={scene} size={size} />;
}
