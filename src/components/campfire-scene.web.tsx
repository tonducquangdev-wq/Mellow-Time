import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

import CampfireArt from './campfire-art.web';
import { createCampCharacters } from './camp-characters.web';
import { createCampEnvironment } from './camp-environment.web';
import type { CampfireComposition } from './campfire-drawing.web';

function addSky(scene: THREE.Scene) {
  const moonGroup = new THREE.Group();
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.93, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xffebc9, fog: false }),
  );
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 64;
  const glowCtx = glowCanvas.getContext('2d');
  if (glowCtx) {
    const halo = glowCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    halo.addColorStop(0, 'rgba(253,218,169,.35)');
    halo.addColorStop(.32, 'rgba(221,211,168,.16)');
    halo.addColorStop(1, 'rgba(202,207,177,0)');
    glowCtx.fillStyle = halo;
    glowCtx.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(glowCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map, fog: false, transparent: true, depthWrite: false,
    }));
    sprite.scale.setScalar(6.5);
    moonGroup.add(sprite);
  }
  moonGroup.add(moon);
  scene.add(moonGroup);

  // Set a seed so orientation changes do not reshuffle the night sky.
  let seed = 71;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const coords = new Float32Array(180 * 3);
  for (let i = 0; i < coords.length; i += 3) {
    coords[i] = rand() * 110 - 66;
    coords[i + 1] = 7 + rand() * 32;
    coords[i + 2] = -36 - rand() * 40;
  }
  const stars = new THREE.BufferGeometry();
  stars.setAttribute('position', new THREE.BufferAttribute(coords, 3));
  scene.add(new THREE.Points(stars, new THREE.PointsMaterial({
    color: 0xa5bdba, size: 1.7, sizeAttenuation: false, fog: false,
    transparent: true, opacity: 0.58, depthWrite: false,
  })));
  return moonGroup;
}

function releaseScene(scene: THREE.Scene) {
  const materials = new Set<THREE.Material>();
  const geometries = new Set<THREE.BufferGeometry>();
  const textures = new Set<THREE.Texture>();
  scene.traverse((node) => {
    const shape = node as THREE.Mesh;
    if (shape.geometry) geometries.add(shape.geometry);
    if (shape.material) {
      for (const material of [shape.material].flat()) {
        materials.add(material);
        for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
      }
    }
    if (node instanceof THREE.InstancedMesh || node instanceof THREE.BatchedMesh) node.dispose();
    if (node instanceof THREE.Light) node.dispose();
  });
  for (const g of geometries) g.dispose();
  for (const t of textures) t.dispose();
  for (const m of materials) m.dispose();
}

