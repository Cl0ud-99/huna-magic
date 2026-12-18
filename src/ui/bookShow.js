import { BoxGeometry, CircleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, OctahedronGeometry, RingGeometry, SphereGeometry, Vector3 } from 'three';
import { techniqueZones } from '../campaign/bossTechniques.js';
import { techniqueWarning } from '../entities/bossTechniques.js';
import { createRouteBossWarnFx, disposeFxTree } from '../entities/bossSkillModels.js';
import { castUltVisual, spawnUltModel } from '../studio/ultModels.js';
import { helicopter } from '../studio/skills.js';
import { goldenDrop } from '../studio/entities/toppers.js';

const clamp = value=>Math.max(0,Math.min(1,value));
const point = (east,south)=>new Vector3(east,0,south);
const solid = color=>new MeshStandardMaterial({color,roughness:.48});
const ink = (color,opacity=1)=>new MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false});

function piece(parent,geometry,material,pos) {
  const mesh=new Mesh(geometry,material);
  mesh.position.copy(pos);
  parent.add(mesh);
  return mesh;
}

function circle(parent,pos,radius,color,opacity=1,inner=0) {
  const ring=inner ? new RingGeometry(inner,radius,48) : new CircleGeometry(radius,48);
  const mesh=piece(parent,ring.rotateX(-Math.PI/2),ink(color,opacity),pos);
  mesh.position.y+=.05;
  return mesh;
}

function marker(parent,pos,friendly=false) {
  const stand=new Group();
  stand.position.copy(pos);
  const rim=solid('#4b3454'),badge=solid(friendly?'#78e7bb':'#ffda65');
  piece(stand,new CylinderGeometry(.56,.67,.3,20),rim,new Vector3(0,.2,0));
  piece(stand,new SphereGeometry(.52,16,10),badge,new Vector3(0,.74,0));
  for(const side of [-1,1])piece(stand,new SphereGeometry(.066,8,6),rim,new Vector3(side*.17,.85,.48));
  parent.add(stand);
  return stand;
}

function studentEffect(board,role,origin,target) {
  const look=role.look, direction=point(0,1);
  const dummies=[target,point(2.6,1.9),point(-2.6,2.6)].map(pos=>({pos}));
  for(const dummy of dummies)marker(board,dummy.pos,look==='zhuzhuxia');
  const effects=[];
  const spawn=(object,duration,advance)=>spawnUltModel(object,duration,advance,board,effect=>{
    effects.push(effect);
    return effect;
  });
  const [beats,gap]=({anon_school:[5,.16],gugugaga:[4,.27],berry:[3,.3],xuewang_ball:[3,.36]})[look] ?? [1,0];
  let next=0;
  function cast(beatIndex) {
    if (look==='nailong' || look==='laoda') {
      const toy=look==='laoda'?helicopter():goldenDrop(3);
      const rotor=toy.getObjectByName('rotor');
      const radius=look==='laoda'?4:4.2;
      circle(board,target,radius,role.color,.72,radius-.18);
      spawn(toy,1.85,(_,elapsed)=>{
        const fall=clamp((elapsed-.55)/.72);
        toy.position.copy(target);
        toy.position.y=9*(1-fall*fall)+(rotor?1.2:.12);
        toy.rotation.y=elapsed*3;
        if (rotor) rotor.rotation.y=elapsed*30;
        toy.scale.setScalar((rotor?1.25:.85)*(1-clamp((elapsed-1.27)/.58)**2));
      });
      return;
    }
    const offset=point(Math.cos(beatIndex*2.1)*1.6,Math.sin(beatIndex*2.1)*1.6);
    castUltVisual(look,{origin,target,direction,color:role.color,beatIndex,point:target.clone().add(offset),
      marked:dummies,allies:[{pos:origin},...dummies],radius:5+beatIndex,spawn});
  }
  return {
    update(time,delta) {
      while(next<beats && time>=next*gap)cast(next++);
      for (const effect of effects) if (!effect.done) effect.update(delta);
      return next===beats && effects.every(effect=>effect.done);
    },
    dispose(){for (const effect of effects) effect.dispose();},
  };
}

