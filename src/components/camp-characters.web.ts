import * as THREE from 'three';

type XYZ = readonly [number, number, number];

const mat = (color: string, roughness = .85) => new THREE.MeshStandardMaterial({ color, roughness });
const sphere = (segments = 18) => new THREE.SphereGeometry(1, segments, 14);

function shape(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material | THREE.Material[],
  at: XYZ,
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...at);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function oval(parent: THREE.Object3D, material: THREE.Material, at: XYZ, scale: XYZ, angle = 0) {
  const mesh = shape(parent, sphere(), material, at);
  mesh.scale.set(...scale);
  mesh.rotation.z = angle;
  return mesh;
}

function segment(
  parent: THREE.Object3D, material: THREE.Material,
  from: XYZ, to: XYZ, radius: number,
) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const d = a.distanceTo(b);
  const mid = a.clone().lerp(b, .5);
  const mesh = shape(parent, new THREE.CapsuleGeometry(radius, Math.max(.001, d - radius * 1.36), 7, 18), material,
    [mid.x, mid.y, mid.z]);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  return mesh;
}

function curve(parent: THREE.Object3D, material: THREE.Material, coords: XYZ[], radius: number) {
  const path = new THREE.CatmullRomCurve3(coords.map((p) => new THREE.Vector3(...p)));
  return shape(parent, new THREE.TubeGeometry(path, 18, radius, 9, false), material, [0, 0, 0]);
}

