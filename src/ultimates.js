// 四人专属大招 + 能量：对敌人每造成 1 点伤害 +1、救起队友 +3（误伤 / 自伤不算），满 ULT.max 点按大招键（默认 G）释放。
// 放完 ULT.lockout 秒内不回能，免得大招自己的伤害又把能量刷满。AI 队友用 aiUltAim 判断时机自己放。
// 师父：铁砧雨（准星处连砸 5 个铁砧）；阿呆：全场浇水（拉起倒地队友、全队回血灭火、冲开身边敌人）；
// 阿焰：烈焰环（以自己为中心连环爆炸，不分敌我）；阿圆：连锁闪电（最多在 7 个敌人之间连跳）。
import * as THREE from 'three';
import { ULT } from './config.js';
import { spellCtx as ctx, hit, dropAnvil, runEffect } from './spells.js';
import { explode, chest } from './spells/core.js';
import { guestUltimate, isSnap, strawberry } from './studio/skills.js';
import { race } from './studio/snowbell.js';
import { castClassicUltVisual } from './studio/ultModels.js';

const V = () => new THREE.Vector3();
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const alive = (e) => !!e && !e.dead && e.hp > 0 && !!e.body && !e.body.fallen && !e.body.offIsland && e.body.pos.y > -2;
function actors(team) {
  const out = new Set();
  for (const b of ctx.physics?.bodies ?? []) { const a = b.userData?.actor; if (a?.team === team) out.add(a); }
  return [...out];
}
const heroes = () => actors('player').filter((a) => 'reviveProgress' in a);
const enemies = () => actors('enemy').filter(alive);
const near = (list, pos, r) => list.filter((e) => flat(e.body.pos, pos) <= r);

// 按时间表依次执行的小效果（交给法术调度每帧推进，清场时一起丢掉）
function timeline(steps) {
  let t = 0, i = 0;
  return runEffect({
    caster: null, done: false,
    update(dt) { t += dt; while (i < steps.length && steps[i][0] <= t) steps[i++][1](); if (i >= steps.length) this.done = true; },
    dispose() { this.done = true; },
  });
}

const ULTS = {
  master: {
    cast(h) {
      const c = V().copy(h.aimPoint);
      const spots = [c];
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + Math.random() * 0.8, r = 1.8 + Math.random() * 1.4;
        spots.push(V().set(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r));
      }
      timeline(spots.map((p, k) => [k * 0.16, () => runEffect(dropAnvil(p, { by: h.body, caster: h, warn: 0.9, scale: k === 0 ? 1.3 : 1 }))]));
    },
  },
  ahdai: {
    cast(h) {
      const b = h.body;
      castClassicUltVisual('ahdai', b.pos.clone());
      ctx.particles.emit('ring', b.pos, { color: '#29c7ff' });
      ctx.particles.emit('burst', chest(b, V()), { color: '#7fe3ff', count: 46, size: 0.18 });
      for (const a of heroes()) {
        if (a.state === 'downed') { a.revive(h); continue; }
        if (a.state !== 'alive') continue;
        const s = a.body.statuses;
        s.burn = 0; s.wet = Math.max(s.wet ?? 0, 3); a.body.userData.burnBy = null;
        const before = a.hp;
        a.hp = Math.min(a.maxHp, a.hp + ULT.heal);
        if (a.hp > before) { ctx.say(a.body, `+${a.hp - before} ♥`, '#7dff8a', { big: true }); ctx.sfx('heal', a.body.pos, { gap: 200 }); }
        ctx.particles.emit('burst', chest(a.body, V()), { color: '#a8f0ff', count: 18, size: 0.12 });
      }
      for (const e of near(enemies(), b.pos, 6)) {
        const m = e.body.mass ?? 1, d = V().set(e.body.pos.x - b.pos.x, 0, e.body.pos.z - b.pos.z);
        const L = d.length() || 1;
        hit(e.body, { by: b, water: true, impulse: d.multiplyScalar((9 * m) / L).setY(4 * m), stun: 0.6, spell: 'ult-water' });
      }
    },
  },
  ayan: {
    cast(h) {
      const b = h.body;
      castClassicUltVisual('ayan', b.pos.clone());
      explode(V().set(b.pos.x, b.pos.y + 0.6, b.pos.z), { by: b, exclude: b, radius: 5, power: 15, lift: 10, dmg: 3, spell: 'ult-fire', shake: 0.8 });
      timeline([[0.3, () => {
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          explode(V().set(b.pos.x + Math.cos(a) * 4.6, 0.6, b.pos.z + Math.sin(a) * 4.6),
            { by: b, exclude: b, radius: 2.4, power: 9, lift: 8, dmg: 2, smoke: 8, light: 10, shake: 0.25, spell: 'ult-fire' });
        }
      }]]);
    },
  },
  ayuan: {
    ready: (h) => near(enemies(), h.body.pos, 12).length > 0,
    noTarget: '附近没有敌人',
    cast(h) {
      const b = h.body, chain = [], pool = enemies();
      castClassicUltVisual('ayuan', b.pos.clone());
      let from = b.pos;
      for (let k = 0; k < 7; k++) {
        let best = null, bd = k === 0 ? 12 : 7;
        for (const e of pool) { if (chain.includes(e)) continue; const d = flat(e.body.pos, from); if (d <= bd) { bd = d; best = e; } }
        if (!best) break;
        chain.push(best);
        from = best.body.pos;
      }
      timeline(chain.map((e, k) => [k * 0.09, () => {
        if (!alive(e)) return;
        const src = k === 0 ? chest(b, V()) : chest(chain[k - 1].body, V());
        ctx.arcs?.zap(src, chest(e.body, V()), { color: '#fff27a', width: 0.12, life: 0.32 });
        hit(e.body, { by: b, dmg: 2, shock: true, impulse: V().set(0, 3 * (e.body.mass ?? 1), 0), stun: 0.5, spell: 'ult-lightning' });
        ctx.sfx('zap', e.body.pos);
      }]));
    },
  },
};

