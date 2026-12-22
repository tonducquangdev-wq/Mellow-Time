type Point = readonly [number, number, number];
type Point2 = readonly [number, number];
type Face = { points: Point[]; fill: string };
type Projected = { points: Point2[]; fill: string; depth: number };
const tau = Math.PI * 2;
const n = (i: number) => ((Math.sin(79.21 + i * 374.17) * 104713.61) % 1 + 1) % 1;

const plus = (a: Point, b: Point): Point => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
const sub = (a: Point, b: Point): Point => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const mul = (a: Point, s: number): Point => [a[0]*s, a[1]*s, a[2]*s];
const cross = (a: Point, b: Point): Point => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const unit = (a: Point): Point => mul(a, 1/(Math.hypot(...a)||1));
const dot = (a: Point, b: Point) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

function tint(color: string, shade: number) {
  const rgb = Number.parseInt(color.slice(1), 16);
  const channels = [(rgb >>> 16) & 255, (rgb >>> 8) & 255, rgb & 255];
  const light = shade > 1 ? [230, 173, 107] : [8, 17, 20];
  const k = Math.abs(shade-1);
  return `rgb(${channels.map((v, i) => Math.round(v*(1-k)+light[i]*k)).join(' ')})`;
}

function tube(list: Face[], a: Point, b: Point, ra: number, rb: number, color: string, sides = 7, twist = 0, top?: string) {
  const axis = unit(sub(b,a));
  const side = unit(cross(axis, Math.abs(axis[1]) > .9 ? [1,0,0] : [0,1,0]));
  const other = unit(cross(axis,side));
  const rings = [a,b].map((center, k) => Array.from({ length:sides },(_,i) => {
    const theta = tau*i/sides+twist;
    return plus(center, mul(plus(mul(side,Math.cos(theta)),mul(other,Math.sin(theta))), k === 0 ? ra : rb));
  }));
  if (ra > 0) list.push({ points:rings[0], fill:tint(color,.72) });
  if (rb > 0) list.push({ points:rings[1], fill:top ?? tint(color,1.23) });
  for (let i=0;i<sides;i++) {
    const k=(i+1)%sides;
    const normal = sub(mul(plus(rings[0][i],rings[0][k]),.5),a);
    const shade = .99 + .26*dot(unit(normal),unit([-1,.5,1]));
    list.push({points:[rings[0][i],rings[0][k],rings[1][k],rings[1][i]],fill:tint(color,shade)});
  }
}

function stones(list: Face[], center: Point, size: number, hue: string, id: number) {
  const rim = Array.from({length:6}, (_,i):Point => {
    const angle=tau*i/6+.3*n(id);
    const radius=size*(.65+n(id+i+1)*.35);
    return [center[0]+radius*Math.cos(angle), center[1]+.02,center[2]+radius*Math.sin(angle)];
  });
  const top: Point = [center[0]+size*.12,center[1]+size*.7,center[2]-size*.18];
  for(let i=0;i<6;i++) list.push({points:[rim[i],rim[(i+1)%6],top],fill:tint(hue,.78+.43*n(id+20+i))});
}

