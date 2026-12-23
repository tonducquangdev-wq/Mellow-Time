import * as T from 'three';
import { buildOceanIsland } from './ocean-island.web';
import { buildOasisIsland } from './oasis-island.web';
import type { MiniSceneId } from '@/types/mellowtime';

export function createMiniScene(canvas: HTMLCanvasElement, id: MiniSceneId) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.setClearColor(0, 0);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3.3, 3.3, 2.5, -2.5, 0.1, 26);
  camera.position.set(4.6, 5.5, 7.2);
  camera.lookAt(0, 0.55, 0);
  const root = new T.Group();
  scene.add(root);
  scene.add(new T.HemisphereLight(0xfff3d3, 0x75a8b1, 2));
  const sun = new T.DirectionalLight(0xffdfae, 2.3);
  sun.position.set(-4, 6, 3);
  scene.add(sun);
  const isOcean = id === 'ocean';
  camera.position.set(5.8, 6.9, 8.6);
  camera.lookAt(0, 0.60, 0);
  const animateDetails = isOcean ? buildOceanIsland(root) : buildOasisIsland(root);

  let manualAngle = 0;
  function draw(t: number, spinTime: number) {
    root.rotation.y = (manualAngle + spinTime * 2 * Math.PI / 80) % (Math.PI * 2);
    animateDetails(t);
    renderer.render(scene, camera);
  }

  return {
    draw,
    rotateBy(radians: number) {
      manualAngle = (manualAngle + radians) % (Math.PI * 2);
    },
    resize(width: number, height: number, time: number, spinTime: number) {
      if (!width || !height) return;
      const y = 2.42;
      const x = y * width / height;
      camera.left = -x; camera.right = x; camera.bottom = -y; camera.top = y;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      draw(time, spinTime);
    },
    dispose() {
      const disposeMaterials = new Set<T.Material>();
      scene.traverse(object => {
        if (!(object instanceof T.Mesh)) return;
        object.geometry.dispose();
        (Array.isArray(object.material) ? object.material : [object.material]).forEach((material: T.Material) => disposeMaterials.add(material));
      });
      for (const material of disposeMaterials) material.dispose();
      renderer.dispose();
    },
  };
}
