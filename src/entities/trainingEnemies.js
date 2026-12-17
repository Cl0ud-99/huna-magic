// 第一层考核与短试玩共用：可打断的哥布林扑打、投罐与战鼓强化。
import * as THREE from 'three';
import { Enemy, edgeSafe } from './enemy.js';
import { goblinModel, stonePot, swingBaton } from './goblinModels.js';
import { enemyFloor } from './enemyDetails.js';
import { AttackDirector } from './enemyTactics.js';
import { drumMark, lungeWarning, potWarning, disposeModel } from './trainingModels.js';
import { addDrumBoost, removeDrumBoost, normalEnemySpeed } from './drumBoosts.js';
import { Projectile } from '../spells/projectile.js';
import { sweepProjectile } from '../physics/projectileSweep.js';
import { ctx, hit } from '../spells/core.js';
import { APOTHEM, octagonExtent } from '../physics.js';

const valid = h => h?.state === 'alive' && !h.body.fallen && !h.body.offIsland;
const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const emptyIds = new Set();

export class TrialEnemy extends Enemy {
  constructor(kind,env,x,z,model,cfgOverride) {
    super(kind,env,x,z,model,cfgOverride);
    env.enemyAttacks ??= new AttackDirector();
    this.mode = 'approach'; this.modeT = 0; this.attackToken = null;
    this.attackTarget = null; this.targetUntil = 0; this.decisionAt = 0;
    this.attackDir = new THREE.Vector3(); this.attackFacing = null;
  }
  pickTarget(heroes) {
    if (this.mode !== 'approach' && this.mode !== 'recover') return valid(this.attackTarget) ? this.attackTarget : null;
    const current = valid(this.target) && heroes.includes(this.target) ? this.target : null;
    if(current && this.now() < this.decisionAt)return current;
    this.decisionAt = this.now()+.25;
    let best = current, distance = current ? dist(current.body.pos,this.body.pos) : Infinity;
    for(const h of heroes) {
      if(!valid(h))continue;
      const d = dist(h.body.pos,this.body.pos);
      if(!best || (!current || this.now()>=this.targetUntil) && d < distance*.7) {best=h;distance=d;}
    }
    if(best!==this.target)this.targetUntil=this.now()+1.5;
    this.target = best; return best;
  }
  begin(target,channel,mode,duration) {
    const token = this.env.enemyAttacks.request(this,target,channel,this.now());
    if(!token)return false;
    this.attackToken = token; this.attackTarget = target;
    this.playMonsterCue();
    this.mode = mode; this.modeT = duration; return true;
  }
  releaseAttack() { this.env.enemyAttacks.release(this.attackToken); this.attackToken=null; this.attackTarget=null; }
  recover(seconds) {
    this.releaseAttack(); this.mode='recover';this.modeT=seconds;
    this.windT=0; this.attackFacing=null; this.body.drive.set(0,0,0);
    if(this.warning)this.warning.visible=false;
  }
  interrupt() {
    const active = this.mode !== 'approach' && this.mode !== 'recover';
    if (active) ctx.sfx('interrupt', this.body.pos, { gap: 220 });
    super.interrupt();
    if(active)this.recover(1);
  }
  move(direction,speed) {
    if (!this.env.physics.landing) edgeSafe(this.body.pos,direction);
    this.body.drive.copy(direction).multiplyScalar(speed);
  }
  face(target) {this.dir.subVectors(target.body.pos,this.body.pos).setY(0).normalize();}
  melee(target,d) {
    if(d>this.cfg.reach){this.move(this.dir,normalEnemySpeed(this));return;}
    this.body.drive.set(0,0,0);
    if(this.attackT<=0&&this.begin(target,'ranged','meleeWind',this.cfg.windup)) {
      this.attackDir.copy(this.dir);this.attackFacing=Math.atan2(this.dir.x,this.dir.z);
      this.attackT=this.cfg.attackCd;this.windT=this.cfg.windup;
    }
  }
  common(dt,heroes) {
    this.attackT-=dt;
    if(this.mode==='recover') {
      this.body.drive.set(0,0,0);this.modeT-=dt;
      if(this.modeT<=0)this.mode='approach';return true;
    }
    if(this.mode!=='meleeWind')return false;
    this.body.drive.set(0,0,0);this.modeT-=dt;this.windT=Math.max(0,this.modeT);
    if(!valid(this.attackTarget)){this.recover(1);return true;}
    if(this.modeT<=0){
      const t=this.attackTarget, delta=t.body.pos.clone().sub(this.body.pos),d=Math.hypot(delta.x,delta.z);
      if(d<=this.cfg.reach*1.4 && delta.dot(this.attackDir)>=0 && Math.abs(delta.y)<=1.2) {
        const from=this.body.pos.clone().setY(this.body.pos.y+.5),to=t.body.pos.clone().setY(t.body.pos.y+.5);
        if(!sweepProjectile(this.env.physics,from,to,.03,{hitIds:emptyIds,caster:this.body,casterStartsAt:Infinity}).some(c=>c.wall))
          hit(t.body,{by:this.body,dmg:1,impulse:this.attackDir.clone().multiplyScalar(4).setY(2.5),stun:.35,spell:'melee'});
      }
      this.recover(.6);
    }
    return true;
  }
  update(dt) {
    super.update(dt);
    if(this.attackFacing!==null){this.yaw=this.attackFacing;this.m.yaw.rotation.y=this.yaw;}
  }
  remove() {
    if(this.dead)return;
    this.releaseAttack();
    if(this.warning)disposeModel(this.env.scene,this.warning);
    super.remove();
  }
}

