// 元素石玩法（world/elementStones.js 只管画面，这里管充能和释放）。
// 充能：默认 15 秒自动充满；石头 3 米内每站一个活着的我方角色（玩家 / AI 队友），充能速度 +100%；
//   同元素法术打进石头的判定范围 +20%，每块石头 0.5 秒最多算一次。判定范围是只给法术用的圆柱（不进物理），人和怪照样从石头下面走过去；
//   弹道法术等弹道真正飞进圆柱才算；喷火 / 雷电 / 激光这类即时法术按施法方向的射线和落点算；冰面、带电水洼、火径落到石头脚下也算（每片一次）；
//   院长的元素技能同样会帮石头充能。
// 老院长狂怒后会污染离自己最近的石头（corruptStone）：停止充能、变暗紫色；我方任意法术打中一下就净化（purifyStone），院长倒下全部净化。
// 充满立刻自动释放，再从 0 重新充。进度画在石座的 10 道分格上，石头越满越亮（elementStones.js 读 charge / burst）。
// 释放只打敌人、只给我方加益处：元素石的伤害不会落到玩家和队友身上。
//   火 烈焰新星：6 米内敌人点燃、推开（湿身的点不着）
//   雷 雷暴连锁：离石头最近的 5 只敌人连锁闪电，各 1 伤害；湿身的僵直 1.5 秒（干的 0.6 秒）
//   水 治愈涌泉：活着的我方各回 1 血、灭火；6 米内敌人全部打湿（接着放雷石正好）
//   石 石甲震地：活着的我方全员套上石甲护盾（挡 1 次伤害，6 秒）；4 米内敌人震飞，各 1 伤害
import * as THREE from 'three';
import { ctx, hit, flash, chest } from './core.js';
import { projectiles } from './projectile.js';
import { healPickup } from '../studentProfiles.js';
import { rock as rockSpell } from './single.js';

export const STONE_POWER = { time: 15, near: 3, hitGain: 0.2, hitCd: 0.5, sensorR: 1.3, sensorTop: 4.2, enabled: true };
const COLOR = { fire: '#ff7a3a', lightning: '#ffe14a', water: '#6fdcff', rock: '#ffb862' };
const NAME = { fire: '火石爆发！烈焰新星', lightning: '雷石爆发！雷暴连锁', water: '水石爆发！治愈涌泉', rock: '石石爆发！石甲震地' };
const SFX = { fire: 'stoneFire', lightning: 'stoneZap', water: 'stoneWater', rock: 'stoneRock' };
const WAVE = { fire: 6, lightning: 3, water: 6, rock: 4 };
const ZONE_EL = { fire: ['fire'], ice: ['water'], shock: ['water', 'lightning'] };
const TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const P = new THREE.Vector3(), Q = new THREE.Vector3();
const rnd = (a, b) => a + (b - a) * Math.random();
let run = (a) => a;

const stones = () => (STONE_POWER.enabled && ctx.world?.stones?.stones) || [];
const has = (key, id) => !!key && key.split('+').includes(id);
const flat = (st, x, z) => Math.hypot(x - st.x, z - st.z);
const centerOf = (st) => V(st.x, st.pivot.position.y, st.z);

function allies() {
  const out = [];
  for (const b of ctx.physics.bodies) {
    const a = b.userData.actor;
    if (a && a.team === 'player' && a.maxHp && a.state === 'alive' && !b.fallen) out.push(a);
  }
  return out;
}

function enemies() {
  const out = [];
  for (const b of ctx.physics.bodies) {
    const a = b.userData.actor;
    if (a && a.team === 'enemy' && !a.dead && !a.downed && !(a.hp <= 0) && !b.fallen && !b.offIsland) out.push(a);
  }
  return out;
}

// 同元素法术打中：+20%，每块石头 0.5 秒最多算一次
function bump(st) {
  if (st.corrupt) return false;
  const now = ctx.physics.time;
  if (now - (st.lastHit ?? -Infinity) < STONE_POWER.hitCd) return false;
  st.lastHit = now;
  st.charge = Math.min(1, (st.charge ?? 0) + STONE_POWER.hitGain);
  st.burst = Math.max(st.burst ?? 0, 0.35);
  ctx.particles.emit('spark', centerOf(st), { color: COLOR[st.id], count: 10 });
  ctx.sfx('stoneUp', centerOf(st));
  return true;
}

// 打中石头：被院长污染的石头，我方任意法术打一下就净化；干净的石头只认同元素（调用方已经筛过）
function touch(st, by) {
  if (!st.corrupt) return bump(st);
  const a = by?.userData?.actor ?? by;
  if (a?.team === 'player') purifyStone(st, a);
  return false;
}

