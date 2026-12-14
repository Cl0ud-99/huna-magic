import * as THREE from 'three';
import { glowMaterial, mergeStatic } from '../../util.js';
import { pipeSites, coolantRadius } from '../workshop.js';
import { platforms } from './platforms.js';
import { factory } from './factory.js';
import { twinSupply } from './supply.js';
import { group, mesh, block, drum, globe, ring, pipe, iron, shadow, brass, copper, gold, ivory, ruby, ice, enamel, glass, foam } from './parts.js';

function coverTank(fixed,{x,z,radius},index){
  const tank=group(fixed,x,0,z);
  tank.scale.set(radius,1,radius);
  tank.rotation.y=x<0?Math.PI/2:-Math.PI/2;
  const color=[enamel,ruby,copper,iron][index];
  drum(tank,iron,0,.15,0,1,.3);
  drum(tank,color,0,.7,0,.86,.88,.94);
  for(const height of [.34,.99]) ring(tank,brass,0,height,0,.91,.072);
  globe(tank,color,0,1.1,0,.87).scale.y=.46;
  drum(tank,iron,0,1.46,0,.38,.14);
  if(index===0 || index===2){
    drum(tank,brass,0,1.6,0,.29,.31);
    ring(tank,ivory,0,1.76,0,.26,.05);
    drum(tank,shadow,0,1.765,0,.21,.02);
    pipe(tank,copper,.115,[0,.54,.86],[0,.55,1.04],[.47,.6,.92],[.63,1.04,.6]);
  }else{
    drum(tank,brass,0,1.55,0,.132,.34);
    ring(tank,ruby,0,1.73,0,.42,.083);
    for(let spoke=0;spoke<3;spoke++)block(tank,ruby,0,1.73,0,.84,.08,.09).rotation.y=spoke*Math.PI/3;
    drum(tank,gold,0,1.8,0,.134,.11,.15,6);
    block(tank,ivory,0,.66,.9,.58,.38,.074,.06);
    block(tank,iron,0,.67,.948,.35,.07,.02);
  }
}

function coolant(root,{x,z}){
  const pipe=group(root,x,0,z),pool=group(root,x,.04,z);
  drum(pipe,iron,0,.11,0,.64,.22);
  drum(pipe,ice,0,.65,0,.39,.93);
  drum(pipe,glass,0,.65,0,.48,.93);
  for(const height of [.26,1.03])ring(pipe,brass,0,height,0,.46,.08);
  for(const sign of [-1,1])drum(pipe,copper,0,.65,sign*.46,.072,.79);
  drum(pipe,iron,0,1.15,0,.54,.18);
  drum(pipe,enamel,0,1.26,0,.429,.08);
  for(let index=0;index<3;index++)block(pipe,foam,0,1.31,0,.62,.02,.056).rotation.y=index*Math.PI/3;
  mergeStatic(pipe);
  const film=glowMaterial('#24dfd2',{transparent:true,opacity:.52,depthWrite:false});
  mesh(pool,new THREE.CircleGeometry(coolantRadius,48).rotateX(-Math.PI/2),film,0,0,0);
  ring(pool,ice,0,0,0,coolantRadius,.044,48);
  pipe.visible=pool.visible=false;
  return {pipe,pool,x,z};
}

export function workshopModel({cover,pads}){
  const root=new THREE.Group(),fixed=group(root);
  root.name='arena-2';
  const drawDeck=platforms(root,fixed,pads);
  const drawFactory=factory(root);
  cover.forEach((site,index)=>coverTank(fixed,site,index));
  const pipes=pipeSites.map(site=>coolant(root,site));
  mergeStatic(fixed);
  let phase=0,last=0;
  function draw(time,active=[],pressure=0,stage=1,rage=false){
    const power=stage+(rage?2:0);
    if(!time)phase=0;
    phase+=Math.max(0,time-last)*(.19+.07*power);
    last=time;
    drawDeck(time,active,Math.max(0,pressure),power,phase);
    drawFactory(time,power,phase);
  }
  return {root,draw,pipes,supply:twinSupply(root)};
}
