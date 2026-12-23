import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { MiniSceneArt } from './mini-scene-art';
import type { MiniSceneId } from '@/types/mellowtime';

export default function MiniScene({ scene, size, paused = false, animated = true }: { scene: MiniSceneId; size: number; paused?: boolean; animated?: boolean }) {
  return <SceneSurface key={scene} scene={scene} size={size} paused={paused} animated={animated} />;
}

function SceneSurface({ scene, size, paused, animated }: { scene: MiniSceneId; size: number; paused: boolean; animated: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  const animatedRef = useRef(animated);
  const resumeSpinAt = useRef(0);
  const refresh = useRef<(() => void) | undefined>(undefined);
  const [ready, setReady] = useState(false);
  const [dragging, setDragging] = useState(false);
  const rotate = useRef<((radians: number) => void) | undefined>(undefined);
  const gesture = useRef<{ id: number; x: number; y: number; horizontal: boolean } | undefined>(undefined);
  const interactive = ready && !paused;

  function resetGesture() {
    gesture.current = undefined;
    resumeSpinAt.current = performance.now() + 1700;
    setDragging(false);
  }

  function startGesture(event: PointerEvent<HTMLDivElement>) {
    if (!interactive || gesture.current || !event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, horizontal: false };
  }

  function moveGesture(event: PointerEvent<HTMLDivElement>) {
    const active = gesture.current;
    if (!interactive || !active || event.pointerId !== active.id) return;
    const dx = event.clientX - active.x;
    if (!active.horizontal) {
      const dy = event.clientY - active.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 5) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        resetGesture();
        return;
      }
      active.horizontal = true;
      setDragging(true);
    }
    active.x = event.clientX;
    rotate.current?.(dx * (2 * Math.PI / Math.max(120, size * 1.5)));
  }

  function finishGesture(event: PointerEvent<HTMLDivElement>) {
    if (gesture.current?.id === event.pointerId) resetGesture();
  }

  useEffect(() => {
    pausedRef.current = paused;
    animatedRef.current = animated;
    refresh.current?.();
  }, [paused, animated]);

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let disposed = false;
    let frame = 0;
    let artwork: Awaited<ReturnType<typeof import('./mini-scene-model.web').createMiniScene>> | undefined;
    let time = 0;
    let spinTime = 0;
    let lastFrame = 0;
    const stop = () => { cancelAnimationFrame(frame); frame = 0; lastFrame = 0; };
    const resize = () => {
      if (artwork) artwork.resize(node.clientWidth, node.clientHeight, time, spinTime);
    };
    const redraw = (timestamp: number) => {
      frame = 0;
      if (!artwork || disposed || document.hidden || pausedRef.current || !animatedRef.current || motion.matches) return;
      if (!lastFrame || timestamp - lastFrame >= 32) {
        if (lastFrame) {
          const elapsed = Math.min(timestamp - lastFrame, 70) / 1000;
          time += elapsed;
          if (!gesture.current && timestamp >= resumeSpinAt.current) spinTime += elapsed;
        }
        lastFrame = timestamp;
        artwork.draw(time, spinTime);
      }
      frame = requestAnimationFrame(redraw);
    };
    const sync = () => {
      stop();
      if (disposed || !artwork || document.hidden || pausedRef.current || motion.matches) return;
      if (animatedRef.current) frame = requestAnimationFrame(redraw);
    };
    const discard = () => { stop(); artwork?.dispose(); artwork = undefined; };
    rotate.current = (radians) => {
      if (!artwork || disposed || pausedRef.current || document.hidden) return;
      resumeSpinAt.current = performance.now() + 1700;
      artwork.rotateBy(radians);
      artwork.draw(time, spinTime);
    };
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
      rotate.current = undefined;
      observer.disconnect();
      node.removeEventListener('webglcontextlost', loseContext);
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', onMotion);
      discard();
    };
  }, [scene]);

  return (
    <div data-mini-scene={scene} data-mini-scene-mode={ready ? '3d' : 'static'}
      tabIndex={interactive ? 0 : undefined} role={interactive ? 'group' : undefined}
      aria-hidden={interactive ? undefined : true}
      aria-label={interactive ? (scene === 'oasis' ? 'Xoay tiểu cảnh Oasis' : 'Xoay tiểu cảnh Ocean') : undefined}
      aria-keyshortcuts={interactive ? 'ArrowLeft ArrowRight' : undefined}
      onPointerDown={startGesture} onPointerMove={moveGesture} onPointerUp={finishGesture}
      onPointerCancel={finishGesture} onLostPointerCapture={finishGesture}
      onKeyDown={(event) => {
        if (!interactive || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
        event.preventDefault();
        rotate.current?.(event.key === 'ArrowLeft' ? -Math.PI / 12 : Math.PI / 12);
      }}
      style={{
        width: size, height: size * 0.74, position: 'relative', borderRadius: 14,
        pointerEvents: interactive ? 'auto' : 'none', touchAction: interactive ? 'pan-y pinch-zoom' : 'auto',
        cursor: interactive ? dragging ? 'grabbing' : 'grab' : undefined, userSelect: 'none',
      }}>
      {!ready && <MiniSceneArt scene={scene} size={size} />}
      <canvas ref={canvas} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: ready ? 1 : 0 }} />
    </div>
  );
}
