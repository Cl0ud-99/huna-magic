// 单元素法术：Q 喷火术 / F 高压水枪 / E 折线闪电 / R 扔大石头（左键 'bolt' 朝鼠标，右键 'nova' 对自己）
import * as THREE from 'three';
import { ctx, hit, flash, chest, conduct, grabLight, releaseLight } from './core.js';
import { originOf, cone, sweep, nearest } from './aim.js';
import { Projectile } from './projectile.js';
import { rockMesh, waterSlug, pillarMesh } from './models.js';

const V = () => new THREE.Vector3();
const rnd = (a, b) => a + (b - a) * Math.random();
const FIRE = ['#ff5a2a', '#ff8a2a', '#ffc24a', '#ffe27a'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function fire(caster, dir, mode) {
  const b = caster.body;
  const { particles, physics } = ctx;
  if (mode === 'nova') {
    b.statuses.wet = 0; // 暖火环：瞬间烘干自己
    const c = V().set(b.pos.x, b.pos.y + 0.5, b.pos.z);
    for (const h of physics.radialImpulse(c, 2.4, 8, 5, b)) hit(h.body, { by: b, dmg: 1, fire: true });
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      particles.spawn({ pos: V().set(b.pos.x + Math.cos(a) * 0.5, b.pos.y + 0.2, b.pos.z + Math.sin(a) * 0.5), vel: V().set(Math.cos(a) * 6.5, rnd(0.5, 2.2), Math.sin(a) * 6.5), life: 0.45, size: 0.2, sizeEnd: 0.05, color: pick(FIRE), glow: true, drag: 2.5 });
    }
    particles.emit('smoke', c, { count: 6, size: 0.2, colors: ['#ffffff', '#f4efe8'] });
    flash(c, '#ff7a2a', 18, 0.4);
    ctx.say(b, '烘干！', '#ff9a4a');
    ctx.shake(0.15);
    return null;
  }
  // 左键：0.45 秒短距扇形火焰流，火焰方向跟随鼠标
  const seen = new Set();
  const light = grabLight('#ff7a2a', 9);
  const o = V();
  let t = 0;
  let acc = 0;
  return {
    caster, channel: true, done: false,
    update(dt) {
      t += dt;
      acc += dt;
      originOf(caster, o);
      const d = caster.aimDir ?? dir;
      for (let i = 0; i < 6; i++) {
        const a = rnd(-0.4, 0.4);
        const cs = Math.cos(a), sn = Math.sin(a), sp = rnd(7, 10.5);
        particles.spawn({ pos: o, vel: V().set((d.x * cs + d.z * sn) * sp, rnd(-0.3, 0.8), (-d.x * sn + d.z * cs) * sp), life: rnd(0.32, 0.48), size: 0.1, sizeEnd: 0.36, color: pick(FIRE), glow: true, drag: 2.4 });
      }
      if (light) { light.light.position.copy(o).addScaledVector(d, 1.6); light.light.intensity = 9 + Math.random() * 4; }
      if (acc >= 0.07) {
        acc = 0;
        for (const { body } of cone(o, d, 4.6, 0.42, b)) {
          if (seen.has(body)) { hit(body, { by: b, fire: true }); continue; }
          seen.add(body);
          hit(body, { by: b, dmg: 1, fire: true, impulse: V().set(d.x * 2.6, 1.3, d.z * 2.6), stun: 0.25, spell: 'fire' });
        }
        ctx.events.emit('fireCone', { origin: o, dir: d, range: 4.6, halfAngle: 0.42, by: b }); // 建筑：喷火点燃木棚
      }
      if (t > 0.45) this.dispose();
    },
    dispose() { releaseLight(light); this.done = true; },
  };
}

