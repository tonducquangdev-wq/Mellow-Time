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
  const mesh = shape(parent, new THREE.CapsuleGeometry(radius, Math.max(.001, d), 6, 14), material,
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
  camper.rotation.y = .16;
  group.add(camper);

  const bark = mat('#594135'), wood = mat('#ac8054'), ring = mat('#7e5b3e');
  const sweater = mat('#ad7750'), sleeve = mat('#bb865b'), hem = mat('#8c5c42');
  const stitch = mat('#966443'), piping = mat('#d9a575');
  const jeans = mat('#506c86'), jeansShade = mat('#3c536c');
  const boot = mat('#ba8b61'), sole = mat('#504032'), lace = mat('#dcc39a');
  const scarf = mat('#bd6653'), scarfRib = mat('#d38868');
  const skin = mat('#efbc94'), cheek = mat('#dea087');
  const hair = mat('#694538'), eye = mat('#312523', .48);
  const glasses = mat('#624636', .52);
  const cap = mat('#c69f70'), capBand = mat('#ae865e'), capKnit = mat('#d5b487');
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
  facePivot.rotation.y = .61;
  upper.add(facePivot);
  const face = new THREE.Group();
  face.position.set(.18,-1.43,-.015);
  facePivot.add(face);

  oval(face,hair,[-.146,1.47,0],[.26,.264,.246]);
  oval(face,skin,[-.222,1.457,.016],[.241,.253,.222],.12);
  // The full near ear, round nose and front-facing eye remain legible from the room camera.
  oval(face,skin,[-.162,1.438,.228],[.071,.086,.047],.12);
  oval(face,cheek,[-.167,1.439,.266],[.031,.047,.014],.12);
  oval(face,skin,[-.461,1.441,.042],[.068,.053,.051],.1);
  oval(face,cheek,[-.378,1.416,.179],[.046,.032,.016],.3);
  oval(face,eye,[-.391,1.488,.155],[.018,.023,.017],.15);
  oval(face,eye,[-.421,1.488,-.109],[.016,.021,.013],.15);
  // Dark rounded spectacles, with no transparent planes or visual shimmer.
  for (const [x,z] of [[-.427,.128],[-.441,-.083]]) {
    const rim = shape(face,new THREE.TorusGeometry(.080,.010,8,24),glasses,[x,1.483,z]);
    rim.rotation.y = Math.PI/2;
  }
  curve(face,glasses,[[-.43,1.49,.053],[-.465,1.504,.02],[-.443,1.49,-.010]],.010);
  curve(face,glasses,[[-.429,1.489,.204],[-.339,1.49,.235],[-.191,1.487,.244]],.009);
  curve(face,hair,[[-.390,1.382,.136],[-.382,1.375,.153],[-.371,1.382,.171]],.006);
  oval(face,hair,[-.331,1.599,.104],[.075,.037,.097],.29);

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
  oval(face,capKnit,[-.134,1.817,.006],[.078,.069,.078]);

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

  // Sleeping golden dog: curled bean-shaped silhouette with nose, ears and paws.
  const dog = new THREE.Group();
  dog.position.set(2.77,0,1.00);
  dog.rotation.y = .21;
  group.add(dog);
  const gold = mat('#cc9555'), honey = mat('#dfa86a'), ochre=mat('#b37644');
  const cream = mat('#f2c996'), nose = mat('#51382c',.61);
  const breathing = new THREE.Group();
  dog.add(breathing);
  oval(breathing,gold,[.04,.197,-.012],[.508,.224,.281],.05);
  oval(breathing,honey,[.187,.245,-.019],[.385,.206,.258],.09);
  oval(breathing,honey,[-.23,.198,.089],[.251,.152,.226],.025);
  oval(breathing,cream,[-.345,.169,.15],[.127,.127,.166],.17);
  for (let i=0;i<3;i++) {
    oval(breathing, i===0 ? honey : gold,[.24+i*.047,.208-i*.022,.218-.018*i],
      [.12-.014*i,.123-.01*i,.058],-.34);
  }
  oval(dog,cream,[-.425,.081,.227],[.219,.066,.095],-.02);
  oval(dog,honey,[-.38,.081,.05],[.208,.054,.088]);
  oval(dog,honey,[.274,.093,.214],[.186,.075,.115]);
  const head = new THREE.Group();
  head.position.set(-.40,.248,.129);
  dog.add(head);
  oval(head,honey,[0,0,0],[.203,.158,.177],.12);
  oval(head,cream,[-.132,-.074,.067],[.149,.087,.112],-.10);
  oval(head,nose,[-.246,-.058,.095],[.050,.037,.041],.13);
  oval(head,ochre,[.065,-.002,-.125],[.094,.127,.052],-.25);
  const farEar = oval(head,ochre,[.069,-.026,.139],[.078,.13,.049],-.34);
  farEar.rotation.x = -.26;
  oval(head,gold,[.077,-.048,.169],[.058,.096,.03],-.25);
  oval(head,honey,[.03,-.087,.165],[.064,.044,.037],-.41);
  oval(head,gold,[.091,-.086,.153],[.046,.066,.032],-.27);
  curve(head,nose,[[-.136,.004,.127],[-.109,-.019,.149],[-.076,-.009,.165]],.0075);
  curve(head,ochre,[[-.229,-.086,.111],[-.204,-.091,.151],[-.176,-.083,.156]],.005);

  curve(dog,ochre,[[.396,.155,.019],[.525,.136,.102],[.502,.095,.263],[.390,.080,.324],[.269,.093,.326]],.063);
  oval(dog,honey,[.244,.095,.326],[.112,.064,.082],-.1);

  return {
    group,
    update(seconds: number) {
      const idle = Math.sin(seconds * 1.36);
      upper.position.y = idle * .006;
      facePivot.rotation.y = .61 + idle * .018;
      roast.rotation.z = Math.sin(seconds * 1.01) * .025;
      breathing.scale.y = 1 + Math.sin(seconds * 1.47 + 1) * .022;
      head.position.y = .248 + Math.sin(seconds * 1.47 + 1) * .003;
    },
  };
}