function staticObjects() {
  const list: Face[] = [];
  // A ring of basalt stones and crossed logs, leaving an open view to the embers.
  for(let i=0;i<10;i++) {
    const a=tau*i/10+.09;
    stones(list,[1.04*Math.cos(a),-.02,1.04*Math.sin(a)],.22+n(i+21)*.07,'#60605a',i*6);
  }
  for(let i=0;i<4;i++) {
    const a=tau*i/8+.24;
    const va:Point=[-.68*Math.cos(a),.13+i*.046,-.68*Math.sin(a)];
    const vb:Point=[.68*Math.cos(a),.12+i*.046,.68*Math.sin(a)];
    tube(list,va,vb,.122,.115,i%2?'#87573a':'#745039',7,i*.4,'#c29258');
  }

  // Low-poly camper. Each garment and limb is a tapered 3D mesh.
  // Tree-stump seat.
  const ax = 2.03, az = .36;
  tube(list,[ax,.01,az],[ax,.51,az],.38,.36,'#644632',9,.2,'#b08358');
  tube(list,[ax,.515,az],[ax,.519,az],.24,.24,'#856347',12);
  // Boots, calves and knees at different depths make the bent seat position read clearly.
  for (const [i,z] of [.20,.55].entries()) {
    const knee:Point=[1.48+i*.12,.39,z];
    const foot:Point=[1.39+i*.12,.11,z+.15];
    tube(list,[1.16+i*.12,.10,z+.20],[1.53+i*.12,.11,z+.13],.115,.121,'#31322e',7);
    tube(list,foot,knee,.101,.128,'#647a73',7);
    tube(list,knee,[2.00,.63,z],.145,.17,'#586e68',8);
  }
  tube(list,[2.02,.59,.35],[1.91,1.16,.34],.30,.32,'#739177',9,.15);
  tube(list,[1.88,1.13,.34],[1.84,1.25,.34],.31,.24,'#839474',9,.15);
  // Scarf, face, knit cap and a small stitched band.
  tube(list,[1.84,1.20,.34],[1.80,1.34,.34],.213,.216,'#ba7750',8);
  tube(list,[1.80,1.32,.34],[1.77,1.68,.34],.235,.221,'#dba57d',10,0);
  tube(list,[1.77,1.57,.34],[1.81,1.77,.34],.248,.201,'#ad7855',10,0);
  tube(list,[1.77,1.60,.34],[1.78,1.65,.34],.252,.25,'#bf8d62',10,0);
  tube(list,[1.81,1.77,.34],[1.80,1.87,.34],.171,.091,'#b7835a',10,0);
  // Ear and nose face toward the fire.
  stones(list,[1.77,1.43,.55],.073,'#d9aa83',201);
  tube(list,[1.57,1.43,.35],[1.516,1.423,.35],.043,.022,'#dfae80',6);
  tube(list,[1.572,1.492,.47],[1.591,1.496,.493],.024,.021,'#493e35',6);
  // Arms resting at the knees; near hand holds the wooden skewer.
  const nearShoulder:Point=[1.86,1.10,.59];
  const nearElbow:Point=[1.72,.82,.69];
  const nearCuff:Point=[1.22,.92,.62];
  tube(list,nearShoulder,nearElbow,.125,.10,'#8aa17e',8);
  tube(list,nearElbow,nearCuff,.106,.073,'#7e9875',8);
  tube(list,nearCuff,[1.12,.93,.59],.074,.070,'#dbac80',8);
  const farElbow:Point=[1.70,.82,.09];
  tube(list,[1.85,1.10,.12],farElbow,.123,.104,'#687f68',8);
  tube(list,farElbow,[1.40,.86,.14],.102,.069,'#718a6c',8);
  tube(list,[1.40,.86,.14],[1.29,.87,.16],.069,.065,'#cc9972',8);
  tube(list,[1.27,.946,.645],[-.28,1.14,-.05],.029,.014,'#c09759',7);
  tube(list,[.11,1.107,.12],[-.03,1.125,.053],.094,.092,'#d48a53',7,.3,'#f9b876');
  tube(list,[-.042,1.128,.05],[-.211,1.149,-.023],.102,.083,'#dcad70',7,.35,'#f8ca84');

  // Split firewood beside the camper and irregular stones elsewhere.
  for (const [i,x] of [2.42,2.61,2.77].entries()) {
    tube(list,[x,.095,-.23-i*.02],[x+.17,.10,.20-i*.05],.086,.092,'#684d3c',6,.2,'#997b55');
  }
  for (let i=0;i<17;i++) {
    const an=tau*n(310+i), r=1.45+n(630+i)*2.32;
    stones(list,[r*Math.cos(an),0,r*Math.sin(an)],.055+n(501+i)*.125,'#525d51',700+i);
  }
  return list;
}

function fireFrames(t: number) {
  const list: Face[]=[];
  for (let i=0;i<13;i++) {
    const a=tau*i/13;
    const phase=t*(2.4+n(i+31)*3)+a*2;
    const base=.12+n(i+61)*.24;
    const length=(.62+n(i+91)*.51)*(.74+.26*Math.sin(phase));
    const x=Math.cos(a)*base, z=Math.sin(a)*base;
    const color = ['#e46f38','#ed8b46','#f3ab53','#ffcf71','#f5ac50'][i%5];
    tube(list,[x,.18,z],[x+.11*Math.sin(phase*.8),.29+length*.52,z],.13,.13,color,5,a);
    tube(list,[x+.11*Math.sin(phase*.8),.28+length*.52,z],
      [x+.21*Math.sin(phase),.26+length,z+.08*Math.cos(phase)],.13,0,color,5,a);
  }
  tube(list,[.03,.16,.03],[.03+.12*Math.sin(t*3.8),.93+.11*Math.sin(t*5.3),.11],.18,0,'#ffe190',6,.3);
  return list;
}

export type CampfireComposition = 'center' | 'side' | 'stacked';

