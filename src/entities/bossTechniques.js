import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  OctahedronGeometry, RingGeometry, SphereGeometry, TorusGeometry } from 'three';
import { bossTechniques, insideTechnique, techniqueZones, techniqueWindup } from '../campaign/bossTechniques.js';
import { ctx, hit } from '../spells/core.js';
import { disposeFxTree } from './bossSkillModels.js';

const available = hero => hero?.state === 'alive' && !hero.body.fallen && !hero.body.offIsland;
const tint = (color,opacity) => new MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,toneMapped:false});

function sigil(look, color) {
  const group = new Group();
  const enamel = new MeshStandardMaterial({color,roughness:.35});
  const gold = new MeshStandardMaterial({color:'#ffd46a',metalness:.32,roughness:.34});
  const white = new MeshStandardMaterial({color:'#fff6db'});
  function piece(geometry,material,across=0,height=0,depth=0) {
    const part = new Mesh(geometry,material);
    part.position.set(across,height,depth);
    group.add(part);
    return part;
  }
  if (look==='maodie_maid') {
    piece(new SphereGeometry(.35,12,8),enamel).scale.set(1,.56,.82);
    for (const offset of [-1.5,-.5,.5,1.5]) {
      piece(new SphereGeometry(.116,10,8),white,offset*.235,.04,.4-.06*Math.abs(offset));
    }
  } else if (look==='taffy_cat') {
    piece(new SphereGeometry(.47,14,10),white).scale.y=.74;
    piece(new TorusGeometry(.43,.055,6,20),enamel).rotation.x=Math.PI/2;
    piece(new SphereGeometry(.158,10,7),enamel,0,.33);
  } else if (look==='anon') {
    piece(new CylinderGeometry(.075,.01,.92,8),white);
    piece(new TorusGeometry(.12,.042,6,14),gold,0,.5);
    piece(new TorusGeometry(.29,.044,6,20),enamel,0,.22).rotation.x=1.1;
  } else if (look==='xuewang') {
    piece(new OctahedronGeometry(.4),enamel).scale.y=1.65;
    for (const side of [-1,1]) {
      piece(new OctahedronGeometry(.21),white,.3*side,.04).rotation.z=-side*.5;
    }
  } else if (look==='dario_xmas') {
    piece(new BoxGeometry(.72,.52,.66),enamel);
    piece(new BoxGeometry(.15,.55,.68),gold);
    piece(new BoxGeometry(.74,.55,.15),gold);
    for (const side of [-1,1]) piece(new TorusGeometry(.115,.044,6,12),white,side*.12,.34).rotation.z=side*.5;
  } else {
    piece(new CylinderGeometry(.42,.42,.23,6),gold);
    piece(new OctahedronGeometry(.34),enamel,0,.15);
    piece(new TorusGeometry(.51,.035,6,20),white).rotation.x=Math.PI/2;
  }
  return group;
}

export function techniqueWarning(boss, skill, zone) {
  const group = new Group();
  group.name = 'boss-telegraph-'+skill.pattern;
  group.rotation.y = zone.angle;
  const height = boss.env.physics.groundAt(zone.x,zone.z);
  group.position.set(zone.x,Number.isFinite(height) ? height : 0,zone.z);
  const fill = tint('#fa343e',.19), edge = tint('#ff5235',.94), clock = tint('#ffef97',.93);
  for (const material of [fill,edge,clock]) boss.env.physics.clipGround?.(material);
  function ground(geometry, material, across=0, depth=0) {
    const mesh = new Mesh(geometry,material);
    mesh.position.set(across,material === fill ? .07 : material === edge ? .09 : .115,depth);
    group.add(mesh);
    return mesh;
  }
  const ring = (inner,outer) => new RingGeometry(inner,outer,48).rotateX(-Math.PI/2);
  let progress;
  if (zone.radius) {
    ground(ring(zone.inner,zone.radius),fill);
    ground(ring(zone.radius-.1,zone.radius),edge);
    if (zone.inner) ground(ring(zone.inner,zone.inner+.1),edge);
    progress = ground(ring(zone.radius-.08,zone.radius),clock);
  } else {
    ground(new BoxGeometry(zone.width,.01,zone.length),fill);
    for (const side of [-1,1]) {
      ground(new BoxGeometry(.085,.01,zone.length),edge,side*(zone.width-.085)/2);
      ground(new BoxGeometry(zone.width,.01,.085),edge,0,side*(zone.length-.085)/2);
    }
    progress = ground(new BoxGeometry(zone.width,.018,.17),clock);
  }
  const emblem = sigil(boss.mapBoss.look,skill.color);
  group.add(emblem);
  boss.env.scene.add(group);
  return {
    group,
    update(fraction,after) {
      fill.opacity = after>0 ? .44*(1-after) : .16+.17*fraction;
      edge.opacity = 1-after;
      if (after>0) {
        edge.color.set(skill.color);
        fill.color.set(skill.color);
      }
      progress.visible = !after;
      if (zone.radius) progress.scale.setScalar(1-(1-zone.inner/zone.radius)*fraction);
      else progress.position.z=(fraction-.5)*zone.length;
      emblem.position.y = .78+2.7*(1-fraction**4)+after*.86;
      emblem.position.z = zone.radius ? 0 : progress.position.z;
      emblem.rotation.y = fraction*4+after*3;
      emblem.scale.setScalar((.68+.36*fraction)*(1-after));
    },
  };
}

