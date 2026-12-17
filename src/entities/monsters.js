import { ConeGeometry, Mesh, MeshBasicMaterial, RingGeometry, TorusGeometry, Vector3 } from 'three';
import { CAMPAIGN_ENEMIES } from '../campaign/enemyProfiles.js';
import { ctx, hit } from '../spells/core.js';
import { Projectile } from '../spells/projectile.js';
import { Alchemist, Hooker, RuneWarden } from './campaignEnemies.js';
import { endIntro, hover, updateIntro } from './champion.js';
import { Boar, EliteGoblin, ShieldSoldier, Slime } from './enemies.js';
import { bead, gold, outfits } from './enemyDetails.js';
import { monsterModel } from './monsterModels.js';
import { RouteEnemy } from './routeEnemies.js';
import { GoblinThrower, TrainingGoblin, TrialEnemy, WarDrumPriest } from './trainingEnemies.js';
import { disposeModel, drumMark, lungeWarning, potWarning } from './trainingModels.js';

const distance=(first,second)=>Math.hypot(first.x-second.x,first.z-second.z);
const up=new Vector3(0,1,0);

class FieldMonster extends TrialEnemy {
  constructor(unit,env,east,south,station){
    super(unit.kind,env,east,south,monsterModel(unit),CAMPAIGN_ENEMIES[unit.kind]);
    this.monster=unit;
    this.station=station;
    this.elite=unit.slot===13;
    if(this.elite)this.body.knock=this.cfg.knock;
    this.aimPoint=new Vector3();
    this.rush=unit.slot===6||this.elite&&unit.floor===4;
    this.line=this.rush||unit.slot===5||unit.slot===4||this.elite&&unit.floor<=2;
    this.fan=this.elite&&[3,5].includes(unit.floor);
    this.split=unit.slot===5&&[1,3,5].includes(unit.floor);
    this.assist=unit.slot===3||unit.slot===9;
    this.warning=this.line?lungeWarning(env.scene):this.assist?drumMark(env.scene,1):potWarning(env.scene);
    if(this.split){
      const arrow=this.warning.children[0];
      arrow.rotation.y=-.2;
      const second=arrow.clone();second.rotation.y=.2;
      this.warning.add(second);
    }
    if(this.fan){
      disposeModel(env.scene,this.warning);
      this.warning=new Mesh(new RingGeometry(.01,1,32,1,Math.PI/4,Math.PI/2).rotateX(-Math.PI/2).rotateY(Math.PI),
        new MeshBasicMaterial({color:'#ff5038',transparent:true,opacity:.36,depthWrite:false}));
      env.scene.add(this.warning);
    }
    this.warning.visible=false;
    this.radius=this.assist?5:this.fan?5.5:this.elite?2.6:unit.slot===7?2.3:1.55;
    this.range=this.line?10:this.fan?5:this.elite?11:unit.slot===7?2:unit.slot===11?7:5;
    this.cooldown=this.elite?2.6:this.assist?5.5:unit.slot===11?5:3.2;
  }

  control(dt,heroes){
    if(this.elite&&!this.pendingDeath&&(updateIntro(this,dt,heroes)||hover(this,dt)))return;
    if(this.field?.zone.dead)this.clearField();
    if(this.protectedAlly && (!this.protectedAlly.monsterGuard||this.now()>=this.guardEnd||!this.near(this.protectedAlly)))this.clearGuard();
    if(this.guardMark)this.guardMark.position.copy(this.protectedAlly.body.pos).y+=.08;
    super.control(dt,heroes);
  }

  near(ally){
    return ally!==this && !ally.dead && ally.hp>0 && !ally.elite && ally.kind!=='boss' && !ally.body.offIsland &&
      !ally.body.fallen && distance(ally.body.pos,this.body.pos)<=this.radius && Math.abs(ally.body.pos.y-this.body.pos.y)<1.4;
  }

  companion(){
    const healing=this.monster.slot===9 && [1,6].includes(this.monster.floor);
    return this.env.enemies.filter(ally=>this.near(ally)&&(healing?ally.hp<ally.maxHp:!ally.monsterGuard))
      .sort((first,second)=>first.hp/first.maxHp-second.hp/second.maxHp)[0];
  }

  aid(){
    const ally=this.ally;
    if(!this.near(ally))return;
    if(this.monster.slot===9 && [1,6].includes(this.monster.floor)){
      ally.hp=Math.min(ally.maxHp,ally.hp+1);
      ctx.say(ally.body,'+1','#8af996');
    }else if(!ally.monsterGuard){
      this.clearGuard();
      this.guardEnd=this.now()+3;
      this.protectedAlly=ally;
      ally.monsterGuard=this;
      this.guardMark=drumMark(this.env.scene,.7);
      this.guardMark.position.copy(ally.body.pos).y+=.08;
    }
  }

