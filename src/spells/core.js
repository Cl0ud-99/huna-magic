// 法术共享核心：上下文、6 盏复用点光源池、闪光、统一受击结算 hit()、通用爆炸 explode()、水域导电 conduct()
import * as THREE from 'three';
import { ELEMENT_ORDER, PROPS_FX } from '../config.js';
import { atZoneHeight, inZone } from '../physics/zones.js';

class Emitter {
  constructor() { this.map = new Map(); }
  on(t, fn) {
    if (!this.map.has(t)) this.map.set(t, []);
    const list = this.map.get(t);
    list.push(fn);
    return () => { const index = list.indexOf(fn); if (index >= 0) list.splice(index, 1); };
  }
  emit(t, d) { const l = this.map.get(t); if (l) for (const fn of l) fn(d); }
}

// scene / physics / particles / world / arcs / shake / say(target, text, color) 由 initSpells 注入
// sfx(name, pos, opts) / hitStop(seconds) 由第 4 轮 audio.js 与 main.js 注入，默认空实现
export const ctx = { events: new Emitter(), shake: () => {}, say: () => {}, sfx: () => {}, hitStop: () => {} };
const lights = [];
const flashes = [];
const tmp = new THREE.Vector3();
const tmp2 = new THREE.Vector3();

export function initCore(o) {
  Object.assign(ctx, o);
  // 预先创建 6 盏点光源并常驻场景（强度 0），借用/归还而不 new，避免着色器重编译卡顿
  for (let i = 0; i < 6; i++) {
    const light = new THREE.PointLight('#ffffff', 0, 9, 2);
    o.scene.add(light);
    lights.push({ light, busy: false });
  }
}

export function grabLight(color, intensity = 6, distance = 9) {
  const s = lights.find((l) => !l.busy);
  if (!s) return null;
  s.busy = true;
  s.light.color.set(color);
  s.light.intensity = intensity;
  s.light.distance = distance;
  return s;
}

export function releaseLight(s) {
  if (!s) return;
  s.busy = false;
  s.light.intensity = 0;
}

// 一次性闪光：借灯 → 平方衰减 → 自动归还
export function flash(pos, color, intensity = 20, life = 0.35, distance = 11) {
  const s = grabLight(color, intensity, distance);
  if (!s) return;
  s.light.position.copy(pos);
  flashes.push({ s, t: 0, life, intensity });
}

export function updateCore(dt) {
  for (let i = flashes.length - 1; i >= 0; i--) {
    const f = flashes[i];
    f.t += dt;
    const k = 1 - f.t / f.life;
    if (k <= 0) { releaseLight(f.s); flashes.splice(i, 1); continue; }
    f.s.light.intensity = f.intensity * k * k;
  }
}

export function clearCore() {
  for (const f of flashes) releaseLight(f.s);
  flashes.length = 0;
  for (const l of lights) releaseLight(l);
}

export function comboKey(elements) {
  return elements.map((e) => e.id ?? e).sort((a, b) => ELEMENT_ORDER.indexOf(a) - ELEMENT_ORDER.indexOf(b)).join('+');
}

// 韧性：控制时长倍率（头目 0.5 → 只吃一半，老院长 0.7 → 只吃 30%）
export const ctrlScale = (body) => 1 - Math.min(1, Math.max(0, body?.tenacity ?? 0));

export const chest = (b, out = tmp2) => out.set(b.pos.x, b.pos.y + b.height * 0.55, b.pos.z);

