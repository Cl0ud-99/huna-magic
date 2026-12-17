// 法术总调度：14 种元素组合（与按键顺序无关）× 左键前放 / 右键自放；湿身搓雷反噬；冷却；过载惩罚；区域伤害；通用状态特效
// 玩家、学徒阿呆、怪物与院长都通过 castSpell(caster, elements, mode, aimDir) 施法。
// caster 接口：{ body, aimDir, aimPoint?, castOrigin?(out) }
import * as THREE from 'three';
import { SPELL_BOOK } from './config.js';
import { comboCooldown } from './studentTalents.js';
import { ctx, initCore, updateCore, clearCore, comboKey, hit, chest } from './spells/core.js';
import { Arcs } from './spells/arcs.js';
import { projectiles } from './spells/projectile.js';
import { initStonePower, updateStonePower, clearStonePower, STONE_POWER } from './spells/stonePower.js';

export { STONE_POWER };
import { updateZoneFx, clearZoneFx } from './spells/zoneFx.js';
import * as single from './spells/single.js';
import { bigFireball, iceRink, crazyBall } from './spells/combosA.js';
import { anvilSpell, dropAnvil } from './spells/anvil.js';
import { steamCannon, laser } from './spells/combosB.js';
import { bowling, shockPuddle, magnet } from './spells/combosC.js';
import { mudBall } from './spells/mud.js';
import { overload as overloadPenalty } from './spells/overload.js';
import { updateSheep, clearSheep } from './entities/sheep.js';
import { updateChickens, clearChickens } from './entities/chickens.js';

export { ctx as spellCtx, hit, comboKey, dropAnvil };

const TABLE = {
  fire: single.fire, water: single.water, lightning: single.lightning, rock: single.rock,
  'fire+fire': bigFireball, 'water+water': iceRink, 'lightning+lightning': crazyBall, 'rock+rock': anvilSpell,
  'fire+water': steamCannon, 'fire+lightning': laser, 'fire+rock': bowling,
  'water+lightning': shockPuddle, 'water+rock': mudBall, 'lightning+rock': magnet,
};
const active = [];
const tmp = new THREE.Vector3();
const tmp2 = new THREE.Vector3();
const rnd = (a, b) => a + (b - a) * Math.random();

export function initSpells({ scene, physics, particles, world, shake, say, sfx, hitStop }) {
  initCore({ scene, physics, particles, world, shake: shake ?? (() => {}), say: say ?? (() => {}), sfx: sfx ?? (() => {}), hitStop: hitStop ?? (() => {}), arcs: new Arcs(scene) });
  // 区域伤害：带电水洼每秒电一下（湿身 1.5 秒抽搐），火径进入时烫一下
  const onZone = (enter) => ({ zone, body }) => {
    if (zone.type === 'shock') hit(body, { by: zone.by ?? null, dmg: 1, shock: true, spell: 'water+lightning' });
    else if (zone.type === 'fire' && enter && body.userData.actor) hit(body, { by: zone.by ?? null, dmg: 1, spell: 'fire-trail' });
  };
  physics.on('zoneEnter', onZone(true));
  physics.on('zoneTick', onZone(false));
  // 元素石：充能 / 释放（spells/stonePower.js）；石甲护盾这类持续效果交给这里的调度推进
  initStonePower({ run: (a) => { if (a) active.push(a); return a; } });
}

export const spellInfo = (elements) => SPELL_BOOK[comboKey(elements)] ?? null;

export function spellReady(caster, elements) {
  if (!elements.length) return true;
  return (caster.cooldowns?.[comboKey(elements)] ?? 0) <= ctx.physics.time;
}

export function castSpell(caster, elements, mode, aimDir) {
  const b = caster.body;
  if (!elements.length) {
    ctx.particles.emit('smoke', chest(b, tmp), { count: 5, size: 0.14, colors: ['#ffffff', '#ece6f2'] });
    ctx.say(b, '……空的？', '#d8d2e6');
    ctx.sfx('fizzle', b.pos);
    return false;
  }
  const key = comboKey(elements);
  const book = SPELL_BOOK[key];
  const fn = TABLE[key];
  if (!fn) return false;
  caster.cooldowns ??= {};
  if ((caster.cooldowns[key] ?? 0) > ctx.physics.time) {
    ctx.say(b, '冷却中…', '#cccccc');
    return false;
  }
  const backfire = key.includes('lightning') && b.statuses.wet > 0;
  const factor = comboCooldown(caster,key,ctx.physics.time,backfire);
  caster.cooldowns[key] = ctx.physics.time + (book?.cd ?? 0.5) * (caster.perks?.cdMul ?? 1) * factor;
  const dir = tmp2.copy(aimDir ?? caster.aimDir ?? tmp.set(0, 0, 1));
  if (mode === 'nova') dir.y = 0;
  if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
  dir.normalize();
  // 湿身搓雷：电流先走自己，抽搐 1.5 秒并打断施法
  if (backfire) {
    hit(b, { by: b, dmg: 1, shock: true, spell: 'backfire' });
    ctx.arcs.zap(chest(b, tmp), tmp.clone().add(new THREE.Vector3(0, 1.2, 0)), { width: 0.06, life: 0.2 });
    ctx.sfx('zap', b.pos);
    ctx.events.emit('cast', { caster, key, mode, name: book?.name, backfire: true });
    return true;
  }
  // 结算期间新建的弹道记下是哪个法术（元素石按它判断同元素），shots = 这次放出了几颗弹道
  ctx.castKey = key;
  ctx.castShots = 0;
  const a = fn(caster, dir.clone(), mode);
  ctx.castKey = null;
  if (a) active.push(a);
  ctx.events.emit('cast', { caster, key, mode, name: book?.name, shots: ctx.castShots, channel: a?.channel ? a : null });
  return true;
}

