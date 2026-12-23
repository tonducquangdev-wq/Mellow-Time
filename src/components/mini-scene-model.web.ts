import * as T from 'three';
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
  const sway: T.Object3D[] = [];
  const ripples: T.Mesh<T.TorusGeometry, T.MeshBasicMaterial>[] = [];
  const materials = new Map<number, T.MeshStandardMaterial>();
  const mat = (color: number) => {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.8 }));
    return materials.get(color)!;
  };

  function mesh(g: T.BufferGeometry, color: number, x: number, y: number, z: number, parent: T.Object3D = root) {
    const m = new T.Mesh(g, mat(color));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function sphere(x: number, y: number, z: number, sx: number, sy: number, sz: number, color: number, parent: T.Object3D = root) {
    const m = mesh(new T.SphereGeometry(1, 16, 10), color, x, y, z, parent);
    m.scale.set(sx, sy, sz);
    return m;
  }
  function cone(r1: number, r2: number, height: number, x: number, y: number, z: number, color: number, parent: T.Object3D = root, segments = 32) {
    return mesh(new T.CylinderGeometry(r1, r2, height, segments), color, x, y, z, parent);
  }
  function line(points: [number, number, number][], radius: number, color: number, parent: T.Object3D = root) {
    const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)));
    return mesh(new T.TubeGeometry(curve, 12, radius, 6, false), color, 0, 0, 0, parent);
  }

  const isOcean = id === 'ocean';
  cone(2.0, 1.91, 0.27, 0, -0.23, 0, isOcean ? 0x2b7888 : 0x3a988e).scale.z = 0.9;
  const water = cone(2.04, 2.00, 0.10, 0, -0.05, 0, isOcean ? 0x54bbcf : 0x73cdb8);
  water.scale.z = 0.9;

  function ripple(x: number, z: number, size: number) {
    const ring = new T.Mesh(new T.TorusGeometry(size, 0.012, 6, 28), new T.MeshBasicMaterial({
      color: 0xd4fff0, transparent: true, opacity: 0.5, depthWrite: false,
    }));
    ring.position.set(x, 0.014, z);
    ring.rotation.x = -Math.PI / 2;
    root.add(ring);
    ripples.push(ring);
  }
  ripple(-1.39, 0.74, 0.22);
  ripple(1.36, 0.74, 0.19);
  ripple(0.22, 1.39, 0.21);
  let head: T.Mesh | undefined;
  let lantern: T.Mesh | undefined;

  if (isOcean) {
    const rock = mesh(new T.DodecahedronGeometry(1.28, 0), 0x627986, 0.04, 0.15, -0.19);
    rock.scale.set(1.11, 0.48, 0.86);
    rock.rotation.y = 0.4;
    const grass = sphere(0.04, 0.45, -0.20, 0.89, 0.20, 0.69, 0x83a784);
    grass.rotation.y = 0.14;
    sphere(-0.89, 0.12, 0.43, 0.45, 0.24, 0.42, 0x788b91);
    sphere(0.91, 0.07, 0.10, 0.38, 0.17, 0.31, 0x899497);
    const x = 0.13, z = -0.23;
    cone(0.33, 0.39, 0.18, x, 0.65, z, 0xddd2ac);
    cone(0.27, 0.36, 1.06, x, 1.25, z, 0xffedd1);
    cone(0.345, 0.364, 0.20, x, 0.85, z, 0xac5142);
    cone(0.29, 0.314, 0.25, x, 1.49, z, 0xb75646);
    cone(0.36, 0.33, 0.073, x, 1.79, z, 0x334d59);
    lantern = cone(0.225, 0.225, 0.25, x, 1.96, z, 0xffcf72, root, 12);
    lantern.material = new T.MeshStandardMaterial({ color: 0xffdc85, emissive: 0xffb650, emissiveIntensity: 0.33 });
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      cone(0.017, 0.017, 0.27, x + Math.sin(a) * 0.23, 1.96, z + Math.cos(a) * 0.23, 0x415b61, root, 6);
    }
    cone(0.04, 0.34, 0.27, x, 2.20, z, 0xb85444, root, 12);
    sphere(x, 2.36, z, 0.065, 0.065, 0.065, 0xf5dba1);
    const door = mesh(new T.BoxGeometry(0.13, 0.22, 0.038), 0x315a61, x, 0.80, z + 0.35);
    door.rotation.x = -0.07;
    mesh(new T.BoxGeometry(0.10, 0.15, 0.03), 0x527984, x, 1.28, z + 0.32);
  } else {
    sphere(0.05, 0.025, -0.04, 1.55, 0.30, 1.22, 0xd2a46c);
    sphere(0.05, 0.16, -0.06, 1.41, 0.22, 1.10, 0xf0ce8b);
    sphere(-0.45, 0.32, 0.24, 0.57, 0.065, 0.36, 0xe5b876);
    sphere(-0.46, 0.363, 0.24, 0.48, 0.028, 0.30, 0x69c6bb);

    function palm(x: number, z: number, scale: number, turn: number) {
      const tree = new T.Group();
      root.add(tree);
      tree.position.set(x, 0.33, z);
      tree.scale.setScalar(scale);
      tree.rotation.y = turn;
      line([[0, 0, 0], [0.04, 0.48, 0], [-0.04, 0.94, 0.015], [-0.22, 1.48, 0.03]], 0.075, 0x9a6746, tree);
      for (let i = 0; i < 7; i++) {
        const t = i / 7;
        cone(0.088, 0.087, 0.025, 0.04 - 0.23 * t * t, 0.12 + t * 1.36, 0, 0xb08a55, tree, 12);
      }
      const leaves = new T.Group();
      leaves.position.set(-0.22, 1.49, 0.03);
      tree.add(leaves);
      sway.push(leaves);
      for (let i = 0; i < 7; i++) {
        const stem = new T.Group();
        stem.rotation.y = i * 0.898;
        leaves.add(stem);
        const length = 0.65 + (i % 3) * 0.12;
        line([[0, 0, 0], [length * 0.37, 0.16, 0], [length * 0.68, 0.12, 0], [length, -0.19, 0]], 0.021, 0x35774f, stem);
        for (let j = 0; j < 5; j++) {
          const progress = 0.23 + j * 0.137;
          const height = Math.sin(progress * 4.5) * 0.13;
          for (const sign of [-1, 1]) {
            const l = sphere(length * progress, height, 0.08 * sign, 0.17 - j * 0.012, 0.026, 0.067,
              i % 2 ? 0x5b9e60 : 0x42885d, stem);
            l.rotation.y = -sign * 0.63;
          }
        }
      }
      sphere(-0.1, -0.065, 0.07, 0.09, 0.085, 0.085, 0x805a4a, leaves);
      sphere(0.02, -0.08, -0.05, 0.085, 0.087, 0.082, 0xa5714b, leaves);
    }
    palm(0.44, -0.54, 1.04, 0.1);
    palm(1.0, -0.15, 0.69, 2.8);
    const turtle = new T.Group();
    turtle.position.set(0.42, 0.36, 0.65);
    turtle.rotation.y = -0.55;
    root.add(turtle);
    sphere(0, 0.078, 0, 0.30, 0.155, 0.22, 0x557f4b, turtle);
    sphere(0, 0.182, 0, 0.19, 0.05, 0.135, 0x83a958, turtle);
    for (const a of [-1, 1]) {
      sphere(0.16, 0.025, 0.15 * a, 0.099, 0.037, 0.096, 0xa7b974, turtle);
      sphere(-0.17, 0.022, 0.15 * a, 0.099, 0.035, 0.092, 0xa1b272, turtle);
    }
    head = sphere(0.31, 0.07, 0, 0.123, 0.081, 0.081, 0xbdc982, turtle);
    // Attach the eyes to the same head node so the sleepy nod is cohesive.
    sphere(0.54, 0.28, 0.78, 0.12, 0.13, 0.14, 0x263725, head);
    sphere(0.54, 0.28, -0.78, 0.12, 0.13, 0.14, 0x263725, head);
    sphere(-0.24, 0.03, 0, 0.09, 0.032, 0.04, 0x9eab6c, turtle);
    sphere(-1.00, 0.23, -0.39, 0.16, 0.11, 0.13, 0xa19072);
    sphere(-1.13, 0.20, -0.24, 0.09, 0.06, 0.08, 0xc0a17c);
  }

  function draw(t: number) {
    for (const [i, ring] of ripples.entries()) {
      const wave = (t * 0.20 + i * 0.34) % 1;
      ring.scale.setScalar(0.74 + wave * 0.64);
      ring.material.opacity = Math.sin(wave * Math.PI) * 0.72;
    }
    sway.forEach((object, i) => { object.rotation.z = Math.sin(t * 0.82 + i) * 0.044; });
    if (head) head.position.y = 0.07 + Math.max(0, Math.sin(t * 0.61)) ** 6 * 0.032;
    if (lantern && lantern.material instanceof T.MeshStandardMaterial) {
      lantern.material.emissiveIntensity = 0.45 + Math.sin(t * 0.71) * 0.16;
    }
    renderer.render(scene, camera);
  }

  return {
    draw,
    rotateBy(radians: number) {
      root.rotation.y = (root.rotation.y + radians) % (Math.PI * 2);
    },
    resize(width: number, height: number) {
      if (!width || !height) return;
      const y = 2.36;
      const x = y * width / height;
      camera.left = -x; camera.right = x; camera.bottom = -y; camera.top = y;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      draw(0);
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
