import { Asset } from 'expo-asset';
import { useEffect, useRef, useState } from 'react';

import CampfireFallback from './campfire-fallback.web';
import type { CampfireComposition } from './campfire-drawing.web';

const sceneAsset = require('@/assets/images/campfire-dog.webp');
// Fractional coordinates in the supplied artwork for the flame and the coals.
const flame = { x: 0.516, y: 0.785 };
const sparks = Array.from({ length: 20 }, (_, i) => ({
  phase: (i * 0.6180339) % 1,
  x: Math.sin(i * 23.93),
  speed: 0.18 + ((i * 13) % 17) * 0.011,
  size: 0.6 + ((i * 7) % 9) * 0.13,
}));

export default function CampfireScene({ composition = 'center' }: { composition?: CampfireComposition }) {
  const stage = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const layer = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const stacked = composition === 'stacked';
  const imageX = stacked ? 0.84 : 0.55;
  const imageY = stacked ? 0.62 : 0.55;

  useEffect(() => {
    const host = stage.current;
    const img = photo.current;
    const canvas = layer.current;
    const ctx = canvas?.getContext('2d');
    if (!loaded || !host || !img || !canvas || !ctx || !img.naturalWidth) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let lastFrame = 0;
    let elapsed = 0;
    let radius = 0;
    let dpr = 1;
    const color = ['#ffe3a0', '#ffb963', '#ffc078'];

    function paint(t: number) {
      if (!radius || !canvas || !ctx) return;
      ctx.clearRect(0, 0, radius * 2, radius * 2);
      const flicker = 0.66 + 0.16 * Math.sin(4.1 * t) + 0.08 * Math.sin(8.3 * t);
      const base = radius * 1.35;
      const glow = ctx.createRadialGradient(radius, base, 0, radius, base, radius * 0.63);
      glow.addColorStop(0, `rgba(255,181,91,${0.31 * flicker})`);
      glow.addColorStop(0.37, `rgba(255,123,46,${0.21 * flicker})`);
      glow.addColorStop(1, 'rgba(255,93,28,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, radius * 2, radius * 2);

      for (const [i, spark] of sparks.entries()) {
        const progress = (t * spark.speed + spark.phase) % 1;
        const alpha = Math.sin(Math.PI * progress) ** 2 * 0.69;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color[i % color.length];
        ctx.beginPath();
        ctx.arc(
          radius + spark.x * radius * (0.18 + progress * 0.28) + Math.sin(t * 0.9 + i) * radius * 0.055,
          base - progress * radius * 1.24,
          spark.size * (0.56 + radius / 210) * (1 - progress * 0.57),
          0, Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function resize() {
      if (!img || !canvas || !ctx) return;
      const w = img.offsetWidth;
      const h = img.offsetHeight;
      if (!w || !h) return;
      const short = !stacked && w / h > 2.45;
      const horizontal = short ? 1 : imageX;
      const vertical = short ? 0.5 : imageY;
      const scale = (short ? Math.min : Math.max)(w / img.naturalWidth, h / img.naturalHeight);
      img.style.objectFit = short ? 'contain' : 'cover';
      img.style.objectPosition = `${horizontal * 100}% ${vertical * 100}%`;
      const artWidth = img.naturalWidth * scale;
      const artHeight = img.naturalHeight * scale;
      const anchorX = img.offsetLeft + (w - artWidth) * horizontal + flame.x * artWidth;
      const anchorY = img.offsetTop + (h - artHeight) * vertical + flame.y * artHeight;
      radius = Math.min(176, Math.max(85, artWidth * 0.12));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.ceil(radius * 2 * dpr);
      canvas.height = Math.ceil(radius * 2 * dpr);
      canvas.style.left = `${anchorX - radius}px`;
      canvas.style.top = `${anchorY - radius * 1.35}px`;
      canvas.style.width = `${radius * 2}px`;
      canvas.style.height = `${radius * 2}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(motion.matches ? 2.1 : elapsed);
    }
    function tick(now: number) {
      if (lastFrame) elapsed += Math.min(now - lastFrame, 64) / 1000;
      lastFrame = now;
      paint(elapsed);
      raf = window.requestAnimationFrame(tick);
    }
    function sync() {
      window.cancelAnimationFrame(raf);
      lastFrame = 0;
      if (document.hidden) return;
      if (motion.matches) paint(2.1);
      else raf = window.requestAnimationFrame(tick);
    }

    resize();
    sync();
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
    };
  }, [loaded, imageX, imageY, stacked]);

  if (failed) return <CampfireFallback composition={composition} />;

  return (
    <div ref={stage} data-mellow-campfire-art="" style={{ position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: '#0a171c' }}>
      {/* Static high-detail art; only the small glow/ember layer is repainted. */}
      <img ref={photo} src={Asset.fromModule(sceneAsset).uri}
        alt="Một người nướng kẹo bên lửa trại và một chú chó nhỏ cuộn tròn ngủ cạnh chân."
        onLoad={() => setLoaded(true)} onError={() => setFailed(true)}
        style={{
          position: 'absolute', left: 0, top: stacked ? '23%' : 0, width: '100%',
          height: stacked ? '77%' : '100%', objectFit: 'cover', objectPosition: `${imageX * 100}% ${imageY * 100}%`,
        }} />
      <canvas ref={layer} aria-hidden="true" style={{ position: 'absolute', pointerEvents: 'none', mixBlendMode: 'screen' }} />
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: stacked
        ? 'linear-gradient(180deg,#0a171c 0%,#0a171c 23%,rgba(10,23,28,.72) 32%,transparent 50%)'
        : 'linear-gradient(90deg,rgba(7,19,23,.83) 0%,rgba(8,21,24,.68) 28%,rgba(10,22,24,.21) 46%,transparent 63%)' }} />
    </div>
  );
}
