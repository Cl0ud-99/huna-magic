// 后两层普通敌人：只用几何模型；沿用 Enemy 的死亡、燃烧、控制优先级。
import * as THREE from 'three';
import { TrialEnemy } from './trainingEnemies.js';
import { throwerModel, priestModel, disposeModel } from './trainingModels.js';
import { CAMPAIGN_ENEMIES } from '../campaign/enemyProfiles.js';
import { addRuneProtection, removeRuneProtection } from './runeProtection.js';
import { sweepProjectile } from '../physics/projectileSweep.js';
import { APOTHEM, octagonExtent } from '../physics.js';
import { ctx, hit } from '../spells/core.js';
export { CAMPAIGN_ENEMIES };

const emptyIds = new Set();
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const validHero = h => h?.state === 'alive' && h.team !== 'enemy' && !h.body.fallen && !h.body.offIsland;
const living = e => !e.dead && !e.pendingDeath && e.hp > 0 && !e.body.fallen && !e.body.offIsland && e.body.pos.y >= -6;
const available = e => living(e) && e.body.statuses.shock <= 0 && e.body.statuses.squashed <= 0 && e.body.statuses.sheep <= 0 && e.body.stun <= 0;
const material = (color, opacity = .65) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
function ring(scene, radius, color) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.RingGeometry(radius-.06,radius,48).rotateX(-Math.PI/2),material(color)));
  g.visible = false; scene.add(g); return g;
}
function square(scene, radius = .55) {
  const g = new THREE.Group(), points = [];
  for (const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]]) points.push(new THREE.Vector3(x*radius,0,z*radius));
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({ color:'#84edc6',transparent:true,opacity:.85,depthWrite:false })));
  scene.add(g); return g;
}
function hookWarning(scene) {
  const shape = new THREE.Shape();
  shape.moveTo(-.175,0); shape.lineTo(.175,0); shape.lineTo(.175,7.5);
  shape.lineTo(.42,7.5); shape.lineTo(0,8); shape.lineTo(-.42,7.5); shape.lineTo(-.175,7.5); shape.closePath();
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(Math.PI/2),material('#edbd68',.45)));
  g.visible=false; scene.add(g); return g;
}
function campaignModel(kind) {
  const m = kind === 'warden' ? priestModel() : throwerModel();
  if (kind === 'warden') {
    m.drum.visible=false;
    const sign = new THREE.Mesh(new THREE.BoxGeometry(.38,.38,.06),m.mat('#84edc6'));
    sign.position.set(0,.62,.36); m.yaw.add(sign);
  } else if (kind === 'alchemist') {
    const bottle = new THREE.Mesh(new THREE.OctahedronGeometry(.18),m.mat('#5ac6f4'));
    bottle.position.set(-.25,.5,.25); m.yaw.add(bottle);
  } else {
    m.pot.visible=false;
    const hook = new THREE.Mesh(new THREE.TorusGeometry(.18,.04,5,12,Math.PI*1.5),m.mat('#cdd9e2'));
    hook.position.set(0,.32,.12); m.arm.add(hook);
  }
  return m;
}
function blocked(physics, from, to, radius = .03, caster = null) {
  return sweepProjectile(physics,from,to,radius,{hitIds:emptyIds,caster,casterStartsAt:Infinity}).some(c=>c.wall);
}
function cancelOnHit(enemy) { if (!available(enemy)) enemy.interrupt(); }

