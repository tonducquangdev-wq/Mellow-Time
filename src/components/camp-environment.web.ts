import * as THREE from 'three';

const TAU = Math.PI * 2;

type Model = { position: THREE.Vector3; scale: THREE.Vector3; angle: number; color: THREE.Color };

function random(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function terrain(x: number, z: number) {
  const distance = Math.hypot(x, z);
  const flat = THREE.MathUtils.smoothstep(distance, 6.3, 14);
  const bank = THREE.MathUtils.smoothstep(-z, 18, 48);
  return flat * (.27 * Math.sin(x * .28 + z * .16) + .22 * Math.sin(z * .46 - x * .14)) + bank * .36;
}

function surface() {
  const mesh = new THREE.PlaneGeometry(126, 120, 84, 80);
  mesh.rotateX(-Math.PI / 2);
  mesh.translate(0, 0, -31);
  const pos = mesh.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const earth = new THREE.Color('#494137');
  const dirt = new THREE.Color('#514a42');
  const moss = new THREE.Color('#283833');
  const shade = new THREE.Color('#1b2728');
  const color = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const trailX = Math.sin(z * .21) * 2.2 - Math.sin(z * .07) * 3;
    const trail = (1 - THREE.MathUtils.smoothstep(Math.abs(x - trailX), 1.15, 3.9))
      * (1 - THREE.MathUtils.smoothstep(z, 2, 11));
    const clearing = 1 - THREE.MathUtils.smoothstep(Math.hypot(x * .83, z), 2.6, 8.1);
    const grain = .5 + .5 * Math.sin(x * .63 + z * .54) * Math.sin(z * 1.13 - x * .21);
    color.copy(shade).lerp(moss, .28 + .62 * grain);
    color.lerp(earth, clearing * .76).lerp(dirt, trail * (.33 + grain * .28));
    color.toArray(colors, i * 3);
    pos.setY(i, terrain(x, z) - .012);
  }
  mesh.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  mesh.computeVertexNormals();
  const floor = new THREE.Mesh(mesh, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .99, metalness: 0,
  }));
  floor.name = 'Moss and winding clearing';
  return floor;
}

function instances(geometry: THREE.BufferGeometry, material: THREE.Material, models: Model[]) {
  const mesh = new THREE.InstancedMesh(geometry, material, models.length);
  const pivot = new THREE.Object3D();
  models.forEach(({ position, scale, angle, color }, index) => {
    pivot.position.copy(position);
    pivot.scale.copy(scale);
    pivot.rotation.y = angle;
    pivot.updateMatrix();
    mesh.setMatrixAt(index, pivot.matrix);
    mesh.setColorAt(index, color);
  });
  mesh.computeBoundingSphere();
  return mesh;
}

function firGeometry() {
  const geometry = new THREE.LatheGeometry([
    [0, 0], [.68, 0], [.96, .079], [.75, .29], [.42, .69],
    [.15, 1.03], [0, 1.30],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 9);
  const points = geometry.getAttribute('position');
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i);
    const angle = Math.atan2(points.getZ(i), points.getX(i));
    const edge = (Math.cos(angle * 5 + y * 6) * .095 + Math.sin(angle * 3 - y * 7) * .077) * (1 - y / 1.42);
    points.setXYZ(i, points.getX(i) * (1 + edge), y, points.getZ(i) * (1 + edge));
  }
  geometry.computeVertexNormals();
  return geometry;
}

