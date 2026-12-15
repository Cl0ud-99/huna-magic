import * as T from 'three';
import {clay,haloSprite} from '../util.js';
import {topper} from './toppers.js';
export const sides=[-1,1],tau=Math.PI*2,white='#fffdf7',ink='#281e29';
export const front=(y0,rx,ry,rz,z=0)=>(x,y)=>z+rz*Math.sqrt(Math.max(0,1-(x/rx)**2-((y-y0)/ry)**2));
const formCurve=rows=>new T.CatmullRomCurve3(rows.map(([height,width,depth=width])=>V([width,height,depth])),false,'catmullrom',.45);
export function formFront(rows,center=()=>0){
 const curve=formCurve(rows);
 const samples=Array.from({length:257},(_,index)=>curve.getPoint(index/256));
 return (across,height)=>{
  let low=0,high=samples.length-1;
  while(high-low>1){const middle=(low+high)>>1;if(samples[middle].y<height)low=middle;else high=middle}
  const first=samples[low],last=samples[high],weight=T.MathUtils.clamp((height-first.y)/(last.y-first.y||1),0,1);
  const width=T.MathUtils.lerp(first.x,last.x,weight),depth=T.MathUtils.lerp(first.z,last.z,weight);
  return center(height)+depth*Math.sqrt(Math.max(0,1-(across/Math.max(width,1e-5))**2));
 };
}
export const soft=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
export const V=p=>new T.Vector3(...p);
export function grid(cols,rows,fn,wrap=false){
 const g=new T.BufferGeometry(),p=[],idx=[],uv=[],stride=cols+(wrap?0:1);
 for(let j=0;j<=rows;j++)for(let i=0;i<stride;i++){
  const u=i/cols,v=j/rows;p.push(...fn(u,v));uv.push(u,v);
  if(j<rows&&i<cols){const a=j*stride+i,b=j*stride+(i+1)%stride;idx.push(a,b,a+stride,b,b+stride,a+stride)}
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function tint(m,fn){
 const pos=m.geometry.attributes.position,colors=[];
 for(let i=0;i<pos.count;i++)colors.push(...new T.Color(fn(pos.getX(i),pos.getY(i),pos.getZ(i))).toArray());
 m.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));m.material=clay(white,{vertexColors:true,side:T.DoubleSide});return m;
}
// 建模坐标统一在 yaw 空间，所有转轴只在挂接时换算一次。
export function sculpt(yaw,mats,createRig,key,options,builder){
 const cache=new Map(),eyes=[],access=options.accessories!==false;
 const material=c=>{if(c.isMaterial)return c;if(!cache.has(c))cache.set(c,clay(c,{side:T.DoubleSide,roughness:.67}));return cache.get(c)};
 let rig,hat,hatSegs,handL,handR;
 const group=(p,xyz)=>{const g=new T.Group();rig.place(p,g,...xyz);g.userData.worldOrigin=xyz;return g};
 function start(h,shoulder,leg,opt={}){
  const mirror=([x,y,z])=>[-x,y,z];
  rig=createRig(yaw,{hips:[0,leg[1],0],spine:[0,leg[1]+.04,0],head:[0,h,0],armL:mirror(shoulder),armR:shoulder,legL:mirror(leg),legR:leg,tail:[0,.34,-.19],cape:[0,.61,-.1],...opt});
  hat=group(rig.head,[0,h,0]);
  const pivot=opt.hatPivot??[0,h,0];
  hatSegs=[group(hat,pivot),group(hat,pivot)];
  return Object.assign(rig,{hat,hatSegs});
 }
 function mesh(p,geo,c,xyz=[0,0,0],name=''){const m=rig.add(p,geo,material(c),...xyz);m.name=name;return m}
 function ball(p,c,xyz,r,detail=18){const dims=typeof r==='number'?[r,r,r]:r;return mesh(p,new T.SphereGeometry(1,detail,Math.ceil(detail*.7)).scale(...dims),c,xyz)}
 function sheet(p,c,fn,n=48,m=18,wrap=true){return mesh(p,grid(n,m,fn,wrap),c)}
 // 按半径和前后深度独立控制每个横截面，沿高度平滑放样。
 function form(p,c,rows,x=0,z=0,warp){
  const curve=formCurve(rows);
  return sheet(p,c,(u,v)=>{const a=tau*u,q=curve.getPoint(v),xyz=[x+Math.sin(a)*q.x,q.y,z+Math.cos(a)*q.z];return warp?warp(xyz,a,v):xyz},48,Math.max(20,rows.length*4));
 }
 function stroke(p,c,pts,width,depth=1,n=24){
  const curve=new T.CatmullRomCurve3(pts.map(V));const frames=curve.computeFrenetFrames(n,false);
  return sheet(p,c,(u,v)=>{const i=Math.round(v*n),r=typeof width==='function'?width(v):width;
   const center=curve.getPointAt(v),a=u*tau;
   return center.addScaledVector(frames.normals[i],Math.cos(a)*r).addScaledVector(frames.binormals[i],Math.sin(a)*r*depth).toArray();},14,n,true);
 }
 function line(p,c,pts,r){return stroke(p,c,pts,t=>r*Math.min(1,Math.sin(t*Math.PI)*7))}
 function patch(p,c,coords,z,offset=.006){const shape=new T.Shape(coords.map(([x,y])=>new T.Vector2(x,y)));const geo=new T.ShapeGeometry(shape),pos=geo.attributes.position;for(let i=0;i<pos.count;i++)pos.setZ(i,typeof z==='function'?z(pos.getX(i),pos.getY(i))+offset:z);geo.computeVertexNormals();return mesh(p,geo,c)}
 function eye(parent,x,y,z,rx,ry,base,iris,ratio=.75,angle=0,tilt=0){
  const g=group(parent,[x,y,z]),w=group(g,[x,y,z]),p=group(g,[x,y,z]);g.rotation.order='YXZ';g.rotation.y=angle;g.rotation.z=tilt;
  const dz=Math.min(rx,ry)*.41;
  ball(w,base,[x,y,z],[rx,ry,dz]);
  if(iris){ball(p,iris,[x,y,z+dz*.66],[rx*ratio,ry*ratio,dz*.61]);ball(p,'#170f19',[x,y+.035*ry,z+dz*1.08],[rx*ratio*.62,ry*ratio*.74,dz*.27]);
   ball(p,white,[x-rx*.28,y+ry*.32,z+dz*1.28],[rx*.18,ry*.165,.004],16);ball(p,white,[x+rx*.25,y-ry*.27,z+dz*1.28],rx*.073,12)}
  eyes.push({group:g,white:w,pupil:p});return {g,w,p,dz};
 }
 function arm(s,c,end,r,mid,tip=.8){
  const a=s<0?rig.armL:rig.armR,start=a.userData.worldOrigin;
  const middle=mid??V(start).lerp(V(end),.48).toArray(),axis=V(middle).sub(V(start)).normalize();
  const pts=[V(start).addScaledVector(axis,-r*.83).toArray(),start,middle,end,V(end).addScaledVector(V(end).sub(V(middle)).normalize(),r*tip*.84).toArray()];
  const limb=stroke(a,c,pts,t=>r*Math.sqrt(Math.max(0,1-(2*t-1)**4))*(1+(tip-1)*t));limb.name='arm';
  const hand=group(a,end);hand.userData.bend=middle;if(s<0)handL=hand;else handR=hand;return hand;
 }
 builder({key,options,start,ball,group,stroke,line,mesh,patch,form,sheet,eye,eyes,arm,access});
 const staff=group(handR,handR.userData.worldOrigin);staff.visible=access;
 // 队色用于服装。没有外衣的造型在启用队色时佩戴围领。
 const palette=options.palette??{};
 if(palette.robe!=null&&key!=='doubao'){
  const cloth={spring:'#a26b25',armor:'#a26b25',gugugaga:'#282634',dario:'#1d3256',dario_xmas:'#bf1635',maodie_maid:'#21202f',anon:'#ffca32',anon_school:'#cfcee6',xuewang:'#f0325c',xuewang_ball:'#df1328',zhuzhuxia:'#dc202d'}[key];
  if(key.startsWith('taffy'))cache.get(key==='taffy'?'#412e36':'#1d4128').color.set(palette.robe);
  else if(cache.has(cloth))cache.get(cloth).color.set(palette.robe);
  else if(key!=='laoda'){
   const [y,rx,rz]={maodie:[.744,.236,.229],lubi:[.472,.451,.412],nailong:[1.064,.161,.15],nailong_baby:[.647,.321,.295],doubao:[.408,.266,.209]}[key];
   mesh(rig.spine,new T.TorusGeometry(rx,.021,8,40).rotateX(Math.PI/2).scale(1,1,rz/rx),palette.robe,[0,y,key==='nailong'?.025:0]);
  }
 }
 if(palette.hat!=null)hat.traverse(n=>{if(n.isMesh){n.material=n.material.clone();n.material.color.set(palette.hat)}});
 const local=(geo,c,y)=>{const m=new T.Mesh(geo,material(c));m.position.y=y;staff.add(m);return m};
 if(key==='spring'||key==='armor'){
  staff.add(topper(key));
  const crystal=local(new T.OctahedronGeometry(.026),mats.crystal,.138);crystal.position.z=.126;
  const crystalHalo=haloSprite('#ffe37c',.25,.55);crystalHalo.position.copy(crystal.position);staff.add(crystalHalo);
  return {rig,eyes,hat,hatSegs,handL,handR,staff,crystal,crystalHalo};
 }
 const top=key.startsWith('dario')?.604:key==='laoda'?.69:key==='anon'||key==='anon_school'?.86:.79;
 const base=Math.min(.235,handR.userData.worldOrigin[1]-.078);
 const length=top+base-.095;
 local(new T.CylinderGeometry(.025,.019,length,12),key==='dario_xmas'?white:mats.staff,length/2-base);
 if(key==='dario_xmas'){
  const path=new T.CatmullRomCurve3(Array.from({length:112},(_,index)=>new T.Vector3(.022*Math.cos(index*.42),index*length/111,.022*Math.sin(index*.42))));
  local(new T.TubeGeometry(path,160,.009,6),'#ca1232',-base);
 }
 for(const height of [-base,.096,top-.143])local(new T.CylinderGeometry(.034,.033,.032,12),'#ebaa39',height);
 const ornament=topper(key);ornament.position.y=top;staff.add(ornament);
 if(key==='laoda'||key==='taffy')local(new T.CylinderGeometry(.021,.03,.079,12),'#ebaa39',top-.092);
 const crystal=local(new T.OctahedronGeometry(.035),mats.crystal,top-.169);crystal.position.z=.029;
 const crystalHalo=haloSprite('#b6edff',.29,.56);crystalHalo.position.y=top;staff.add(crystalHalo);
 return {rig,eyes,hat,hatSegs,handL,handR,staff,crystal,crystalHalo};
}
