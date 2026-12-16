import { Vector3 } from 'three';
import { ULT } from '../config.js';
import { ctx, hit } from '../spells/core.js';
import { observatory } from './observatory.js';
import { workshopModel } from './floor2/workshopModel.js';
import { LANE, workshopGround, landing, steerWorkshop, clipToWorkshop, coolantRadius } from './workshop.js';
import { heroStarts } from './floor2/spawns.js';
import { discGround, discLanding, steerStar, starHazards, clipStar } from './starDisc.js';
import { label } from '../keybinds.js';
import { routeArena } from './routes/mechanics.js';
import { EXTRA_MAPS } from '../campaign/extraMaps.js';

const points = (radius, coords) => coords.map(([x,z]) => ({x,z,radius}));
const routeColors = {
  4:['#ffdfbb','#fff5d9','#fbad90','#924767','#f59a78','#644264'],
  5:['#fff4c2','#c2fffe','#c6f4ff','#3a9dcc','#9cdeef','#6ea0cb'],
  6:['#ffe1ad','#efdfff','#ae86b8','#282050','#60477d','#93648c'],
};
export const ARENAS = {
  ...Object.fromEntries(EXTRA_MAPS.map(({id,name})=>[id,{name,cover:[],pads:[],colors:routeColors[id]}])),
  2: {
    name:'双桥工坊', cover:points(1.12, [[-11,-4],[11,4],[15,-6],[-15,6]]),
    pads:points(2.65, [[0,-LANE],[0,LANE]]),
    colors:['#ffdfb8','#cbf6ff','#faca9c','#f9b279','#98738a','#374b68'],
  },
  3: {
    name:'星轨观测台', cover:points(.98, [[-8.5,-5],[8.5,-5],[-5,8.5],[8.5,5]]),
    pads:points(3, [[22,0],[0,22],[-22,0],[0,-22]]),
    colors:['#d5deff','#e9d9ff','#635287','#111639','#252051','#50356c'],
  },
};
const live = a => a.hp>0 && !a.dead && !a.pendingDeath && (!a.state || a.state==='alive');
const within = (a,p,r=p.radius) => Math.hypot(a.body.pos.x-p.x,a.body.pos.z-p.z)<=r;
const canHold = ({grounded,stun,statuses:s}) => grounded && stun<=0 && !s.shock && !s.sheep && !s.squashed;