function woodland(seed: number) {
  const rng = random(seed);
  const group = new THREE.Group();
  group.name = 'Evergreen woodland';
  const trunks: Model[] = [];
  const branches: Model[] = [];
  const pines = ['#1b3839', '#1e3d3a', '#264339', '#22403b', '#324b3f', '#233b3d'];
  const ring: [number, number, number][] = [
    [-12, 5.4, 9.2], [-10, .7, 9.6], [-12.6, -5, 11.2], [-7.2, -6.9, 7.9],
    [-5.9, -10.6, 10.1], [2.7, -10.2, 8.1], [9.7, -7.7, 10.5], [12.4, -2.7, 9.1],
    [18.3, 8.2, 12.2],
  ];
  function plant(x: number, z: number, size: number) {
    const y = terrain(x, z);
    const width = size * (.115 + rng() * .036);
    const hue = new THREE.Color(pines[Math.floor(rng() * pines.length)]);
    const angle = rng() * TAU;
    trunks.push({
      position: new THREE.Vector3(x, y + size * .37, z),
      scale: new THREE.Vector3(width * .15, size * .76, width * .15), angle,
      color: new THREE.Color('#46362f').lerp(new THREE.Color('#293037'), rng() * .53),
    });
    const layers = z > -20
      ? [[.21, 1.49, .33], [.41, 1.23, .29], [.59, .94, .26], [.74, .65, .21]]
      : [[.23, 1.48, .37], [.47, 1.16, .34], [.69, .75, .25]];
    layers.forEach(([base, spread, rise], tier) => {
      const lean = (tier - 1.5) * width * .045;
      branches.push({
        position: new THREE.Vector3(x + Math.cos(angle) * lean, y + size * base, z + Math.sin(angle) * lean),
        scale: new THREE.Vector3(width * spread * (.91 + rng() * .18), size * rise, width * spread),
        angle: angle + tier * .91,
        color: hue.clone().multiplyScalar(.72 + tier * .11 + rng() * .08),
      });
    });
  }
  ring.forEach(([x, z, size]) => plant(x, z, size));
  for (let z = -9; z >= -62; z -= 3.3) {
    for (let x = -47; x <= 45; x += 3.6) {
      const px = x + (rng() - .5) * 2.9;
      const pz = z + (rng() - .5) * 2.4;
      if (rng() < .40 || (pz > -16 && Math.abs(px) < 6.5)
        || ring.some(([rx, rz]) => Math.hypot(rx - px, rz - pz) < 1.65)) continue;
      // Keep a visible aisle behind the camp, continuing into the haze.
      const trailX = Math.sin(pz * .22) * 2.2 - Math.sin(pz * .07) * 3;
      if (Math.abs(px - trailX) < 2.1 && rng() < .84) continue;
      plant(px, pz, 4.7 + rng() * 6.1 + (pz < -32 ? rng() : 0));
    }
  }
  const bark = new THREE.MeshStandardMaterial({ roughness: 1 });
  const needles = new THREE.MeshStandardMaterial({ roughness: .95 });
  group.add(instances(new THREE.CylinderGeometry(.69, 1, 1, 7), bark, trunks),
    instances(firGeometry(), needles, branches));
  return group;
}

function stoneGeometry() {
  const geometry = new THREE.IcosahedronGeometry(1, 1);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const irregularity = 1 + .085 * Math.sin(8.2 * x + 6.6 * z) * Math.cos(7.1 * y - 2.4 * z);
    position.setXYZ(i, x * irregularity, Math.max(-.62, y * irregularity), z * irregularity);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function floorDetails(seed: number, stones: THREE.BufferGeometry) {
  const rng = random(seed);
  const rocks: Model[] = [];
  const grass: Model[] = [];
  const stoneColor = new THREE.Color('#50545b');
  const mossColor = new THREE.Color('#4f5a4d');
  const bladeDark = new THREE.Color('#253934');
  const bladeLight = new THREE.Color('#4b5542');
  for (let i = 0; i < 310; i++) {
    const x = (rng() - .5) * 56;
    const z = 11 - rng() * 56;
    const r = Math.hypot(x, z);
    if (r < 3.4 || (x > -.5 && x < 6.5 && z > -2 && z < 4.2)
      || (Math.abs(x) < 2.3 && z < -1 && rng() < .73)) continue;
    const y = terrain(x, z);
    if (i % 4 === 0) {
      const s = .11 + rng() ** 2 * .59;
      rocks.push({
        position: new THREE.Vector3(x, y + s * .11, z),
        scale: new THREE.Vector3(s * (1.11 + rng() * .43), s * (.49 + rng() * .2), s), angle: rng() * TAU,
        color: stoneColor.clone().lerp(mossColor, rng() * .77).multiplyScalar(.53 + rng() * .33),
      });
    } else {
      const s = .11 + rng() ** 1.4 * .38;
      grass.push({
        position: new THREE.Vector3(x, y, z),
        scale: new THREE.Vector3(s, s * (.69 + rng() * .85), s), angle: rng() * TAU,
        color: bladeDark.clone().lerp(bladeLight, rng()),
      });
    }
  }
  const points: number[] = [];
  for (let n = 0; n < 5; n++) {
    const angle = n * 2.40;
    const x = Math.cos(angle), z = Math.sin(angle);
    const lean = .38 + rng() * .39, height = .49 + rng() * .57;
    const a = [x * .08 - z * .055, 0, z * .08 + x * .055];
    const b = [x * .08 + z * .055, 0, z * .08 - x * .055];
    const c = [x * lean * .48, height * .64, z * lean * .48];
    const tip = [x * lean, height, z * lean];
    points.push(...a, ...b, ...c, ...b, ...tip, ...c);
  }
  const clump = new THREE.BufferGeometry();
  clump.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  clump.computeVertexNormals();
  const group = new THREE.Group();
  group.name = 'Trail stones and fern-like tufts';
  group.add(
    instances(stones, new THREE.MeshStandardMaterial({ roughness: .97 }), rocks),
    instances(clump, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 }), grass),
  );
  return group;
}

