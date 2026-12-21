import { Asset } from 'expo-asset';
import type { AmbientLayer, AmbientMixer } from './ambient-mix';

export function createAmbientMixer(): AmbientMixer {
  let context: AudioContext | null = null;
  const layers = new Set<AmbientLayer>();
  return {
    start(assetId) {
      const WebAudio = window.AudioContext ?? (window as Window & {
        webkitAudioContext?: typeof AudioContext;
      }).webkitAudioContext;
      if (!WebAudio) throw new Error('Web Audio unavailable');
      const current = context ??= new WebAudio();
      // Resume synchronously in the user gesture, before downloading or decoding.
      const resumed = current.state === 'running' ? Promise.resolve() : current.resume();
      const request = new AbortController();
      const timeout = setTimeout(() => request.abort(), 15_000);
      const gainNode = current.createGain();
      gainNode.gain.value = 0;
      gainNode.connect(current.destination);
      let player: AudioBufferSourceNode | undefined;
      let level = 0;
      let stopped = false;

      const ready = (async () => {
        await Promise.race([
          resumed,
          new Promise<never>((_, reject) => request.signal.addEventListener('abort', () => reject(new Error('Audio cancelled')), { once: true })),
        ]);
        if (stopped) return;
        const uri = Asset.fromModule(assetId).uri;
        const response = await fetch(uri, { signal: request.signal });
        if (!response.ok) throw new Error('Audio file unavailable');
        const buffer = await current.decodeAudioData(await response.arrayBuffer());
        if (stopped) return;
        player = current.createBufferSource();
        player.buffer = buffer;
        player.loop = true;
        player.connect(gainNode);
        gainNode.gain.setTargetAtTime(level, current.currentTime, 0.02);
        player.start();
      })().finally(() => clearTimeout(timeout));

      const layer: AmbientLayer = {
        ready,
        setGain(value) {
          if (stopped) return;
          level = value;
          const now = current.currentTime;
          gainNode.gain.cancelScheduledValues(now);
          gainNode.gain.setTargetAtTime(value, now, 0.02);
        },
        stop() {
          if (stopped) return;
          stopped = true;
          request.abort();
          clearTimeout(timeout);
          layers.delete(layer);
          const node = player;
          player = undefined;
          if (node && current.state === 'running') {
            const now = current.currentTime;
            // A brief release avoids a click when a playing loop is stopped mid-wave.
            gainNode.gain.cancelScheduledValues(now);
            gainNode.gain.setTargetAtTime(0, now, 0.004);
            node.onended = () => { node.disconnect(); gainNode.disconnect(); };
            try { node.stop(now + 0.025); return; } catch { /* already stopped */ }
          }
          node?.disconnect();
          gainNode.disconnect();
        },
      };
      layers.add(layer);
      return layer;
    },
    dispose() {
      for (const layer of layers) layer.stop();
      const current = context;
      context = null;
      if (current && current.state !== 'closed') void current.close().catch(() => {});
    },
  };
}