function bossEffect(board,entry,move,origin,target) {
  const skill=move.skill;
  const preview={mapBoss:entry,env:{scene:board,physics:{groundAt:()=>0}}};
  const zones=techniqueZones(skill,origin,target);
  for (const zone of zones) zone.fx=techniqueWarning(preview,skill,zone);
  const dummy=marker(board,target);
  const safe=target.clone();
  if (skill.pattern==='ring') safe.set(zones[0].x,0,zones[0].z);
  else if (skill.pattern==='fan') safe.x+=Math.tan(.22)*(target.z-origin.z);
  else if (skill.pattern==='rails') safe.x+=1.85;
  else if (skill.sideways) safe.z+=3;
  else safe.x+=3.4;
  circle(board,safe,.95,'#0f8867',.95);
  circle(board,safe,.84,'#80ffce',1,.67).position.y+=.02;
  return {
    update(time) {
      dummy.position.lerpVectors(target,safe,clamp((time/move.wind-.22)/.55));
      for (const zone of zones) {
        const wait=move.wind+zone.delay;
        const after=clamp((time-wait)/.38);
        zone.fx.group.visible=after<1;
        zone.fx.update(clamp(time/wait),after);
      }
      return time>=move.wind+zones.at(-1).delay+.64;
    },
  };
}

function fieldEffect(board,entry,move,origin,target,pose) {
  const {shape,wind,radius=2.3,flight=0,repeat=1,gap=.22}=move;
  const support=['heal','buff','shield','summon'].includes(shape);
  const shot=['dash','shot','split','double','bounce','hook','beam'].includes(shape);
  const self=['cone','pull','burst','buff'].includes(shape);
  const center=self?origin:target;
  const color=support?'#4ecda0':shape==='ice'?'#55bbfb':shape==='snare'?'#ab6ef8':'#ff684d';
  const dummy=marker(board,self?origin.clone().add(point(0,radius*.66)):target,support);
  const line=shot?move.reach??10:0;
  const strikeAt=wind+flight;
  const areas=[];
  const routeFx=entry.skill && createRouteBossWarnFx({
    skill:entry.skill,body:{pos:pose.pos,drive:point(0,1)},aimPoint:target,
    radius,away:true,env:{physics:{}},copy:move.cue==='imprint'?'lightning':null,
  });
  if (routeFx) board.add(routeFx.group);
  if (entry.skill==='charge') {
    let charging=false;
    areas.push((time,delta)=>{
      if (time<wind) return routeFx.updateWarn(delta,time/wind);
      if (!charging) {charging=true;routeFx.startCharge();}
      pose.pos.z=origin.z+Math.min(target.z-origin.z+3,(time-wind)*19);
      routeFx.updateCharge(delta);
    });
  } else if (shot) {
    for (const angle of shape==='split'?[-.2,.2]:[0]) {
      const lane=new Group();
      lane.position.copy(origin);
      lane.rotation.y=angle;
      board.add(lane);
      const width=shape==='dash'?2:shape==='beam'?1:.78;
      const strip=piece(lane,new BoxGeometry(width,.03,line),ink(color,.38),new Vector3(0,.04,line/2));
      const bolts=Array.from({length:shape==='double'?2:1},()=>piece(lane,new OctahedronGeometry(.47),solid('#ffe478'),new Vector3(0,.5,0)));
      areas.push(time=>{
        strip.material.opacity=time<wind?.33+.14*Math.sin(time*18):.66;
        for (const [index,bolt] of bolts.entries()) {
          const phase=clamp((time-wind)/(index?.96:.63));
          bolt.visible=time>=wind && phase<1;
          bolt.position.z=line*phase;
          if (shape==='hook') bolt.position.z=line*Math.sin(phase*Math.PI);
          if (shape==='bounce') bolt.position.x=2*Math.sin(phase*Math.PI*2);
          bolt.rotation.z=time*9;
          if (shape==='dash') pose.pos.z=origin.z+phase*line;
        }
      });
    }
  } else {
    for(let index=0;index<repeat;index++) {
      const place=shape==='meteor' ? point(4*Math.sin(index*2.4),3*Math.cos(index*2.4)) : center;
      const mark=shape==='cone'
        ? piece(board,new CircleGeometry(radius,32,Math.PI*1.25,Math.PI/2).rotateX(-Math.PI/2),ink(color,.4),place)
        : circle(board,place,radius,color,.35);
      const edge=circle(board,place,radius,color,.92,radius-.14);
      if (shape==='cone') edge.visible=false;
      const orb=piece(board,new OctahedronGeometry(.68),solid(support?'#94ffbb':'#ffb144'),place);
      const at=strikeAt+index*gap;
      areas.push(time=>{
        const progress=clamp((time-index*gap)/Math.max(.01,strikeAt));
        const after=clamp((time-at)/.63);
        mark.visible=time>=index*gap && after<1;
        edge.visible=mark.visible && shape!=='cone';
        mark.material.opacity=(time<at?.28+.17*progress:.9)*(1-after);
        edge.scale.setScalar(shape==='pull'?1-.85*((time*1.65)%1):1);
        orb.visible=mark.visible && time<at;
        orb.rotation.y=time*6;
        orb.position.y=.7+3.6*(1-progress**3);
        if (shape==='lob' || shape==='jump') {
          const arc=clamp((time-wind)/Math.max(.01,flight));
          const mover=shape==='jump'?pose.pos:orb.position;
          mover.lerpVectors(origin,target,arc);
          mover.y=.5+arc*(1-arc)*15;
          if (shape==='jump') orb.visible=false;
        }
      });
    }
  }
  return {
    update(time,delta) {
      if (routeFx && entry.skill!=='charge') {
        routeFx.group.visible=time<wind;
        if (time<wind) routeFx.updateWarn(delta,time/wind);
      }
      for(const update of areas) update(time,delta);
      const after=clamp((time-strikeAt)/.62);
      dummy.position.y=Math.sin(after*Math.PI)*(support?.36:1.2);
      if (shape==='hook') dummy.position.z=target.z-4*clamp((after-.5)*2);
      if (shape==='pull') dummy.position.z=origin.z+radius*(.7-.47*clamp(time/wind)+after*.72);
      return time>strikeAt+(repeat-1)*gap+(shot?1.03:.76);
    },
  };
}