export class BossTechniques {
  constructor(boss) {
    this.boss = boss;
    this.moves = bossTechniques[boss.mapBoss.look];
    this.cooldown = boss.mapBoss.skill ? 2.9 : 3.2;
    this.next = 0;
    this.stagger = 0;
    this.recovery = 0;
    this.active = null;
  }

  recoverFromControl(dt) {
    const boss = this.boss, body = boss.body, status = body.statuses;
    const controlled = body.stun>0 || status.shock>0 || status.squashed>0;
    if (boss.env.physics.time<(boss.exposedUntil ?? 0) || status.sheep>0) {
      this.recovery = this.stagger = 0;
      return;
    }
    this.recovery = Math.max(0,this.recovery-dt);
    if (!this.recovery) {
      this.stagger = Math.max(0,this.stagger+(controlled ? dt : -dt*.16));
      if (this.stagger < .55) return;
      this.stagger = 0;
      this.recovery = 1.8;
      this.cooldown = 0;
      ctx.say(body,'稳住了！','#ffcf67');
      ctx.particles.emit('ring',body.pos,{color:'#ffcf67'});
    }
    body.stun = status.shock = status.squashed = 0;
  }

  cancel() {
    if (!this.active) return;
    for (const zone of this.active.zones) disposeFxTree(zone.fx.group);
    this.active = null;
    this.cooldown = this.boss.enraged ? 2.8 : 3.7;
  }

  start(target) {
    const boss = this.boss, skill = this.moves[this.next];
    this.next = (this.next+1)%this.moves.length;
    const zones = techniqueZones(skill,boss.body.pos,target.body.pos);
    for (const zone of zones) zone.fx = techniqueWarning(boss,skill,zone);
    const duration = techniqueWindup(skill,boss.enraged);
    this.active = {skill,zones,duration,time:0,struck:new Set(),damage:boss.enraged?2:1};
    boss.aimPoint.copy(target.body.pos);
    boss.aimDir?.subVectors(boss.aimPoint,boss.body.pos).setY(0).normalize();
    boss.body.drive.set(0,0,0);
    ctx.sfx(skill.cue,boss.body.pos);
    this.advance(0,[]);
  }

  strike(zone, heroes) {
    const boss = this.boss, {skill,struck,damage} = this.active;
    for (const hero of heroes) {
      if (!available(hero) || struck.has(hero) || !insideTechnique(zone,hero.body.pos)) continue;
      const {body} = hero, ground = boss.env.physics.groundAt(body.pos.x,body.pos.z);
      if (!Number.isFinite(ground) || Math.abs(body.pos.y-ground)>1.45) continue;
      struck.add(hero);
      const force = body.pos.clone().sub(boss.body.pos).setY(0).setLength(skill.force).setY(2);
      hit(body,{by:boss.body,spell:skill.name,dmg:damage,water:skill.water,impulse:force,stun:.2});
    }
    const point = zone.fx.group.position;
    ctx.particles.emit('burst',point,{color:skill.color,count:9,size:.15});
    if (skill.pattern==='trail') ctx.sfx(skill.impact,point);
    else if (zone===this.active.zones[0]) ctx.sfx(skill.impact,boss.aimPoint);
  }

  advance(dt,heroes) {
    const action = this.active;
    action.time += dt;
    if (!action.released && action.time>=action.duration) {
      action.released = true;
      this.boss.visual?.kick('recoil');
      ctx.events.emit('bossCast',{boss:this.boss,spell:action.skill.name,result:true});
    }
    for (const zone of action.zones) {
      const wait = action.duration+zone.delay;
      const fraction = Math.min(1,action.time/wait);
      const after = Math.max(0,Math.min(1,(action.time-wait)/.3));
      zone.fx.update(fraction,after);
      if (fraction===1 && !zone.hit) {
        zone.hit = true;
        this.strike(zone,heroes);
      }
    }
    if (action.time>=action.duration+action.zones.at(-1).delay+.3) this.cancel();
  }

  step(dt,heroes,ready) {
    this.cooldown -= dt;
    if (this.active) {
      this.boss.body.drive.set(0,0,0);
      this.advance(dt,heroes);
      return true;
    }
    if (!ready || this.cooldown>0 || this.boss.env.world?.arena?.busy) return false;
    const skill = this.moves[this.next];
    const maxRange = skill.reach && skill.pattern!=='cross' ? skill.reach : 18;
    let target = null, distance = maxRange;
    for (const hero of heroes) {
      if (!available(hero)) continue;
      const range = Math.hypot(hero.body.pos.x-this.boss.body.pos.x,hero.body.pos.z-this.boss.body.pos.z);
      if (range < distance) { distance=range; target=hero; }
    }
    if (!target) return false;
    this.start(target);
    return true;
  }
}