export function overload(caster, forced) {
  const a = overloadPenalty(caster, forced);
  if (a) active.push(a);
}

// 交给法术调度每帧推进的效果（大招的时间表、铁砧等），清场时一起 dispose
export function runEffect(a) {
  if (a) active.push(a);
  return a;
}

export function forEachSpellAnchor(visit) {
  for (const shot of projectiles) {
    const owner = shot.o.caster?.userData?.actor;
    if (owner?.seat) visit(owner.seat, shot.pos, shot.radius);
  }
  for (const effect of active) {
    const point = effect.anchor;
    if (effect.caster?.seat && point) visit(effect.caster.seat, point, 0);
  }
  for (const zone of ctx.physics.zones) {
    const owner = zone.by?.userData?.actor;
    if (owner?.seat && !zone.dead && zone.type !== 'fire') visit(owner.seat, zone, 0);
  }
}

export function updateSpells(dt) {
  for (let i = active.length - 1; i >= 0; i--) {
    const a = active[i];
    const c = a.caster;
    // 持续施法（喷火 / 激光）被电击、变羊、倒地打断
    if (a.channel && c && (c.dead || c.body.fallen || c.body.offIsland || c.body.statuses.squashed > 0 || c.body.statuses.shock > 0 || c.body.statuses.sheep > 0 || c.downed || c.state === 'falling')) a.dispose();
    if (!a.done) a.update(dt);
    if (a.done) active.splice(i, 1);
  }
  for (const p of [...projectiles]) p.update(dt);
  updateStonePower(dt);
  updateZoneFx(dt);
  updateChickens(dt);
  updateSheep(dt);
  statusFx(dt);
  ctx.arcs.update(dt);
  updateCore(dt);
}

// 非法师模型实体（怪物 / 油桶 / 木箱 / 小鸡）的通用状态特效：电弧、火苗黑烟、滴水
function statusFx(dt) {
  const { physics, particles, arcs } = ctx;
  for (const b of physics.bodies) {
    if (b.userData.actor?.ownFx) continue;
    const s = b.statuses;
    if (s.shock > 0 && Math.random() < 0.6) {
      chest(b, tmp);
      arcs.zap(tmp, tmp2.set(tmp.x + rnd(-0.6, 0.6), tmp.y + rnd(-0.5, 0.6), tmp.z + rnd(-0.6, 0.6)), { color: '#ffe135', width: 0.03, life: 0.06, branches: false });
    }
    if (s.burn > 0 && Math.random() < 0.7) {
      tmp.set(b.pos.x + rnd(-0.6, 0.6) * b.radius, b.pos.y + b.height * rnd(0.6, 1), b.pos.z + rnd(-0.6, 0.6) * b.radius);
      particles.spawn({ pos: tmp, vel: tmp2.set(rnd(-0.3, 0.3), rnd(1.2, 2.2), rnd(-0.3, 0.3)), life: rnd(0.3, 0.5), size: 0.16, sizeEnd: 0.03, color: Math.random() < 0.5 ? '#ff7a2a' : '#ffc24a', glow: true });
      if (Math.random() < 0.15) particles.emit('smoke', tmp, { count: 1, size: 0.14 });
    }
    if (s.wet > 0 && Math.random() < dt * 4) particles.emit('drip', tmp.set(b.pos.x, b.pos.y + b.height * 0.5, b.pos.z));
  }
}

export function clearSpells() {
  for (const a of active) a.dispose();
  active.length = 0;
  for (const p of [...projectiles]) p.dispose();
  clearStonePower();
  clearZoneFx();
  clearChickens();
  clearSheep();
  ctx.arcs.clear();
  clearCore();
}