export default function CampfireScene({ composition = 'center' }: { composition?: CampfireComposition }) {
  const host = useRef<HTMLDivElement>(null);
  const layout = useRef(composition);
  const [failed, setFailed] = useState(false);
  const refreshLayout = useRef<(() => void) | null>(null);

  useEffect(() => {
    layout.current = composition;
    refreshLayout.current?.();
  }, [composition]);

  useEffect(() => {
    const mount = host.current;
    if (!mount || failed) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true, alpha: true, powerPreference: 'low-power',
      });
    } catch {
      const fallbackFrame = window.requestAnimationFrame(() => setFailed(true));
      return () => window.cancelAnimationFrame(fallbackFrame);
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x203b46, 0.036);
    const camera = new THREE.PerspectiveCamera(37, 1, 0.2, 100);
    const moon = new THREE.DirectionalLight(0xb4d8f7, 1.72);
    moon.position.set(9, 17, -11);
    moon.castShadow = true;
    moon.shadow.mapSize.set(512, 512);
    moon.shadow.camera.left = moon.shadow.camera.bottom = -11;
    moon.shadow.camera.right = moon.shadow.camera.top = 11;
    moon.shadow.normalBias = 0.04;
    moon.shadow.bias = -0.00015;
    const bounce = new THREE.DirectionalLight(0xa6c2b0, 0.28);
    bounce.position.set(-6, 4, 11);
    scene.add(moon, bounce, new THREE.HemisphereLight(0x93bcda, 0x605440, 1.34));
    let environment: ReturnType<typeof createCampEnvironment>;
    let people: ReturnType<typeof createCampCharacters>;
    let skyMoon: ReturnType<typeof addSky>;
    try {
      skyMoon = addSky(scene);
      environment = createCampEnvironment();
      scene.add(environment.group);
      people = createCampCharacters();
      scene.add(people.group);
    } catch {
      releaseScene(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      const fallbackFrame = window.requestAnimationFrame(() => setFailed(true));
      return () => window.cancelAnimationFrame(fallbackFrame);
    }

    // Geometry is rendered only when this workspace is open and visible.
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const target = new THREE.Vector3(0.85, 1.1, 0);
    const desired = new THREE.Vector2();
    const parallax = new THREE.Vector2();
    let width = 0;
    let height = 0;
    let frame = 0;
    let previous = 0;
    let elapsed = 0;
    let lost = false;
    function render(time: number) {
      if (lost || !width || !height) return;
      const calm = reducedMotion.matches;
      if (!calm) parallax.lerp(desired, 0.075);
      else parallax.set(0, 0);
      const sway = calm ? 0 : Math.sin(time * 0.21) * 0.14;
      camera.position.set(7.15 + sway + parallax.x * 0.7, 4.30 + parallax.y * 0.34, 14.30);
      camera.lookAt(target);
      environment.update(time);
      people.update(time);
      renderer.render(scene, camera);
    }
    function measure() {
      if (lost || !mount) return;
      width = mount.clientWidth;
      height = mount.clientHeight;
      if (!width || !height) return;
      const stacked = layout.current === 'stacked';
      const narrow = width / height < 0.68;
      camera.fov = stacked ? (narrow ? 48 : 44) : 39;
      skyMoon.position.set(stacked ? -5.9 : -3.9, stacked ? 11.4 : 7.7, -32);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.65, Math.sqrt(2_150_000 / (width * height)));
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      // Shift the stage to the right/below without cropping the forest around it.
      camera.setViewOffset(width, height, width * (stacked ? 0.035 : -0.16), height * (stacked ? -0.16 : -0.105), width, height);
      renderer.shadowMap.needsUpdate = true;
      render(reducedMotion.matches ? 2.4 : elapsed);
    }
    function tick(time: number) {
      if (lost) return;
      if (!previous || time - previous >= 31) {
        elapsed += previous ? Math.min(time - previous, 100) / 1000 : 0;
        previous = time;
        render(elapsed);
      }
      frame = window.requestAnimationFrame(tick);
    }
    function sync() {
      window.cancelAnimationFrame(frame);
      previous = 0;
      if (document.hidden || lost) return;
      if (reducedMotion.matches) render(2.4);
      else frame = window.requestAnimationFrame(tick);
    }
    function move(event: PointerEvent) {
      if (reducedMotion.matches || !width || !height || !mount) return;
      const bounds = mount.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / width;
      const y = (event.clientY - bounds.top) / height;
      if (x < 0 || y < 0 || x > 1 || y > 1) desired.set(0, 0);
      else desired.set((x - 0.5) * 2, (0.5 - y) * 2);
    }
    function contextLost(event: Event) {
      event.preventDefault();
      lost = true;
      window.cancelAnimationFrame(frame);
      setFailed(true);
    }

    mount.appendChild(canvas);
    refreshLayout.current = measure;
    const observer = new ResizeObserver(measure);
    observer.observe(mount);
    canvas.addEventListener('webglcontextlost', contextLost);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('pointermove', move, { passive: true });
    reducedMotion.addEventListener('change', sync);
    measure();
    sync();

    return () => {
      refreshLayout.current = null;
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      canvas.removeEventListener('webglcontextlost', contextLost);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('pointermove', move);
      reducedMotion.removeEventListener('change', sync);
      releaseScene(scene);
      renderer.dispose();
      if (!lost) renderer.forceContextLoss();
      canvas.remove();
    };
  }, [failed]);

  if (failed) return <CampfireArt composition={composition} />;
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: 'radial-gradient(ellipse at 76% 16%,#2e4f69 0%,#112c45 30%,#0a202f 61%,#12282a 100%)' }}>
      <div ref={host} data-mellow-forest="3d" role="img"
        aria-label="Rừng đêm 3D, với lửa trại, một bạn đang nướng kẹo và chú chó ngủ cạnh bên."
        style={{ position: 'absolute', inset: 0 }} />
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: composition === 'stacked'
        ? 'linear-gradient(180deg,#06141bd9,#08172081 24%,transparent 54%,transparent 79%,#06141b70)'
        : 'linear-gradient(90deg,#06141ca3 0%,#081a216b 25%,#091c2123 42%,transparent 58%), radial-gradient(ellipse at 64% 64%,transparent 43%,#03121a78 100%)' }} />
    </div>
  );
}
