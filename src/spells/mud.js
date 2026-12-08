// FR 滚动大泥球：边滚边从半径 0.6 长到 1.4，把沿途油桶 / 木箱 / 角色粘在球面上一起滚；3 秒、撞墙或滚出悬崖时炸开
import * as THREE from 'three';
import { ctx, hit } from './core.js';
import { originOf } from './aim.js';
import { Projectile } from './projectile.js';
import { mudMesh } from './models.js';

const V = () => new THREE.Vector3();
const rnd = (a, b) => a + (b - a) * Math.random();

export function mudBall(caster, dir, mode) {
  const b = caster.body;
  const { physics, particles } = ctx;
  const self = mode === 'nova';
  const LIFE = self ? 2 : 3;
  const mesh = mudMesh();
  const stuck = [];
  const start = self ? V().set(b.pos.x, b.pos.y + 0.6, b.pos.z) : originOf(caster, V()).addScaledVector(dir, 0.6);
  const stick = (body, p) => {
    if (stuck.length >= 8 || !body.pushable || stuck.some((s) => s.body === body)) return;
    const off = V().subVectors(body.pos, p.pos);
    off.y += body.height * 0.5;
    if (off.lengthSq() < 1e-4 || body === b && self) off.set(0, 0, 0);
    else off.normalize();
    stuck.push({ body, off });
    if (body.userData.actor) ctx.say(body, '被粘住了！', '#c9a27a');
    ctx.sfx('splat', body.pos);
  };
  if (self) {
    stuck.push({ body: b, off: V() });
    ctx.say(b, '滚起来了——', '#c9a27a');
  }
  ctx.sfx('splat', start);
  new Projectile({
    pos: start, vel: V().set(dir.x * (self ? 10 : 8), 1, dir.z * (self ? 10 : 8)), radius: 0.6, gravity: -20, life: LIFE,
    caster: b, immune: self ? 99 : 0.3, object: mesh, ground: 'roll', wall: 'end', pierce: true,
    buildingHit: { dmg: 1, heavy: true, water: true },
    onBody(body, p) { stick(body, p); return false; },
    onStep(p, dt) {
      const k = Math.min(1, p.age / LIFE);
      p.radius = 0.6 + 0.8 * k;
      mesh.scale.setScalar(p.radius);
      const sp = Math.hypot(p.vel.x, p.vel.z);
      mesh.rotateOnWorldAxis(V().set(p.vel.z, 0, -p.vel.x).normalize(), (sp / p.radius) * dt);
      if (physics.groundAt(p.pos.x, p.pos.z) === -Infinity && p.pos.y < 0.2) { p.end('cliff'); return; }
      for (const s of stuck) {
        const r = s.off.lengthSq() > 0 ? p.radius + s.body.radius * 0.4 : 0;
        s.body.pos.set(p.pos.x + s.off.x * r, p.pos.y + s.off.y * r - s.body.height * 0.5, p.pos.z + s.off.z * r);
        s.body.vel.copy(p.vel);
        s.body.stun = Math.max(s.body.stun, 0.25);
        s.body.grounded = false;
        // 粘着的东西随球体一起转动
        s.off.applyAxisAngle(V().set(p.vel.z, 0, -p.vel.x).normalize(), (sp / p.radius) * dt * 0.6);
        if (s.off.y < -0.2) s.off.y = -0.2;
        s.off.normalize();
      }
      if (Math.random() < 0.5) particles.spawn({ pos: V().set(p.pos.x + rnd(-0.4, 0.4), p.pos.y - p.radius + 0.1, p.pos.z + rnd(-0.4, 0.4)), vel: V().set(rnd(-1, 1), rnd(1, 2.5), rnd(-1, 1)), life: 0.5, size: 0.12, sizeEnd: 0.04, color: '#7a5a3c', gravity: -14 });
    },
    onEnd(p) {
      for (const s of stuck) {
        const dx = s.body.pos.x - p.pos.x, dz = s.body.pos.z - p.pos.z, d = Math.max(0.5, Math.hypot(dx, dz));
        s.body.statuses.wet = Math.max(s.body.statuses.wet, 3);
        hit(s.body, { by: b, dmg: 1, water: true, impulse: V().set((dx / d) * 10 * s.body.mass, 8 * s.body.mass, (dz / d) * 10 * s.body.mass), stun: 0.8, spell: 'water+rock' });
      }
      particles.emit('burst', p.pos, { color: '#7a5a3c', count: 34, size: 0.18 });
      particles.emit('burst', p.pos, { color: '#a07a50', count: 16, size: 0.12 });
      particles.emit('land', V().set(p.pos.x, Math.max(0, p.pos.y - p.radius), p.pos.z), { radius: p.radius, strength: 10 });
      ctx.shake(0.35);
      ctx.sfx('splat', p.pos);
      ctx.sfx('thud', p.pos);
    },
  });
  return null;
}