export function water(caster, dir, mode) {
  const b = caster.body;
  const { particles, physics } = ctx;
  if (mode === 'nova') {
    hit(b, { by: b, water: true }); // 头顶浇下一团水花：灭火 + 潮湿
    for (let i = 0; i < 30; i++) {
      particles.spawn({ pos: V().set(b.pos.x + rnd(-0.6, 0.6), b.pos.y + rnd(2.0, 2.6), b.pos.z + rnd(-0.6, 0.6)), vel: V().set(rnd(-0.6, 0.6), -rnd(1, 4), rnd(-0.6, 0.6)), life: 0.6, size: 0.1, sizeEnd: 0.05, color: pick(['#c4f5ff', '#7fe3ff', '#ffffff']), gravity: -16, glow: Math.random() < 0.3 });
    }
    particles.emit('splash', b.pos, { strength: 6 });
    ctx.say(b, '透心凉~', '#7fe3ff');
    return null;
  }
  const o = originOf(caster, V());
  o.y = b.pos.y + 0.75;
  const slug = waterSlug();
  slug.lookAt(V().copy(o).add(dir));
  physics.applyImpulse(b, V().set(-dir.x * 1.2, 0, -dir.z * 1.2), 0.1);
  new Projectile({
    pos: o, vel: V().copy(dir).multiplyScalar(24), radius: 0.36, gravity: -1.5, life: 0.62, caster: b, immune: 0.15,
    object: slug, light: '#29c7ff', lightPower: 4, pierce: true,
    buildingHit: { dmg: 0, water: true },
    onStep(p) { p.object.lookAt(V().copy(p.pos).add(p.vel)); },
    onBody(body, p) {
      hit(body, { by: b, dmg: 0, water: true, impulse: V().set(dir.x * 17, 4.5, dir.z * 17), stun: 0.7, spell: 'water' });
      p.vel.multiplyScalar(0.85);
      return false;
    },
    trail(p) {
      particles.spawn({ pos: p.pos, vel: V().set(rnd(-1, 1), rnd(-0.5, 1.5), rnd(-1, 1)), life: 0.35, size: 0.09, sizeEnd: 0.03, color: pick(['#c4f5ff', '#7fe3ff']), gravity: -10 });
    },
    onEnd(p) { particles.emit('splash', p.pos, { strength: 5 }); },
  });
  return null;
}

export function lightning(caster, dir, mode) {
  const b = caster.body;
  const { physics, arcs, particles } = ctx;
  if (mode === 'nova') {
    const c = chest(b, V());
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + rnd(-0.2, 0.2);
      arcs.zap(V().set(c.x + Math.cos(a) * 0.4, c.y - 0.2, c.z + Math.sin(a) * 0.4), V().set(c.x + Math.cos(a) * 2.8, b.pos.y + rnd(0.1, 0.9), c.z + Math.sin(a) * 2.8), { width: 0.05, life: 0.2 });
    }
    for (const t of [...physics.bodies]) {
      if (t === b) continue;
      const dx = t.pos.x - b.pos.x, dz = t.pos.z - b.pos.z, d = Math.max(0.5, Math.hypot(dx, dz));
      if (d > 2.8 + t.radius || Math.abs(t.pos.y - b.pos.y) > 2) continue;
      arcs.zap(c, chest(t, V()), { width: 0.07 });
      hit(t, { by: b, dmg: 1, shock: true, impulse: V().set((dx / d) * 3, 2, (dz / d) * 3), stun: 0.3, spell: 'lightning' });
    }
    if (b.inWater || physics.zonesAt(b.pos.x, b.pos.z, 'shock').length) conduct(b.pos, b);
    flash(c, '#ffe135', 22, 0.3);
    ctx.shake(0.15);
    return null;
  }
  const from = originOf(caster, V());
  const { hits, length } = sweep(V().set(b.pos.x, b.pos.y + 0.7, b.pos.z), dir, 10, 0.45, b);
  const first = hits[0]?.body;
  const end = first ? chest(first, V()) : V().copy(from).addScaledVector(dir, length);
  if (!first) { const g = physics.groundAt(end.x, end.z); end.y = g === -Infinity ? b.pos.y : Math.max(g, -0.06); }
  if (!first && length < 10 - 1e-6) ctx.events.emit('boltWall', { pos: V().copy(end), by: b }); // 雷电被墙截断：打在建筑上
  arcs.zap(from, end, { width: 0.08, life: 0.22 });
  flash(end, '#ffe135', 20, 0.25);
  particles.emit('spark', end, { color: '#fff6a8', count: 10 });
  if (first) {
    hit(first, { by: b, dmg: 1, shock: true, impulse: V().set(dir.x * 3, 2, dir.z * 3), stun: 0.3, spell: 'lightning' });
    if (first.inWater) conduct(first.pos, b);
    const second = nearest(end, 5, new Set([b, first]));
    if (second) {
      arcs.zap(end, chest(second, V()), { width: 0.06, life: 0.22 });
      hit(second, { by: b, dmg: 1, shock: true, stun: 0.3, spell: 'lightning' });
    }
  } else {
    conduct(end, b);
  }
  ctx.shake(0.1);
  return null;
}