export class Alchemist extends TrialEnemy {
  constructor(env,x,z) {
    super('alchemist',env,x,z,campaignModel('alchemist'),CAMPAIGN_ENEMIES.alchemist);
    this.warning=ring(env.scene,1.9,'#68c9ff'); this.aimPoint=new THREE.Vector3();
    this.skillReadyAt=0; this.fields=[];
    this.stopPhysicsStep=env.physics.on('beforeContacts',()=>this.syncFields());
  }
  aim(target) {
    this.aimPoint.copy(target.body.pos);
    const ext=octagonExtent(this.aimPoint.x,this.aimPoint.z);
    if(ext>APOTHEM-2){this.aimPoint.x*=(APOTHEM-2)/ext;this.aimPoint.z*=(APOTHEM-2)/ext;}
    const ground=this.env.physics.groundAt(this.aimPoint.x,this.aimPoint.z);
    this.aimPoint.y=Number.isFinite(ground)?ground:0;
  }
  dropField(field) {
    field.zone.dead=true;
    const zones=this.env.physics.zones,index=zones.indexOf(field.zone); if(index>=0)zones.splice(index,1);
    disposeModel(this.env.scene,field.mark); this.fields.splice(this.fields.indexOf(field),1);
  }
  clearFields() { for(const field of [...this.fields])this.dropField(field); }
  syncFields() {
    if(!living(this)){this.clearFields();return;}
    for(const field of [...this.fields]) {
      if(field.zone.dead||field.zone.age>=field.zone.life||this.now()>=field.until||!this.env.physics.zones.includes(field.zone))this.dropField(field);
    }
  }
  get pendingDanger() { this.syncFields();return this.fields.length>0; }
  control(dt,heroes) {this.syncFields();super.control(dt,heroes);this.syncFields();}
  onHit(h) {super.onHit(h);cancelOnHit(this);if(!living(this))this.clearFields();}
  remove() {this.clearFields();this.stopPhysicsStep?.();super.remove();}
  landWater() {
    const p=this.aimPoint.clone();
    for(const body of [...this.env.physics.bodies]) {
      const actor=body.userData.actor;
      if(!validHero(actor)||distance(body.pos,p)>1.9+body.radius||Math.abs(body.pos.y-p.y)>1.2)continue;
      if(blocked(this.env.physics,p.clone().add(new THREE.Vector3(0,.5,0)),body.pos.clone().add(new THREE.Vector3(0,.5,0))))continue;
      const impulse=body.pos.clone().sub(p).setY(0);if(impulse.lengthSq()>0)impulse.normalize().multiplyScalar(.6);
      hit(body,{by:this.body,dmg:1,water:true,impulse,stun:.08,spell:'alchemist-water'});
    }
    // 只落地瞬间造成一次水伤；后续 zone 单纯使用真实物理冰面，不订阅伤害 tick。
    while(this.fields.length>=2)this.dropField(this.fields[0]);
    const zone=this.env.physics.addZone({type:'ice',x:p.x,z:p.z,radius:1.9,life:3.5,by:this.body});
    const mark=ring(this.env.scene,1.9,'#a6e8ff');mark.visible=true;mark.position.copy(p).y+=.035;
    this.fields.push({zone,mark,until:this.now()+3.5});
    ctx.sfx('splash',p);this.recover(.6);
  }
  think(dt,heroes) {
    if(this.common(dt,heroes))return;
    const target=this.pickTarget(heroes);
    if(!target){this.body.drive.set(0,0,0);if(this.mode==='waterWind')this.recover(1);return;}
    this.face(target);const d=distance(target.body.pos,this.body.pos);
    if(this.mode==='waterWind') {
      this.body.drive.set(0,0,0);this.modeT-=dt;
      if(this.modeT>.3)this.aim(target);
      this.warning.position.copy(this.aimPoint).y+=.05;
      this.attackFacing=Math.atan2(this.aimPoint.x-this.body.pos.x,this.aimPoint.z-this.body.pos.z);
      if(this.modeT<=0)this.landWater();return;
    }
    if(d<6){this.melee(target,d);return;}
    if(d>11){this.move(this.dir,this.cfg.speed);return;}
    this.body.drive.set(0,0,0);
    if(this.body.grounded&&this.now()>=this.skillReadyAt&&this.begin(target,'ranged','waterWind',.9)) {
      this.skillReadyAt=this.now()+6;this.aim(target);this.warning.visible=true;this.warning.position.copy(this.aimPoint).y+=.05;
    }
  }
  animate(dt,sp) {this.m.arm.rotation.x=this.mode==='waterWind'?-2.4:this.windT>0?-2:Math.sin(this.t*10)*.3*Math.min(1,sp/2);}
}

