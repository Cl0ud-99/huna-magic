// RR 天降巨型铁砧：红色警示圈脉冲 1.1 秒 → 从 14 米高空砸下 → 正中心压扁 2 秒 + 3.5 米冲击波 → 停留 1.5 秒后沉入地面
// 过载惩罚复用：label=true 印 100t、更大、警示更短
import * as THREE from 'three';
import { ctx, hit, flash, ctrlScale } from './core.js';
import { freeTarget } from './aim.js';
import { buildAnvil, warningRing } from './models.js';

const V = () => new THREE.Vector3();

export function anvilSpell(caster, dir, mode) {
  const b = caster.body;
  const p = mode === 'nova' ? V().set(b.pos.x, b.pos.y, b.pos.z) : freeTarget(caster, 12, V());
  if (mode === 'nova') ctx.say(b, '头顶好像有点黑…', '#ffd0d0');
  return dropAnvil(p, { by: b, caster });
}

export function dropAnvil(pos, o = {}) {
  const { scene, physics, particles } = ctx;
  const scale = o.scale ?? 1;
  const warn = o.warn ?? 1.1;
  const g = physics.groundAt(pos.x, pos.z);
  const air = !Number.isFinite(g);
  const gy = air ? pos.y : g;
  const ring = warningRing(1.3 * scale);
  ring.position.set(pos.x, gy + 0.06, pos.z);
  scene.add(ring);
  const anvil = buildAnvil(!!o.label);
  anvil.scale.setScalar(scale);
  anvil.rotation.y = Math.random() * Math.PI * 2;
  anvil.position.set(pos.x,gy+14,pos.z);
  anvil.visible = false;
  scene.add(anvil);
  const squashed = new Set();
  const FALL = 0.35, STAY = 1.5, SINK = 0.45;
  let t = 0;
  let phase = 'warn';
  ctx.sfx('anvilMark', pos);
  return {
    caster: o.caster ?? null, done: false,
    get anchor() { return ring.parent ? ring.position : null; },
    update(dt) {
      t += dt;
      if (phase === 'warn') {
        const k = t / warn;
        const pulse = 0.5 + 0.5 * Math.sin(t * (12 + k * 26));
        ring.userData.mat.opacity = 0.45 + 0.5 * pulse;
        ring.userData.fill.opacity = 0.1 + 0.25 * k;
        ring.userData.cross.rotation.y += dt * 4;
        ring.scale.setScalar(1.15 - 0.15 * k);
        if (t >= warn) { phase = 'fall'; t = 0; anvil.visible = true; ctx.sfx('whoosh', pos); }
      } else if (phase === 'fall') {
        const k = Math.min(1, t / FALL);
        anvil.position.set(pos.x, gy + 14 * (1 - k * k), pos.z);
        if (k >= 1) { phase = air ? 'sink' : 'stay'; t = 0; impact(); }
      } else if (phase === 'stay') {
        // 停留期间：没被压扁的实体不能穿过铁砧
        for (const body of physics.bodies) {
          if (squashed.has(body) || body.pos.y > gy + 1.7 * scale) continue;
          const dx = body.pos.x - pos.x, dz = body.pos.z - pos.z, d = Math.max(0.05, Math.hypot(dx, dz));
          const min = 1.05 * scale + body.radius * 0.5;
          if (d < min) { body.pos.x = pos.x + (dx / d) * min; body.pos.z = pos.z + (dz / d) * min; }
        }
        for (const body of squashed) { body.vel.set(0, Math.min(0, body.vel.y), 0); }
        if (t >= STAY) { phase = 'sink'; t = 0; }
      } else {
        const k = Math.min(1, t / SINK);
        anvil.position.y = gy - (air ? 14 : 1.8 * scale) * k * k;
        anvil.scale.setScalar(scale * (1 - (air ? 1 : 0.3) * k));
        if (k >= 1) this.dispose();
      }
    },
    dispose() { scene.remove(ring, anvil); this.done = true; },
  };

  function impact() {
    scene.remove(ring);
    const c = V().set(pos.x, gy + 0.6, pos.z);
    const R = 1.3 * scale;
    let hitActor = false;
    for (const body of [...physics.bodies]) {
      const d = Math.hypot(body.pos.x - pos.x, body.pos.z - pos.z);
      if (d > R + body.radius * 0.5 || body.pos.y > gy + 2.2 * scale || body.pos.y < gy - 1) continue;
      squashed.add(body);
      if (body.userData.actor) hitActor = true;
      body.statuses.squashed = 2 * ctrlScale(body); // 韧性缩短压扁时间
      if (!air) body.pos.y = gy;
      body.vel.set(0, 0, 0);
      hit(body, { by: o.by ?? null, dmg: 3, heavy: true, squash: true, stun: 0.3, spell: o.label ? 'overload-anvil' : 'rock+rock' });
      ctx.events.emit('anvilSquash', { body, by: o.by ?? null });
    }
    for (const h of physics.radialImpulse(c, 3.5 * scale, 9, 8)) {
      if (squashed.has(h.body)) { h.body.vel.set(0, 0, 0); continue; }
      hit(h.body, { by: o.by ?? null, dmg: 1, heavy: true, spell: 'rock+rock' });
    }
    particles.emit('land', V().set(pos.x, gy, pos.z), { radius: 1.6 * scale, strength: 16 });
    particles.emit('ring', V().set(pos.x, gy + 0.05, pos.z), { color: '#d9ccb4' });
    particles.emit('smoke', c, { count: 18, size: 0.42, speed: 3, colors: ['#e6dcc8', '#cfc2a8'] });
    particles.emit('burst', c, { color: '#9b7b5c', count: 20, size: 0.12 });
    flash(c, '#ffe0b0', 14, 0.3);
    ctx.events.emit('anvilImpact', { pos: V().copy(pos), radius: R, by: o.by ?? null, dmg: 4 }); // 建筑：铁砧砸中
    ctx.world.fountain?.ripple(pos.x, pos.z, 2);
    ctx.shake(o.label ? 1 : 0.75);
    if (hitActor) ctx.hitStop(0.065);
    ctx.sfx(o.label ? 'anvil100t' : 'anvil', pos);
    ctx.say(V().set(pos.x, gy + 2.4 * scale, pos.z), o.label ? '咣——！！' : '咚！', '#ffffff');
  }
}