export class TrainingGoblin extends TrialEnemy {
  constructor(env,x,z,model=goblinModel(enemyFloor(env))) {
    super('goblin',env,x,z,model);
    this.warning=lungeWarning(env.scene);this.lungeReadyAt=this.now()+.8;
    this.pathFrom=new THREE.Vector3(); this.side=(this.body.id%3)-1;
    this.stopPhysicsStep=env.physics.on('beforeContacts',()=>{
      if(this.mode!=='lunge'||this.dead||this.pendingDeath||this.body.fallen||this.body.pos.y < -6)return;
      const b=this.body,s=b.statuses;
      if(s.shock>0||s.squashed>0||s.sheep>0||b.stun>0){this.interrupt();return;}
      this.lungePath(this.pathFrom,b.pos,true);this.pathFrom.copy(b.pos);
    });
  }
  remove() {this.stopPhysicsStep?.();super.remove();}
  showWarning() {
    this.warning.visible=true;this.warning.position.copy(this.body.pos).y+=.05;
    this.warning.rotation.y=Math.atan2(this.attackDir.x,this.attackDir.z);
  }
  lungePath(from,to,damage) {
    const a=from.clone().setY(from.y+.45),b=to.clone().setY(to.y+.45);
    for(const contact of sweepProjectile(this.env.physics,a,b,this.body.radius+.2,{hitIds:emptyIds,caster:this.body,casterStartsAt:Infinity})) {
      if(contact.wall) {
        this.body.pos.lerpVectors(from,to,Math.max(0,contact.t-.01));this.body.vel.multiplyScalar(.15);this.recover(.7);return true;
      }
      const actor=contact.body.userData.actor;
      if(damage&&valid(actor)&&actor.team!=='enemy') {
        hit(contact.body,{by:this.body,dmg:1,impulse:this.attackDir.clone().multiplyScalar(4).setY(2.5),stun:.35,spell:'goblin-lunge'});
        this.recover(.7);ctx.sfx('bonk',contact.body.pos);return true;
      }
    }
    return false;
  }
  think(dt,heroes) {
    if(this.common(dt,heroes))return;
    if(this.mode==='lunge') {
      if(this.lungePath(this.pathFrom,this.body.pos,true))return;
      this.pathFrom.copy(this.body.pos);this.modeT-=dt;
      const next=this.body.pos.clone().addScaledVector(this.attackDir,11*dt);
      const unsafe=this.env.physics.landing?!Number.isFinite(this.env.physics.groundAt(next.x,next.z)):octagonExtent(next.x,next.z)>APOTHEM-this.body.radius-.2;
      if(this.modeT<=0||unsafe||this.lungePath(this.body.pos,next,false)) {if(this.mode==='lunge')this.recover(.7);return;}
      this.body.drive.copy(this.attackDir).multiplyScalar(11);return;
    }
    const target=this.pickTarget(heroes);
    if(!target){this.body.drive.set(0,0,0);if(this.mode==='lungeWind')this.recover(1);return;}
    this.face(target); const d=dist(target.body.pos,this.body.pos);
    if(this.mode==='lungeWind') {
      this.modeT-=dt;
      if(this.modeT>.2)this.attackDir.copy(this.dir);
      this.attackFacing=Math.atan2(this.attackDir.x,this.attackDir.z);
      this.move(this.attackDir.clone(),this.cfg.speed);this.showWarning();
      if(this.modeT<=0) {
        this.mode='lunge';this.modeT=.45;this.warning.visible=false;this.pathFrom.copy(this.body.pos);
        this.body.drive.copy(this.attackDir).multiplyScalar(11);
        this.body.vel.x=this.attackDir.x*11;this.body.vel.z=this.attackDir.z*11;
      }
      return;
    }
    if(d>=1.4&&d<=2.6&&this.now()>=this.lungeReadyAt&&this.body.grounded) {
      const ahead=this.body.pos.clone().addScaledVector(this.dir,.9).setY(this.body.pos.y+.45);
      if(!this.env.physics.staticHit(ahead,this.body.radius)&&this.begin(target,'rush','lungeWind',.4)) {
        this.lungeReadyAt=this.now()+4;this.attackDir.copy(this.dir);this.showWarning();return;
      }
    }
    // 远处有限侧向接近，近身直接接战；不在每一帧改换左右侧别。
    if(d>3.2&&this.side) {
      const v=target.body.vel.clone().setY(0);if(v.length()>1){
        v.normalize();const aim=target.body.pos.clone().addScaledVector(v,Math.min(2,d*.15));
        aim.x+=v.z*this.side*2;aim.z-=v.x*this.side*2;
        if(octagonExtent(aim.x,aim.z)<APOTHEM-1)this.dir.subVectors(aim,this.body.pos).setY(0).normalize();
      }
    }
    if(this.monster?.slot===1&&d>3.2&&d<7){
      const side=this.body.id%2?1:-1;
      this.dir.set(this.dir.x+side*this.dir.z*.54,0,this.dir.z-side*this.dir.x*.54).normalize();
    }
    this.melee(target,d);
  }
  animate(dt,sp) { swingBaton(this, sp); }
}