  intercept(event){
    if(event.by?.userData?.actor?.team!=='player'||event.shock||event.laser||event.blast)return false;
    if(this.monster.slot===9?!event.impulse:!event.fire&&event.spell!=='rock'&&!event.water)return false;
    ctx.say(this.protectedAlly.body,'挡住了！',gold);
    this.clearGuard();
    return true;
  }

  clearGuard(){
    if(!this.protectedAlly)return;
    delete this.protectedAlly.monsterGuard;
    disposeModel(this.env.scene,this.guardMark);
    this.guardMark=this.protectedAlly=null;
  }

  layField(){
    this.clearField();
    const {x,z}=this.aimPoint;
    if(!Number.isFinite(this.env.physics.groundAt(x,z)) || this.monster.floor===6&&Math.abs(x)<3.6)return;
    const zone=this.env.physics.addZone({type:'snare',x,z,radius:this.radius,life:2.5,by:this.body});
    const mark=potWarning(this.env.scene);
    mark.position.set(x,.08,z);mark.visible=true;mark.scale.setScalar(this.radius);
    mark.userData.mat.color.set('#c859ff');mark.userData.fill.color.set('#b43ce6');
    this.field={zone,mark};
  }

  clearField(){
    if(!this.field)return;
    const {zone,mark}=this.field;
    zone.dead=true;
    const zones=this.env.physics.zones,index=zones.indexOf(zone);
    if(index>=0)zones.splice(index,1);
    disposeModel(this.env.scene,mark);
    this.field=null;
  }

  fire(){
    const {floor,slot}=this.monster;
    const offsets=this.split?[-.2,.2]:slot===5&&[2,6].includes(floor)?[0,0]:[0];
    const {scene}=this.env;
    for(const [index,angle] of offsets.entries()){
      const radius=this.elite?.35:.17;
      const object=new Mesh(bead(radius),new MeshBasicMaterial({color:floor===6?'#bf67f5':outfits[floor].scarf}));
      const rim = new Mesh(new TorusGeometry(radius*1.12,radius*.11,5,14),new MeshBasicMaterial({color:'#ffe582'}));
      const tail = new Mesh(new ConeGeometry(radius*.64,radius*3,6).rotateX(-Math.PI/2),rim.material);
      tail.position.z=-radius*1.85;
      object.add(rim,tail);
      const direction=this.attackDir.clone().applyAxisAngle(up,angle);
      object.rotation.y=Math.atan2(direction.x,direction.z);
      const speed=this.split?6:index?7:10;
      const shot=new Projectile({pos:this.body.pos.clone().addScaledVector(up,.63),radius,object,caster:this.body,immune:Infinity,
        vel:direction.multiplyScalar(speed),life:(this.range+.5)/speed,wall:floor===4?'bounce':'end',
        onStep(projectile) {
          object.rotation.y=Math.atan2(projectile.vel.x,projectile.vel.z);
          rim.rotation.x=.53*Math.sin(projectile.age*9);
        },
        onWall(projectile,wall){if(wall.bumper!==undefined||projectile.reflected)projectile.end('wall');else projectile.reflected=true;},
        onBody:body=>{
          const actor=body.userData.actor;
          if(actor?.team==='enemy')return false;
          if(actor?.state==='alive')hit(body,{by:this.body,dmg:1,spell:'monster-shot',impulse:direction.clone().setLength(3),stun:.14});
          return true;
        },
        onDispose(){disposeModel(scene,object);},
      });
      shot.enemyTrial=true;
    }
  }

  impact(heroes){
    const burst=this.monster.slot===7;
    for(const actor of burst?[...heroes,...this.env.enemies]:heroes){
      const {body}=actor;
      if(actor===this||actor.dead||body.offIsland||body.fallen||body.pos.y>1.3||distance(body.pos,this.aimPoint)>this.radius)continue;
      if(actor.team!=='enemy'&&actor.state!=='alive')continue;
      const impulse=body.pos.clone().sub(this.aimPoint).setY(0).setLength(burst?8:4).setY(2);
      if(this.fan&&impulse.dot(this.attackDir)<4*Math.SQRT1_2)continue;
      hit(body,{by:this.body,dmg:1,impulse,spell:'monster-burst',stun:.2});
    }
    ctx.particles.emit('ring',this.aimPoint,{color:'#ff954c'});
    if(burst&&this.monster.floor===6)this.layField();
  }