export const ultReady = (h) => (h?.energy ?? 0) >= ULT.max && !(h.snapCooldown > 0);

// 放大招：能量不够 / 被控 / 没目标时返回 false 且不扣能量
export function tryUlt(h) {
  if (!h?.canAct?.()) return false;
  const u = guestUltimate(h.role?.look) ?? ULTS[h.role?.id];
  if (!u) return false;
  const player = h.body.type === 'player';
  if (h.snapCooldown > 0) {
    if (player) ctx.say(h.body, `响指冷却 ${Math.ceil(h.snapCooldown)} 秒`, '#cccccc');
    return false;
  }
  if (!ultReady(h)) { if (player) ctx.say(h.body, `大招还没攒满 ${Math.floor(h.energy ?? 0)} / ${ULT.max}`, '#cccccc'); return false; }
  if (u.ready && !u.ready(h)) { if (player) ctx.say(h.body, u.noTarget ?? '没有目标', '#cccccc'); return false; }
  h.energy = 0;
  h.ultLock = ULT.lockout;
  if (isSnap(h.role.look)) h.snapCooldown = 45;
  h.computeAimDir?.();
  ctx.say(h.body, `${h.role.ult?.name ?? '大招'}！`, h.role.color ?? '#ffd66e', { big: true });
  h.visual?.kick?.('nova');
  ctx.shake(0.3);
  const look = h.role?.look;
  ctx.sfx(look ? `hero.${look}` : 'ding', h.body.pos);
  u.cast(h);
  ctx.events.emit('ult', { hero: h, id: h.role.id });
  return true;
}