export function createCampCharacters() {
  const group = new THREE.Group();
  const camper = new THREE.Group();
  camper.position.set(1.88, 0, -.05);
  camper.rotation.y = .08;
  camper.scale.setScalar(.91);
  group.add(camper);

  const bark = mat('#594135'), wood = mat('#ac8054'), ring = mat('#7e5b3e');
  const sweater = mat('#43695d'), sleeve = mat('#577e6e'), hem = mat('#344f48');
  const stitch = mat('#375d53'), piping = mat('#b2aa83');
  const jeans = mat('#506c86'), jeansShade = mat('#3c536c');
  const boot = mat('#ba8b61'), sole = mat('#504032'), lace = mat('#dcc39a');
  const scarf = mat('#ce7954'), scarfRib = mat('#e59e6c');
  const skin = mat('#efbc94'), cheek = mat('#dea087');
  const hair = mat('#694538'), eye = mat('#312523', .48);
  const glasses = mat('#624636', .52);
  const cap = mat('#b57843'), capBand = mat('#995b36'), capKnit = mat('#cf9154');
  const twig = mat('#af8550'), sugar = mat('#fff0cd', .67), browned = mat('#b76d3f');

  const seat = shape(camper, new THREE.CylinderGeometry(.32, .39, .45, 18), [bark, wood, bark], [.09, .225, -.02]);
  seat.rotation.z = -.025;
  for (let j=0;j<10;j++) {
    const a = j * Math.PI * 2 / 10;
    segment(camper, bark, [.09 + Math.cos(a)*.34, .08, -.02 + Math.sin(a)*.34],
      [.09 + Math.cos(a+.025)*.335, .395, -.02 + Math.sin(a+.025)*.335], .022);
  }
  for (const radius of [.115, .203, .273]) {
    const annual = shape(camper, new THREE.TorusGeometry(radius, .007, 5, 24), ring, [.083,.451,-.014]);
    annual.rotation.x = Math.PI/2;
  }

  // Two bent legs, visibly planted in front of a seated rather than standing pose.
  for (const near of [false,true]) {
    const z = near ? .185 : -.21;
    const x = near ? -.43 : -.48;
    segment(camper, near ? jeans : jeansShade, [.076,.563,z],[x,.428,z+.045], .104);
    oval(camper,near ? jeans : jeansShade,[x,.399,z+.045],[.123,.128,.118]);
    segment(camper,near ? jeans : jeansShade,[x,.35,z+.059],[x+.011,.155,z+.087],.092);
    oval(camper,boot,[x-.09,.094,z+.095],[.207,.098,.116],-.085);
    oval(camper,sole,[x-.101,.046,z+.096],[.208,.04,.117]);
    oval(camper,boot,[x+.005,.152,z+.092],[.113,.115,.112],-.08);
    if (near) {
      for (let j=0;j<3;j++) {
        const lx=x-.149+j*.038, ly=.181+j*.006;
        curve(camper,lace,[[lx-.011,ly-.018,z+.025],[lx,ly,z+.086],[lx+.011,ly-.013,z+.151]],.009);
      }
      curve(camper,sole,[[x-.272,.088,z+.111],[x-.21,.105,z+.181],[x-.115,.106,z+.21]],.007);
    }
  }

  const upper = new THREE.Group();
  upper.rotation.y = .11;
  camper.add(upper);
  oval(upper,hem,[.015,.64,0],[.305,.20,.259],.12);
  oval(upper,sweater,[-.061,.887,0],[.315,.352,.274],.19);
  oval(upper,sweater,[-.137,1.083,0],[.284,.171,.29],.16);
  oval(upper,sleeve,[-.259,.92,.224],[.103,.166,.045],.26);
  // Quilting on the jacket's near-facing panel; thin ribs rather than ridges.
  curve(upper,stitch,[[-.263,.807,.216],[-.07,.795,.264],[.104,.803,.232],[.188,.829,.169]],.008);
  curve(upper,stitch,[[-.293,.928,.196],[-.073,.919,.273],[.106,.937,.222],[.175,.962,.165]],.008);
  curve(upper,stitch,[[-.286,1.035,.185],[-.133,1.056,.276],[.021,1.062,.235]],.007);
  curve(upper,piping,[[-.28,.722,.136],[-.316,.851,.183],[-.349,.977,.142]],.01);
  oval(upper,piping,[-.286,.814,.23],[.032,.048,.012],.29);

  oval(upper,skin,[-.172,1.213,.005],[.152,.155,.148]);
  const scarfLoop = shape(upper, new THREE.TorusGeometry(.16,.059,9,24), scarf,[-.172,1.225,.001]);
  scarfLoop.rotation.x = Math.PI/2;
  oval(upper,scarfRib,[-.294,1.108,.159],[.065,.143,.045],-.42);
  oval(upper,scarf,[-.323,1.061,.168],[.052,.14,.038],-.3);
  for(let i=0;i<3;i++) {
    segment(upper, scarfRib,[-.357+i*.021,.945,.169],[-.363+i*.021,.92,.171],.006);
  }

  // Rotate only the head and its accessories around the neck so the warm
  // light still hits a visible three-quarter expression without moving the skewer.
  const facePivot = new THREE.Group();
  facePivot.position.set(-.18,1.43,.015);
  facePivot.rotation.y = .72;
  upper.add(facePivot);
  const face = new THREE.Group();
  face.position.set(.18,-1.43,-.015);
  facePivot.add(face);

  oval(face,hair,[-.132,1.49,-.009],[.238,.251,.217]);
  oval(face,skin,[-.222,1.445,.012],[.218,.225,.195],.09);
  oval(face,skin,[-.137,1.433,.199],[.055,.070,.039],.12);
  oval(face,cheek,[-.139,1.436,.232],[.027,.038,.010],.12);
  oval(face,skin,[-.432,1.433,.029],[.052,.036,.041],.09);
  oval(face,cheek,[-.367,1.407,.156],[.032,.018,.012],.25);
  curve(face,eye,[[-.418,1.468,.084],[-.408,1.478,.105],[-.399,1.472,.127]],.007);
  curve(face,eye,[[-.435,1.468,-.108],[-.435,1.477,-.09],[-.433,1.47,-.077]],.006);
  for (const [x,z] of [[-.422,.112],[-.44,-.078]]) {
    const rim = shape(face,new THREE.TorusGeometry(.066,.008,8,28),glasses,[x,1.474,z]);
    rim.rotation.y = Math.PI/2;
    rim.scale.x = .86;
  }
  curve(face,glasses,[[-.432,1.482,.050],[-.459,1.491,.015],[-.447,1.483,-.022]],.008);
  curve(face,glasses,[[-.416,1.476,.177],[-.332,1.484,.211],[-.161,1.465,.224]],.007);
  curve(face,hair,[[-.396,1.379,.056],[-.386,1.369,.083],[-.366,1.382,.114]],.006);
  // A continuous sweep of hair under the beanie rather than detached tufts.
  oval(face,hair,[-.307,1.574,.119],[.118,.047,.087],.35);
  oval(face,hair,[-.195,1.566,.164],[.082,.049,.046],-.16);

  // Rounded wool hat, raised hem, and stitched ribs. Avoid angular facial silhouettes.
  oval(face,cap,[-.143,1.643,.001],[.259,.19,.248],.09);
  const brim = shape(face,new THREE.CylinderGeometry(.245,.253,.08,26),capBand,[-.158,1.595,.001]);
  brim.rotation.z = .081;
  const knitted = shape(face,new THREE.TorusGeometry(.247,.015,7,27),capKnit,[-.157,1.626,.001]);
  knitted.rotation.x = Math.PI/2;
  knitted.rotation.y = -.079;
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    curve(face,capKnit,[
      [-.145 + .239*Math.cos(a),1.646,.234*Math.sin(a)],
      [-.145 + .202*Math.cos(a),1.722,.197*Math.sin(a)],
      [-.144 + .127*Math.cos(a),1.789,.118*Math.sin(a)],
    ],.007);
  }
  oval(face,capKnit,[-.134,1.817,.006],[.056,.053,.056]);

  segment(upper,sleeve,[-.143,1.072,.238],[-.294,.825,.32],.094);
  segment(upper,sleeve,[-.294,.825,.32],[-.599,.921,.33],.081);
  segment(upper,hem,[-.143,1.048,-.219],[-.276,.829,-.26],.088);
  segment(upper,sweater,[-.276,.829,-.26],[-.515,.867,-.23],.072);
  oval(upper,skin,[-.564,.866,-.216],[.080,.054,.065],.21);

  const roast = new THREE.Group();
  roast.position.set(-.616,.928,.337);
  upper.add(roast);
  oval(roast,skin,[-.042,.004,-.005],[.088,.06,.069],.23);
  oval(roast,skin,[-.077,.028,.022],[.042,.037,.048],-.4);
  segment(roast,twig,[.05,-.003,.021],[-1.23,.174,-.258],.017);
  for(const [i,pos] of ([[-1.064,.153,-.221],[-1.202,.172,-.25]] as XYZ[]).entries()) {
    oval(roast,sugar,pos,[.088,.073,.077],.13);
    oval(roast,browned,[pos[0]-.023,pos[1]-.043,pos[2]+.009],[.068,.027,.052],.11+i*.09);
  }

  // A single swept mesh gives the sleeping retriever a smooth curled back.
  const dog = new THREE.Group();
  dog.position.set(2.62,0,.91);
  dog.rotation.y = -.05;
  group.add(dog);
  const gold = mat('#d48d50'), honey = mat('#e9aa67'), ochre=mat('#a9683c');
  const cream = mat('#f7d5a6'), nose = mat('#49352e',.62);
  const breathing = new THREE.Group();
  dog.add(breathing);
  const spine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.42,.196,.06),new THREE.Vector3(-.26,.244,-.085),
    new THREE.Vector3(.05,.255,-.136),new THREE.Vector3(.36,.23,-.061),
    new THREE.Vector3(.48,.165,.112),new THREE.Vector3(.37,.12,.26),
  ]);
  const fur = new THREE.BufferGeometry();
  const vertices:number[]=[], indices:number[]=[], colors:number[]=[];
  const main = new THREE.Color('#e69e57'), pale = new THREE.Color('#f6c17e');
  const rings=28, radial=20;
  for(let j=0;j<=rings;j++){
    const t=j/rings, center=spine.getPoint(t), tangent=spine.getTangent(t);
    const horizontal=new THREE.Vector3(tangent.z,0,-tangent.x).normalize();
    const up=new THREE.Vector3().crossVectors(tangent,horizontal).normalize();
    const envelope=Math.pow(Math.sin(Math.PI*t),.54);
    for(let k=0;k<radial;k++){
      const angle=k/radial*Math.PI*2;
      const v=center.clone().addScaledVector(horizontal,Math.cos(angle)*(.004+.226*envelope))
        .addScaledVector(up,Math.sin(angle)*(.004+.197*envelope));
      vertices.push(v.x,v.y,v.z);
      const c=main.clone().lerp(pale,(Math.sin(angle)*.5+.5)*.55);
      colors.push(c.r,c.g,c.b);
      if(j<rings){
        const i=j*radial+k, next=j*radial+(k+1)%radial;
        indices.push(i,next,i+radial,next,next+radial,i+radial);
      }
    }
  }
  fur.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  fur.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  fur.setIndex(indices);fur.computeVertexNormals();
  shape(breathing,fur,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.83}),[0,0,0]);
  oval(dog,honey,[-.25,.121,.169],[.191,.104,.112],-.14);
  oval(dog,cream,[-.473,.078,.24],[.217,.064,.092],-.025);
  oval(dog,honey,[-.45,.078,.064],[.198,.056,.079]);
  oval(dog,cream,[.20,.081,.221],[.166,.067,.091],-.12);
  for (const offset of [-.036,.014]) {
    curve(dog, gold,[[-.651,.088,.24+offset],[-.634,.116,.24+offset],[-.614,.122,.24+offset]],.004);
  }
  const head = new THREE.Group();
  head.position.set(-.40,.245,.14);
  head.rotation.y = .23;
  dog.add(head);
  oval(head,honey,[0,0,0],[.194,.145,.172],.14);
  oval(head,cream,[-.151,-.066,.05],[.147,.089,.108],-.20);
  oval(head,nose,[-.260,-.045,.073],[.053,.032,.043],.05);
  oval(head,ochre,[.058,.012,-.124],[.082,.107,.039],-.37);
  curve(head,ochre,[[.039,.073,.113],[.091,.019,.159],[.072,-.087,.153],[.012,-.126,.105]],.049);
  oval(head,gold,[.044,-.044,.159],[.044,.083,.029],-.36);
  curve(head,nose,[[-.149,.009,.118],[-.123,-.008,.144],[-.087,.007,.157]],.007);
  curve(head,ochre,[[-.236,-.076,.09],[-.216,-.097,.133],[-.17,-.089,.142]],.005);
  curve(dog,gold,[[.345,.167,.029],[.516,.132,.12],[.461,.086,.294],[.329,.087,.35],[.18,.096,.295]],.058);
  oval(dog,cream,[.167,.094,.291],[.093,.054,.059],-.14);

  return {
    group,
    update(seconds: number) {
      const idle = Math.sin(seconds * 1.36);
      upper.position.y = idle * .006;
      facePivot.rotation.y = .72 + idle * .018;
      roast.rotation.z = Math.sin(seconds * 1.01) * .025;
      breathing.scale.y = 1 + Math.sin(seconds * 1.47 + 1) * .022;
      head.position.y = .245 + Math.sin(seconds * 1.47 + 1) * .003;
    },
  };
}