export function createCampfire(ctx: CanvasRenderingContext2D, composition: CampfireComposition = 'center') {
  const meshes = staticObjects();
  const view = unit([.27,.45,1]);
  const right = unit(cross([0,1,0],view));
  const up = unit(cross(view,right));
  const skyStars = Array.from({length:47},(_,i) => [n(i+111),n(i+411),n(i+530),n(i+671)]);

  function path(points: Point2[], fill: string) {
    if (points.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i=1;i<points.length;i++) ctx.lineTo(...points[i]);
    ctx.closePath();
    ctx.fillStyle=fill;
    ctx.fill();
  }

  return function draw(w: number, h: number, t: number) {
    const side = composition === 'side';
    const stacked = composition === 'stacked';
    const s = Math.min(w * (side ? .66 : 1) / 7.7, h * (stacked ? .71 : 1) / 3.95);
    const centerX = w * (side ? .615 : .46);
    const centerY = h * (stacked ? .80 : .73);
    const project = (p: Point): Point2 => [centerX+dot(p,right)*s,centerY-dot(p,up)*s];
    const sky=ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#0b1c23');
    sky.addColorStop(.49,'#1c3834');
    sky.addColorStop(1,'#0d201e');
    ctx.fillStyle=sky; ctx.fillRect(0,0,w,h);
    const moonX=w*(side ? .84 : .76), moonY=h*(stacked ? .42 : .19), moonR=Math.max(9,s*.29);
    const moonHalo=ctx.createRadialGradient(moonX,moonY,2,moonX,moonY,moonR*4.7);
    moonHalo.addColorStop(0,'#b9c6a944'); moonHalo.addColorStop(1,'#aabea300');
    ctx.fillStyle=moonHalo; ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#d9d0a5'; ctx.beginPath(); ctx.arc(moonX,moonY,moonR,0,tau); ctx.fill();
    for(const [x,y,r,q] of skyStars) {
      ctx.fillStyle=`rgba(218,223,199,${.12+q*.42})`;
      ctx.beginPath();ctx.arc(x*w,y*h*.5,.45+r*Math.min(s*.013,1.15),0,tau);ctx.fill();
    }
    // Terrain and two rows of evergreen silhouettes behind the clearing.
    const baseline=h*(stacked ? .68 : .57);
    for(let layer=0;layer<2;layer++){
      const color=['#203d35','#142d29'][layer];
      const base=baseline+layer*h*.087;
      path([[0,h],[0,base],...Array.from({length:14},(_,i):Point2=>[w*i/13,base-h*.055*n(i+layer*31)]),[w,h]],color);
      for(let i=0;i<13;i++){
        const x=(i-.15+n(i*23+layer)*.35)*w/12;
        const y=base+h*.012*(n(i+77)-.5);
        const treeH=(.11+n(i*13+layer*53)*.17)*h;const hw=treeH*(.19+.08*n(i+21));
        for(let k=0;k<3;k++){
          const y0=y-treeH+k*treeH*.24;
          path([[x,y0],[x-hw*(.64+k*.18),y0+treeH*.58],[x+hw*(.64+k*.18),y0+treeH*.58]],
            layer===0?'#26463b':'#18372e');
        }
      }
    }
    const groundColor = ctx.createRadialGradient(centerX,centerY,0,centerX,centerY,s*4.9);
    groundColor.addColorStop(0,'#405044');groundColor.addColorStop(.52,'#21392e');groundColor.addColorStop(1,'#142d2900');
    ctx.fillStyle=groundColor;ctx.fillRect(0,h*.36,w,h*.64);
    // Ground tessellation in camera space, faded at the bottom instead of a platform border.
    for(let i=0;i<32;i++){
      const x=(n(i+801)-.5)*11,z=(n(i+803)-.32)*6.7;
      path([project([x,0,z]),project([x+.35+n(i+810)*.9,0,z-.29]),project([x-.21,0,z-.42-n(i+818)])],
        ['#5e6c5126','#182d265e','#3d534239'][i%3]);
    }
    const shadow = (p: Point, rx: number, ry: number, fill: string) => {
      const [x,y]=project(p);
      ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,rx*s,ry*s,0,0,tau);ctx.fill();
    };
    shadow([2.03,0,.36],.52,.16,'#0e211fa9');
    shadow([0,0,0],1.26,.49,'#17252293');
    const [cx,cy]=project([0,.24,0]);
    const glow=ctx.createRadialGradient(cx,cy,s*.07,cx,cy,s*2.16);
    glow.addColorStop(0,'#ffc26b66');glow.addColorStop(.42,'#e78b4838');glow.addColorStop(1,'#da814200');
    ctx.fillStyle=glow;ctx.fillRect(0,h*.38,w,h*.62);
    const drawFaces: Projected[] = [...meshes,...fireFrames(t)].map(({points,fill})=>({
      points:points.map(project),fill,depth: points.reduce((sum,p)=>sum+dot(p,view),0)/points.length,
    }));
    drawFaces.sort((a,b)=>a.depth-b.depth);
    for(const face of drawFaces) path(face.points,face.fill);
    // Embers drift upward in a repeating path; no hard flashes.
    for(let i=0;i<15;i++) {
      const life=(t*(.24+n(i+912)*.22)+n(i+942))%1;
      const pos=project([(n(i+917)-.5)*.48+life*.49,.4+life*2.07,(n(i+960)-.5)*.71]);
      ctx.fillStyle=`rgba(255,${145+Math.round(n(i+991)*70)},92,${(1-life)*.76})`;
      ctx.beginPath();ctx.arc(...pos,.45+(1-life)*s*.025,0,tau);ctx.fill();
    }
    if (side || stacked) {
      const shade = side ? ctx.createLinearGradient(0, 0, w * .57, 0)
        : ctx.createLinearGradient(0, 0, 0, h * .51);
      shade.addColorStop(0, '#071719ed');
      shade.addColorStop(.59, '#091a1bd9');
      shade.addColorStop(1, '#0c211d00');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, w, h);
    }
  };
}