// AI 什么时候放：返回瞄准点（Vector3）或 null
export function aiUltAim(h) {
  const id = h.role?.id, p = h.body.pos;
  const foes = (h.enemies?.length ? h.enemies : enemies()).filter(alive);
  const boss = foes.find((e) => e.kind === 'boss');
  const patient = (h.ultHeld ?? 0) >= ULT.aiPatience; // 等太久了：降低要求
  const crowdNeed = patient ? 1 : 2;
  const look = h.role?.look;
  if (look) {
    if (isSnap(look)) return boss || foes.length >= crowdNeed ? p : null;
    if (look === 'xuewang' && heroes().some(ally => ally.state === 'alive' && ally.hp <= ally.maxHp-2)) return p;
    if (look === 'zhuzhuxia') return heroes().some(ally => near(foes,ally.body.pos,3.5).length) ? p : null;
    const radius = {maodie_maid:4.5, xuewang:5, lubi:6, gugugaga:7}[look];
    if (radius) return near(foes,p,radius).length >= crowdNeed || (boss && flat(boss.body.pos,p) <= radius) ? p : null;
    if (look === 'snowbell') {
      const candidates = near(foes,p,race.length+race.radius);
      const finish = V();
      let best = null, bestScore = 0;
      for (const foe of candidates) {
        finish.subVectors(foe.body.pos,p).setY(0).normalize().multiplyScalar(race.length).add(p);
        const group = near(candidates,finish,race.radius);
        const score = group.length + (boss && group.includes(boss) ? 2 : 0);
        if (score > bestScore) { bestScore = score; best = foe.body.pos; }
      }
      if (bestScore >= crowdNeed) return best;
      if (candidates.includes(boss)) return boss.body.pos;
      return patient ? candidates[0]?.body.pos ?? null : null;
    }
    for (const foe of near(foes,p,look === 'maodie' ? 7 : 11)) {
      const center = foe.body.pos;
      if (look === 'nailong' && heroes().some(ally => ally !== h && flat(ally.body.pos,center) <= 4.2)) continue;
      if (foe === boss || near(foes,center,3.5).length >= crowdNeed) return center;
    }
    return null;
  }
  if (id === 'ahdai') {
    const team = heroes();
    const need = team.some((a) => a.state === 'downed') || team.filter((a) => a.state === 'alive' && a.hp <= 2).length >= 2 || h.hp <= 1
      || (patient && team.some((a) => a.state === 'alive' && a.hp < a.maxHp));
    return need ? p : null;
  }
  if (id === 'ayan') {
    // 外圈 6 个爆炸在 4.6 米处、半径 2.4，整圈能打到 7 米；等太久了就按整圈范围找目标
    const reach = patient ? 7 : 5;
    return near(foes, p, reach).length >= crowdNeed || (boss && flat(boss.body.pos, p) <= (patient ? 6 : 4)) ? p : null;
  }
  if (id === 'ayuan') return near(foes, p, 12).length >= crowdNeed || (boss && flat(boss.body.pos, p) <= 12) ? p : null;
  // 师父：挑一个扎堆（或 Boss）而且附近没有队友的位置砸。
  // 倒地的、正在救人的队友躲不开，始终留 2.6 米；其余队友等太久了只留 1.4 米（铁砧有 0.9 秒预警圈）
  const mates = heroes().filter((a) => a !== h && a.state !== 'falling');
  const gap = (a) => (a.state === 'downed' || a.rescuing ? 2.6 : patient ? 1.4 : 2.6);
  for (const e of near(foes, p, 11)) {
    const crowd = near(foes, e.body.pos, 3.5).length;
    if ((crowd >= crowdNeed || e === boss) && !mates.some((a) => flat(a.body.pos, e.body.pos) < gap(a))) return e.body.pos;
  }
  return null;
}

let inited = false;
export function initUltimates() {
  if (inited) return;
  inited = true;
  const gain = (a, n) => {
    if (!a || a.team !== 'player' || a.energy === undefined || !(n > 0) || (a.ultLock ?? 0) > 0) return;
    const before = a.energy;
    a.energy = Math.min(ULT.max, a.energy + n);
    if (a.body?.type === 'player' && a.energy > before) {
      if (before < ULT.max && a.energy >= ULT.max) ctx.sfx('ready', a.body.pos);
      else if (Math.floor(before / (ULT.max / 4)) < Math.floor(a.energy / (ULT.max / 4))) ctx.sfx('energy', a.body.pos);
    }
  };
  ctx.events.on('damage', ({ victim, by, dmg }) => {
    if (victim?.team!=='enemy' || !(dmg>0)) return;
    const actor=by?.userData?.actor;
    let amount=dmg*ULT.perDamage;
    if (actor?.role?.look==='postcoon' && actor.talentState && !(actor.ultLock>0) && actor.energy<ULT.max &&
        ctx.physics.time>=(actor.talentState.nextDelivery ?? 0) && flat(by.pos,victim.body.pos)>=7) {
      amount++;
      actor.talentState.nextDelivery=ctx.physics.time+3;
    }
    gain(actor,amount);
  });
  ctx.events.on('enemyKilled', ({by})=>{
    const actor=by?.userData?.actor ?? by;
    if (actor?.state!=='alive' || !actor.talentState) return;
    if (actor.role.look==='spring' && actor.ultLock<=0 && actor.snapCooldown>0) {
      actor.snapCooldown=Math.max(0,actor.snapCooldown-1);
    }
    if (actor.role.look==='berry' && ++actor.talentState.kills>=5) {
      actor.talentState.kills=0;
      const point=actor.body.pos.clone();
      const height=actor.physics.groundAt(point.x,point.z);
      if (Number.isFinite(height)) point.y=height;
      strawberry(point);
      ctx.say(actor.body,actor.role.trait,actor.role.color);
    }
  });
  ctx.events.on('revive', ({ hero, by }) => { if (by && by !== hero) gain(by, ULT.perRevive); });
}