export function createArena({scene,physics,particles,sky,fountain,base,setIsland}) {
  const islandGround=physics.groundAt;
  let sweeping=false;
  function hitLedge(b) {
    // 低于台阶高度后撞回直壁，只回退水平位置，继续下落。
    b.pos.x=b.prevPos.x; b.pos.z=b.prevPos.z;
    b.vel.x=b.vel.z=0; b.supported=false;
  }
  const u=sky.dome.material.uniforms;
  const colors=[sky.sun.color,sky.hemi.color,scene.fog.color,u.uTop.value,u.uMid.value,u.uLow.value];
  const original=colors.map(c=>c.clone()), cache=new Map();
  let floor=1, model, pads=[], circles=[], status=null, time=0, stage=1;
  let next, cursor, valves, holder, held, starts, hazards, runner, noticeUntil;
  let announcedCursor=-1, holdStep=-1;
  function stop(cleared=false) {
    sweeping=false;status=null;holder=null;runner=null;noticeUntil=0;held=0;announcedCursor=-1;holdStep=-1;valves=[];hazards=null;clearCoolant();model?.draw?.(time);
    model?.stop?.();
    model?.supply?.stop();
    if(floor===3){sky.sun.color.set(ARENAS[3].colors[0]);u.uMid.value.set(ARENAS[3].colors[4]);}
    if(floor===3 && cleared && stage===6)model.celebrate();
  }
  function select(index) {
    if(floor===index) return;
    if(model?.field) model.dispose(scene);
    else if(model) scene.remove(model.root);
    circles.forEach(c=>physics.removeCircle(c));circles=[];
    floor=index;
    if(sky.clouds)sky.clouds.visible=index!==3;
    physics.clearZones();
    setIsland?.(index===1);
    for(const body of physics.bodies){
      body.inWater=false;body.onIce=false;body.wetShockUntil=0;body.padCooldown=0;
      body.slow=body.surfaceFriction=1;
    }
    const route=index>=4?routeArena(index,physics):null;
    physics.setGround(route?.field.ground??(index===2?workshopGround:index===3?discGround:islandGround));
    physics.ledgeCollision=index===1?null:hitLedge;
    physics.clipGround=route?.field.clip??(index===2?clipToWorkshop:index===3?clipStar:null);
    const spec=ARENAS[index];
    base.visible=fountain.statue.visible=!spec;
    colors.forEach((c,i)=>c.set(spec?.colors[i]??original[i]));
    pads=spec?.pads??[];
    if(route) physics.landing=route.field.landing;
    else if(index===2) physics.landing=landing;
    else if(index===3) physics.landing=discLanding;
    else delete physics.landing;
    if(spec && !route && !cache.has(index)) cache.set(index,index===2?workshopModel(spec):observatory(spec));
    model=route??cache.get(index);
    if(!model) return;
    scene.add(model.root);
    circles=spec.cover.map(c=>physics.addCircle({...c,y0:-1,height:index===2?2.22:3.65,restitution:.25}));
  }
  function start({floor:index=1,stage:n=1,mapBoss}) {
    stop();select(index);stage=n;time=0;cursor=0;
    starts=floor===2?heroStarts():null;
    if(!model) return;
    if(model.field){status=model.start(stage,mapBoss);return;}
    model.draw(time,[],0,stage);
    next=floor===2?4.6:2;
    status=floor===2?'双桥蒸汽 · 引敌入圈':'星印 · 亮起后站稳 1 秒';
    if(floor===2){prepareCoolant();model.supply.start();}
    if(floor===3)hazards=starHazards(stage,particles);
  }
  function steam(heroes,enemies,rage) {
    // 预警开始时固定整组，首领转阶段不会临时多喷一口。
    if(time>=next-1.6 && !valves.length) {
      valves=[cursor];
      ctx.sfx('valveWarn',new Vector3(pads[cursor].x,.2,pads[cursor].z));
      // 另一座桥始终不喷汽，狂怒只缩短间隔。
    }
    if(time>=next) {
      for(const i of valves) {
        const p=pads[i], pos=new Vector3(p.x,.15,p.z);
        ctx.sfx('valve',pos);
        particles.emit('smoke',pos,{count:22,size:.56,speed:3.8,color:'#fff6da'});
        particles.emit('ring',pos,{color:'#ff903a'});
        for(const a of [...heroes,...enemies]) {
          if(!live(a)||a.body.pos.y>.85||!within(a,p)) continue;
          hit(a.body,{spell:'steam',dmg:enemies.includes(a)?2:1,impulse:new Vector3(0,7,0),stun:.22});
        }
      }
      cursor=stage===2?0:(cursor+1)%pads.length;valves=[];
      next+=rage?3.2:stage>=5?3.8:stage===1?6:4.6;
    }
    status=valves.length?`蒸汽 · 离开红圈 ${(next-time).toFixed(1)} 秒`:'双桥蒸汽 · 引敌入圈';
    model.draw(time,valves,1-(next-time)/1.6,stage,rage);
  }
  function stars(dt,heroes,enemies,rage,overload) {
    if(time<next){if(time>=noticeUntil)status='星印 · 顺青色箭头占点';return;}
    const p=pads[cursor];
    if(time-next>=6) {
      cursor=(cursor+1)%4;next=time;holder=null;runner=null;held=0;announcedCursor=-1;holdStep=-1;
      status='星印换位 · 站稳 1 秒';return;
    }
    if(announcedCursor!==cursor){
      announcedCursor=cursor;holdStep=-1;
      ctx.sfx('sigil',new Vector3(p.x,.2,p.z));
    }
    const eligible=a=>live(a)&&within(a,p)&&canHold(a.body);
    const prevHolder=holder;
    if(!holder||!eligible(holder)) {
      holder=heroes.find(eligible);
      if(prevHolder&&!holder&&held>0.05)ctx.sfx('holdFail',new Vector3(p.x,.2,p.z));
      held=0;holdStep=-1;
    }
    if(!holder && (!runner||!live(runner))){
      const distance=hero=>Math.hypot(hero.body.pos.x-p.x,hero.body.pos.z-p.z);
      runner=heroes.filter(hero=>hero.body.type==='apprentice' && live(hero) && distance(hero)<20)
        .sort((first,second)=>distance(first)-distance(second))[0];
    }
    if(holder){
      held+=Math.min(dt,time-next);
      const stepIdx=Math.min(2,Math.floor(held*3));
      if(stepIdx>holdStep&&held<1-1e-8){holdStep=stepIdx;ctx.sfx('hold',new Vector3(p.x,.2,p.z),{gap:240});}
    }
    if(held>=1-1e-8) {
      const pos=new Vector3(p.x,.2,p.z);
      particles.emit('ring',pos,{color:'#73ffff'});particles.emit('spark',pos,{count:32,color:'#fff786'});
      for(const h of heroes) if(live(h)&&!h.ultLock) h.energy=Math.min(ULT.max,h.energy+2);
      for(const e of enemies) if(live(e)&&within(e,p,6)) hit(e.body,{spell:'starSeal',dmg:3});
      if(hazards.suppress(time))ctx.sfx('interruptRay',pos);
      else ctx.sfx('hold',pos,{gap:0});
      model.pulse(time,p);
      status='星印激活 · 全队回能 +2';noticeUntil=time+1.5;holder=null;runner=null;held=0;announcedCursor=-1;holdStep=-1;
      cursor=(cursor+1)%4;next=time+(overload?2:rage?3:4.5);return;
    }
    status=holder?`星印蓄能 ${Math.floor(held*100)}%`:`星印 · 站稳 1 秒（余 ${Math.ceil(6+next-time)} 秒）`;
  }
  // 只读已显示的预警，不提前泄露下一个阀门或星印的位置。
  function steer(ally,urgent,goal) {
    if(model?.field)return model.walk(ally.body,ally.moveDir,goal);
    if(floor===2) {
      if(!urgent && valves.some(i=>within(ally,pads[i],pads[i].radius+.35))) {
        ally.moveDir.set(Math.sign(ally.body.pos.x)||1,0,0);return;
      }
      walk(ally.body,ally.moveDir,goal);return;
    }
    if(floor!==3) return;
    if(hazards?.avoid(ally))return;
    const {pos}=ally.body, dir=ally.moveDir;
    if(!urgent && holder===ally) {
      dir.set(0,0,0);return;
    }
    if(!urgent && !holder && runner===ally){
      goal=pads[cursor];
      dir.set(goal.x-pos.x,0,goal.z-pos.z).normalize();
    }
    steerStar(ally.body,dir,goal,circles);
  }
  const subscriptions=[];
  function dry(p) {
    p.pool.visible=false;
    if(p.water)physics.waters=physics.waters.filter(w=>w!==p.water);
    p.water=null;
  }
  function clearCoolant() {
    for(const off of subscriptions.splice(0))off();
    for(const p of model?.pipes??[]) {
      physics.removeCircle(p.collider);p.collider=null;p.pipe.visible=false;dry(p);
    }
  }
  function prepareCoolant() {
    if(stage<4)return;
    for(const p of model.pipes) {
      p.collider=physics.addCircle({x:p.x,z:p.z,radius:.63,y0:-.1,height:1.34,restitution:.2,coolant:true});
      p.pipe.visible=true;
    }
    const impact=({pos,radius=0,wall})=>{
      for(const p of model.pipes) {
        if(!p.pipe.visible)continue;
        if(wall ? p.collider!==wall : Math.hypot(pos.x-p.x,pos.z-p.z)>radius+.68)continue;
        physics.removeCircle(p.collider);p.pipe.visible=false;
        ctx.sfx('coolant',new Vector3(p.x,.3,p.z));
        p.water={x:p.x,z:p.z,radius:coolantRadius,surfaceY:.04,life:6};
        physics.addWater(p.water);p.pool.visible=true;
        particles.emit('splash',new Vector3(p.x,.3,p.z),{strength:6});
      }
    };
    for(const type of ['anvilImpact','explode','projectileWall','boltWall'])subscriptions.push(ctx.events.on(type,impact));
  }
  function tickCoolant(dt) {
    for(const p of model.pipes)if(p.water && (p.water.life-=dt)<=0)dry(p);
  }
  function spawn(hero) {
    if(model?.field)return model.field.heroes[(hero.seat??1)-1];
    return floor===2 ? starts[hero.role?.id]??starts.master : hero.spawn;
  }
  function walk(body,dir,goal) {
    if(model?.field)return model.walk(body,dir,goal);
    if(floor===2)steerWorkshop(body,dir,goal,physics.circles);
    if(floor===3)steerStar(body,dir,goal,circles);
  }
  function step(dt,heroes,enemies,rage=false,overload=false) {
    if(!status) return;
    time+=dt;
    if(model?.field){status=model.step(time,dt,heroes,enemies);return;}
    if(floor===2){
      tickCoolant(dt);steam(heroes,enemies,rage);
      const supply=model.supply.step(time,dt,heroes);
      if(!valves.length)status=supply;
    }
    else {
      stars(dt,heroes,enemies,rage,overload);
      const eligible=actor=>live(actor)&&!actor.body.offIsland&&!actor.body.fallen&&discGround(actor.body.pos.x,actor.body.pos.z)===0;
      const effects=hazards.step(time,heroes.filter(eligible),enemies.filter(eligible),rage,overload);
      sweeping=!!effects.beam;
      sky.sun.color.set(ARENAS[3].colors[0]).multiplyScalar(rage?.73:1);
      u.uMid.value.set(rage?'#352150':ARENAS[3].colors[4]);
      model.draw(time,time>=next?[cursor]:[],held,stage,effects);
      const warnings=[];
      if(effects.beam)warnings.push(effects.beam.active?`星轨 · ${label('jump')}跳跃`:`星轨 ${(effects.beam.start-time).toFixed(1)} 秒`);
      if(effects.meteor)warnings.push(`离开紫圈 ${(effects.meteor.impact-time).toFixed(1)} 秒`);
      if(overload)warnings.unshift('过载');
      if(warnings.length)status=warnings.join(' · ');
    }
  }
  return {start,stop,step,steer,walk,spawn,reset(){stop();select(1);},
    get busy(){return !!(valves.length||sweeping||model?.busy);},
    get positions(){return model?.field?.positions;},get floor(){return floor;},get status(){return status;},get pads(){return pads;}};
}