// 统一受击结算：元素状态互斥 / 油桶引信 / 木箱碎裂 / 冲量 / 交给角色自己结算伤害（第 3 轮）
// h = { by, dmg, fire, water, shock, heavy, blast, laser, impulse, stun, spell }
export function hit(body, h) {
  if (!body || body.userData.actor?.dead) return;
  if (body.userData.actor?.monsterGuard?.intercept(h)) return;
  if (body.userData.actor?.blocksHit?.(h)) return;
  const attacker = h.by?.userData?.actor;
  if (body.userData.actor?.team==='enemy') {
    if (attacker?.role?.look==='xuewang_ball' && h.water) body.chillUntil=ctx.physics.time+1.5;
    if (attacker?.role?.look==='leopard' && h.dmg>0 && body.statuses.wet>0 && attacker.talentState &&
        ctx.physics.time >= (attacker.talentState.nextHunt ?? 0)) {
      attacker.talentState.nextHunt=ctx.physics.time+2;
      h={...h,dmg:h.dmg+1};
    }
  }
  if (h.fire && h.dmg > 0 && attacker?.perks?.fireBonus && h.by !== body) h = { ...h, dmg: h.dmg + attacker.perks.fireBonus };
  if (attacker && body.userData.actor && h.by !== body) {
    body.userData.lastBy = attacker;
    body.userData.lastByTime = ctx.physics.time;
  }
  const s = body.statuses;
  const { particles } = ctx;
  if (h.water) {
    const wasBurn = s.burn > 0, wasWet = s.wet > 0;
    body.userData.burnBy = null;
    if (wasBurn) particles.emit('smoke', chest(body), { count: 6, size: 0.25, colors: ['#ffffff', '#eef4ff'] });
    s.burn = 0;
    s.wet = Math.max(s.wet, 3);
    if (wasBurn) ctx.sfx('extinguish', body.pos, { gap: 180 });
    else if (!wasWet && body.userData.actor) ctx.sfx('wet', body.pos, { gap: 220 });
  }
  if (h.fire) {
    if (s.wet > 0) {
      s.wet = 0; // 湿身挡下一次点火，冒一股白汽
      particles.emit('smoke', chest(body), { count: 8, size: 0.28, colors: ['#ffffff', '#f1f4ff'] });
      ctx.sfx('extinguish', body.pos, { gap: 180 });
    } else {
      s.burn = Math.max(s.burn, 2.5);
      body.userData.burnBy = h.by ?? body.userData.burnBy ?? null;
    }
  }
  let shocked = false;
  if (h.shock) {
    shocked = true;
    const wet = s.wet > 0;
    // 水电僵直（湿身被电 1.5 秒）：我方角色 WET_SHOCK_GUARD 秒内只吃一次，免得站在漏电水洼里 / 连续导电被控到死。
    // 保护期内再被电：照样掉血、冒电火花，只是不僵直
    const ally = !!body.userData.actor && body.userData.actor.team !== 'enemy';
    const now = ctx.physics.time ?? 0;
    if (!(wet && ally && now < (body.wetShockUntil ?? -Infinity))) {
      s.shock = Math.max(s.shock, (wet ? 1.5 : 0.6) * ctrlScale(body));
      if (wet && ally) body.wetShockUntil = now + WET_SHOCK_GUARD;
      if (wet && body.type !== 'barrel' && body.type !== 'crate') ctx.say(body, '潮湿导电！', '#ffe135');
      ctx.sfx('shock', body.pos, { gap: 180 });
    }
    ctx.arcs?.burst(chest(body), wet ? 5 : 3);
  }
  if (h.impulse) {
    const prevStun = body.stun ?? 0;
    ctx.physics.applyImpulse(body, h.impulse, h.stun ?? 0.45);
    if (body.userData.actor?.team === 'player' && (h.stun ?? 0) >= 0.25 && prevStun <= 0) {
      ctx.sfx('stun', body.pos, { gap: 350 });
    }
  }
  const prop = body.userData.prop;
  if (prop && !prop.dead) {
    if (prop.kind === 'barrel' && (h.fire || shocked || h.blast || h.laser)) ctx.world.props.ignite(prop, h.by);
    else if (prop.kind === 'crate' && (h.heavy || h.blast)) ctx.world.props.shatter(prop, h.impulse);
  }
  body.userData.actor?.onHit?.(h);
  ctx.events.emit('hit', { body, ...h });
  if (h.blast && h.by && body.userData.actor?.hp <= 0) ctx.events.emit('barrelKillCredit', { victim: body, by: h.by });
}