export class WarDrumPriest extends TrialEnemy {
  constructor(env,x,z,model=goblinModel(enemyFloor(env), 'priest')) {
    super('priest',env,x,z,model);
    this.warning=drumMark(env.scene,6);this.warning.visible=false;
    this.boosts=new Map();this.boostUntil=0;this.drumReadyAt=0;
    this.retreatUntil=0;this.retreatReadyAt=0;this.halfBeat=false;
    this.stopPhysicsStep=env.physics.on('beforeContacts',()=>this.syncBoosts());
  }
  available() {
    const b=this.body,s=b.statuses;
    return !this.dead&&!this.pendingDeath&&this.hp>0&&!b.fallen&&!b.offIsland&&b.pos.y>=-6&&
      s.shock<=0&&s.squashed<=0&&s.sheep<=0&&b.stun<=0;
  }
  companion(e) {
    return e!==this&&e.team==='enemy'&&['goblin','shield'].includes(e.kind)&&!e.dead&&!e.pendingDeath&&e.hp>0&&
      !e.body.fallen&&!e.body.offIsland&&e.body.pos.y>=-6;
  }
  nearby(e) { return (this.monster?.floor!==2||this.body.pos.z*e.body.pos.z>=0)&&dist(e.body.pos,this.body.pos)<=6&&Math.abs(e.body.pos.y-this.body.pos.y)<=1.5; }
  dropBoost(e) {
    const mark=this.boosts.get(e);if(!mark)return;
    removeDrumBoost(e,this);disposeModel(this.env.scene,mark);this.boosts.delete(e);
  }
  clearBoosts() { for(const e of [...this.boosts.keys()])this.dropBoost(e); }
  keepBoost(e) {
    if(!this.available()||this.now()>=this.boostUntil||!this.companion(e)||!this.nearby(e))this.dropBoost(e);
  }
  syncBoosts() {
    for(const e of [...this.boosts.keys()]) {
      this.keepBoost(e);
      this.boosts.get(e)?.position.copy(e.body.pos).add(new THREE.Vector3(0,.06,0));
    }
  }
  control(dt,heroes) { this.syncBoosts();super.control(dt,heroes);this.syncBoosts(); }
  onHit(h) { super.onHit(h);if(!this.available())this.interrupt(); }
  interrupt() { this.clearBoosts();super.interrupt(); }
  remove() { this.clearBoosts();this.stopPhysicsStep?.();super.remove(); }
  think(dt,heroes) {
    if(this.common(dt,heroes))return;
    const companions=this.env.enemies.filter(e=>this.companion(e));
    const near=companions.filter(e=>this.nearby(e)).sort((a,b)=>dist(a.body.pos,this.body.pos)-dist(b.body.pos,this.body.pos));
    if(this.mode==='drumWind') {
      this.body.drive.set(0,0,0);this.modeT-=dt;
      if(near.length<2){this.recover(1);return;}
      if(this.modeT<=.5&&!this.halfBeat){this.halfBeat=true;ctx.sfx('thud',this.body.pos);}
      if(this.modeT<=0) {
        this.clearBoosts();this.boostUntil=this.now()+2;
        for(const e of near.slice(0,3)) {
          const mark=drumMark(this.env.scene);mark.position.copy(e.body.pos).y+=.06;
          this.boosts.set(e,mark);addDrumBoost(e,this);
        }
        ctx.sfx('thud',this.body.pos);ctx.say(this.body,'跟上鼓点！','#d8a9ff');this.recover(.6);
      }
      return;
    }
    const target=this.pickTarget(heroes);
    if(!target){this.body.drive.set(0,0,0);return;}
    this.face(target);const d=dist(target.body.pos,this.body.pos);
    if(near.length>=2&&this.now()>=this.drumReadyAt&&this.body.grounded) {
      this.mode='drumWind';this.modeT=1;this.drumReadyAt=this.now()+8;this.halfBeat=false;
      this.body.drive.set(0,0,0);this.warning.visible=true;this.warning.position.copy(this.body.pos).y+=.05;
      this.playMonsterCue('chant');ctx.say(this.body,'咚、咚……','#d8a9ff');return;
    }
    if(companions.length<2){this.melee(target,d);return;}
    if(d<4) {
      if(this.now()>=this.retreatReadyAt){this.retreatUntil=this.now()+1;this.retreatReadyAt=this.now()+4;}
      if(this.now()<this.retreatUntil){this.move(this.dir.clone().negate(),this.cfg.speed);return;}
      this.melee(target,d);return;
    }
    // 跟在最近两名近战同伴后面约四米；远处聚队，接战后在后方停步。
    const closest=companions.sort((a,b)=>dist(a.body.pos,this.body.pos)-dist(b.body.pos,this.body.pos)).slice(0,2);
    const center=closest[0].body.pos.clone().add(closest[1].body.pos).multiplyScalar(.5);
    const away=center.clone().sub(target.body.pos).setY(0).normalize();
    const aim=center.addScaledVector(away,4),ext=octagonExtent(aim.x,aim.z);
    if(ext>APOTHEM-1.5)aim.multiplyScalar((APOTHEM-1.5)/ext);
    const direction=aim.sub(this.body.pos).setY(0);
    if(direction.length()>.7)this.move(direction.normalize(),this.cfg.speed);else this.body.drive.set(0,0,0);
  }
  animate(dt,sp) {
    const winding=this.mode==='drumWind';
    const beat = Math.abs(Math.sin((1 - this.modeT) * Math.PI * 4));
    this.m.arm.position.y = winding ? .597 : .396;
    this.m.arm.rotation.z = winding ? -.18 + .57 * beat : -.31;
    this.m.arm.rotation.x = winding ? .4 + 1.05 * beat :
      this.windT > 0 ? -.85 : Math.sin(this.t * 10) * .25 * Math.min(1, sp / 2);
    this.m.drum.scale.setScalar(winding?1+.06*Math.sin((1-this.modeT)*Math.PI*4):1);
    if(winding) {
      this.warning.position.copy(this.body.pos).y+=.05;
      for(const part of this.warning.children)part.material.opacity=.35+.3*Math.abs(Math.sin(this.modeT*Math.PI*2));
    }
    this.syncBoosts();
  }
}

