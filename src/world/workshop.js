// 所有尺寸用世界坐标。平台与桥在岸线拼接，桥口没有挡墙。
export const BANK = 5, END = 24.375, DEPTH = 18, LANE = 8, HALF = 3.5;
export const decks = [-1,1].flatMap(s=>[
  {x:s*(BANK+END)/2,z:0,w:END-BANK,d:DEPTH*2},
  {x:0,z:s*LANE,w:BANK*2,d:HALF*2,bridge:true},
]);
export const pipeSites = [{x:-9,z:8},{x:9,z:-8}];
export const coolantRadius = 3.1;
const deckTest = decks.map(({x,z,w,d})=>
  `all(lessThanEqual(abs(deckXZ - vec2(${x.toFixed(4)},${z.toFixed(4)})),vec2(${(w/2).toFixed(4)},${(d/2).toFixed(4)})))`
).join(' || ');

export function clipToWorkshop(material) {clipSurface(material,deckTest);}

export function clipSurface(material,test) {
  material.customProgramCacheKey=()=>`surface:${test}`;
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 deckXZ;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n deckXZ = (modelMatrix * vec4(transformed,1.0)).xz;');
    shader.fragmentShader='varying vec2 deckXZ;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>\n if (!(${test})) discard;`);
  };
}
const gates = [-1,1].flatMap(s=>[-1,1].map(t=>({x:s*(BANK+1.7),z:t*LANE})));
const dist = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp = (x,a,b)=>Math.max(a,Math.min(x,b));

// 把落点投影到最近的矩形。桥口处让桥的安全区延伸上岸，避免凭空出现一条缝。
export function landing(p,margin=1,origin=null,range=Infinity) {
  let best=null, cost=Infinity;
  for(const {x,z,w,d,bridge} of decks) {
    const hw=w/2+(bridge?margin:-margin),hd=d/2-margin;
    const q={x:clamp(p.x,x-hw,x+hw),z:clamp(p.z,z-hd,z+hd)};
    if(origin && dist(origin,q)>range+1e-6)continue;
    const delta=dist(p,q);
    if(delta<cost){best=q;cost=delta;}
  }
  return best ?? {x:origin.x,z:origin.z};
}

// 直线在两岸之间的部分必须完全落在同一座桥内。只检查两次与岸线的交点。
function clear(a,b,m) {
  const edge=BANK+m;
  if(Math.min(a.x,b.x)>=edge || Math.max(a.x,b.x)<=-edge)return true;
  const at=x=>a.z+(b.z-a.z)*clamp((x-a.x)/(b.x-a.x),0,1);
  const z1=a.x===b.x?a.z:at(-edge),z2=a.x===b.x?b.z:at(edge);
  return z1*z2>0 && Math.max(Math.abs(Math.abs(z1)-LANE),Math.abs(Math.abs(z2)-LANE))<=HALF-m;
}
export function route(pos,goal,margin=.8) {
  const a=landing(pos,margin), b=landing(goal,margin);
  if(clear(a,b,margin))return null;
  let best=null, cost=Infinity;
  for(const g of gates) {
    const first=dist(a,g);
    if(first<.25 || !clear(a,g,margin))continue;
    for(const end of gates) {
      if(!clear(g,end,margin)||!clear(end,b,margin))continue;
      const length=first+dist(g,end)+dist(end,b);
      if(length<cost){cost=length;best=g;}
    }
  }
  return best;
}

// 只修改自主行走的方向，不修正实际位置、速度或击退。
export function steerWorkshop(body,dir,goal,obstacles) {
  const speed=dir.length();if(!speed)return;
  const {pos,radius}=body, m=radius+.4;
  const gate=goal && route(pos,goal,m);
  if(gate)dir.set(gate.x-pos.x,0,gate.z-pos.z).normalize().multiplyScalar(speed);
  for(const c of obstacles) {
    const x=c.x-pos.x,z=c.z-pos.z,r=c.radius+radius+.14;
    const ahead=(x*dir.x+z*dir.z)/speed, side=(x*dir.z-z*dir.x)/speed;
    if(ahead<=0 || ahead>r+.95 || Math.abs(side)>=r)continue;
    const sign=side<0?-1:1;
    dir.set(-sign*z,0,sign*x).normalize().multiplyScalar(speed);break;
  }
  const ahead={x:pos.x+dir.x*1.45/speed,z:pos.z+dir.z*1.45/speed};
  const safe=landing(ahead,m);
  if(dist(safe,ahead)>.001)dir.set(safe.x-pos.x,0,safe.z-pos.z).multiplyScalar(speed/1.45).clampLength(0,speed);
}

export function workshopGround(x,z) {
  return Math.abs(x)<=END && Math.abs(z)<=DEPTH &&
    (Math.abs(x)>=BANK || Math.abs(Math.abs(z)-LANE)<=HALF) ? 0 : -Infinity;
}