// 通用爆炸：径向击飞（距离钳位 + 速度上限在 physics.radialImpulse 内）+ 引燃 + 碎箱 + 闪光 + 震屏
export function explode(pos, o = {}) {
  const { physics, particles } = ctx;
  const radius = o.radius ?? PROPS_FX.blastRadius;
  const color = o.color ?? '#ff8a2a';
  particles.emit('burst', pos, { color, count: 40, size: 0.2 });
  particles.emit('burst', pos, { color: '#fff1b0', count: 16, size: 0.14 });
  particles.emit('smoke', pos, { count: o.smoke ?? 22, size: 0.4, speed: 2.6 });
  particles.emit('spark', pos, { count: 18 });
  particles.emit('ring', tmp.set(pos.x, Math.max(pos.y - 0.4, ctx.world.groundAt(pos.x, pos.z) === -Infinity ? pos.y : 0), pos.z), { color });
  flash(tmp.copy(pos).setY(pos.y + 0.8), color, o.light ?? 26, 0.45, radius * 2.6);
  ctx.shake(o.shake ?? 0.5);
  const hits = physics.radialImpulse(tmp.copy(pos), radius, o.power ?? PROPS_FX.blastPower, o.lift ?? PROPS_FX.blastLift, o.exclude ?? null);
  for (const { body, falloff } of hits) {
    hit(body, { by: o.by ?? null, dmg: Math.max(1, Math.round((o.dmg ?? 2) * falloff + 0.3)), fire: o.fire ?? true, blast: o.ignite ?? true, heavy: true, spell: o.spell ?? 'explosion' });
  }
  ctx.world.fountain?.ripple(pos.x, pos.z, 1.5);
  ctx.events.emit('explode', { pos: pos.clone(), by: o.by ?? null, hits, radius, dmg: o.dmg ?? 2, fire: o.fire ?? true, spell: o.spell ?? 'explosion' });
  return hits;
}

const WET_SHOCK_GUARD = 3; // 水电僵直保护期（秒）

// 雷电落点若在喷泉或带电水洼里：电弧沿整片水域瞬间传导
export function conduct(pos, by) {
  const { physics } = ctx;
  const water = Number.isFinite(physics.groundAt(pos.x, pos.z))
    ? physics.waters.find(pool => (pos.x - pool.x) ** 2 + (pos.z - pool.z) ** 2 < pool.radius ** 2 && pos.y < pool.surfaceY + .8)
    : null;
  const puddles = physics.zonesAt(pos.x, pos.z, 'shock').filter(zone => !zone.dead && atZoneHeight(physics, zone, pos));
  if (!water && !puddles.length) return false;
  ctx.sfx('conduct', pos, { gap: 220 });
  for (const b of physics.bodies) {
    if (b.offIsland || b.fallen) continue;
    const connected = water && b.inWater && Number.isFinite(physics.groundAt(b.pos.x, b.pos.z))
      && (b.pos.x - water.x) ** 2 + (b.pos.z - water.z) ** 2 < water.radius ** 2;
    if (connected || puddles.some(zone => inZone(physics, zone, b))) {
      b.statuses.wet = Math.max(b.statuses.wet, 2);
      hit(b, { by, dmg: 1, shock: true, spell: 'conduct' });
    }
  }
  const c = water ?? puddles[0], y = (water?.surfaceY ?? c.y) + .05;
  for (let i = 0; i < 7; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = c.radius * (0.4 + Math.random() * 0.55);
    tmp2.set(c.x + Math.cos(a) * r, y, c.z + Math.sin(a) * r);
    if (c.air || Number.isFinite(physics.groundAt(tmp2.x, tmp2.z))) ctx.arcs.zap(tmp.set(pos.x,y,pos.z),tmp2,{color:'#bff6ff',life:.28,ground:!c.air && physics.clipGround && physics.groundAt});
  }
  ctx.say(tmp.set(c.x, y + 1.35, c.z), '整池导电！', '#bff6ff');
  return true;
}