export class Hooker extends TrialEnemy {
  constructor(env,x,z) {
    super('hooker',env,x,z,campaignModel('hooker'),CAMPAIGN_ENEMIES.hooker);
    this.warning=hookWarning(env.scene);this.skillReadyAt=0;this.pull=null;
    this.stopPhysicsStep=env.physics.on('beforeContacts',()=>this.syncPull());
  }
  onHit(h) {super.onHit(h);cancelOnHit(this);}
  stopPull() {
    if(!this.pull)return;
    const {body,dir}=this.pull,along=body.vel.x*dir.x+body.vel.z*dir.z;
    if(along>0){body.vel.x-=dir.x*along;body.vel.z-=dir.z*along;}
    this.pull=null;
  }
  syncPull() {
    const pull=this.pull;if(!pull)return;
    const {body,dir,start,limit,until}=pull;
    const travel=(body.pos.x-start.x)*dir.x+(body.pos.z-start.z)*dir.z;
    if(!available(this)||!validHero(body.userData.actor)||travel>=limit||this.now()>=until){this.stopPull();return;}
    // 在每个真实物理步限制剩余拉速：冰面不衰减也不能越过四米，不改位置/不穿墙。
    const remaining=Math.max(0,limit-travel),along=body.vel.x*dir.x+body.vel.z*dir.z;
    const maxSpeed=Math.min(12,remaining*.8);
    if(along>maxSpeed){body.vel.x-=dir.x*(along-maxSpeed);body.vel.z-=dir.z*(along-maxSpeed);}
  }
  interrupt() {this.stopPull();super.interrupt();}
  remove() {this.stopPull();this.stopPhysicsStep?.();super.remove();}
  showHook() {
    this.attackFacing=Math.atan2(this.attackDir.x,this.attackDir.z);
    this.warning.position.copy(this.body.pos).y+=.06;this.warning.rotation.y=this.attackFacing;
  }
  castHook() {
    const from=this.body.pos.clone().add(new THREE.Vector3(0,.65,0)),to=from.clone().addScaledVector(this.attackDir,8);
    const wall=sweepProjectile(this.env.physics,from,to,.175,{hitIds:emptyIds,caster:this.body,casterStartsAt:Infinity}).find(c=>c.wall);
    let first=null,firstAt=wall?wall.t*8:Infinity;
    for(const body of this.env.physics.bodies) {
      if(!validHero(body.userData.actor)||Math.abs(body.pos.y-this.body.pos.y)>1.2)continue;
      const dx=body.pos.x-from.x,dz=body.pos.z-from.z,along=dx*this.attackDir.x+dz*this.attackDir.z;
      const across=dx*this.attackDir.z-dz*this.attackDir.x,radius=body.radius+.175;
      if(Math.abs(across)>=radius)continue;
      const half=Math.sqrt(radius*radius-across*across),at=Math.max(0,along-half);
      if(along+half<0||at>8||at>=firstAt)continue;
      first=body;firstAt=at;
    }
    if(first) {
      const pull=this.body.pos.clone().sub(first.pos).setY(0).normalize();
      const limit=Math.min(4,Math.max(0,distance(first.pos,this.body.pos)-1));
      this.stopPull();this.pull={body:first,dir:pull.clone(),start:first.pos.clone(),limit,until:this.now()+.75};
      // 水平速度上限配合固定步剩余距离刹车；冰面也有限，不直接改坐标。
      pull.multiplyScalar(Math.min(12,limit*4)*first.mass);
      hit(first,{by:this.body,dmg:1,impulse:pull,stun:.35,spell:'hooker-hook'});
    }
    this.recover(1);
  }
  think(dt,heroes) {
    if(this.common(dt,heroes))return;
    const target=this.pickTarget(heroes);
    if(!target){this.body.drive.set(0,0,0);if(this.mode==='hookWind')this.recover(1);return;}
    this.face(target);const d=distance(target.body.pos,this.body.pos);
    if(this.mode==='hookWind') {
      this.body.drive.set(0,0,0);this.modeT-=dt;if(this.modeT>.3)this.attackDir.copy(this.dir);this.showHook();
      if(this.modeT<=0)this.castHook();return;
    }
    if(d<3){this.melee(target,d);return;}
    if(d>8){this.move(this.dir,this.cfg.speed);return;}
    this.body.drive.set(0,0,0);
    if(this.body.grounded&&this.now()>=this.skillReadyAt&&this.begin(target,'ranged','hookWind',.8)) {
      this.skillReadyAt=this.now()+5.5;this.attackDir.copy(this.dir);this.warning.visible=true;this.showHook();
    }
  }
  animate(dt,sp) {this.m.arm.rotation.x=this.mode==='hookWind'?-2.2:this.windT>0?-2:Math.sin(this.t*10)*.3*Math.min(1,sp/2);}
}