function emberLight() {
  const material = new THREE.ShaderMaterial({
    uniforms: { energy: { value: .55 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader: `
      uniform float energy;
      varying vec2 vUv;
      void main(){
        float d=length((vUv-.5)*2.);
        float halo=pow(max(0.,1.-d),2.1)*energy*.35;
        gl_FragColor=vec4(.79,.22,.055,halo);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.4), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = .014;
  mesh.renderOrder = 1;
  return mesh;
}

function flame() {
  const geometry = new THREE.LatheGeometry([
    [0, .01], [.68, .055], [.96, .20], [.81, .41], [.58, .63],
    [.35, .81], [.15, .93], [0, 1],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 13);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 }, phase: { value: 0 }, strength: { value: .6 },
      baseColor: { value: new THREE.Color('#ffae3b') },
      tipColor: { value: new THREE.Color('#fa5422') },
    },
    transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float time;
      uniform float phase;
      varying float body;
      varying vec3 normalEye;
      varying vec3 toEye;
      void main(){
        vec3 p=position;
        body=p.y;
        float t=time+phase;
        float bend=body*body;
        p.xz*=1.+.09*sin(t*8.+body*10.)+.05*sin(t*14.+body*21.);
        p.x+=bend*(.47*sin(t*4.4+body*3.)+.19*sin(t*8.7-body*5.));
        p.z+=bend*(.35*cos(t*5.2+body*4.)+.18*sin(t*7.1+body*8.));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        normalEye=normalize(normalMatrix*normal);
        toEye=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader: `
      uniform float time;
      uniform float phase;
      uniform float strength;
      uniform vec3 baseColor;
      uniform vec3 tipColor;
      varying float body;
      varying vec3 normalEye;
      varying vec3 toEye;
      void main(){
        float edge=pow(max(0.,dot(normalize(normalEye),normalize(toEye))),.58);
        float notch=.87+.13*sin(time*9.+body*14.+phase);
        float tip=1.-smoothstep(.50,1.,body);
        float opacity=edge*tip*smoothstep(0.,.14,body)*strength*notch;
        gl_FragColor=vec4(mix(baseColor,tipColor,smoothstep(.17,.79,body)),opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  return { geometry, material };
}

function campfire(stones: THREE.BufferGeometry) {
  const group = new THREE.Group();
  group.name = 'Campfire';
  const rng = random(8116);
  const stoneMaterial = new THREE.MeshStandardMaterial({ roughness: .92 });
  const ring: Model[] = Array.from({ length: 13 }, (_, i) => {
    const a = i / 13 * TAU;
    const r = .82 + (rng() - .5) * .16;
    return {
      position: new THREE.Vector3(Math.cos(a) * r, .115 + rng() * .035, Math.sin(a) * r),
      scale: new THREE.Vector3(.19 + rng() * .07, .15 + rng() * .07, .17 + rng() * .08), angle: rng() * TAU,
      color: new THREE.Color('#5a514c').lerp(new THREE.Color('#737169'), rng() * .71),
    };
  });
  group.add(instances(stones, stoneMaterial, ring));
  const ash = new THREE.Mesh(new THREE.CircleGeometry(.79, 29),
    new THREE.MeshStandardMaterial({ color: '#211913', roughness: 1 }));
  ash.rotation.x = -Math.PI / 2;
  ash.position.y = .017;
  group.add(ash);
  const bark = new THREE.MeshStandardMaterial({ color: '#3e2720', roughness: .96 });
  const end = new THREE.MeshStandardMaterial({ color: '#7a4c35', roughness: .94 });
  const wood = new THREE.CylinderGeometry(.088, .12, 1, 8);
  for (const [a, height, tilt, size] of [[.12, .15, .06, 1.25], [1.6, .22, .19, 1.12], [2.91, .30, -.25, 1.15], [4.14, .34, .34, 1.0]]) {
    const log = new THREE.Mesh(wood, [bark, end, end]);
    const axis = new THREE.Vector3(Math.cos(a), tilt, Math.sin(a) * .79).normalize();
    log.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
    log.scale.y = size;
    log.position.set(Math.cos(a + 1) * .12, height, Math.sin(a + 1) * .18);
    group.add(log);
  }
  const glow = emberLight();
  group.add(glow);
  const base = flame();
  const tongues = [
    [-.20, .07, .30, .91, .27, 0, '#ffa942', '#ed5825', .82],
    [.15, -.09, .27, 1.27, .22, 1.9, '#ff973b', '#f05a23', .68],
    [.05, .10, .24, 1.00, .25, 3.2, '#ffd56e', '#fb832a', .83],
    [-.07, -.16, .20, .82, .20, 4.7, '#ffa03a', '#ed4626', .76],
    [.11, .12, .155, .59, .16, 5.3, '#fff1ad', '#ffb342', .72],
  ] as const;
  const animated = tongues.map(([x, z, w, h, depth, phase, c1, c2, strength]) => {
    const material = base.material.clone();
    material.uniforms.phase.value = phase;
    material.uniforms.strength.value = strength;
    material.uniforms.baseColor.value.set(c1);
    material.uniforms.tipColor.value.set(c2);
    const mesh = new THREE.Mesh(base.geometry, material);
    mesh.scale.set(w, h, depth);
    mesh.position.set(x, .26, z);
    mesh.renderOrder = 3;
    group.add(mesh);
    return { mesh, h, phase };
  });
  base.material.dispose();
  const emberCount = 30;
  const coords = new Float32Array(emberCount * 3);
  const strength = new Float32Array(emberCount);
  const emberSeeds = Array.from({ length: emberCount }, () => [rng(), rng(), rng(), rng()]);
  const emberGeometry = new THREE.BufferGeometry();
  emberGeometry.setAttribute('position', new THREE.BufferAttribute(coords, 3).setUsage(THREE.DynamicDrawUsage));
  emberGeometry.setAttribute('strength', new THREE.BufferAttribute(strength, 1).setUsage(THREE.DynamicDrawUsage));
  const sparkMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float strength;
      varying float spark;
      void main(){
        spark=strength;
        vec4 pos=modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(60./max(1.,-pos.z),1.,7.);
        gl_Position=projectionMatrix*pos;
      }
    `,
    fragmentShader: `
      varying float spark;
      void main(){float d=length(gl_PointCoord-.5)*2.;
        float alpha=pow(max(0.,1.-d),1.9)*spark;
        gl_FragColor=vec4(1.,.34+d*.05,.067,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const embers = new THREE.Points(emberGeometry, sparkMaterial);
  embers.frustumCulled = false;
  embers.renderOrder = 4;
  group.add(embers);
  const light = new THREE.PointLight('#fc8b4e', 24, 7.6, 2);
  light.position.set(0, .90, .08);
  group.add(light);

  function update(seconds: number) {
    const wave = Math.sin(seconds * 7.6) * .12 + Math.sin(seconds * 13.7 + .55) * .06
      + Math.sin(seconds * 3.8) * .10;
    light.intensity = 24 + wave * 22;
    glow.material.uniforms.energy.value = .53 + wave * .39;
    animated.forEach(({ mesh, h, phase }) => {
      mesh.material.uniforms.time.value = seconds;
      mesh.scale.y = h * (1 + Math.sin(seconds * 6.7 + phase) * .11 + Math.sin(seconds * 11.1 + phase * 3) * .055);
    });
    emberSeeds.forEach(([offset, a, rise, pace], i) => {
      const age = (seconds * (.15 + pace * .38) + offset) % 1;
      const angle = a * TAU + age * (.9 + pace);
      const around = .19 + age * (.24 + pace * .31);
      coords[i * 3] = around * Math.cos(angle) + age * age * .53;
      coords[i * 3 + 1] = .42 + age * (.94 + rise * 2.4);
      coords[i * 3 + 2] = around * Math.sin(angle);
      strength[i] = Math.sin(Math.PI * age) ** 2 * (.33 + .42 * rise);
    });
    emberGeometry.getAttribute('position').needsUpdate = true;
    emberGeometry.getAttribute('strength').needsUpdate = true;
  }

  update(0);
  return { group, update };
}

export function createCampEnvironment() {
  const world = new THREE.Group();
  const stones = stoneGeometry();
  const fire = campfire(stones);
  world.name = 'Quiet woodland campsite';
  world.add(surface(), woodland(4417), floorDetails(9207, stones), fire.group);
  return { group: world, update: fire.update };
}
