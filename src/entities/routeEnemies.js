import { Mesh, MeshBasicMaterial, RingGeometry, Vector3 } from 'three';
import { ENEMIES } from '../config.js';
import { ctx, hit } from '../spells/core.js';
import { Enemy } from './enemy.js';
import { rig, sides, gold, ivory, ink, star } from './enemyDetails.js';
import { ball, band, block, drum } from './clayParts.js';
import { updateIntro, endIntro, hover } from './champion.js';

const names = {
  4:{elite:'巨型弹簧怪',boss:'弹球大王',priest:'磁力小丑'},
  5:{elite:'风筝兽',boss:'吹风大鹅'},
  6:{elite:'抄写员',boss:'万卷魔典'},
};
const distance = (first,second)=>Math.hypot(first.x-second.x,first.z-second.z);

function buildModel(floor,kind) {
  const model=rig(floor), boss=kind==='boss';
  const parts=[];
  if(floor===4){
    parts.push([ball(.83,.81,.83),'#ed534a',0,1.1],[ball(.21,.17,.16),gold,0,1.02,.83]);
    for(let index=0;index<4;index++)parts.push([band(.51,.075),gold,0,.1+index*.14]);
    if(boss){
      parts.push([drum(.53,.41,.28),gold,0,1.92]);
      for(const east of [-.38,0,.38])parts.push([drum(.04,.16,.44,5),gold,east,2.2]);
    }else for(const side of sides)parts.push([ball(.25),'#30adb4',side*.6,1.74]);
  }else if(floor===5){
    if(boss)parts.push([ball(.83,.67,.85),ivory,0,.72],[ball(.38,.74,.34),ivory,0,1.36,.36],
      [ball(.55),ivory,0,1.89,.46],[ball(.44,.13,.42),'#ff9534',0,1.78,.99]);
    else parts.push([block(1.25,1.25,.38).rotateZ(.785),'#4ec1b4',0,1.1],[star(.43),gold,0,1.46,.23]);
    for(const side of sides)parts.push([ball(.64,.22,.49).rotateZ(side*.42),boss?ivory:gold,side*.92,1]);
  }else{
    parts.push([block(1.68,1.38,.6),'#783d81',0,1],[block(1.5,1.22,.63),ivory,0,1],
      [block(.18,1.49,.74),'#b53e62',0,1],[star(.34),gold,0,1.67,.38]);
    for(const side of sides)parts.push([ball(.27,.4,.19),ivory,side*1.03,.93,.18]);
  }
  for(const side of sides){
    const height=floor===5&&boss?2:1.24,front=floor===4 ? .77 : floor===6 ? .33 : boss ? .92 : .21;
    parts.push([ball(.105,.15,.09),ink,side*.23,height,front],[ball(.037),ivory,side*.23,height+.07,front+.07]);
  }
  model.shell=model.part(model.yaw,'champion',parts);
  model.shell.scale.setScalar(boss?1.4:kind==='elite'?1:.63);
  return model;
}