export class RuneWarden extends TrialEnemy {
  constructor(env,x,z) {
    super('warden',env,x,z,campaignModel('warden'),CAMPAIGN_ENEMIES.warden);
    this.warning=square(env.scene,5);this.warning.visible=false;
    this.skillReadyAt=0;this.protections=new Map();this.protectionUntil=0;
    this.stopPhysicsStep=env.physics.on('beforeContacts',()=>this.syncProtections());
  }
  companion(e, requireGround = true) {return e!==this&&e.team==='enemy'&&['goblin','shield','hooker'].includes(e.kind)&&!e.elite&&!e.boss&&living(e)&&(!requireGround||e.body.grounded);}
  nearby(e) {return distance(e.body.pos,this.body.pos)<=5&&Math.abs(e.body.pos.y-this.body.pos.y)<=1.2;}
  dropProtection(e) {
    const mark=this.protections.get(e);if(!mark)return;
    removeRuneProtection(e,this);disposeModel(this.env.scene,mark);this.protections.delete(e);
  }
  clearProtections() {for(const e of [...this.protections.keys()])this.dropProtection(e);}
  keepProtection(e) {
    // hit 先施加击飞再调用 Enemy.onHit；不能把这一击的 grounded=false 误判成护符失效。
    if(!available(this)||!this.body.grounded||this.now()>=this.protectionUntil||!this.companion(e,false)||!this.nearby(e))this.dropProtection(e);
  }
  syncProtections() {
    for(const e of [...this.protections.keys()]) {
      this.keepProtection(e);const mark=this.protections.get(e);if(!mark)continue;
      mark.position.copy(e.body.pos).y+=.06;
      // 每个护符最多一根联结，随护符一起移除。
      const line=mark.children[1],p=this.body.pos.clone().sub(e.body.pos).setY(.5);
      line.geometry.setFromPoints([new THREE.Vector3(0,.5,0),p]);
    }
  }
  control(dt,heroes) {this.syncProtections();super.control(dt,heroes);this.syncProtections();}
  onHit(h) {super.onHit(h);cancelOnHit(this);}
  interrupt() {this.clearProtections();super.interrupt();}
  remove() {this.clearProtections();this.stopPhysicsStep?.();super.remove();}
  giveProtection(e) {
    const mark=square(this.env.scene);mark.position.copy(e.body.pos).y+=.06;
    mark.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineBasicMaterial({color:'#84edc6',transparent:true,opacity:.45,depthWrite:false})));
    this.protections.set(e,mark);addRuneProtection(e,this);
  }
  think(dt,heroes) {
    if(this.common(dt,heroes))return;
    const companions=this.env.enemies.filter(e=>this.companion(e));
    const near=companions.filter(e=>this.nearby(e)).sort((a,b)=>distance(a.body.pos,this.body.pos)-distance(b.body.pos,this.body.pos));
    if(this.mode==='runeWind') {
      this.body.drive.set(0,0,0);this.modeT-=dt;
      if(!this.body.grounded||!near.length||!validHero(this.attackTarget)){this.recover(1);return;}
      this.warning.position.copy(this.body.pos).y+=.06;
      if(this.modeT<=0) {
        this.clearProtections();this.protectionUntil=this.now()+4;
        for(const e of near.slice(0,2))this.giveProtection(e);
        this.recover(.6);
      }
      return;
    }
    const target=this.pickTarget(heroes);
    if(!target){this.body.drive.set(0,0,0);return;}
    this.face(target);const d=distance(target.body.pos,this.body.pos);
    if(this.body.grounded&&near.length&&this.now()>=this.skillReadyAt&&this.begin(target,'ranged','runeWind',1)) {
      this.skillReadyAt=this.now()+8;this.body.drive.set(0,0,0);this.warning.visible=true;this.warning.position.copy(this.body.pos).y+=.06;return;
    }
    if(!companions.length||d<3){this.melee(target,d);return;}
    const front=companions.sort((a,b)=>distance(a.body.pos,this.body.pos)-distance(b.body.pos,this.body.pos))[0];
    const away=front.body.pos.clone().sub(target.body.pos).setY(0).normalize();
    const aim=front.body.pos.clone().addScaledVector(away,2.5).sub(this.body.pos).setY(0);
    if(aim.length()>.7)this.move(aim.normalize(),this.cfg.speed);else this.body.drive.set(0,0,0);
  }
  animate(dt,sp) {this.m.arm.rotation.x=this.mode==='runeWind'?-2:this.windT>0?-2:Math.sin(this.t*10)*.2*Math.min(1,sp/2);this.syncProtections();}
}

export function createCampaignEnemy(kind,env,x,z) {
  const types={alchemist:Alchemist,hooker:Hooker,warden:RuneWarden};
  return Object.hasOwn(types,kind)?new types[kind](env,x,z):null;
}
