import { ctx, hit } from './spells/core.js';
import { PLAYER } from './config.js';

export function resetTalents(hero) {
  hero.talentState = {run:0, haste:0, kills:0, chain:0, sprint:null};
}

export function comboCooldown(hero, key, now, backfire) {
  const look = hero.role?.look;
  if (look==='chili') return key.includes('+') && key.includes('fire') ? .8 : 1;
  if (look!=='anon_school' && look!=='doubao') return 1;
  const state = hero.talentState;
  if (!state) return 1;
  const previous = state.combo;
  const elapsed = now-state.castAt;
  state.combo = !backfire && key.includes('+') ? key : null;
  state.castAt = now;
  if (look==='doubao') return state.combo && previous===key && elapsed<=5 ? .75 : 1;
  state.chain = previous && state.combo && previous!==key && elapsed<=4 ? Math.min(2,state.chain+1) : 0;
  return 1-state.chain*.05;
}

function nearbyEnemies(hero, radius, visit) {
  const origin = hero.body.pos;
  for (const body of hero.physics.bodies) {
    const enemy = body.userData.actor;
    if (enemy?.team!=='enemy' || enemy.dead || enemy.hp<=0 || body.fallen || body.offIsland) continue;
    if (body.pos.distanceToSquared(origin)<=radius*radius) visit(body);
  }
}

export function reactToDamage(hero, from) {
  if (!hero.role || !hero.talentState || hero.hp<=0) return;
  const state=hero.talentState;
  if (hero.role.look==='lubi') state.haste=1.5;
  if (hero.role.look!=='maodie' || from?.team!=='enemy' || !from.body || hero.physics.time<(state.nextHiss ?? 0)) return;
  if (hero.body.pos.distanceToSquared(from.body.pos)>9) return;
  state.nextHiss=hero.physics.time+4;
  nearbyEnemies(hero,3,body=>{
    const impulse=body.pos.clone().sub(hero.body.pos).setY(0).setLength(8).setY(2);
    hero.physics.applyImpulse(body,impulse,.22);
  });
  hero.particles.emit('ring',hero.body.pos,{color:hero.role.color,radius:3});
  ctx.say(hero.body,'哈！',hero.role.color);
}

export function startSprint(hero, direction) {
  const state=hero.talentState;
  if (hero.role?.look!=='snowbell' || !state || state.run<1.5) return;
  state.sprint={remaining:PLAYER.dashStun,direction:direction.clone(),struck:new Set()};
  state.run=0;
  ctx.say(hero.body,hero.role.trait,hero.role.color);
}

export function talentSpeed(hero,dt) {
  const state=hero.talentState;
  if (!state || !hero.role) return 1;
  state.haste=Math.max(0,state.haste-dt);
  const look=hero.role.look;
  if (look==='gugugaga' && hero.hp<=2) return 1.18;
  if (state.haste>0) return look==='lubi'?1.25:1.2;
  if (look!=='snowbell') return 1;
  const body=hero.body;
  const running=hero.canAct() && body.grounded && body.stun<=0 && hero.moveDir.lengthSq()>.25 &&
    Math.hypot(body.vel.x,body.vel.z)>2;
  const ready=state.run>=1.5;
  state.run=running?state.run+dt:0;
  if (!ready && state.run>=1.5) hero.particles.emit('ring',body.pos,{color:hero.role.color});
  const sprint=state.sprint;
  if (sprint && hero.canAct()) {
    nearbyEnemies(hero,1.45,enemy=>{
      if (sprint.struck.has(enemy)) return;
      sprint.struck.add(enemy);
      hit(enemy,{by:body,dmg:1,spell:'sprint',impulse:sprint.direction.clone().multiplyScalar(9).setY(3),stun:.25});
    });
    sprint.remaining-=dt;
  }
  if (sprint && (sprint.remaining<=0 || !hero.canAct())) state.sprint=null;
  return state.run>=1.5 ? 1.18 : 1;
}