export function rock(caster, dir, mode) {
  if (mode === 'nova') return stoneShield(caster);
  const b = caster.body;
  const { particles, physics } = ctx;
  physics.applyImpulse(b, V().set(-dir.x * 1.5, 0, -dir.z * 1.5), 0.1);
  new Projectile({
    pos: originOf(caster, V()), vel: V().set(dir.x * 13, 5.5, dir.z * 13), radius: 0.4, gravity: -20, life: 3, caster: b, immune: 0.25,
    object: rockMesh(0.4), ground: 'bounce', maxBounces: 1, groundE: 0.45,
    buildingHit: { dmg: 2, heavy: true },
    onStep(p, dt) { p.object.rotation.x += dt * 8; p.object.rotation.z += dt * 5; },
    onBounce(p) { particles.emit('land', V().copy(p.pos).setY(p.pos.y - 0.4), { radius: 0.4, strength: 6 }); ctx.shake(0.08); },
    onBody(body, p) { hit(body, { by: b, dmg: 2, heavy: true, impulse: V().set(p.vel.x * 0.75, 5, p.vel.z * 0.75), stun: 0.6, spell: 'rock' }); },
    onEnd(p) { particles.emit('burst', p.pos, { color: '#9b7b5c', count: 16, size: 0.12 }); particles.emit('smoke', p.pos, { count: 6, size: 0.2, colors: ['#d9ccb4', '#bfb196'] }); },
  });
  return null;
}

// 右键：脚下顶起一圈低矮石护盾（3.5 秒，挡飞行物、把贴身物体顶开）
function stoneShield(caster) {
  const b = caster.body;
  const { physics, scene, particles } = ctx;
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const x = b.pos.x + Math.cos(a) * 1.5, z = b.pos.z + Math.sin(a) * 1.5;
    const g = physics.groundAt(x, z);
    if (g === -Infinity) continue;
    const m = pillarMesh();
    m.rotation.y = Math.random() * 6;
    m.scale.setScalar(rnd(0.9, 1.2));
    m.position.set(x, g - 1.2, z);
    scene.add(m);
    parts.push({ m, g, c: physics.addCircle({ x, z, radius: 0.3, y0: g - 1, height: 2.1, restitution: 0.6 }) });
    particles.emit('land', V().set(x, g, z), { radius: 0.3, strength: 3 });
  }
  physics.radialImpulse(V().set(b.pos.x, b.pos.y + 0.5, b.pos.z), 2.1, 7, 3, b);
  ctx.shake(0.2);
  let t = 0;
  return {
    caster, done: false,
    update(dt) {
      t += dt;
      const k = Math.min(1, t / 0.18) - (t > 3.2 ? Math.min(1, (t - 3.2) / 0.3) : 0);
      for (const p of parts) p.m.position.y = p.g - 1.2 + 1.2 * k;
      if (t >= 3.5) this.dispose();
    },
    dispose() {
      for (const p of parts) { scene.remove(p.m); physics.removeCircle(p.c); }
      this.done = true;
    },
  };
}
