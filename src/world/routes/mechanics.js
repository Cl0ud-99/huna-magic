import { BoxGeometry, Mesh, MeshBasicMaterial, RingGeometry } from 'three';
import { ULT } from '../../config.js';
import { ctx, hit } from '../../spells/core.js';
import { lanes, mushrooms, pens, terrain } from './terrain.js';
import { buildRouteMap } from './models.js';
import { fireScript } from './surfaces.js';
import { disposeModel } from '../../entities/trainingModels.js';

const distance=(first,second)=>Math.hypot(first.x-second.x,first.z-second.z);
export const active=actor=>actor?.hp>0&&!actor.dead&&!actor.body.offIsland&&!actor.body.fallen&&(!actor.state||actor.state==='alive');
const nearGround=actor=>active(actor)&&actor.body.pos.y<1;
const highlight=(mesh,lit)=>mesh.material.emissive.set(lit?'#976322':'#000000');
const point=([x,z])=>({x,z});
const bumpers=mushrooms.map(point),quills=pens.map(point);

function marker(root,geometry,tint,x,z,opacity){
  const mark=new Mesh(geometry,new MeshBasicMaterial({color:tint,transparent:true,opacity,depthWrite:false}));
  mark.position.set(x,.095,z);root.add(mark);return mark;
}
function pinball(model,physics){
  const rebounds=new WeakMap(),contacts=new WeakMap();
  const bonus=new Map();
  let charge=0,boost=0,next=4,side=0,remaining,flipperWarnedAt=-Infinity;
  const rails=[],off=[];
  function start(stage,boss){
    charge=boost=side=0;next=4;flipperWarnedAt=-Infinity;
    remaining=stage===6&&boss?.skill==='charge'?new Set([0,3]):null;
    model.gate.visible=stage<4;
    const rail=(ax,az,bx,bz)=>rails.push(physics.addSegment({ax,az,bx,bz,height:2,thickness:.33,restitution:0}));
    rail(-25,-20,25,-20);
    for(const sign of [-1,1]){
      rail(25*sign,-20,11.25*sign,20);rail(11.25*sign,20,2.7*sign,20);
    }
    if(stage<4)rail(-2.7,20,2.7,20);
    model.caps.forEach((mesh,index)=>{
      mesh.material.color.set(stage===1&&index>1?'#887575':'#ffffff');
      model.obstacles.push(physics.addCircle({...bumpers[index],radius:1.85,height:3.1,bumper:index,restitution:0}));
    });
    function score(actor){
      if(!active(actor)||actor.team!=='enemy'||physics.time<(contacts.get(actor)??0))return;
      contacts.set(actor,physics.time+.5);
      if(boost<=0)charge++;
      if(actor.kind!=='boss')hit(actor.body,{spell:'bumper',dmg:1});
    }
    off.push(physics.on('wallHit',({body,src})=>{
      const actor=body.userData.actor;
      if(!nearGround(actor)||(!rails.includes(src)&&src.bumper===undefined))return;
      if(src.bumper>1&&stage===1)return;
      if(physics.time<(rebounds.get(body)??0))return;
      const enemy=actor.team==='enemy';
      rebounds.set(body,physics.time+(enemy ? .22 : 2));
      ctx.sfx(rails.includes(src)?'rail':remaining?.has(src.bumper)?'litShroom':'mushroom',body.pos);
      const east=src.bumper!==undefined?body.pos.x-src.x:-body.pos.x;
      const south=src.bumper!==undefined?body.pos.z-src.z:-body.pos.z;
      const factor=(enemy?17:8)/(Math.hypot(east,south)||1);
      body.vel.set(east*factor,2,south*factor);
      if(actor.skill==='charge'&&actor.enraged&&actor.mode==='charge'&&!actor.bounced){
        actor.bounced=true;body.drive.set(east*factor,0,south*factor);
      }else if(enemy)body.stun=Math.max(body.stun,.48);
      score(actor);
      if(actor.skill==='charge'&&remaining?.delete(src.bumper)&&!remaining.size){
        actor.expose(4);remaining=new Set([0,3]);
      }
    }),physics.on('collide',({a:first,b:second,impulse})=>{
      if(impulse<2||first.userData.actor?.team!=='enemy'||second.userData.actor?.team!=='enemy')return;
      score(first.userData.actor);score(second.userData.actor);
    }),ctx.events.on('hit',({body,by,impulse})=>{
      if(body.userData.actor?.team!=='enemy'||by?.userData?.actor?.team!=='player')return;
      if(boost>0&&impulse){body.vel.x+=impulse.x*.5*body.knock/body.mass;body.vel.z+=impulse.z*.5*body.knock/body.mass;}
      if(stage===1&&!impulse){
        const scale=7/(distance(body.pos,by.pos)||1);
        body.vel.x+=(body.pos.x-by.pos.x)*scale;body.vel.z+=(body.pos.z-by.pos.z)*scale;
        body.stun=Math.max(body.stun,.25);
      }
    }));
  }
  function clearBonus(){
    for(const [hero,token] of bonus)if(hero.shieldToken===token){hero.shield=0;hero.shieldT=0;}
    bonus.clear();
  }
  function step(time,dt,heroes,enemies,stage){
    model.busy=stage>=4&&time>=next-1;
    if(boost>0){
      boost=Math.max(0,boost-dt);
      for(const [hero,token] of bonus)if(hero.shieldToken===token)hero.shieldT=boost;
      if(!boost){clearBonus();ctx.sfx('luckEnd',heroes[0]?.body?.pos);}
    }
    if(charge>=6){
      boost=8;charge=0;
      ctx.sfx('luck',heroes[0]?.body?.pos);
      for(const hero of heroes.filter(active)){
        if(!hero.shield){
          hero.shieldToken=(hero.shieldToken??0)+1;hero.shield=1;hero.shieldT=hero.shieldDur=8;bonus.set(hero,hero.shieldToken);
        }
        ctx.say(hero.body,'幸运星！','#ffce59');
      }
    }
    model.lights.forEach((lamp,index)=>lamp.material.emissive.set(boost>0||index<charge?'#ffc125':'#000000'));
    model.caps.forEach((mesh,index)=>highlight(mesh,remaining?remaining.has(index):stage>1||index<2));
    model.paddles.forEach((mesh,index)=>{
      const ready=stage>=4&&side===index&&time>=next-1;
      mesh.rotation.y=(index?1:-1)*(ready ? .36-.94*(time-next+1)**4 : .36);highlight(mesh,ready);
    });
    if(stage>=4&&time>=next-1&&flipperWarnedAt!==next){
      flipperWarnedAt=next;
      ctx.sfx('flipperWarn',{x:side?7:-7,y:.2,z:14});
    }
    if(stage>=4&&time>=next){
      ctx.sfx('flipper',{x:side?7:-7,y:.2,z:14});
      for(const actor of [...heroes,...enemies]){
        const {pos,vel}=actor.body;
        if(!nearGround(actor)||Math.abs(pos.x-(side?7:-7))>4||Math.abs(pos.z-14)>2.9)continue;
        vel.set(side?-4:4,4,-18);actor.body.stun=.35;
      }
      side=1-side;next+=4;
    }
    return boost>0?`幸运星 · 击退 +50% ${Math.ceil(boost)} 秒`:`幸运星 ${charge}/6 · ${remaining?'撞亮菇 '+(2-remaining.size)+'/2':'引敌撞菇'}`;
  }
  return {start,step,stop(){
    for(const unsubscribe of off.splice(0))unsubscribe();
    for(const segment of rails.splice(0))physics.removeSegment(segment);
    clearBonus();
  }};
}