// 石头判定圆柱和一条贴地射线（起点 o、方向 d、长 len、半宽 w）是否相交
function onLine(st, ox, oz, dx, dz, len, w) {
  const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
  const px = st.x - ox, pz = st.z - oz, t = Math.max(0, Math.min(len, px * ux + pz * uz));
  return Math.hypot(px - ux * t, pz - uz * t) < w + STONE_POWER.sensorR;
}

export function initStonePower(o = {}) {
  if (o.run) run = o.run;
  const SR = STONE_POWER.sensorR;
  ctx.events.on('cast', (e) => {
    const c = e.caster, b = c?.body;
    if (e.backfire || !b) return;
    for (const st of stones()) {
      if (!st.corrupt && !has(e.key, st.id)) continue;
      if (e.mode === 'nova') { if (flat(st, b.pos.x, b.pos.z) < 4 + SR) touch(st, c); continue; }
      if (e.shots) continue; // 放出了弹道：等弹道真正飞进判定范围再算（updateStonePower）
      const ap = c.aimPoint, d = c.aimDir;
      if ((ap && flat(st, ap.x, ap.z) < 1.2 + SR) || (d && onLine(st, b.pos.x, b.pos.z, d.x, d.z, 10, 0.5))) touch(st, c);
    }
  });
  // 喷火是持续施法：每次结算扇形都算一下（0.5 秒冷却兜底）
  ctx.events.on('fireCone', (e) => {
    for (const st of stones()) {
      if (st.id !== 'fire' && !st.corrupt) continue;
      const dx = st.x - e.origin.x, dz = st.z - e.origin.z, d = Math.hypot(dx, dz);
      if (d < e.range + SR && (d < SR || (dx * e.dir.x + dz * e.dir.z) / d > Math.cos(e.halfAngle + 0.3))) touch(st, e.by);
    }
  });
  ctx.events.on('explode', (e) => {
    for (const st of stones()) if ((st.corrupt || (e.fire && st.id === 'fire')) && flat(st, e.pos.x, e.pos.z) < (e.radius ?? 2) + SR) touch(st, e.by);
  });
}

export function updateStonePower(dt) {
  const list = stones();
  if (!list.length) return;
  const SR = STONE_POWER.sensorR;
  // 弹道飞进判定圆柱：每颗弹道对每块石头只算一次，弹道照常继续飞
  for (const p of projectiles) {
    if (!p.castKey || p.done) continue;
    for (const st of list) {
      if ((!st.corrupt && !has(p.castKey, st.id)) || p.stoneHits?.has(st.id)) continue;
      if (flat(st, p.pos.x, p.pos.z) > SR + p.radius || p.pos.y > STONE_POWER.sensorTop) continue;
      (p.stoneHits ??= new Set()).add(st.id);
      touch(st, p.o.caster);
    }
  }
  // 地面区域（冰面 / 带电水洼 / 火径）落到石头脚下：每片对每块石头算一次
  for (const z of ctx.physics.zones) {
    const els = ZONE_EL[z.type];
    if (!els || z.dead) continue;
    for (const st of list) {
      if (!els.includes(st.id) || z.stoneHits?.has(st.id) || flat(st, z.x, z.z) > z.radius + SR) continue;
      (z.stoneHits ??= new Set()).add(st.id);
      bump(st);
    }
  }
  const team = allies();
  for (const st of list) {
    let n = 0;
    for (const a of team) if (flat(st, a.body.pos.x, a.body.pos.z) < STONE_POWER.near) n++;
    st.near = n;
    if (st.corrupt) continue; // 被院长污染：停止充能，等我方法术打一下净化
    st.charge = Math.min(1, (st.charge ?? 0) + (dt * (1 + n)) / STONE_POWER.time);
    if (st.charge >= 1 - 1e-9) { st.charge = 0; release(st); }
  }
}

export function clearStonePower() {
  for (const st of ctx.world?.stones?.stones ?? []) { st.charge = 0; st.lastHit = -Infinity; st.burst = 0; st.near = 0; st.corrupt = false; }
}

// 地面一圈元素色冲击波
function wave(st, color, r) {
  const n = 48, speed = r * 2.2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a);
    ctx.particles.spawn({ pos: P.set(st.x + c * 0.9, 0.12, st.z + s * 0.9), vel: Q.set(c * speed, 0.3, s * speed), life: 0.5, size: 0.26, sizeEnd: 0.5, color, drag: 1.2, glow: true });
  }
  ctx.particles.emit('ring', P.set(st.x, 0.05, st.z), { color });
}

function release(st) {
  st.burst = 1;
  const color = COLOR[st.id], at = centerOf(st);
  ctx.say(V(st.x, at.y + 1.8, st.z), NAME[st.id], color, { big: true });
  ctx.shake(0.3);
  ctx.sfx(SFX[st.id], at);
  flash(at, color, 30, 0.5, 14);
  wave(st, color, WAVE[st.id]);
  EFFECT[st.id](st, at);
  ctx.events.emit('stoneRelease', { id: st.id, x: st.x, z: st.z });
}

