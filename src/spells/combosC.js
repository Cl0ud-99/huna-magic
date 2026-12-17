// 双元素组合（下）：QR 弹跳保龄火球 / FE 漏电洗脚盆 / ER 磁力乱吸怪
import * as THREE from 'three';
import { ctx, hit, explode, flash, chest } from './core.js';
import { originOf, projectileOrigin, freeTarget } from './aim.js';
import { Projectile, projectiles } from './projectile.js';
import { glowBall, rockMesh, GEO } from './models.js';
import { addZone, castZone } from './zoneFx.js';
import { glowMaterial } from '../util.js';

const V = () => new THREE.Vector3();
const rnd = (a, b) => a + (b - a) * Math.random();

export function bowling(caster, dir, mode) {
  const b = caster.body;
  const { particles, physics } = ctx;
  if (mode === 'nova') {
    // 岩火爆破：脚下炸开，把自己掀个跟头
    const c = V().set(b.pos.x, b.pos.y + 0.3, b.pos.z);
    explode(c, { by: b, radius: 2.8, power: 11, lift: 9, dmg: 2, exclude: b, spell: 'fire+rock', shake: 0.5 });
    particles.emit('burst', c, { color: '#9b7b5c', count: 20, size: 0.14 });
    const a = Math.random() * Math.PI * 2;
    physics.applyImpulse(b, V().set(Math.cos(a) * 5, 13, Math.sin(a) * 5), 0.9);
    hit(b, { by: b, dmg: 1, fire: true, spell: 'fire+rock' });
    caster.flip?.();
    ctx.say(b, '翻车了！', '#ffb35a');
    ctx.sfx('rubble', c);
    return null;
  }
  const g = new THREE.Group();
  const ember = glowBall('#ff6a2a', 0.5, 2.4);
  g.add(rockMesh(.46),ember);
  const seam = new THREE.Mesh(GEO.torus,glowMaterial('#ffea76'));
  seam.scale.setScalar(.51);
  seam.rotation.y=.5;
  g.add(seam);
  let zoneT = 0;
  physics.applyImpulse(b, V().set(-dir.x * 2.5, 0, -dir.z * 2.5), 0.15);
  ctx.sfx('throw', b.pos);
  new Projectile({
    pos: projectileOrigin(caster), vel: V().set(dir.x * 12, 2 + dir.y * 12, dir.z * 12), radius: 0.5, gravity: -26, life: 4.5,
    caster: b, immune: 0.35, object: g, light: '#ff7a2a', lightPower: 7,
    ground: 'roll', groundE: 0.55, wall: 'bounce', wallE: 0.95, pierce: true,
    buildingHit: { dmg: 2, heavy: true, fire: true },
    onStep(p, dt) {
      const f = Math.exp(-0.3 * dt);
      p.vel.x *= f; p.vel.z *= f;
      const sp = Math.hypot(p.vel.x, p.vel.z);
      g.rotation.x += (sp / 0.5) * dt * Math.sign(p.vel.z || 1);
      g.rotation.z -= (p.vel.x / 0.5) * dt;
      zoneT -= dt;
      const gy = physics.groundAt(p.pos.x, p.pos.z);
      if (zoneT <= 0 && gy !== -Infinity && p.pos.y < gy + 0.7) { zoneT = 0.25; addZone('fire', p.pos.x, p.pos.z, b); }
    },
    onDispose() { seam.material.dispose(); },
    onWall(p) { ctx.shake(0.12); ctx.sfx('bowling', p.pos); particles.emit('spark', p.pos, { count: 8 }); },
    onBody(body, p) {
      const l = Math.max(0.5, Math.hypot(p.vel.x, p.vel.z));
      hit(body, { by: b, dmg: 2, heavy: true, fire: true, impulse: V().set((p.vel.x / l) * 10, 6, (p.vel.z / l) * 10), stun: 0.8, spell: 'fire+rock' });
      if (body === b) ctx.say(b, '怎么弹回来了！', '#ffb35a');
      ctx.sfx('bowling', p.pos);
      return false;
    },
    trail(p) { particles.spawn({ pos: p.pos, vel: V().set(rnd(-0.6, 0.6), rnd(0.6, 1.6), rnd(-0.6, 0.6)), life: 0.35, size: 0.22, sizeEnd: 0.04, color: Math.random() < 0.5 ? '#ff7a2a' : '#ffc24a', glow: true }); },
    onEnd(p, reason) { if (reason !== 'fell') explode(p.pos, { by: b, radius: 2.4, power: 9, lift: 8, dmg: 1, spell: 'fire+rock', shake: 0.35 }); },
  });
  return null;
}