function valley(model){
  let winds,charge,next,cursor,notice,flagWarnedAt=-Infinity;
  function start(){
    winds=lanes.map(lane=>({...lane,sign:1,ready:0,entered:new Set()}));
    charge=cursor=notice=0;next=12;flagWarnedAt=-Infinity;
  }
  function step(time,dt,heroes,enemies,stage){
    const changing=stage===4?1:stage>=5?cursor%2*2:-1;
    model.busy=changing>=0&&time>=next-2;
    if(changing>=0&&time>=next-2&&flagWarnedAt!==next){
      flagWarnedAt=next;
      const w=winds[changing];
      ctx.sfx('flag',{x:w.x,y:.5,z:w.z});
    }
    if(changing>=0&&time>=next){
      const w=winds[changing];
      w.sign*=-1;w.entered.clear();next+=12;cursor++;
      ctx.sfx('reverse',{x:w.x,y:.5,z:w.z});
    }
    const actors=[...heroes,...enemies].filter(nearGround);
    for(const enemy of enemies){
      if(enemy.skill!=='suction'||enemy.vulnerable)continue;
      const exit=winds[enemy.enraged?2:1];
      enemy.windExit={x:exit.x+exit.sign*exit.dx*5.6,z:exit.z+exit.sign*exit.dz*5.6};
    }
    winds.forEach((lane,index)=>{
      const east=lane.dx*lane.sign,south=lane.dz*lane.sign;
      model.rotors[index].rotation.z+=dt*lane.sign*1.3;
      model.winds[index].rotation.y=Math.atan2(east,south);
      highlight(model.winds[index],changing===index&&time>=next-2&&Math.sin(time*13)>0);
      model.winds[index].material.color.set(time<lane.ready?'#88969b':'#ffffff');
      for(const actor of actors){
        const {pos,vel}=actor.body;
        const along=(pos.x-lane.x)*east+(pos.z-lane.z)*south;
        const across=(pos.x-lane.x)*south-(pos.z-lane.z)*east;
        if(Math.abs(across)>2||Math.abs(along)>7){lane.entered.delete(actor);continue;}
        if(Math.abs(along)<=5.5&&actor.kind!=='boss'){
          vel.x+=east*dt*32;vel.z+=south*dt*32;
        }
        if(actor.team==='enemy')continue;
        if(along<-3.5){
          if(!lane.entered.has(actor))ctx.sfx('lane',pos,{gap:350});
          lane.entered.add(actor);
        }
        if(along<5||!lane.entered.delete(actor))continue;
        const nearby=enemies.filter(enemy=>active(enemy)&&distance(pos,enemy.body.pos)<4.5);
        const target=nearby.find(enemy=>enemy.vulnerable)??nearby[0];
        if(target?.expose&&target.vulnerable)target.expose(target.elite?3:4);
        else if(target&&!target.expose){target.body.vel.set(east*11,3,south*11);target.body.stun=.42;}
        if(time<lane.ready)continue;
        lane.ready=time+4;charge++;
        ctx.sfx(charge===3?'three':'gold',pos);
        if(charge===3){
          charge=0;notice=time+1.8;
          for(const hero of heroes.filter(active)){
            if(hero.dashT!=null)hero.dashT=0;
            if(!hero.ultLock)hero.energy=Math.min(ULT.max,(hero.energy??0)+1);
          }
        }
      }
    });
    if(time<notice)return '顺风铃 · 冲刺刷新，能量 +1';
    return `顺风铃 ${charge}/3 · ${changing>=0&&time>=next-2?'风旗闪动，即将换向':'顺箭头穿过金铃'}`;
  }
  return {start,step,stop(){winds=[];}};
}