export class RouteEnemy extends Enemy {
  constructor(kind,env,east,south,floor){
    const size=kind==='boss'?1.12:kind==='elite' ? .8 : .48;
    super(kind,env,east,south,buildModel(floor,kind),{...ENEMIES[kind],radius:size,height:size*2.6});
    this.floor=floor;this.name=names[floor][kind];this.elite=kind==='elite';
    this.body.knock=this.cfg.knock??1;
    this.mode='follow';this.aimPoint=new Vector3();this.turn=0;
    this.ring=new Mesh(new RingGeometry(.91,1,40).rotateX(-Math.PI/2),new MeshBasicMaterial({color:'#ff4339',transparent:true,opacity:.88,depthWrite:false}));
    this.ring.visible=false;env.scene.add(this.ring);
  }
  get enraged(){return this.kind==='boss'&&this.hp<=this.maxHp/2;}
  get vulnerable(){return this.floor===5&&this.mode==='warn';}
  expose(seconds){
    this.interrupt();this.body.stun=seconds;this.body.vel.set(0,0,0);
    this.exposedUntil=this.now()+seconds;
    ctx.say(this.body,`破绽 ${seconds} 秒！`,'#ffdf4a');
  }
  modifyDamage(event,amount){return this.now()<this.exposedUntil&&amount>0?amount+1:amount;}
  interrupt(){
    super.interrupt();this.ring.visible=false;this.mode='follow';this.attackT=.85;
    this.body.drive.set(0,0,0);this.m.shell.position.y=0;
  }
  remove(){
    endIntro(this);
    this.ring.removeFromParent();this.ring.geometry.dispose();this.ring.material.dispose();
    super.remove();
  }
  control(dt,heroes){
    if(this.kind!=='priest'&&!this.pendingDeath&&(updateIntro(this,dt,heroes)||hover(this,dt)))return;
    super.control(dt,heroes);
  }
  warn(point,seconds,radius,tint){
    this.mode='warn';this.windT=this.duration=seconds;this.radius=radius;
    this.aimPoint.set(point.x,0,point.z);this.ring.position.set(point.x,.22,point.z);
    this.ring.material.color.set(tint);this.ring.visible=true;this.ring.scale.setScalar(radius);
    this.body.drive.set(0,0,0);
    ctx.sfx('warn',this.body.pos);
  }
  impact(heroes,center,radius,power,copy){
    for(const hero of heroes){
      const pos=hero.body.pos;
      if(hero.state!=='alive'||pos.y>1.4||distance(pos,center)>radius)continue;
      const force=new Vector3(pos.x-center.x,0,pos.z-center.z).setLength(power);force.y=3;
      hit(hero.body,{by:this.body,dmg:1,spell:copy?'inkCopy':'slam',impulse:force,stun:.25,
        fire:copy?.includes('fire'),shock:copy?.includes('lightning'),water:copy?.includes('water')});
    }
    ctx.particles.emit('ring',center,{color:'#ffce60'});
  }
  think(dt,heroes){
    const {body,floor,kind}=this, pos=body.pos;
    const magnet=kind==='priest',ballKing=floor===4&&kind==='boss';
    if(magnet&&this.env.world.arena?.busy){this.interrupt();return;}
    if(this.mode==='charge'){
      this.windT-=dt;
      for(const hero of heroes)if(!this.struck.has(hero)&&distance(hero.body.pos,pos)<1.85){
        this.struck.add(hero);this.impact([hero],pos,1.85,10);
      }
      if(this.windT<=0)this.interrupt();
      return;
    }
    if(this.mode==='warn'){
      this.windT-=dt;
      this.ring.material.opacity=.65+.3*Math.cos(this.windT*15);
      if(magnet||floor===5){
        for(const actor of magnet?this.env.enemies:heroes){
          const other=actor.body.pos, gap=distance(other,pos);
          if(gap>this.radius||gap<1.5||actor.dead)continue;
          const pull=dt*(magnet?20:14)/gap;
          actor.body.vel.x+=(pos.x-other.x)*pull;actor.body.vel.z+=(pos.z-other.z)*pull;
        }
      }
      if(floor===4&&this.elite){
        const fraction=1-this.windT/this.duration;
        this.m.shell.position.y=4*Math.sin(Math.PI*fraction);
        body.drive.set(this.aimPoint.x-pos.x,0,this.aimPoint.z-pos.z).divideScalar(Math.max(.1,this.windT)).clampLength(0,20);
      }
      if(this.windT>0)return;
      this.ring.visible=false;
      if(ballKing){
        this.mode='charge';this.windT=1.9;this.struck=new Set();this.bounced=false;
        body.drive.subVectors(this.aimPoint,pos).setY(0).setLength(19);return;
      }
      if(!magnet)this.impact(heroes,this.aimPoint,this.radius,floor===5?11:6,this.copy);
      if(floor===4&&this.elite&&this.env.physics.circles.some(circle=>circle.bumper!==undefined&&distance(circle,this.aimPoint)<3))return this.expose(3);
      if(floor===6&&!this.copy&&this.env.physics.segments.some(wall=>wall.paper&&Math.abs(this.aimPoint.z-wall.az)<this.radius&&this.aimPoint.x>=wall.ax-1&&this.aimPoint.x<=wall.bx+1))return this.expose(5);
      this.interrupt();this.attackT=magnet?4:this.enraged?1.15:2;return;
    }
    const target=this.pickTarget(heroes);
    if(!target){body.drive.set(0,0,0);return;}
    const goal=floor===5?this.windExit:target.body.pos;
    if(!goal)return;
    this.attackT-=dt;
    const reach=floor===5?1.2:magnet?6:ballKing?21:14;
    if(distance(goal,pos)>reach){
      body.drive.set(goal.x-pos.x,0,goal.z-pos.z).setLength(floor===5?6:3.7);
      if(floor===5){this.target=null;this.aimPoint.set(goal.x,0,goal.z);}
      return;
    }
    body.drive.set(0,0,0);
    if(this.attackT>0)return;
    this.turn++;
    this.copy=floor===6&&(this.elite||this.enraged&&this.turn%2===0)?this.imprint??'rock':null;
    if(magnet)this.warn(pos,2,8,'#e646af');
    else if(floor===5)this.warn(pos,this.elite?2:3,this.elite?5:9,'#17cfd2');
    else this.warn(goal,ballKing ? .9 : 1.35,this.copy?2.3:ballKing?1.85:3.4,this.copy?'#a139dc':'#ff4435');
  }
}