export function shockPuddle(caster, dir, mode) {
  const b = caster.body;
  const p = V().copy(castZone('shock', caster, mode));
  ctx.particles.emit('splash', V().set(p.x, p.y + 0.1, p.z), { strength: 7 });
  ctx.arcs.burst(V().set(p.x, p.y + 0.3, p.z), 6);
  if (mode !== 'nova') ctx.arcs.zap(originOf(caster, V()), V().set(p.x, p.y + 0.15, p.z), { color: '#bff6ff', width: 0.05, life: 0.18 });
  else ctx.say(b, '脚底麻麻的…', '#bff6ff');
  ctx.sfx(mode === 'nova' ? 'selfPool' : 'pool', p);
  return null;
}

export function magnet(caster, dir, mode) {
  const b = caster.body;
  const { scene, physics, particles, arcs } = ctx;
  const self = mode === 'nova';
  const center = self ? b.pos.clone() : freeTarget(caster, 10);
  const overVoid = !self && !Number.isFinite(physics.groundAt(center.x, center.z));
  center.y += 1.2;
  const orb = glowBall('#b05cff', 0.45, 3.4);
  const ringMat = glowMaterial('#ffd24a', { transparent: true, opacity: 0.85 });
  const rings = [0, 1].map(() => new THREE.Mesh(GEO.torus, ringMat));
  rings.forEach((r) => orb.add(r));
  orb.position.copy(center);
  scene.add(orb);
  const R = 6.5, LIFE = 1.2;
  let t = 0;
  ctx.sfx(self ? 'magnetSelf' : 'magnet', center);
  if (self) ctx.say(b, '我…我是磁铁？', '#d9a8ff');
  const pullTo = V(), tmp = V();
  return {
    caster, done: false, anchor: self ? null : center,
    update(dt) {
      t += dt;
      if (self) center.set(b.pos.x, b.pos.y + 1.2, b.pos.z);
      orb.position.copy(center);
      const k = t / LIFE;
      orb.scale.setScalar(0.8 + k * 0.6 + Math.sin(t * 40) * 0.05);
      rings[0].rotation.set(t * 5, t * 3, 0);
      rings[1].rotation.set(-t * 4, 0, t * 6);
      physics.pull(center, R, 40, dt, self ? b : null);
      for (const p of projectiles) {
        pullTo.subVectors(center, p.pos);
        const d = Math.max(0.5, pullTo.length());
        if (d < R) p.vel.addScaledVector(pullTo, (30 / d) * dt).multiplyScalar(0.99);
      }
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2, r = rnd(3, R);
        tmp.set(center.x + Math.cos(a) * r, center.y + rnd(-1, 1.2), center.z + Math.sin(a) * r);
        particles.spawn({ pos: tmp, vel: V().subVectors(center, tmp).multiplyScalar(2.2), life: 0.42, size: 0.1, sizeEnd: 0.02, color: i ? '#d9a8ff' : '#ffd24a', glow: true });
      }
      if (Math.random() < 0.35) arcs.zap(center, tmp, { color: '#d9a8ff', width: 0.03, life: 0.08, branches: false });
      if (t >= LIFE) { blast(); this.dispose(); }
    },
    dispose() { scene.remove(orb); ringMat.dispose(); this.done = true; },
  };

  function blast() {
    const hits = overVoid ? physics.radialImpulse(center, R, 0, -9) : physics.radialImpulse(center, R, 15, 9, self ? b : null);
    for (const h of hits) hit(h.body, { by: b, dmg: 1, shock: true, heavy: true, spell: 'lightning+rock' });
    particles.emit('burst', center, { color: '#b05cff', count: 36, size: 0.18 });
    particles.emit('burst', center, { color: '#ffd24a', count: 18, size: 0.12 });
    particles.emit('ring', V().set(center.x, Math.max(0.05, center.y - 1.1), center.z), { color: '#d9a8ff' });
    arcs.burst(center, 8);
    flash(center, '#b05cff', 26, 0.4, 14);
    ctx.shake(0.55);
    ctx.sfx('boom', center);
    for (const h of hits) if (h.body.userData.actor) arcs.zap(center, chest(h.body, V()), { color: '#d9a8ff', width: 0.05, life: 0.15 });
  }
}