function library(model,physics){
  const pages=[-1,1].map(side=>marker(model.root,new BoxGeometry(18,.02,27),'#64cbff',side*11,-1,.52));
  const fireRows=[-8,-1,6];
  const line=marker(model.root,new BoxGeometry(17,.14,2.5),'#ff471d',-11,fireRows[0],.8);
  fireScript(line.material);
  const walls=[-1,1].map(side=>marker(model.root,new BoxGeometry(8,2.6,.66),'#c88251',side*11,0,1));
  const rings=quills.map(pen=>marker(model.root,new RingGeometry(2.86,3,32).rotateX(-Math.PI/2),'#fffb78',pen.x,pen.z,.92));
  const trail=marker(model.root,new BoxGeometry(.1,.12,1),'#ffcf39',0,0,.94);
  const slides=new WeakMap();
  let ready,off,wallOff,currentTime,targets,element,side,next,trailEnd,sequence,unlocked;
  let quillLit=[false,false,false,false],turnWarnedAt=-Infinity,inkCycle=-1;
  const barriers=[];
  function clearWalls(){
    for(const segment of barriers.splice(0))physics.removeSegment(segment);
    for(const wall of walls)wall.visible=false;
  }
  function flip(type,direction){
    clearWalls();element=type;side=direction;
    if(type!=='岩')return;
    walls.forEach((wall,index)=>{
      const east=side*(index?15:7),south=index?5:-5;
      wall.visible=true;wall.position.set(east,1.3,south);
      barriers.push(physics.addSegment({ax:east-4,az:south,bx:east+4,bz:south,height:2.6,thickness:.33,paper:true}));
    });
  }
  function cast({caster,key,mode,backfire}){
    if(backfire||!active(caster)||caster.team!=='player'||!key||key==='water+water'||(mode==='nova'&&['water','rock'].includes(key)))return;
    let nearest=3,penIndex=-1;
    quills.forEach((pen,index)=>{
      const gap=distance(pen,caster.body.pos);
      if((unlocked||index===1)&&gap<=nearest&&currentTime>=ready[index]){nearest=gap;penIndex=index;}
    });
    if(penIndex<0)return;
    const pen=quills[penIndex];
    const score=enemy=>distance(enemy.body.pos,pen)-(enemy.windT>0?60:0);
    const target=targets.filter(active).sort((first,second)=>score(first)-score(second))[0];
    if(!target)return;
    unlocked=true;ready[penIndex]=currentTime+7;
    const pos=target.body.pos;
    trail.position.set((pen.x+pos.x)/2,1.15,(pen.z+pos.z)/2);
    trail.rotation.y=Math.atan2(pos.x-pen.x,pos.z-pen.z);trail.scale.z=distance(pen,pos);trailEnd=currentTime+.22;
    hit(target.body,{by:caster.body,spell:'quill',dmg:Math.max(1,Math.round((key.includes('+')?3:2)*.6))});
    ctx.sfx('copy',{x:pen.x,y:1,z:pen.z});
    if(target.kind==='thrower')target.interrupt();
  }
  function start(stage){
    currentTime=trailEnd=0;ready=[0,0,0,0];targets=[];next=14;unlocked=stage>1;
    quillLit=[false,false,false,false];turnWarnedAt=-Infinity;inkCycle=-1;
    sequence=stage===4?['火','冰']:stage===5?['岩','岩']:stage===6?['岩','火','岩','冰']:[];
    flip(sequence[0],-1);off=ctx.events.on('cast',cast);
    wallOff=physics.on('wallHit',({body,src})=>{if(src?.paper)ctx.sfx('paperWall',body.pos,{gap:250});});
  }
  function step(time,dt,heroes,enemies,stage){
    currentTime=time;targets=enemies;trail.visible=time<trailEnd;
    if(element&&time>=next){
      flip(sequence[Math.round(next/14)%sequence.length],-side);next+=14;
      ctx.sfx('turn',{x:side*11,y:.3,z:0});
      if(element==='冰')ctx.sfx('ink',{x:side*11,y:.2,z:0});
    }
    const warning=element&&time>=next-2;
    model.busy=!!warning;
    if(warning&&turnWarnedAt!==next){turnWarnedAt=next;ctx.sfx('turnWarn',{x:-side*11,y:.3,z:0});}
    const upcoming=sequence[Math.round(next/14)%sequence.length];
    pages.forEach((page,index)=>{
      const preview=warning&&side!==(index?1:-1);
      page.visible=preview||element==='冰'&&side===(index?1:-1);
      page.material.color.set(preview?{火:'#ff7734',冰:'#5dcddd',岩:'#b28567'}[upcoming]:'#64cbff');
      page.material.opacity=preview ? .28+.18*Math.sin(time*9) : .48;
    });
    quills.forEach((pen,index)=>{
      const lit=(unlocked||index===1)&&time>=ready[index];
      if(lit&&!quillLit[index]&&time>0)ctx.sfx('quill',{x:pen.x,y:.5,z:pen.z},{gap:300});
      quillLit[index]=lit;
      rings[index].visible=lit;highlight(model.quills[index],lit);model.quills[index].position.y=lit ? .13*Math.sin(time*3) : 0;
    });
    line.visible=element==='火';line.position.x=side*11;
    line.position.z=fireRows[Math.floor(time/2)%fireRows.length];
    line.material.opacity=time%2<1 ? .38 : .92;
    if(element==='火'&&time%2>=1&&time%2-dt<1){
      const cyc=Math.floor(time/2);
      if(cyc!==inkCycle){inkCycle=cyc;ctx.sfx('ink',{x:side*11,y:.2,z:line.position.z});}
    }
    for(const actor of [...heroes,...enemies].filter(nearGround)){
      const {pos,vel}=actor.body;
      const east=pos.x*side;
      if(element==='火'&&time%2>=1&&time%2-dt<1&&Math.abs(east-11)<=8.5&&Math.abs(pos.z-line.position.z)<=1.25){
        hit(actor.body,{dmg:1,spell:'fireLetters'});
      }
      if(element!=='冰'||east<2||east>20||Math.abs(pos.z+1)>13.5){slides.delete(actor);continue;}
      if(!slides.has(actor))slides.set(actor,{x:pos.x,z:pos.z});
      if(distance(pos,slides.get(actor))<2&&east>3&&east<19&&Math.abs(pos.z+1)<12.5){
        const factor=Math.min(1+dt*6,8/(Math.hypot(vel.x,vel.z)||1));vel.x*=factor;vel.z*=factor;
      }
    }
    if(warning)return `翻页 · ${side===1?'左':'右'}页${upcoming} ${Math.ceil(next-time)} 秒`;
    return `复写笔 ${rings.filter(ring=>ring.visible).length}/4 · ${element?`${side===1?'左':'右'}页${element} · 书脊安全`:'亮圈内施法'}`;
  }
  function stop(){
    off?.();wallOff?.();clearWalls();targets=[];
    for(const mesh of [...pages,line,...rings,trail])mesh.visible=false;
  }
  return {start,step,stop};
}

export function routeArena(floor,physics){
  const model=buildRouteMap(floor),field=terrain(floor);
  model.obstacles=[];
  const rules={4:pinball,5:valley,6:library}[floor](model,physics);
  let stage;
  return {
    root:model.root,field,
    get busy(){return model.busy;},
    start(index,boss){stage=index;rules.start(stage,boss);return rules.step(0,0,[],[],stage);},
    step(time,dt,heroes,enemies){return rules.step(time,dt,heroes,enemies,stage);},
    walk(body,dir,goal){field.walk(body,dir,goal,model.obstacles);},
    stop(){rules.stop();for(const circle of model.obstacles.splice(0))physics.removeCircle(circle);},
    dispose(scene){disposeModel(scene,model.root);},
  };
}
