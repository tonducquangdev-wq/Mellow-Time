import { useEffect, useRef, useState } from 'react';
import { MiniSceneArt } from './mini-scene-art';
import type { MiniSceneId } from '@/types/mellowtime';

export default function MiniScene({ scene, size, paused = false }: { scene: MiniSceneId; size: number; paused?: boolean }) {
  return <SceneSurface key={scene} scene={scene} size={size} paused={paused} />;
}

function SceneSurface({ scene, size, paused }: { scene: MiniSceneId; size: number; paused: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  const refresh = useRef<(() => void) | undefined>(undefined);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    pausedRef.current = paused;
    refresh.current?.();
  }, [paused]);

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let disposed = false;
    let frame = 0;
    let artwork: Awaited<ReturnType<typeof import('./mini-scene-model.web').createMiniScene>> | undefined;
    let time = 0;
    let lastFrame = 0;
    const stop = () => { cancelAnimationFrame(frame); frame = 0; lastFrame = 0; };
    const resize = () => {
      if (artwork) artwork.resize(node.clientWidth, node.clientHeight);
    };
    const redraw = (timestamp: number) => {
      frame = 0;
      if (!artwork || disposed || document.hidden || pausedRef.current || motion.matches) return;
      if (!lastFrame || timestamp - lastFrame >= 32) {
        if (lastFrame) time += Math.min(timestamp - lastFrame, 70) / 1000;
        lastFrame = timestamp;
        artwork.draw(time);
      }
      frame = requestAnimationFrame(redraw);
    };
    const sync = () => {
      stop();
      if (disposed || !artwork || document.hidden || pausedRef.current || motion.matches) return;
      frame = requestAnimationFrame(redraw);
    };
    const discard = () => { stop(); artwork?.dispose(); artwork = undefined; };
    const onMotion = () => {
      if (motion.matches) { discard(); setReady(false); }
      else void load();
    };
    const loseContext = () => { discard(); setReady(false); };
    async function load() {
      if (disposed || motion.matches || artwork) return;
      try {
        const { createMiniScene } = await import('./mini-scene-model.web');
        if (disposed || motion.matches || artwork || !node) return;
        artwork = createMiniScene(node, scene);
        resize();
        setReady(true);
        sync();
      } catch {
        if (!disposed) { discard(); setReady(false); }
      }
    }

    refresh.current = sync;
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    node.addEventListener('webglcontextlost', loseContext);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', onMotion);
    void load();
    return () => {
      disposed = true;
      refresh.current = undefined;
      observer.disconnect();
      node.removeEventListener('webglcontextlost', loseContext);
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', onMotion);
      discard();
    };
  }, [scene]);

  return (
    <div data-mini-scene={scene} data-mini-scene-mode={ready ? '3d' : 'static'} aria-hidden="true"
      style={{ width: size, height: size * 0.74, position: 'relative', pointerEvents: 'none' }}>
      {!ready && <MiniSceneArt scene={scene} size={size} />}
      <canvas ref={canvas} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: ready ? 1 : 0 }} />
    </div>
  );
}
