import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** A tiny tropical retreat: real geometry on every side, with independent
 * moving palms, sea, turtle and canoe. Static details are material-batched. */
export function buildOasisIsland(root: T.Group) {
  const ground = new T.Group();
  const materials = new Map<number,T.MeshStandardMaterial>();
  const mat = (color:number) => {
    if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.86}));
    return materials.get(color)!;
  };
  function mesh(g:T.BufferGeometry,color:number,x:number,y:number,z:number,parent:T.Object3D=ground) {
    const m=new T.Mesh(g,mat(color));m.position.set(x,y,z);parent.add(m);return m;
  }
  const box=(w:number,h:number,d:number,color:number,x:number,y:number,z:number,p?:T.Object3D)=>
    mesh(new T.BoxGeometry(w,h,d),color,x,y,z,p);
  const tube=(rt:number,rb:number,h:number,color:number,x:number,y:number,z:number,p?:T.Object3D,n=24)=>
    mesh(new T.CylinderGeometry(rt,rb,h,n),color,x,y,z,p);
  function rock(x:number,y:number,z:number,sx:number,sy:number,sz:number,color:number,p?:T.Object3D) {
    const m=mesh(new T.IcosahedronGeometry(1,1),color,x,y,z,p);m.scale.set(sx,sy,sz);return m;
  }
  function oval(x:number,y:number,z:number,sx:number,sy:number,sz:number,color:number,p?:T.Object3D) {
    const m=mesh(new T.SphereGeometry(1,14,10),color,x,y,z,p);m.scale.set(sx,sy,sz);return m;
  }
  function group(x:number,y:number,z:number,angle=0,parent:T.Object3D=ground){
    const g=new T.Group();g.position.set(x,y,z);g.rotation.y=angle;parent.add(g);return g;
  }
  let seed=0x157ef9;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const pick=<V,>(items:readonly V[])=>items[Math.floor(random()*items.length)];

  function batch(source:T.Group,target:T.Object3D){
    source.updateMatrixWorld(true);
    const batches=new Map<T.Material,T.BufferGeometry[]>();
    source.traverse(o=>{
      if(!(o instanceof T.Mesh)||Array.isArray(o.material))return;
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      const list=batches.get(o.material)??[];list.push(g);batches.set(o.material,list);o.geometry.dispose();
    });
    for(const [m,geometries] of batches){
      const merged=mergeGeometries(geometries);
      if(merged){merged.computeBoundingSphere();target.add(new T.Mesh(merged,m));}
      for(const geometry of geometries)geometry.dispose();
    }
  }

  const coast=(a:number)=>1.72+.064*Math.sin(5*a+.2)+.055*Math.cos(7*a);
  const pondX=-.26,pondZ=.19;
  const pondR=(a:number)=>1+.09*Math.sin(3*a)+.045*Math.cos(5*a);
  tube(2.46,2.32,.18,0x2a8c8a,0,-.15,0);
  tube(2.48,2.46,.048,0x42b4ab,0,-.024,0);
  const waterMaterial=(lagoon:boolean)=>new T.ShaderMaterial({
    uniforms:{time:{value:0},lagoon:{value:lagoon?1:0}},
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`
      varying vec2 p;uniform float time;uniform int lagoon;
      float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      void main(){
        float a=atan(-p.y,p.x),r=length(p);
        float d=r-(1.72+.064*sin(5.0*a+.2)+.055*cos(7.0*a));
        vec3 col=mix(vec3(.38,.82,.67),vec3(.045,.48,.51),smoothstep(.03,.72,d));
        float n=noise(p*12.0+vec2(time*.08,-time*.055));
        float pattern=sin(p.x*28.0+sin(p.y*18.0+time*.65)*1.15+time*.55)*sin(p.y*23.0-p.x*5.0+time*.42);
        col+=.07*n+.08*pow(max(pattern,0.0),4.0);
        if(lagoon==0){
          float foam=pow(max(0.0,sin(d*22.0-time*1.5+2.4*n)),5.0)*exp(-abs(d-.15)*9.0);
          float edge=1.0-smoothstep(.025,.08,abs(d-.09+.027*sin(a*18.0-time*.7)));
          col=mix(col,vec3(.92,.99,.87),clamp(foam*.55+edge*.64,0.0,.78));
        }else{
          col=mix(vec3(.22,.67,.60),vec3(.39,.86,.72),smoothstep(.10,.53,r));
          col+=.045*n+.09*pow(max(pattern,0.0),5.0);
        }
        gl_FragColor=vec4(col,1.0);
      }`
  });
  const sea=new T.Mesh(new T.CircleGeometry(2.475,96),waterMaterial(false));
  sea.rotation.x=-Math.PI/2;sea.position.y=.003;root.add(sea);
  // Sand is an annulus around an actual lagoon, with sloped beach and raised inland.
  const N=48,positions:number[]=[],colors:number[]=[];
  function triangle(a:number[],b:number[],c:number[],color:number){
    positions.push(...a,...b,...c);const rgb=new T.Color(color);for(let i=0;i<3;i++)colors.push(rgb.r,rgb.g,rgb.b);
  }
  function landRing(i:number,level:number){
    const a=i/N*Math.PI*2,cs=Math.cos(a),sn=Math.sin(a);
    if(level===0||level===1){
      const r=pondR(a)*(level===0?.93:1.10);
      return [pondX+cs*.50*r,level===0?.095:.29,pondZ+sn*.38*r];
    }
    const r=coast(a)*(level===2?.70:level===3?.92:1.0);
    return [cs*r,level===2?.30:level===3?.20:.028,sn*r];
  }
  for(let i=0;i<N;i++){
    const j=(i+1)%N;
    for(let r=0;r<4;r++){
      const a=landRing(i,r),b=landRing(j,r),c=landRing(j,r+1),d=landRing(i,r+1);
      const color=r===0?0xd8b475:r===1?0xeed19a:r===2?0xe7c68c:0xd9b67b;
      triangle(a,b,d,color);triangle(b,c,d,color);
    }
  }
  const terrain=new T.BufferGeometry();
  terrain.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();
  root.add(new T.Mesh(terrain,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1})));
  const pondShape=new T.Shape();
  for(let i=0;i<=N;i++){
    const a=i/N*Math.PI*2,r=pondR(a);
    const x=Math.cos(a)*.50*r,y=-Math.sin(a)*.38*r;
    if(i===0)pondShape.moveTo(x,y);else pondShape.lineTo(x,y);
  }
  const pond=new T.Mesh(new T.ShapeGeometry(pondShape),waterMaterial(true));
  pond.rotation.x=-Math.PI/2;pond.position.set(pondX,.164,pondZ);root.add(pond);
  // A soft green berm behind the lagoon adds depth without hiding the beach.
  oval(-.30,.278,-.79,.91,.10,.56,0x9cb66a);
  const stoneColors=[0xb2a58d,0x969595,0xc2ae8d,0x8d9490];
  for(let i=0;i<20;i++){
    const a=i*2.399,r=coast(a)-.06-random()*.12;
    if(Math.sin(a)>.64&&Math.cos(a)>.1)continue;
    const h=.045+random()*.085;
    const m=rock(Math.cos(a)*r,.09+h*.4,Math.sin(a)*r,.06+random()*.13,h,.08+random()*.11,pick(stoneColors));
    m.rotation.set(random()*.35,random()*6.28,random()*.35);
  }
  for(let i=0;i<10;i++){
    const a=.47+i*.36,r=pondR(a)*1.12;
    if(i%3===1)continue;
    rock(pondX+Math.cos(a)*.50*r,.295,pondZ+Math.sin(a)*.38*r,.067,.042,.058,pick(stoneColors));
  }

  // Little stilt cottage and thatched roof. No flat sprites or one-sided façade.
  const hut=group(.51,.30,-.64,.18);hut.scale.setScalar(1.07);
  for(const x of [-.29,.29])for(const z of [-.26,.32])tube(.035,.044,.16,0x715136,x,.04,z,hut,10);
  for(let i=0;i<9;i++)box(.078,.055,.72,pick([0xb68a55,0xc79b65,0xaa7a47]),-.31+i*.078,.12,.05,hut);
  box(.55,.36,.43,0xd7bb86,0,.327,-.07,hut);
  for(let i=0;i<7;i++){
    const y=.169+i*.05;
    box(.555,.009,.014,0xb7945d,0,y,.154,hut);
    for(const side of [-1,1])box(.014,.009,.44,0xb7945d,side*.278,y,-.07,hut);
  }
  for(const x of [-.275,.275])for(const z of [-.285,.15])box(.036,.38,.035,0x7f5c3e,x,.33,z,hut);
  box(.16,.255,.025,0x438778,-.11,.274,.157,hut);
  box(.015,.015,.020,0xf0ce82,-.058,.27,.175,hut);
  function hutWindow(parent:T.Object3D,x:number,z:number){
    box(.18,.137,.023,0x845c3e,x,.36,z,parent);box(.142,.105,.026,0x315c60,x,.36,z+.014,parent);
    box(.008,.105,.012,0xf1dc9c,x,.36,z+.030,parent);box(.147,.008,.012,0xf1dc9c,x,.36,z+.030,parent);
    box(.183,.025,.055,0xa06b45,x,.29,z+.031,parent);
    for(let i=0;i<3;i++)oval(x-.05+i*.05,.314,z+.047,.024,.024,.024,i%2?0xdc8c59:0xefce66,parent);
  }
  hutWindow(hut,.125,.157);
  const rear=group(0,0,-.29,Math.PI,hut);hutWindow(rear,0,.008);
  for(const side of [-1,1]){const face=group(side*.28,0,-.07,side*Math.PI/2,hut);hutWindow(face,0,.006);}
  const gable=new T.Shape();gable.moveTo(-.27,0);gable.lineTo(.27,0);gable.lineTo(0,.22);gable.closePath();
  mesh(new T.ExtrudeGeometry(gable,{depth:.43,bevelEnabled:false}),0xe0c38e,0,.507,-.285,hut);
  for(const side of [-1,1]){
    const roof=group(side*.179,.607,-.04,0,hut);roof.rotation.z=-side*.60;
    box(.46,.054,.65,0xb58a4d,0,0,0,roof);
    for(let j=0;j<8;j++)box(.445,.017,.072,pick([0xd2ac69,0xc69a58,0xd7b678,0xb98f52]),0,.036,-.28+j*.08,roof);
    for(let j=0;j<7;j++)box(.010,.020,.65,0xb58b4f,-.20+j*.068,.040,0,roof);
  }
  box(.046,.045,.68,0xd6ad63,0,.748,-.04,hut);
  for(const x of [-.31,.31]){tube(.024,.027,.210,0x805c38,x,.231,.30,hut,9);box(.030,.026,.175,0xb0804a,x,.333,.23,hut);}
  for(let i=0;i<3;i++)box(.32,.043,.080,0xba8b50,0,.067-.020*i,.42+i*.069,hut);

  // A bamboo landing and stepping stones on the sand.
  for(let i=0;i<10;i++){
    const z=1.32+i*.105;
    box(.30,.047,.100,pick([0xaf7c4c,0xb98955,0xc39860]),.67,.156-.033*i/9,z);
    if(i%3===0)for(const x of [.54,.80])tube(.023,.031,.24,0x80583b,x,.08,z,undefined,9);
  }
  for(let i=0;i<6;i++){
    const z=1.04-i*.234,x=.65+.08*Math.sin(i*.72);
    const stone=rock(x,.30,z,.12,.021,.078,pick([0xc6b99a,0xd5c7a7,0xbcb09a]));stone.rotation.y=(random()-.5)*.5;
  }

  // A striped parasol with tiny lounge seats on the open beach.
  const parasol=group(-.96,.30,.62,-.05);
  tube(.019,.024,.48,0x9a7347,0,.24,0,parasol,10);
  const top=[0xe1b46b,0xf2e2ba,0xca8260,0xf6e6bb];
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
    const pts=[0,.60,0,Math.cos(b)*.30,.465,Math.sin(b)*.30,Math.cos(a)*.30,.465,Math.sin(a)*.30];
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals();
    const m=mesh(g,top[i%4],0,0,0,parasol);
    m.material=new T.MeshStandardMaterial({color:top[i%4],side:T.DoubleSide,roughness:1});
  }
  oval(0,.607,0,.028,.028,.028,0xc39556,parasol);
  for(const sign of [-1,1]){
    const seat=group(-.92+sign*.13,.30,.94,.18);
    box(.107,.034,.27,0x8b6643,0,.048,0,seat);
    box(.092,.015,.239,sign<0?0x6ea5a0:0xd7ab70,0,.072,0,seat);
    box(.105,.03,.115,sign<0?0x80b2ad:0xe0bf82,0,.116,-.105,seat).rotation.x=-.55;
  }

  // Curved coconut palms, ribbed trunks and serrated leaf blades. Each crown
  // is merged separately so its own wind transform costs only a few draws.
  const crowns:T.Group[]=[];
  const leafDark=new T.MeshStandardMaterial({color:0x407c40,side:T.DoubleSide,roughness:.90});
  const leafLight=new T.MeshStandardMaterial({color:0x78ad51,side:T.DoubleSide,roughness:.90});
  function palm(x:number,y:number,z:number,s:number,angle:number){
    const trunk=group(x,y,z,angle);trunk.scale.setScalar(s);
    const curve=new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(.075,.45,.01),new T.Vector3(.02,.88,.015),new T.Vector3(-.17,1.31,.035)]);
    mesh(new T.TubeGeometry(curve,16,.054,8,false),0x9f7247,0,0,0,trunk);
    for(let i=1;i<12;i++){
      const pt=curve.getPoint(i/12);
      const ring=tube(.058-i*.001,.062-i*.001,.017, i%2?0xc69f67:0xb98b56,pt.x,pt.y,pt.z,trunk,10);
      ring.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),curve.getTangent(i/12).normalize());
    }
    const canopy=new T.Group();canopy.position.set(-.17,1.31,.035);canopy.scale.setScalar(s);
    canopy.rotation.y=angle;
    canopy.position.applyAxisAngle(new T.Vector3(0,1,0),angle).multiplyScalar(s).add(new T.Vector3(x,y,z));
    root.add(canopy);crowns.push(canopy);
    const content=new T.Group();
    for(let i=0;i<9;i++){
      const frond=group(0,0,0,i*Math.PI*2/9,content);
      const length=.64+(i%3)*.09,width=.175+(i%2)*.025;
      // Multiple tapered leaflets give a recognizable serrated palm silhouette.
      const spine=new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(length*.36,.15,0),new T.Vector3(length*.72,.09,0),new T.Vector3(length,-.21,0)]);
      const rib=new T.Mesh(new T.TubeGeometry(spine,9,.014,5,false),leafLight);frond.add(rib);
      // Broad folded blade beneath the tapered leaflets keeps the lush frond
      // silhouette legible when rendered at a tiny phone size.
      for(const side of [-1,1]){
        const vertices:number[]=[];
        function edge(t:number){
          const pt=spine.getPoint(t),w=width*.66*Math.sin(Math.PI*t);
          return [pt.x+.025*t,pt.y-.055*Math.sin(Math.PI*t),side*w];
        }
        for(let j=0;j<8;j++){
          const a=j/8,b=(j+1)/8,pa=spine.getPoint(a).toArray(),pb=spine.getPoint(b).toArray();
          vertices.push(...pa,...edge(a),...pb,...pb,...edge(a),...edge(b));
        }
        const blade=new T.BufferGeometry();blade.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
        blade.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2));blade.computeVertexNormals();
        frond.add(new T.Mesh(blade,side===1?leafLight:leafDark));
      }
      for(let j=1;j<=7;j++){
        const t=.12+j*.10,pt=spine.getPoint(t);
        const w=width*Math.sin(Math.PI*t)*1.05+.018;
        for(const side of [-1,1]){
          const vertices=[pt.x-.035,pt.y,0,pt.x+.019,pt.y+.011,0,
            pt.x+.084,pt.y-.046,side*w,
            pt.x+.019,pt.y+.011,0,pt.x+.056,pt.y-.007,side*w*.62,pt.x+.084,pt.y-.046,side*w];
          const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geom.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2));geom.computeVertexNormals();
          frond.add(new T.Mesh(geom,(i+j)%3===0?leafLight:leafDark));
        }
      }
    }
    for(let i=0;i<3;i++)oval(Math.cos(i*2.1)*.07,-.075,Math.sin(i*2.1)*.07,.065,.073,.064,i%2?0xa1734c:0x785839,content);
    batch(content,canopy);
  }
  palm(-1.02,.31,-.48,1.04,-.30);
  palm(-.58,.37,-1.07,.86,1.52);
  palm(1.22,.29,-.46,.94,2.22);
  palm(1.12,.27,.47,.64,1.10);
  palm(-1.15,.28,.09,.60,3.08);

  // Tropical undergrowth, blossoms, little shells and stones.
  for(let i=0;i<25;i++){
    const a=i*2.399,r=1.19+random()*.20,x=Math.cos(a)*r,z=Math.sin(a)*r;
    if((z>.4&&x>.15)||(z>.38&&x<-.45))continue;
    const g=group(x,.26,z,random()*6.28);
    for(let k=0;k<4;k++){
      const t=k*1.57;const leaf=oval(Math.cos(t)*.053,.041,Math.sin(t)*.053,.085,.034,.033,pick([0x658e4f,0x88ad5a,0x427a4f]),g);
      leaf.rotation.y=-t;
    }
    if(i%3===0)for(let k=0;k<3;k++)oval(Math.cos(k*2.1)*.035,.088,Math.sin(k*2.1)*.035,.026,.024,.026,pick([0xe8a064,0xebca73,0xe9958c]),g);
  }
  for(let i=0;i<7;i++){
    const x=.10+random()*.36,z=.82+random()*.22;
    const shell=rock(x,.301,z,.025,.016,.020,pick([0xece0c4,0xe3a78b,0xd4c3ad]));shell.rotation.y=random()*6.28;
  }

  batch(ground,root);

  // A real turtle with a patterned shell and alternating steps, kept on dry sand.
  const turtle=group(.41,.30,.69,0,root);
  oval(0,.078,0,.202,.109,.155,0x476d44,turtle);
  oval(0,.141,0,.141,.063,.117,0x78924a,turtle);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;rock(Math.cos(a)*.11,.15,Math.sin(a)*.082,.049,.023,.043,i%2?0x9ba75a:0x8a9d53,turtle);}
  const head=group(.211,.058,0,0,turtle);oval(.014,0,0,.083,.057,.059,0xa9bb74,head);
  for(const side of [-1,1])oval(.046,.025,side*.048,.010,.013,.011,0x24372b,head);
  const feet:T.Mesh[]=[];
  for(const side of [-1,1]) for(const x of [.12,-.12])feet.push(oval(x,.026,side*.116,.070,.027,.060,0x9bae69,turtle));
  const tail=oval(-.192,.027,0,.055,.022,.026,0x9bad66,turtle);
  const canoe=group(-1.94,.065,.79,.50,root);
  oval(0,0,0,.108,.076,.30,0x9b623a,canoe);oval(0,.043,0,.085,.027,.248,0x5d988e,canoe);
  for(const z of [-.12,.09])box(.153,.020,.053,0xd5a369,0,.064,z,canoe);
  box(.022,.018,.36,0xc18e50,.072,.078,0,canoe).rotation.y=-.25;
  return (t:number)=>{
    sea.material.uniforms.time.value=t;pond.material.uniforms.time.value=t*.62;
    crowns.forEach((c,i)=>{c.rotation.z=Math.sin(t*.94+i*1.24)*.075;c.rotation.x=Math.cos(t*.76+i)*.042;});
    const lap=-.30+t*2*Math.PI/29;
    turtle.position.set(.42+Math.cos(lap)*.21,.303+.005*Math.cos(t*5),.67+Math.sin(lap)*.15);
    turtle.rotation.y=Math.atan2(-.15*Math.cos(lap),-.21*Math.sin(lap));
    feet.forEach((foot,i)=>{const stride=t*2.8+(i===1||i===2?Math.PI:0);foot.position.x=(i%2?-.12:.12)+.033*Math.cos(stride);foot.position.y=.026+.023*Math.max(0,Math.sin(stride));});
    head.rotation.y=Math.sin(t*.9)*.12;tail.position.z=Math.sin(t*2.8)*.025;
    canoe.position.y=.068+.021*Math.sin(t*1.22);canoe.rotation.z=Math.sin(t*.98)*.052;
  };
}