  prepare(target,followUp=false){
    const {slot}=this.monster;
    this.mode='prepare';this.modeT=this.windT=this.elite?1.25:.85;
    this.followUp=followUp;
    this.body.drive.set(0,0,0);
    this.attackDir.copy(this.dir);
    this.attackFacing=Math.atan2(this.dir.x,this.dir.z);
    this.aimPoint.copy(this.line||this.fan||this.assist||slot===7?this.body.pos:target.body.pos).setY(0);
    this.warning.visible=true;
    this.warning.position.copy(this.aimPoint).y=.1;
    if(this.line){
      this.warning.rotation.y=this.attackFacing;
      this.warning.scale.set(this.split?1.6:1,1,this.range/4.95);
    }else this.warning.scale.setScalar(this.radius);
    if(this.fan)this.warning.rotation.y=this.attackFacing;
    ctx.sfx(`mob.${this.monster.floor}.${this.monster.slot}`,this.body.pos,{gap:700});
  }

  think(dt,heroes){
    if(this.common(dt,heroes))return;
    const {slot}=this.monster, pos=this.body.pos;
    const busy=this.env.world.arena?.busy && (this.rush||[7,11].includes(slot));
    if(this.mode==='charge'){
      this.modeT-=dt;
      const ahead=pos.clone().addScaledVector(this.attackDir,1).setY(.5);
      if(busy||this.modeT<=0||this.env.physics.staticHit(ahead,.35)||!Number.isFinite(this.env.physics.groundAt(ahead.x,ahead.z))){
        this.body.vel.multiplyScalar(.15);this.recover(1);return;
      }
      for(const hero of heroes)if(hero.state==='alive'&&hero.body.pos.y<1.3&&distance(pos,hero.body.pos)<1.1){
        hit(hero.body,{by:this.body,dmg:1,impulse:this.attackDir.clone().multiplyScalar(8).setY(2.5),spell:'boar',stun:.25});
        this.recover(1);return;
      }
      this.body.drive.copy(this.attackDir).multiplyScalar(12);return;
    }
    const target=this.pickTarget(heroes);
    if(!target){this.body.drive.set(0,0,0);if(this.mode==='prepare')this.recover(.6);return;}
    this.face(target);
    if(this.mode==='prepare'){
      if(busy){this.recover(.7);return;}
      this.modeT-=dt;this.windT=Math.max(0,this.modeT);
      if(this.assist||slot===7||this.line){
        this.aimPoint.copy(pos).setY(0);this.warning.position.copy(this.aimPoint).y=.1;
      }
      if(this.modeT>0)return;
      if(this.rush){this.mode='charge';this.modeT=.8;this.warning.visible=false;this.attackT=this.cooldown;return;}
      if(this.assist)this.aid();
      else if(slot===11)this.layField();
      else if(this.line)this.fire();
      else this.impact(heroes);
      if(this.elite&&this.station===6&&!this.followUp){this.prepare(target,true);return;}
      this.attackT=this.cooldown;this.recover(this.elite?1.35:.65);return;
    }
    const gap=distance(pos,target.body.pos);
    if(this.assist)this.ally=this.companion();
    if(busy||this.assist&&!this.ally||!this.elite&&slot!==7&&gap<1.5){this.melee(target,gap);return;}
    if(!this.assist&&gap>this.range){this.move(this.dir,this.cfg.speed);return;}
    this.body.drive.set(0,0,0);
    if(this.attackT<=0&&this.body.grounded&&this.begin(target,this.rush?'rush':this.assist?'support':'ranged','prepare',1))this.prepare(target);
  }

  animate(){
    this.m.arm.rotation.x=this.mode==='prepare'?-1.1:.18*Math.sin(this.t*9);
    this.m.head.scale.setScalar(this.mode==='prepare'?1.1+.06*Math.sin(this.t*19):1);
  }
  interrupt(){this.clearGuard();super.interrupt();}
  remove(){endIntro(this);this.clearGuard();this.clearField();super.remove();}
}

export function createMonster(unit,env,east,south,station){
  const {floor,slot,name}=unit;
  const args=[env,east,south];
  let actor;
  if(slot===12&&floor<=3){
    actor=new EliteGoblin(...args);
    actor.cfg.rallyAt=floor===2&&station>1?[.5]:[];
    if(station<6)actor.cfg.frenzyAt=0;
  }else if(slot===12||floor===4&&slot===8)actor=new RouteEnemy(unit.kind,...args,floor);
  else if(slot===11&&floor===3)actor=new RuneWarden(...args);
  else if(unit.kind==='alchemist')actor=new Alchemist(...args);
  else if(slot===6&&floor<=3)actor=new Boar(...args);
  else if(slot===7&&floor<=3)actor=new Slime(...args);
  else {
    const Type=[TrainingGoblin,TrainingGoblin,ShieldSoldier,null,floor===6?null:GoblinThrower,null,null,null,WarDrumPriest,null,Hooker][slot];
    if(Type)actor=new Type(...args,floor>3||slot===1||floor===1&&slot===10?monsterModel(unit):undefined);
    else actor=new FieldMonster(unit,...args,station);
  }
  actor.monster=unit;
  actor.name=actor.visualRoot.name=name;
  return actor;
}