export function createBookShow(scene,entry,move) {
  const board=new Group();
  const student=!!entry.ult;
  const centered=student?['lubi','gugugaga','spring'].includes(entry.look):
    ['pull','buff','burst','cone'].includes(move.shape);
  const origin=point(0,centered?0:move.skill?-7:-4.5);
  const target=point(0,move.skill?1.5:2.2);
  const size=move.skill?11.8:(move.radius>6 || student)?9.2:7.5;
  board.rotation.x=.65;
  board.scale.setScalar(1.24/size);
  board.position.y=-.1;
  scene.add(board);
  circle(board,point(0,0),size,'#fff8da',.84).position.y=-.08;
  circle(board,point(0,0),size,'#57385c',.8,size-.18).position.y=-.02;
  const pose={pos:origin.clone(),progress:0};
  let effect;
  try {
    effect=student?studentEffect(board,entry,origin,target):move.skill?
      bossEffect(board,entry,move,origin,target):fieldEffect(board,entry,move,origin,target,pose);
  } catch (error) {
    disposeFxTree(board);
    throw error;
  }
  let elapsed=0;
  return {
    step(frame,delta,scale) {
      elapsed+=delta;
      const done=effect.update(elapsed,delta);
      pose.progress=clamp(elapsed/(move.wind||.65));
      const offset=pose.pos.clone();
      offset.y+=1.64;
      frame.position.copy(board.localToWorld(offset));
      const cast=Math.sin(Math.PI*pose.progress);
      frame.rotation.set(-.17*cast,-.14+.24*cast,0);
      frame.scale.setScalar(scale*board.scale.x*1.9);
      return done;
    },
    get progress(){return pose.progress;},
    dispose(){effect.dispose?.();disposeFxTree(board);},
  };
}