export class GoblinThrower extends TrialEnemy {
  constructor(env,x,z,model=goblinModel(enemyFloor(env), 'thrower')) {
    super('thrower',env,x,z,model);
    this.warning=potWarning(env.scene);this.aimPoint=new THREE.Vector3();
    this.retreatUntil=0;this.retreatReadyAt=0;this.repositionUntil=0;
  }
  aim(target) {
    const v=target.body.vel.clone().setY(0).multiplyScalar(.7);if(v.length()>3.5)v.setLength(3.5);
    this.aimPoint.copy(target.body.pos).add(v);
    if(this.env.physics.landing)Object.assign(this.aimPoint,this.env.physics.landing(this.aimPoint,.35));
    const ext=octagonExtent(this.aimPoint.x,this.aimPoint.z);
    if(!this.env.physics.landing && ext>APOTHEM-1.2){const k=(APOTHEM-1.2)/ext;this.aimPoint.x*=k;this.aimPoint.z*=k;}
    const ground=this.env.physics.groundAt(this.aimPoint.x,this.aimPoint.z);
    this.aimPoint.y=Number.isFinite(ground)?ground:0;
  }
  clearLine() {
    const from=this.body.pos.clone().setY(this.body.pos.y+.65),to=this.aimPoint.clone().setY(this.aimPoint.y+.65);
    return !sweepProjectile(this.env.physics,from,to,.15,{hitIds:emptyIds,caster:this.body,casterStartsAt:Infinity}).some(c=>c.wall);
  }
  throwPot() {
    const origin=this.body.pos.clone().add(new THREE.Vector3(0,.9,0));
    const end=this.aimPoint.clone().setY(this.aimPoint.y+.16),flight=.65,gravity=-14;
    const velocity=end.clone().sub(origin).multiplyScalar(1/flight);velocity.y-=.5*gravity*flight;
    const marker=this.warning;this.warning=potWarning(this.env.scene);
    const token=this.attackToken;this.attackToken=null;this.attackTarget=null;
    const pot=stonePot(this.m.floor);const director=this.env.enemyAttacks,scene=this.env.scene;
    let shot;
    shot=new Projectile({pos:origin,vel:velocity,radius:.16,gravity,life:1.5,caster:this.body,immune:Infinity,object:pot,
      onBody:()=>false,
      onStep(p){p.object.rotation.z+=.15;},
      onEnd(p,reason) {
        if(reason==='fell'||reason==='expire')return;
        ctx.particles.emit('burst',p.pos,{count:12,color:'#d4a174',size:.12});ctx.sfx('pot',p.pos);
        for(const body of [...ctx.physics.bodies]) {
          const actor=body.userData.actor;
          if(!actor||actor.dead||actor.hp<=0||body.fallen||body.offIsland)continue;
          if(actor.team!=='enemy'&&!valid(actor))continue;
          if(dist(body.pos,p.pos)>1+body.radius||Math.abs(body.pos.y-p.pos.y)>1.3)continue;
          const chest=body.pos.clone().setY(body.pos.y+.5);
          // 爆点与实体之间也检查实心障碍，罐子撞墙不会隔墙伤人。
          if(sweepProjectile(ctx.physics,p.pos,chest,.03,{hitIds:emptyIds,caster:null,casterStartsAt:0}).some(c=>c.wall))continue;
          hit(body,{by:p.o.caster,dmg:1,spell:'enemy-pot'});
        }
      },
      onDispose(){director.release(token);disposeModel(scene,marker);disposeModel(scene,pot);},
    });
    shot.enemyTrial=true;this.recover(.6);
  }
  think(dt,heroes) {
    if(this.common(dt,heroes))return;
    const target=this.pickTarget(heroes);
    if(!target){this.body.drive.set(0,0,0);if(this.mode==='throwWind')this.recover(1);return;}
    this.face(target);const d=dist(target.body.pos,this.body.pos);
    if(this.mode==='throwWind') {
      this.body.drive.set(0,0,0);this.modeT-=dt;
      if(this.modeT>.2)this.aim(target);
      this.warning.position.copy(this.aimPoint).y+=.05;
      this.warning.scale.setScalar(this.modeT>.2?1:1+.12*Math.max(0,this.modeT/.2));
      this.attackFacing=Math.atan2(this.aimPoint.x-this.body.pos.x,this.aimPoint.z-this.body.pos.z);
      if(this.modeT<=0)this.throwPot();return;
    }
    if(d<4) {
      if(this.now()>=this.retreatReadyAt){this.retreatUntil=this.now()+1;this.retreatReadyAt=this.now()+3;}
      if(this.now()<this.retreatUntil){this.move(this.dir.clone().negate(),2.2);return;}
      this.melee(target,d);return;
    }
    if(d>10){this.move(this.dir,this.cfg.speed);return;}
    this.body.drive.set(0,0,0);this.aim(target);
    if(!this.clearLine()) {
      const side=this.body.id%2?1:-1;this.move(new THREE.Vector3(this.dir.z*side,0,-this.dir.x*side),this.cfg.speed);return;
    }
    if(this.attackT<=0&&this.begin(target,'ranged','throwWind',.6)) {
      this.attackT=3.2;this.warning.visible=true;this.warning.position.copy(this.aimPoint).y+=.05;
      ctx.say(this.body,'看罐！','#d88b4d');
    } else if(d<7)this.move(this.dir.clone().negate(),1.2);
  }
  animate(dt,sp) {
    const lift = this.mode === 'throwWind' ? 1 - THREE.MathUtils.smoothstep(this.modeT, .14, .6) : 0;
    this.m.arm.position.set(.324 + .096 * lift, .396 + .35 * lift, .14);
    this.m.arm.rotation.x = this.mode === 'throwWind' ? -.78 * lift + .98 * (1 - THREE.MathUtils.smoothstep(this.modeT, 0, .14)) :
      Math.sin(this.t * 10) * .3 * Math.min(1, sp / 2);
    this.m.pot.visible=this.mode!=='recover';
  }
}
