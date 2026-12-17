import { Mesh, MeshBasicMaterial, RingGeometry, Vector3 } from 'three';
import { ENEMIES } from '../config.js';
import { BOSS_SCALE } from '../cast.js';
import { fitBattleModel } from './battleSize.js';
import { buildWizard, animateWizardRig } from '../studio/entities/wizardModel.js';
import { ctx, hit } from '../spells/core.js';
import { BossTechniques } from './bossTechniques.js';
import { Enemy } from './enemy.js';
import { rig, sides, gold, ivory, ink, star } from './enemyDetails.js';
import { ball, band, block, pipe } from './clayParts.js';
import { updateIntro, endIntro, hover } from './champion.js';
import { clearBossSkillFx, createRouteBossWarnFx, spawnRouteBossImpactFx } from './bossSkillModels.js';

const names = {
  4:{elite:'巨型弹簧怪',priest:'磁力小丑'},
  5:{elite:'风筝兽'},
  6:{elite:'抄写员'},
};
const distance = (first,second)=>Math.hypot(first.x-second.x,first.z-second.z);

function buildBoss(floor,boss) {
  const studio=buildWizard({look:boss.look,accessories:true,ground:false,scale:BOSS_SCALE});
  studio.pointer.visible=studio.crystalHalo.visible=false;
  const materials=new Set();
  studio.yaw.traverse(node=>{
    if(node.material?.emissive)materials.add(node.material);
  });
  const {root,yaw,squash}=studio;
  return {root,yaw,squash,studio,floor,mats:[...materials]};
}

export function buildModel(floor,kind) {
  const model=rig(floor);
  const parts=[];
  if(floor===4&&kind==='priest'){
    parts.push([ball(.83,.81,.83),ivory,0,1.1],[ball(.221), '#ef364a',0,.994,.827],
      [pipe(.162,[[-.41,2.19,0],[-.41,1.77,0],[0,1.59,0],[.41,1.77,0],[.41,2.19,0]]),'#ec3043']);
    for(const side of sides)parts.push([block(.328,.19,.346),'#83dcff',side*.41,2.208],
      [ball(.36),'#6245b1',side*.75,1.139],[ball(.38,.19,.39),gold,side*.286,.341]);
  }else if(floor===4){
    parts.push([ball(.83,.81,.83),'#ed534a',0,1.1],[ball(.21,.17,.16),gold,0,1.02,.83]);
    for(let index=0;index<4;index++)parts.push([band(.51,.075),gold,0,.1+index*.14]);
    for(const side of sides)parts.push([ball(.25),'#30adb4',side*.6,1.74]);
  }else if(floor===5){
    parts.push([block(1.25,1.25,.38).rotateZ(.785),'#4ec1b4',0,1.1],[star(.43),gold,0,1.46,.23]);
    for(const side of sides)parts.push([ball(.64,.22,.49).rotateZ(side*.42),gold,side*.92,1]);
  }else{
    parts.push([block(1.68,1.38,.6),'#783d81',0,1],[block(1.5,1.22,.63),ivory,0,1],
      [block(.18,1.49,.74),'#b53e62',0,1],[star(.34),gold,0,1.67,.38]);
    for(const side of sides)parts.push([ball(.27,.4,.19),ivory,side*1.03,.93,.18]);
  }
  for(const side of sides){
    const height=1.24,front=floor===4 ? .77 : floor===6 ? .33 : .21;
    parts.push([ball(.105,.15,.09),ink,side*.23,height,front],[ball(.037),ivory,side*.23,height+.07,front+.07]);
  }
  model.shell=model.part(model.yaw,'champion',parts);
  model.shell.scale.setScalar(kind==='elite'?1:.63);
  return model;
}

