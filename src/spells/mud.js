// FR 滚动大泥球：左键前放 / 右键把自己裹进去，每秒 6 米滚 2 秒（约 12 米），边滚边从半径 0.6 长到 1.4，最多粘 4 个油桶 / 木箱 / 角色一起滚；
// 到时间、撞墙或滚出悬崖时炸开：粘住的东西先停下（不带球的前冲速度），再向外 5、向上 4 弹开（约 3 米）。滚出岛边照样连人带怪一起掉下去（游戏特色）。
// 有韧性的头目 / 老院长粘不住：被球撞到吃 1 伤害、打湿，并被向外 5、向上 4 击退（再按各自的击退抗性缩放）
import * as THREE from 'three';
import { ctx, hit } from './core.js';
import { projectileOrigin } from './aim.js';
import { Projectile } from './projectile.js';
import { mudMesh } from './models.js';

export const MUD = { speed: 6, life: 2, maxStuck: 4, out: 5, up: 4 };
const V = () => new THREE.Vector3();
const rnd = (a, b) => a + (b - a) * Math.random();

export function mudBall(caster, dir, mode) {
  const b = caster.body;
  const { physics, particles } = ctx;
  const self = mode === 'nova';
  const LIFE = MUD.life;
  const mesh = mudMesh();
  const stuck = [];
  const keepAboveGround = ({ pos }) => {
    const ground = physics.groundAt(pos.x, pos.z);
    if (Number.isFinite(ground) && pos.y < ground) pos.y = ground;
  };
  const start = self ? V().set(b.pos.x, b.pos.y + 0.6, b.pos.z) : projectileOrigin(caster).addScaledVector(dir, 0.6);
  // 向外 MUD.out、向上 MUD.up 的速度（冲量乘质量，applyImpulse 再除回去，并按击退抗性缩放）
  const knock = (body, p) => {
    let dx = body.pos.x - p.pos.x, dz = body.pos.z - p.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.05) { dx = p.vel.x; dz = p.vel.z; d = Math.hypot(dx, dz) || 1; }
    return V().set((dx / d) * MUD.out * body.mass, MUD.up * body.mass, (dz / d) * MUD.out * body.mass);
  };
  const stick = (body, p) => {
    if (!body.pushable || stuck.some((s) => s.body === body)) return;
    if ((body.tenacity ?? 0) > 0) {
      // 头目 / 老院长：粘不住，只吃伤害 + 击退
      hit(body, { by: b, dmg: 1, water: true, impulse: knock(body, p), stun: 0.8, spell: 'water+rock' });
      ctx.sfx('splat', body.pos);
      return;
    }
    if (stuck.length >= MUD.maxStuck) return;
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
  ctx.sfx(self ? 'mudSuit' : 'mud', start);
  new Projectile({
    pos: start, vel: V().set(dir.x * MUD.speed, 1 + dir.y * MUD.speed, dir.z * MUD.speed), radius: 0.6, gravity: -20, life: LIFE,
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
        keepAboveGround(s.body);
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
        keepAboveGround(s.body);
        s.body.statuses.wet = Math.max(s.body.statuses.wet, 3);
        s.body.vel.set(0, 0, 0); // 去掉球的前冲速度，只剩炸开的那一下
        hit(s.body, { by: b, dmg: 1, water: true, impulse: knock(s.body, p), stun: 0.8, spell: 'water+rock' });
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
