// 双元素组合（中）：QF 蒸汽大炮（大范围吹飞 + 浓雾）/ QE 失控高压激光（转向迟钝且乱抖，持续 1.6 秒）
import * as THREE from 'three';
import { ctx, hit, grabLight, releaseLight } from './core.js';
import { originOf, cone, sweep } from './aim.js';
import { addZone } from './zoneFx.js';

const V = () => new THREE.Vector3();
const rnd = (a, b) => a + (b - a) * Math.random();
const STEAM = ['#ffffff', '#f1f5ff', '#e4ecf6'];

export function steamCannon(caster, dir, mode) {
  const b = caster.body;
  const { particles, physics } = ctx;
  const o = originOf(caster, V());
  if (mode === 'nova') {
    const c = V().set(b.pos.x, b.pos.y + 0.6, b.pos.z);
    for (const h of physics.radialImpulse(c, 5, 13, 7, b)) {
      h.body.statuses.burn = 0;
      hit(h.body, { by: b, dmg: 1, spell: 'fire+water', stun: 0.7 });
    }
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      particles.spawn({ pos: c, vel: V().set(Math.cos(a) * rnd(7, 11), rnd(0, 2), Math.sin(a) * rnd(7, 11)), life: rnd(0.5, 0.8), size: 0.25, sizeEnd: 0.6, color: STEAM[i % 3], drag: 2.6 });
    }
    addZone('fog', b.pos.x, b.pos.z, b);
    b.statuses.burn = 0;
    ctx.shake(0.3);
    ctx.sfx('surf', c);
    return null;
  }
  for (const { body, f } of cone(o, dir, 7, 0.62, b)) {
    const k = Math.max(0.35, f);
    body.statuses.burn = 0;
    hit(body, { by: b, dmg: 1, impulse: V().set(dir.x * 15 * k, 6 * k + 1.5, dir.z * 15 * k), stun: 0.7, spell: 'fire+water' });
  }
  for (let i = 0; i < 70; i++) {
    const a = rnd(-0.62, 0.62), cs = Math.cos(a), sn = Math.sin(a), sp = rnd(8, 15);
    particles.spawn({ pos: o, vel: V().set((dir.x * cs + dir.z * sn) * sp, dir.y * sp + rnd(-0.5, 1.8), (-dir.x * sn + dir.z * cs) * sp), life: rnd(0.45, 0.75), size: 0.18, sizeEnd: 0.65, color: STEAM[i % 3], drag: 2.8 });
  }
  const fx = b.pos.x + dir.x * 3.6, fz = b.pos.z + dir.z * 3.6;
  addZone('fog', fx, fz, b, { y: b.pos.y + dir.y * 3.6 });
  physics.applyImpulse(b, V().set(-dir.x * 4, 1, -dir.z * 4), 0.3);
  ctx.shake(0.3);
  ctx.sfx('steam', o);
  return null;
}

// QE：主动持续 1.6 秒；光束角度以 1-e^(-2.2t) 迟钝地追随鼠标 + 随机抖动；右键原地 360° 旋转扫射
export function laser(caster, dir, mode) {
  const b = caster.body;
  const { arcs, particles, physics } = ctx;
  const spin = mode === 'nova';
  const boss = b.userData.actor?.kind==='boss' ? b.userData.actor : null;
  let ang = Math.atan2(dir.x, dir.z);
  let pitch = spin ? 0 : Math.asin(dir.y);
  const start = ang;
  const cool = new Map();
  const head = grabLight('#ff8a2a', 8, 7);
  const tail = grabLight('#ffd24a', 10, 7);
  const d = V(), from = V(), end = V(), low = V();
  const LIFE = 1.6;
  let t = 0, shakeT = 0, sfxT = 0;
  ctx.say(b, spin ? '停…停不下来！' : '它自己在动！', '#ffb35a');
  return {
    caster, channel: true, done: false,
    update(dt) {
      t += dt;
      if (spin) ang = start + (t / LIFE) * Math.PI * 2;
      else {
        const aim = caster.aimDir ?? dir;
        let target = Math.atan2(aim.x, aim.z);
        let diff = target - ang;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const follow = 1 - Math.exp(-2.2 * dt);
        ang += diff * follow;
        pitch += (Math.asin(aim.y) - pitch) * follow;
      }
      if (!boss) ang += rnd(-0.08, 0.08);
      const horizontal = Math.cos(pitch);
      d.set(Math.sin(ang) * horizontal, Math.sin(pitch), Math.cos(ang) * horizontal);
      if (boss) boss.beamDir = d;
      originOf(caster, from);
      low.set(b.pos.x, b.pos.y + 0.75, b.pos.z);
      const { hits, length } = sweep(low, d, 14, 0.3, b);
      end.copy(from).addScaledVector(d, length);
      end.y = Math.max(from.y - 0.25, b.pos.y + 0.55) + d.y * length;
      const w = 1 + Math.sin(t * 60) * 0.15;
      arcs.beam(from, end, 0.32 * w, '#ff6a2a');
      arcs.beam(from, end, 0.14 * w, '#ffd24a');
      arcs.beam(from, end, 0.06, '#ffffff');
      if (head) head.light.position.copy(from);
      if (tail) { tail.light.position.copy(end); tail.light.intensity = 8 + Math.random() * 6; }
      particles.spawn({ pos: end, vel: V().set(rnd(-3, 3), rnd(1, 4), rnd(-3, 3)), life: 0.3, size: 0.1, sizeEnd: 0.02, color: Math.random() < 0.5 ? '#ffd24a' : '#ff8a2a', glow: true, gravity: -12 });
      if (Math.random() < 0.3) particles.emit('smoke', end, { count: 1, size: 0.18 });
      const now = physics.time;
      for (const { body } of hits) {
        if ((cool.get(body) ?? -1) > now) continue;
        cool.set(body, now + rnd(0.12, 0.4));
        hit(body, { by: b, dmg: 1, laser: true, fire: true, impulse: V().set(d.x * 5, 1.5, d.z * 5), stun: 0.3, spell: 'fire+lightning' });
      }
      b.vel.x -= d.x * 6 * dt;
      b.vel.z -= d.z * 6 * dt;
      shakeT -= dt;
      if (shakeT <= 0) { shakeT = 0.1; ctx.shake(0.05); }
      sfxT -= dt;
      if (sfxT <= 0) { sfxT = 0.22; ctx.sfx(spin ? 'laserSpin' : 'laser', from, { gap: 220 }); }
      if (t >= LIFE) this.dispose();
    },
    dispose() {
      if (boss?.beamDir===d) boss.beamDir=null;
      releaseLight(head);
      releaseLight(tail);
      this.done=true;
    },
  };
}