const EFFECT = {
  fire(st) {
    for (const e of enemies()) {
      const b = e.body, dx = b.pos.x - st.x, dz = b.pos.z - st.z, d = Math.hypot(dx, dz);
      if (d > 6 + b.radius) continue;
      const m = Math.sqrt(b.mass), k = m / Math.max(0.5, d);
      hit(b, { by: null, dmg: 1, fire: true, impulse: V(dx * k * 8, 4 * m, dz * k * 8), stun: 0.5, spell: 'stone-fire' });
    }
    for (let i = 0; i < 36; i++) {
      const a = rnd(0, TAU), r = rnd(1, 6);
      ctx.particles.spawn({ pos: P.set(st.x + Math.cos(a) * r, 0.2, st.z + Math.sin(a) * r), vel: Q.set(0, rnd(2, 4.5), 0), life: rnd(0.4, 0.8), size: 0.2, sizeEnd: 0.03, color: Math.random() < 0.5 ? '#ff7a2a' : '#ffc24a', glow: true });
    }
  },
  lightning(st, at) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      ctx.arcs.zap(at, V(st.x + Math.cos(a) * 2.2, 0.05, st.z + Math.sin(a) * 2.2), { color: '#fff6a8', width: 0.05, life: 0.25 });
    }
    const list = enemies().map((e) => ({ e, d: flat(st, e.body.pos.x, e.body.pos.z) })).sort((a, b) => a.d - b.d).slice(0, 5);
    let from = at;
    for (const { e } of list) {
      const to = chest(e.body, V());
      ctx.arcs.zap(from, to, { color: '#fff27a', width: 0.09, life: 0.35 });
      hit(e.body, { by: null, dmg: 1, shock: true, impulse: V(0, 2 * Math.sqrt(e.body.mass), 0), stun: 0.3, spell: 'stone-lightning' });
      from = to;
    }
  },
  water(st) {
    for (const a of allies()) {
      const b = a.body;
      b.statuses.burn = 0;
      if (a.hp < a.maxHp) {
        const before = a.hp;
        healPickup(a,1);
        ctx.say(b, `+${a.hp-before} 血`, '#7fe9ff');
        ctx.sfx('heal', b.pos, { gap: 200 });
      }
      ctx.particles.emit('splash', V(b.pos.x, b.pos.y + 0.2, b.pos.z), { strength: 3 });
    }
    for (const e of enemies()) if (flat(st, e.body.pos.x, e.body.pos.z) < 6 + e.body.radius) hit(e.body, { by: null, dmg: 0, water: true, spell: 'stone-water' });
    ctx.particles.emit('splash', V(st.x, 0.1, st.z), { strength: 8 });
  },
  rock(st) {
    // 借用石头法术右键的石甲护盾（环绕碎石 + HUD 护盾格）。它施放时会把身边的东西震开，这里临时关掉，免得把队友震晕
    const ph = ctx.physics;
    ph.radialImpulse = () => [];
    try { for (const a of allies()) run(rockSpell(a, V(0, 0, 1), 'nova')); } finally { delete ph.radialImpulse; }
    for (const e of enemies()) {
      const b = e.body, dx = b.pos.x - st.x, dz = b.pos.z - st.z, d = Math.hypot(dx, dz);
      if (d > 4 + b.radius) continue;
      const m = Math.sqrt(b.mass), k = m / Math.max(0.5, d);
      hit(b, { by: null, dmg: 1, heavy: true, impulse: V(dx * k * 10, 7 * m, dz * k * 10), stun: 0.8, spell: 'stone-rock' });
    }
    ctx.particles.emit('land', V(st.x, 0, st.z), { radius: 1.6, strength: 10 });
  },
};

// 老院长狂怒后污染元素石（entities/boss.js）：停止充能、变成暗紫色，我方任意法术打一下就净化
export function corruptStone(st) {
  if (!st || st.corrupt) return false;
  st.corrupt = true;
  st.burst = 1;
  const at = centerOf(st);
  ctx.particles.emit('smoke', at, { count: 16, size: 0.4, colors: ['#4a2a6e', '#7b3fc4'] });
  ctx.say(V(st.x, at.y + 1.8, st.z), '元素石被污染了！打它一下净化', '#c18cff', { big: true });
  ctx.sfx('corrupt', at);
  ctx.events.emit('stoneCorrupt', { id: st.id });
  return true;
}

export function purifyStone(st, by = null, quiet = false) {
  if (!st?.corrupt) return false;
  st.corrupt = false;
  st.burst = 1;
  if (quiet) return true;
  const at = centerOf(st);
  ctx.particles.emit('burst', at, { color: COLOR[st.id], count: 24, size: 0.14 });
  ctx.say(V(st.x, at.y + 1.8, st.z), '净化！', COLOR[st.id], { big: true });
  ctx.sfx('purify', at);
  ctx.events.emit('stonePurify', { id: st.id, by });
  return true;
}
