import { createAudioPlayer } from 'expo-audio';
import type { AmbientLayer, AmbientMixer } from './ambient-mix';

export function createAmbientMixer(): AmbientMixer {
  const layers = new Set<AmbientLayer>();
  return {
    start(source) {
      const player = createAudioPlayer(source);
      let settle!: () => void;
      let fail!: (error: Error) => void;
      let stopped = false;
      const ready = new Promise<void>((resolve, reject) => { settle = resolve; fail = reject; });
      const timeout = setTimeout(() => fail(new Error('Audio load timed out')), 15_000);
      const listener = player.addListener('playbackStatusUpdate', (status) => {
        if (status.error || status.playbackState === 'failed') fail(new Error('Audio playback failed'));
        else if (status.playing) { clearTimeout(timeout); settle(); }
      });
      const layer: AmbientLayer = {
        ready,
        setGain(value) { if (!stopped) player.volume = value; },
        stop() {
          if (stopped) return;
          stopped = true;
          clearTimeout(timeout);
          listener.remove();
          layers.delete(layer);
          fail(new Error('Audio stopped'));
          try { player.pause(); } catch { /* already interrupted */ }
          try { player.remove(); } catch { /* already released */ }
        },
      };
      layers.add(layer);
      try {
        player.loop = true;
        player.volume = 0;
        player.play();
      } catch {
        fail(new Error('Audio could not start'));
      }
      return layer;
    },
    dispose() { for (const layer of layers) layer.stop(); },
  };
}
