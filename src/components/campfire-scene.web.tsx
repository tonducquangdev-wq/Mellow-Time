import { useEffect, useRef } from 'react';

import { createCampfire, type CampfireComposition } from './campfire-drawing.web';

export default function CampfireScene({ composition = 'center' }: { composition?: CampfireComposition }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d', { alpha: false });
    if (!element || !ctx) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const draw = createCampfire(ctx, composition);
    let width = 0;
    let height = 0;
    let frame = 0;
    let drawnAt = 0;
    let elapsed = 0;

    const resize = () => {
      const box = element.getBoundingClientRect();
      width = box.width;
      height = box.height;
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      element.width = Math.ceil(width * ratio);
      element.height = Math.ceil(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(width, height, motion.matches ? 2 : elapsed);
    };
    const tick = (stamp: number) => {
      if (!drawnAt) drawnAt = stamp;
      if (stamp - drawnAt >= 38) {
        elapsed += Math.min(stamp - drawnAt, 100) / 1000;
        drawnAt = stamp;
        if (width && height) draw(width, height, elapsed);
      }
      frame = window.requestAnimationFrame(tick);
    };
    const sync = () => {
      window.cancelAnimationFrame(frame);
      drawnAt = 0;
      if (document.hidden) return;
      if (motion.matches) resize();
      else frame = window.requestAnimationFrame(tick);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(element);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    resize();
    sync();
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
      window.cancelAnimationFrame(frame);
    };
  }, [composition]);

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label="Cảnh 3D lửa trại ban đêm, một người ngồi nướng đồ ăn bên lửa."
      style={{ display: 'block', width: '100%', height: '100%', minHeight: 200, backgroundColor: '#102623' }}
    />
  );
}
