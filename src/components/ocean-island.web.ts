import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Original, fully spatial coastal diorama. Static scenery is batched by material
 * so the little details do not cost a draw call each on a phone. */
export function buildOceanIsland(root: T.Group) {
  const landscape = new T.Group();
  const materials = new Map<number, T.MeshStandardMaterial>();
  const material = (color: number) => {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.85 }));
    return materials.get(color)!;
  };
  const put = (geometry: T.BufferGeometry, color: number, x: number, y: number, z: number, parent: T.Object3D = landscape) => {
    const m = new T.Mesh(geometry, material(color));
    m.position.set(x, y, z);parent.add(m);return m;
  };
  const box = (w: number, h: number, d: number, color: number, x: number, y: number, z: number, p?: T.Object3D) =>
    put(new T.BoxGeometry(w,h,d), color,x,y,z,p);
  const cylinder = (rt: number, rb: number, h: number, color: number, x: number, y: number, z: number, p?: T.Object3D, segments=32) =>
    put(new T.CylinderGeometry(rt,rb,h,segments),color,x,y,z,p);
  const pebble = (x: number,y: number,z: number,a: number,b: number,c: number,color: number,p?: T.Object3D) => {
    const m=put(new T.IcosahedronGeometry(1,1),color,x,y,z,p);m.scale.set(a,b,c);return m;
  };
  const group = (x: number,y: number,z: number, turn=0, parent: T.Object3D=landscape) => {
    const g=new T.Group();g.position.set(x,y,z);g.rotation.y=turn;parent.add(g);return g;
  };
  let randomSeed=0x45bc23;
  function random() { randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0;return randomSeed/4294967296; }
  function choose<TValue>(items: readonly TValue[]) { return items[Math.floor(random()*items.length)]; }
  const cliffColors=[0x374750,0x536268,0x687375,0x48595f,0x777d78,0x59676d];
  const grassColors=[0x90a95c,0x8ba45c,0x9eb46c,0x819b54,0x97ad61];
  const coast = (a: number) => 1.71 + 0.075*Math.sin(a*5+0.7)+0.055*Math.cos(a*8);
  function terrace(cx:number, cz:number, low:number, high:number, radius:number, coastal=false) {
    const segments=coastal?40:28;
    const positions:number[]=[], colors:number[]=[];
    function tri(a:number[],b:number[],c:number[],color:number) {
      positions.push(...a,...b,...c);
      const rgb=new T.Color(color);for(let i=0;i<3;i++)colors.push(rgb.r,rgb.g,rgb.b);
    }
    const ring=(i:number,level:number) => {
      const a=i/segments*Math.PI*2;
      const r=coastal?coast(a):radius*(1+.045*Math.sin(a*5)+.025*Math.cos(a*8.0));
      const scale=level===0?1.055:level===1?1.012:level===2?.968:1;
      const y=level===0?low:level===1?low+(high-low)*.45+Math.sin(a*9)*.038:
        level===2?high-.075:high;
      return [cx+Math.cos(a)*r*scale,y,cz+Math.sin(a)*r*scale];
    };
    for(let i=0;i<segments;i++){
      const j=(i+1)%segments;
      for(let level=0;level<3;level++){
        const a=ring(i,level),b=ring(j,level),c=ring(j,level+1),d=ring(i,level+1);
        const color=level===2?choose(grassColors):choose(cliffColors);
        tri(a,d,b,color);tri(b,d,c,color);
      }
      tri([cx,high,cz],ring(j,3),ring(i,3),0x90a85c);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));root.add(m);
  }

  // Ocean slab and real animated foam on the horizontal water surface.
  cylinder(2.47,2.34,.20,0x176470,0,-.15,0);
  cylinder(2.48,2.47,.045,0x287f86,0,-.023,0);
  const sea=new T.Mesh(new T.CircleGeometry(2.475,96),new T.ShaderMaterial({
    uniforms:{time:{value:0}},vertexShader:`
      varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
    `,fragmentShader:`
      varying vec2 p;uniform float time;
      float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      void main(){
        float r=length(p),a=atan(-p.y,p.x);
        float coast=1.71+.075*sin(a*5.0+.7)+.055*cos(a*8.0);
        float d=r-coast;
        float n=noise(p*13.0+vec2(time*.11,-time*.08));
        float waves=sin(18.0*d-time*1.5+3.0*n)*.5+.5;
        vec3 deep=vec3(.07,.39,.43),shallow=vec3(.23,.74,.69);
        vec3 col=mix(shallow,deep,smoothstep(.04,.76,d));
        col+=.065*(n-.35)+.055*sin(p.x*17.0+p.y*6.0+time*.65)*sin(p.y*12.0-time*.43);
        float foam=pow(waves,7.0)*exp(-abs(d-.10)*8.0)*smoothstep(.15,.65,n);
        float shoreline=(1.0-smoothstep(.02,.09,abs(d-.14+.035*sin(a*16.0-time*.8))))*.83;
        col=mix(col,vec3(.79,.98,.91),clamp(foam*.72+shoreline,0.0,.9));
        gl_FragColor=vec4(col,1.0);
      }`
  }));
  sea.rotation.x=-Math.PI/2;sea.position.y=.004;root.add(sea);
  terrace(0,0,.012,.48,1.71,true);
  terrace(-.05,-.40,.48,.80,1.10);
  for(let i=0;i<36;i++){
    const a=i*Math.PI*2/36+(random()-.5)*.10,r=coast(a)+(random()-.4)*.16;
    const h=.12+random()*.13;
    const stone=pebble(Math.cos(a)*r,.09+random()*.13,Math.sin(a)*r,.15+random()*.13,h,.14+random()*.11,choose(cliffColors));
    stone.rotation.set(random()*.6,random()*6.28,random()*.4);
    if(i%3===0){const moss=pebble(stone.position.x,stone.position.y+h*.60,stone.position.z,.12,.04,.11,choose(grassColors));moss.rotation.y=random()*6.28;}
  }

  // A stone promenade, stairs up to the lantern terrace, and a timber landing.
  for(let i=0;i<6;i++){
    const z=1.47-i*.17;
    for(const side of [-1,1]) box(.158,.027,.157,choose([0xd3c6a5,0xc1bda5,0xe1d3b5]),side*.086,.492,z);
  }
  for(let i=0;i<7;i++){
    const y=.49+i*.047,z=.53-i*.092;
    box(.37,.07,.12,choose([0xb8b49f,0xd0c6ad]),0,y,z);
  }
  for(let i=0;i<6;i++){
    const a=-1.08+i*.31;
    box(.18,.022,.15,0xd1c4a2,Math.sin(a)*.85,.811,-.33+Math.cos(a)*.78).rotation.y=a;
  }
  for(let i=0;i<9;i++){
    const z=1.56+i*.106;
    box(.39,.067,.103,choose([0x98623d,0xb78150,0x855538,0xc08a53]),0,.28-.11*i/8,z);
    if(i%2===0)for(const side of [-1,1])cylinder(.027,.033,.40,0x694632,side*.18,.20,z,undefined,9);
  }
  for(const side of [-1,1]){
    box(.035,.035,.76,0xb48151,side*.185,.44,1.96);
    for(const z of [1.61,1.98,2.32])cylinder(.033,.035,.44,0x7e533b,side*.19,.30,z,undefined,8);
  }

  function cottage(x:number,y:number,z:number,s:number,turn:number,roofColor:number) {
    const g=group(x,y,z,turn);g.scale.setScalar(s);
    box(.61,.07,.54,0x807e70,0,.035,0,g);
    box(.53,.37,.45,0xe7dcc1,0,.244,0,g);
    // Solid gables and roof slopes; the dark framing stays readable at tiny sizes.
    const shape=new T.Shape();shape.moveTo(-.265,0);shape.lineTo(.265,0);shape.lineTo(0,.225);shape.closePath();
    put(new T.ExtrudeGeometry(shape,{depth:.45,bevelEnabled:false}),0xe7dcc1,0,.429,-.225,g);
    for(const sign of [-1,1]){
      const roof=group(sign*.154,.537,0,0,g);
      roof.rotation.z=-sign*Math.atan2(.25,.31);
      box(.42,.052,.61,roofColor,0,0,0,roof);
      for(let j=0;j<4;j++){
        const color=choose([roofColor,0xbd6037,0xce7443,0xa74c2f]);
        box(.403,.009,.139,color,0,.031,-.227+j*.15,roof);
      }
      for(let j=0;j<5;j++)box(.007,.012,.58,0x9b5736,-.18+j*.09,.035,0,roof);
      box(.416,.025,.025,0xe4b06b,0,.014,.30,roof);
    }
    box(.042,.043,.61,0xe7a963,0,.67,0,g);
    box(.09,.15,.09,0x79716a,.13,.63,-.15,g);box(.12,.025,.12,0x544c46,.13,.718,-.15,g);
    for(const side of [-1,1]) for(const zz of [-.23,.23]) box(.032,.39,.026,0x65513e,side*.249,.25,zz,g);
    box(.53,.035,.032,0x65513e,0,.419,.235,g);
    box(.15,.236,.025,0x6d513b,-.125,.177,.239,g);
    box(.014,.014,.015,0xe2bd71,-.078,.17,.26,g);
    box(.19,.028,.10,0xb9ab90,-.12,.066,.285,g);
    function windowPane(parent:T.Object3D,xx:number,yy:number,zz:number){
      box(.18,.16,.025,0x70533d,xx,yy,zz,parent);
      box(.146,.127,.030,0x284852,xx,yy,zz+.013,parent);
      box(.009,.126,.012,0xd1bb91,xx,yy,zz+.034,parent);
      box(.148,.009,.012,0xd1bb91,xx,yy,zz+.034,parent);
      box(.194,.025,.060,0x845239,xx,yy-.086,zz+.035,parent);
      for(let i=0;i<4;i++)pebble(xx-.06+i*.04,yy-.064,zz+.057,.022,.026,.024,i%2?0xd7854d:0xe6c367,parent);
    }
    windowPane(g,.116,.242,.24);
    for(const sign of [-1,1]){const wall=group(sign*.267,0,0,sign*Math.PI/2,g);windowPane(wall,0,.25,.009);}
    const back=group(0,0,-.233,Math.PI,g);windowPane(back,0,.25,.009);
  }
  cottage(-.84,.48,.62,.88,-.16,0xbe6338);
  cottage(.89,.48,.53,.86,.18,0xc16d42);
  cottage(-.68,.80,-.58,.70,.10,0xbb5937);
  // Back of the diorama is detailed too; no billboard facades.
  cottage(.72,.48,-1.02,.71,Math.PI*.8,0x994e3e);

  function tree(x:number,y:number,z:number,s:number,autumn=false){
    const g=group(x,y,z,random()*Math.PI);g.scale.setScalar(s);
    cylinder(.036,.049,.41,0x69523d,0,.20,0,g,9);
    if(autumn){
      for(let j=0;j<7;j++){const a=j*2.399;const q=pebble(Math.cos(a)*.15,.48+(j%3)*.067,Math.sin(a)*.15,.19,.21,.18,choose([0xc96a35,0xe18a37,0xb95332,0xdb9c42]),g);q.rotation.y=random()*5;}
    }else{
      for(let j=0;j<4;j++){
        const lower=.24-j*.037;
        cylinder(.017,lower,.29,choose([0x244e39,0x365e3c,0x416c43,0x527c46]),0,.26+j*.14,0,g,10);
      }
    }
  }
  tree(-1.26,.48,-.36,1.01);tree(-1.33,.48,.21,.83);tree(-1.14,.48,-.90,.84,true);
  tree(1.31,.48,-.28,1.0);tree(1.22,.48,-.75,.90);tree(1.30,.48,.20,.70,true);
  tree(-.18,.80,-1.20,.82);tree(.56,.80,-1.02,.69,true);
  tree(-.68,.48,1.20,.46,true);tree(.78,.48,1.15,.46);
  for(let i=0;i<28;i++){
    const a=random()*Math.PI*2,r=1.41+random()*.20;
    if(Math.abs(Math.cos(a)*r)<.28&&Math.sin(a)>.6)continue;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    pebble(x,.50,z,.068+random()*.065,.055+random()*.05,.07+random()*.06,choose([0x667e45,0x86a055,0x587a4d]));
    if(i%4===0)pebble(x,.565,z,.025,.023,.024,choose([0xe1bd6a,0xe5a8a0,0xdab279]));
  }

  // The lighthouse is the landmark on the highest terrace.
  const tower=group(.20,.80,-.36);
  cylinder(.29,.34,.12,0xb7b6a4,0,.06,0,tower);
  cylinder(.236,.283,.34,0xf3dfb9,0,.29,0,tower);
  cylinder(.216,.236,.18,0xb9503a,0,.55,0,tower);
  cylinder(.186,.216,.37,0xf3dfb9,0,.825,0,tower);
  cylinder(.17,.186,.16,0xb9503a,0,1.09,0,tower);
  cylinder(.216,.17,.075,0x4f6563,0,1.205,0,tower);
  cylinder(.280,.267,.052,0x364c4c,0,1.254,0,tower);
  const glow=new T.Mesh(new T.CylinderGeometry(.173,.173,.231,12),new T.MeshStandardMaterial({color:0xffd996,emissive:0xffb355,emissiveIntensity:1.15}));
  glow.position.set(.20,2.20,-.36);root.add(glow);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    cylinder(.010,.010,.243,0x455254,Math.sin(a)*.178,1.40,Math.cos(a)*.178,tower,7);
    cylinder(.008,.008,.115,0x405255,Math.sin(a)*.25,1.34,Math.cos(a)*.25,tower,6);
  }
  const railing=put(new T.TorusGeometry(.25,.009,6,40),0x43595a,0,1.397,0,tower);railing.rotation.x=Math.PI/2;
  cylinder(.05,.248,.23,0xa94a39,0,1.65,0,tower,24);
  cylinder(.033,.059,.045,0xe2b278,0,1.785,0,tower,12);
  pebble(0,1.817,0,.041,.043,.041,0xe5ba77,tower);
  box(.106,.161,.022,0x704e38,0,.135,.276,tower);
  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
    const w=group(0,0,0,a,tower);
    box(.078,.115,.026,0x917b60,0,.81,.204,w);box(.057,.09,.030,0x345863,0,.81,.222,w);
    box(.006,.09,.009,0xd9c99f,0,.81,.241,w);
  }

  const beacon = new T.Group();beacon.position.set(.20,2.20,-.36);root.add(beacon);
  const beamLength=2.02;
  const beam=new T.Mesh(new T.CylinderGeometry(.035,.33,beamLength,24,1,true),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 v;varying vec3 n;varying vec3 sight;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.0);sight=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 v;varying vec3 n;varying vec3 sight;void main(){float a=smoothstep(0.0,.65,v.y)*smoothstep(.04,.85,dot(normalize(n),normalize(sight)));gl_FragColor=vec4(1.0,.77,.39,a*.46);}`
  }));
  const direction=new T.Vector3(.28,-.14,1).normalize();
  beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.clone().negate());
  beam.position.copy(direction.multiplyScalar(beamLength/2+.11));beacon.add(beam);

  // A small anchored sailboat gently bobs; all parts have depth.
  const boat=group(2.02,.059,.77,-.53,root);
  const hull=put(new T.SphereGeometry(1,18,12),0x77513b,0,.005,0,boat);hull.scale.set(.135,.09,.28);
  pebble(0,.06,0,.119,.022,.247,0xc19258,boat);
  cylinder(.012,.013,.45,0x684d37,0,.251,0,boat,9);
  const sailShape=new T.Shape();sailShape.moveTo(.015,.03);sailShape.lineTo(.015,.36);sailShape.lineTo(.21,.03);sailShape.closePath();
  const sail=put(new T.ExtrudeGeometry(sailShape,{depth:.012,bevelEnabled:false}),0xf5dfbc,0,.08,0,boat);sail.rotation.y=Math.PI/2;
  const jib=put(new T.ExtrudeGeometry(sailShape,{depth:.012,bevelEnabled:false}),0xe8c58e,0,.08,0,boat);jib.scale.set(.68,.72,1);jib.rotation.y=-Math.PI/2;

  // Flatten only the static scenery to amortize draw calls. Dynamic water, beacon
  // and boat keep their own transforms, and the parent still rotates as a whole.
  landscape.updateMatrixWorld(true);
  const batches=new Map<T.Material,T.BufferGeometry[]>();
  landscape.traverse(o=>{
    if(!(o instanceof T.Mesh)||Array.isArray(o.material))return;
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    const records=batches.get(o.material)??[];records.push(g);batches.set(o.material,records);
    o.geometry.dispose();
  });
  for(const [m,geometries] of batches){
    const merged=mergeGeometries(geometries);
    if(merged){merged.computeBoundingSphere();root.add(new T.Mesh(merged,m));}
    geometries.forEach(g=>g.dispose());
  }

  return (t:number) => {
    sea.material.uniforms.time.value=t;
    beacon.rotation.y=1.20+t*2*Math.PI/18;
    boat.position.y=.063+.027*Math.sin(t*1.3);
    boat.rotation.z=Math.sin(t*.98)*.065;
    boat.rotation.x=Math.cos(t*1.16)*.047;
  };
}