export class RouteEnemy extends Enemy {
  constructor(kind,env,east,south,floor,boss){
    const size=boss?1.12:kind==='elite' ? .8 : .48;
    const model=boss?buildBoss(floor,boss):buildModel(floor,kind);
    super(kind,env,east,south,model,{...ENEMIES[kind],radius:size,height:size*2.6});
    if(boss)this.labelAnchor=fitBattleModel(model.studio);
    this.mapBoss=boss??null;
    if (boss) this.techniques = new BossTechniques(this);
    this.skillFx=null;
    this.floor=floor;this.name=boss?.name??names[floor][kind];this.elite=kind==='elite';
    this.skill=boss?.skill??(kind==='priest'?'magnet':floor===4?'jump':floor===5?'suction':'copy');
    this.away=!!boss&&floor!==boss.home;
    if(this.skill==='copy'){
      this.stopCopy=ctx.events.on('cast',({caster,key,mode,backfire})=>{
        if(backfire||caster?.team!=='player'||!key||key==='water+water'||(mode==='nova'&&['water','rock'].includes(key)))return;
        this.imprint=key;
      });
    }
    this.body.knock=this.cfg.knock??1;
    this.body.tenacity=this.cfg.tenacity??0;
    this.mode='follow';this.aimPoint=new Vector3();this.turn=0;
    this.ring=new Mesh(new RingGeometry(.91,1,40).rotateX(-Math.PI/2),new MeshBasicMaterial({color:'#ff4339',transparent:true,opacity:.88,depthWrite:false}));
    this.env.physics.clipGround?.(this.ring.material);
    this.ring.visible=false;env.scene.add(this.ring);
  }
  get enraged(){return this.kind==='boss'&&this.hp<=this.maxHp/2;}
  get vulnerable(){return this.skill==='suction'&&this.mode==='warn';}
  expose(seconds){
    this.interrupt();this.body.stun=seconds;this.body.vel.set(0,0,0);
    if(this.techniques) this.techniques.recovery=0;
    this.exposedUntil=this.now()+seconds;this.wasExposed=true;
    if(this.skill==='suction')ctx.sfx('catFall',this.body.pos);
    else if(this.skill==='charge')ctx.sfx('riceWall',this.body.pos);
    else if(this.skill==='copy')ctx.sfx('missPage',this.body.pos);
    ctx.sfx('expose',this.body.pos,{gap:300});
    ctx.say(this.body,`破绽 ${seconds} 秒！`,'#ffdf4a');
  }
  modifyDamage(event,amount){return this.now()<this.exposedUntil&&amount>0?amount+1:amount;}
  interrupt(){
    if(this.mode==='warn')ctx.sfx('interrupt',this.body.pos,{gap:220});
    this.skillFx?.dispose?.();this.skillFx=null;
    this.techniques?.cancel();
    super.interrupt();this.ring.visible=false;this.mode='follow';this.attackT=.85;
    this.body.drive.set(0,0,0);
    if(this.m.shell)this.m.shell.position.y=0;
  }
  remove(){
    if(this.dead)return;
    this.stopCopy?.();
    this.techniques?.cancel();
    this.skillFx?.dispose?.();this.skillFx=null;
    clearBossSkillFx(this);
    endIntro(this);
    this.ring.removeFromParent();this.ring.geometry.dispose();this.ring.material.dispose();
    super.remove();
  }
  update(dt){
    if(this.dead)return;
    if(this.wasExposed&&this.now()>=this.exposedUntil){this.wasExposed=false;ctx.sfx('recover',this.body.pos);}
    if(this.m.studio){
      const technique=this.techniques.active;
      const aiming=this.mode==='warn'||!!technique;
      const hurt=this.body.stun>0||this.body.statuses.shock>0||(!aiming&&this.flash>0);
      const moving=this.mode==='charge'||this.body.drive.lengthSq()>.5;
      const action=hurt?'hit':aiming?'cast':moving?'run':'idle';
      const progress=technique ? Math.min(1,technique.time/(technique.duration+.3)) :
        this.mode==='warn' ? 1-this.windT/this.duration : undefined;
      this.m.studio.face.react(hurt?'shock':this.enraged||this.mode!=='follow'?'angry':null);
      animateWizardRig(this.m.studio,dt,{action,progress});
    }
    super.update(dt);
    if (this.m.studio) {
      this.m.yaw.rotation.x = 0;
      if (this.mode==='warn'||this.techniques.active) {
        const aim=this.aimPoint, pos=this.body.pos;
        if (distance(aim,pos)>.01) this.m.yaw.rotation.y=this.yaw=Math.atan2(aim.x-pos.x,aim.z-pos.z);
      }
    }
  }
  control(dt,heroes){
    if(this.kind!=='priest'&&!this.pendingDeath&&(updateIntro(this,dt,heroes)||hover(this,dt))){
      if(this.mode!=='follow'||this.techniques?.active)this.interrupt();
      return;
    }
    if (this.techniques && !this.pendingDeath) this.techniques.recoverFromControl(Math.min(dt,.1));
    super.control(dt,heroes);
  }
  warn(point,seconds,radius,tint){
    this.skillFx?.dispose?.();this.skillFx=null;
    this.mode='warn';this.windT=this.duration=seconds;this.radius=radius;
    this.aimPoint.set(point.x,0,point.z);this.ring.position.set(point.x,.22,point.z);
    this.ring.material.color.set(tint);this.ring.visible=true;this.ring.scale.setScalar(radius);
    this.body.drive.set(0,0,0);
    if(this.kind==='boss'){
      this.skillFx=createRouteBossWarnFx(this);
      if(this.skillFx?.group)this.env.scene.add(this.skillFx.group);
      this.skillFx?.updateWarn?.(0,0,this);
    }
    if(this.monster)this.playMonsterCue();
    else if(this.skill==='suction')ctx.sfx('catBreath',this.body.pos);
    else if(this.skill==='charge')ctx.sfx(this.bounced?'riceTwice':'riceWind',this.body.pos);
    else if(this.skill==='copy')ctx.sfx(this.copy?'imprint':'thread',this.body.pos);
    else ctx.sfx('warn',this.body.pos);
  }
  impact(heroes,center,radius,power,copy){
    if(this.kind==='boss')spawnRouteBossImpactFx(this,center,radius,copy);
    let landed=false;
    for(const hero of heroes){
      const pos=hero.body.pos;
      if(hero.state!=='alive'||hero.body.fallen||hero.body.offIsland||pos.y>1.4||distance(pos,center)>radius)continue;
      landed=true;
      const force=new Vector3(pos.x-center.x,0,pos.z-center.z).setLength(power);force.y=3;
      hit(hero.body,{by:this.body,dmg:this.mapBoss&&!copy?2:1,spell:copy?'inkCopy':'slam',impulse:force,stun:.25,
        fire:copy?.includes('fire'),shock:copy?.includes('lightning'),water:copy?.includes('water')});
    }
    ctx.particles.emit('ring',center,{color:'#ffce60'});
    return landed;
  }
  clearRun(goal){
    const {pos}=this.body, steps=Math.ceil(distance(pos,goal));
    for(let step=1;step<steps;step++){
      const east=pos.x+(goal.x-pos.x)*step/steps, south=pos.z+(goal.z-pos.z)*step/steps;
      if(!Number.isFinite(this.env.physics.groundAt(east,south)))return false;
    }
    return true;
  }
  think(dt,heroes){
    const {body,skill,kind}=this, pos=body.pos;
    const magnet=skill==='magnet',ballKing=skill==='charge',suction=skill==='suction';
    if(this.techniques?.step(dt,heroes,this.mode==='follow' && this.now() >= (this.exposedUntil ?? 0))){
      this.attackT=Math.max(.35,this.attackT-dt);
      return;
    }
    if(magnet&&this.env.world.arena?.busy){this.interrupt();return;}
    if(this.mode==='charge'){
      this.windT-=dt;
      this.skillFx?.updateCharge?.(dt,this);
      for(const hero of heroes)if(!this.struck.has(hero)&&distance(hero.body.pos,pos)<1.85){
        this.struck.add(hero);this.impact([hero],pos,1.85,10);
      }
      const edge=this.away&&!Number.isFinite(this.env.physics.groundAt(pos.x+body.drive.x*.1,pos.z+body.drive.z*.1));
      if(this.windT<=0||edge){
        if(this.away&&this.enraged&&!this.bounced){
          const target=this.pickTarget(heroes);
          if(target&&this.clearRun(target.body.pos)){
            this.bounced=true;
            this.warn(target.body.pos,.9,1.85,'#ff4435');
            return;
          }
        }
        if(this.kind==='boss'&&!this.struck.size)spawnRouteBossImpactFx(this,pos,2.2,null);
        if(this.away&&!this.struck.size)return this.expose(4);
        this.interrupt();
      }
      return;
    }
    if(this.mode==='warn'){
      this.windT-=dt;
      this.ring.material.opacity=.65+.3*Math.cos(this.windT*15);
      this.skillFx?.updateWarn?.(dt,Math.min(1,1-this.windT/Math.max(1e-4,this.duration)),this);
      if(magnet||suction){
        for(const actor of magnet?this.env.enemies:heroes){
          const other=actor.body.pos, gap=distance(other,pos);
          if(gap>this.radius||gap<1.5||actor.dead)continue;
          const pull=dt*(magnet?20:14)/gap;
          actor.body.vel.x+=(pos.x-other.x)*pull;actor.body.vel.z+=(pos.z-other.z)*pull;
        }
      }
      if(skill==='jump'){
        const fraction=1-this.windT/this.duration;
        this.m.shell.position.y=4*Math.sin(Math.PI*fraction);
        body.drive.set(this.aimPoint.x-pos.x,0,this.aimPoint.z-pos.z).divideScalar(Math.max(.1,this.windT)).clampLength(0,20);
      }
      if(this.windT>0)return;
      this.ring.visible=false;
      if(kind==='boss')ctx.events.emit('bossCast',{boss:this,spell:this.copy?'inkCopy':skill==='copy'?'slam':skill,result:true});
      if(ballKing){
        this.mode='charge';this.windT=this.away?(distance(pos,this.aimPoint)+3)/19:1.9;this.struck=new Set();
        body.drive.subVectors(this.aimPoint,pos).setY(0).setLength(19);
        this.skillFx?.startCharge?.(this);
        ctx.sfx('riceRush',pos);
        return;
      }
      if(!magnet){
        if(suction)ctx.sfx('catQuake',pos);
        else if(skill==='copy')ctx.sfx('print',pos);
      }
      const landed=!magnet&&this.impact(heroes,this.aimPoint,this.radius,suction?11:6,this.copy);
      if(this.away&&!landed&&!this.copy)return this.expose(suction?4:5);
      if(skill==='jump'&&this.env.physics.circles.some(circle=>circle.bumper!==undefined&&distance(circle,this.aimPoint)<3))return this.expose(3);
      if(skill==='copy'&&!this.copy&&this.env.physics.segments.some(wall=>wall.paper&&Math.abs(this.aimPoint.z-wall.az)<this.radius&&this.aimPoint.x>=wall.ax-1&&this.aimPoint.x<=wall.bx+1)){ctx.sfx('paperWall',this.aimPoint);return this.expose(5);}
      this.interrupt();
      this.attackT=this.mapBoss ? (this.enraged ? .82 : 1.35) : magnet ? 4 : 2;
      return;
    }
    const target=this.pickTarget(heroes);
    if(!target){body.drive.set(0,0,0);return;}
    const windLane=suction&&!this.away;
    const goal=windLane?this.windExit:target.body.pos;
    if(!goal)return;
    this.attackT-=dt;
    const reach=windLane?1.2:suction||magnet?6:ballKing?21:14;
    if(distance(goal,pos)>reach||ballKing&&this.away&&!this.clearRun(goal)){
      body.drive.set(goal.x-pos.x,0,goal.z-pos.z).setLength(suction?6:this.mapBoss?4.6:3.7);
      if(suction&&kind==='boss')ctx.sfx('catStep',pos,{gap:950});
      if(windLane){this.target=null;this.aimPoint.set(goal.x,0,goal.z);}
      return;
    }
    body.drive.set(0,0,0);
    if(this.attackT>0)return;
    this.turn++;
    this.bounced=false;
    this.copy=skill==='copy'&&(this.elite||this.enraged&&this.turn%2===0)?this.imprint??'rock':null;
    if(magnet)this.warn(pos,2,8,'#e646af');
    else if(suction)this.warn(pos,this.elite?2:2.35,this.elite?5:9,'#17cfd2');
    else this.warn(goal,ballKing ? .85 : this.mapBoss ? 1.12 : 1.35,this.copy?2.3:ballKing?1.85:3.4,this.copy?'#a139dc':'#ff4435');
  }
}
