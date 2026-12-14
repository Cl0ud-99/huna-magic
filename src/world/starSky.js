import * as THREE from 'three';
import { clay, glowMaterial, mergeStatic, mulberry32 } from '../util.js';
import { TIP } from './starDisc.js';

const turn=2*Math.PI;
function add(parent,shape,paint,x,y,z){
  const part=shape?new THREE.Mesh(shape,paint):new THREE.Group();
  part.position.set(x,y,z);parent.add(part);return part;
}
function round(parent,paint,height,radius,depth,base=radius){
  return add(parent,new THREE.CylinderGeometry(radius,base,depth,24),paint,0,height,0);
}

export function heavens(root,fixed,dark,metal,light){
  const random=mulberry32(308),glow=glowMaterial('#92edff'),stars=glowMaterial('#ffe7aa');
  const blue=clay('#214282'),plum=clay('#733d94'),sky=add(root,null,null,0,0,0);
  const scopes=[],planets=[];
  for(let index=0;index<4;index++){
    const angle=index*turn/4,range=TIP+5.4;
    const tower=add(sky,null,null,Math.cos(angle)*range,-3,Math.sin(angle)*range);
    round(tower,blue,-4,2.6,9,1.8);
    round(tower,metal,-.2,2.85,.44);
    round(tower,dark,.36,2.52,.8);
    round(tower,metal,.82,2.56,.1);
    round(tower,plum,1.52,1.66,1.4,2.5);
    round(tower,metal,2.27,1.78,.2);
    for(let window=0;window<12;window++){
      const frame=add(tower,null,null,0,0,0);frame.rotation.y=window*turn/12;
      add(frame,new THREE.BoxGeometry(.53,1.86,.12),stars,0,-1.74,2.48);
      add(frame,new THREE.BoxGeometry(.15,3.4,.2),metal,.53,-1.94,2.39);
    }
    const pivot=add(root,null,null,tower.position.x,.23,tower.position.z);
    const lens=add(pivot,null,null,0,0,0);lens.rotation.z=1.04;
    round(lens,blue,0,.78,4.8,.42);
    for(const offset of [-2.4,-1.6,0,1.65,2.42])round(lens,metal,offset,.76+.08*offset,.22);
    round(lens,glow,2.54,.78,.05);
    round(lens,dark,-2.81,.28,.66);
    mergeStatic(pivot,{cast:false});scopes.push(pivot);
  }
  for(let tooth=0;tooth<4;tooth++){
    const angle=tooth*turn/4;
    const support=add(fixed,null,null,0,0,0);support.rotation.y=angle;
    for(const side of [-1,1]){
      add(support,new THREE.BoxGeometry(.84,2.36,.85),blue,side*4.96,-1.85,TIP);
      add(support,new THREE.OctahedronGeometry(.43),glow,side*4.96,-1.81,TIP+.52).scale.y=1.35;
    }
    for(const center of [-3,0,3]){
      const gear=add(support,null,null,center*.88,-2.17,TIP+.2);gear.scale.setScalar(.86);
      add(gear,new THREE.TorusGeometry(1.43,.16,6,32),metal,0,0,0);
      for(let spoke=0;spoke<16;spoke++){
        const arm=add(gear,null,null,0,0,0);arm.rotation.z=turn*spoke/16;
        add(arm,new THREE.BoxGeometry(.27,.46,.26),metal,0,1.54,0);
        if(spoke%4===0)add(arm,new THREE.BoxGeometry(.18,1.38,.18),metal,0,.69,0);
      }
    }
  }
  for(let index=0;index<8;index++){
    const orbit=add(root,null,null,0,0,0);
    const size=1.6+random()*2.4;
    const paint=[plum,stars,blue,light][index%4];
    const planet=add(orbit,new THREE.IcosahedronGeometry(size,2),paint,39+random()*9,-9-random()*7,0);
    if(index%2===0)add(planet,new THREE.TorusGeometry(size*1.55,.17,6,48),metal,0,0,0).rotation.x=1.05;
    for(let moon=0;moon<4;moon++)add(orbit,new THREE.IcosahedronGeometry(.2+random()*.65,0),blue,planet.position.x+random()*7,-9,4+random()*4);
    mergeStatic(orbit,{cast:false,receive:false});planets.push(orbit);
  }
  for(let index=0;index<850;index++){
    const angle=random()*turn,range=16+random()*52;
    add(sky,new THREE.OctahedronGeometry(.048+random()**4*.19),index%3?stars:glow,range*Math.cos(angle),-14-random()*21,range*Math.sin(angle));
  }
  mergeStatic(sky,{cast:false,receive:false});
  const streak=add(root,null,null,0,0,0);
  add(streak,new THREE.IcosahedronGeometry(.25,1),stars,0,0,0);
  add(streak,new THREE.ConeGeometry(.16,6,8),glow,3,0,0).rotation.z=-Math.PI/2;
  function draw(time,phase,rage){
    glow.color.set(rage?'#ff7bb3':'#92edff');
    scopes.forEach((part,index)=>{part.rotation.y=-turn*index/4+.47*Math.sin(phase*.25+index);});
    planets.forEach((part,index)=>{part.rotation.y=turn*(index+.5)/8+time*(.006+index*.001);});
    streak.position.set(54-time*14%108,-8,-37+time*14%108*.38);streak.rotation.y=.36;
  }
  return {glow,draw};
}
