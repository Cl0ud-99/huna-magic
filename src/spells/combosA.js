// 双元素组合（上）：QQ 后坐力大爆弹 / FF 零摩擦滑冰场 / EE 抽风闪电球
import * as THREE from 'three';
import { ctx, hit, explode, flash, chest, conduct } from './core.js';
import { originOf, projectileOrigin, nearest } from './aim.js';
import { Projectile } from './projectile.js';
import { glowBall } from './models.js';
import { castZone } from './zoneFx.js';
import { octagonExtent, APOTHEM } from '../physics.js';

const V = () => new THREE.Vector3();
const rnd = (a, b) => a + (b - a) * Math.random();
const FIRE = ['#ff5a2a', '#ff8a2a', '#ffc24a'];

// QQ：左键发射巨型火球（施法者被后坐力狠狠推飞）；右键在脚下引爆，火箭跳上天
export function bigFireball(caster, dir, mode) {
  const b = caster.body;
  const { physics, particles } = ctx;
  if (mode === 'nova') {
    const c = V().set(b.pos.x, b.pos.y + 0.3, b.pos.z);
    explode(c, { by: b, radius: 3.4, power: 12, lift: 10, dmg: 2, exclude: b, spell: 'fire+fire', shake: 0.6 });
    hit(b, { by: b, dmg: 1, fire: true, spell: 'fire+fire' });
    physics.applyImpulse(b, V().set(dir.x * 3, 17, dir.z * 3), 0.9);
    ctx.say(b, '起飞——！', '#ffb35a');
    ctx.sfx('rocket', c);
    return null;
  }
  const o = projectileOrigin(caster);
  const ball = glowBall('#ff6a2a', 0.55, 3.2, 'comet');
  const facing = V().copy(o).add(dir);
  ball.position.copy(o);
  ball.lookAt(facing);
  physics.applyImpulse(b, V().set(-dir.x * 13, 4.5, -dir.z * 13), 0.6);
  ctx.say(b, '后坐力太大！', '#ff9a4a');
  ctx.shake(0.3);
  ctx.sfx('fireball', o);
  new Projectile({
    pos: o, vel: V().set(dir.x * 15, 0.6 + dir.y * 15, dir.z * 15), radius: 0.55, gravity: -2, life: 2.4, caster: b, immune: 0.3,
    object: ball, light: '#ff7a2a', lightPower: 10,
    buildingHit: { dmg: 0 }, // 撞墙即爆炸，伤害走爆炸接入点
    onStep(p, dt) {
      ball.lookAt(facing.copy(p.motionFrom).add(p.vel));
      ball.userData.plume.rotation.z += dt*7;
      ball.userData.plume.scale.z=.55+.09*Math.sin(p.age*25);
      ball.scale.setScalar(1 + Math.sin(p.age * 30) * .06);
    },
    trail(p) {
      for (let i = 0; i < 2; i++) particles.spawn({ pos: p.pos, vel: V().set(rnd(-1, 1), rnd(0.5, 2), rnd(-1, 1)), life: rnd(0.3, 0.5), size: 0.32, sizeEnd: 0.05, color: FIRE[i % 3], glow: true, drag: 2 });
      if (Math.random() < 0.4) particles.emit('smoke', p.pos, { count: 1, size: 0.22 });
    },
    onEnd(p, reason, body) {
      if (reason === 'fell') return;
      const hits = explode(p.pos, { by: b, radius: 3.8, power: 14, lift: 11, dmg: 3, spell: 'fire+fire', shake: 0.75 });
      if (hits.some((h) => h.body.userData.actor)) ctx.hitStop(0.055);
      ctx.sfx('boom', p.pos);
    },
  });
  return null;
}

// FF：左键在落点铺一片零摩擦冰面；右键冻住脚下并自己向前滑出去
export function iceRink(caster, dir, mode) {
  const b = caster.body;
  const { particles, physics } = ctx;
  const zone = castZone('ice', caster, mode);
  const point = V().copy(zone);
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * 3.6;
    const pos = V().set(point.x + Math.cos(a) * r, point.y + 0.15, point.z + Math.sin(a) * r);
    if (!zone.air && !Number.isFinite(physics.groundAt(pos.x, pos.z))) continue;
    particles.spawn({ pos, vel: V().set(0, rnd(1.5, 3.5), 0), life: rnd(0.4, 0.8), size: 0.12, sizeEnd: 0.02, color: i % 2 ? '#ffffff' : '#bff0ff', glow: true, gravity: -4 });
  }
  if (mode === 'nova') {
    physics.applyImpulse(b, V().set(dir.x * 9, 0.5, dir.z * 9), 0.6);
    ctx.say(b, '刹…刹不住！', '#bff0ff');
    ctx.sfx('iceDash', point);
  } else {
    ctx.arcs.zap(originOf(caster, V()), point.clone().setY(point.y + 0.2), { color: '#bff0ff', width: 0.05, life: 0.15, branches: false });
    ctx.sfx('ice', point);
  }
  ctx.sfx('freeze', point, { gap: 240 });
  return null;
}

// EE：左键放出一颗乱窜 4 秒的闪电球，每 0.45 秒电一下附近最近的实体（包括施法者本人）；右键放两颗迷你球
export function crazyBall(caster, dir, mode) {
  if (mode === 'nova') {
    for (const s of [-1, 1]) {
      const a = Math.atan2(dir.x, dir.z) + s * 1.1;
      spawnBall(caster, V().set(Math.sin(a), 0, Math.cos(a)), { size: 0.24, speed: 9, every: 0.35, life: 3.5, range: 5.5 });
    }
  } else {
    spawnBall(caster, dir, { size: 0.4, speed: 6.5, every: 0.45, life: 4, range: 7, air: caster.airAim });
  }
  ctx.sfx(mode === 'nova' ? 'orbPair' : 'orb', caster.body.pos);
  return null;
}

function spawnBall(caster, dir, o) {
  const b = caster.body;
  const ball = glowBall('#ffe135', o.size, 3.4, 'lightning');
  let steer = o.air ? Math.min(10, b.pos.distanceTo(caster.aimPoint)) / o.speed : rnd(0.25, 0.45);
  let zapT = o.every * 0.7;
  const c = V();
  new Projectile({
    pos: projectileOrigin(caster), vel: V().copy(dir).multiplyScalar(o.speed), radius: o.size, gravity: 0, life: o.life,
    caster: b, immune: 99, object: ball, light: '#ffe135', lightPower: 5, pierce: true, wall: 'bounce', wallE: 1,
    buildingHit: { dmg: 0, shock: true },
    onBody: () => false,
    onStep(p, dt) {
      const g = ctx.physics.groundAt(p.pos.x, p.pos.z);
      if (!o.air && g !== -Infinity) p.pos.y += (g + 0.9 + Math.sin(p.age * 7) * 0.18 - p.pos.y) * Math.min(1, dt * 8);
      steer -= dt;
      const ext = octagonExtent(p.pos.x, p.pos.z);
      if (!o.air && ext > APOTHEM - 1.6) {
        // 快飞出岛了：掉头朝中心
        const l = Math.max(0.5, Math.hypot(p.pos.x, p.pos.z));
        p.vel.set(-p.pos.x / l * o.speed, 0, -p.pos.z / l * o.speed);
        steer = rnd(0.25, 0.45);
      } else if (steer <= 0) {
        const a = Math.atan2(p.vel.x, p.vel.z) + rnd(-1.6, 1.6);
        const sp = o.speed * rnd(0.7, 1.3);
        p.vel.set(Math.sin(a) * sp, 0, Math.cos(a) * sp);
        steer = rnd(0.25, 0.45);
      }
      ball.rotation.set(p.age*4,p.age*6,p.age*2);
      ball.userData.core.scale.setScalar(o.size * (.56+.12*Math.sin(p.age*38)));
      if (Math.random() < 0.5) ctx.arcs.zap(p.pos, V().set(p.pos.x + rnd(-0.7, 0.7), p.pos.y + rnd(-0.6, 0.6), p.pos.z + rnd(-0.7, 0.7)), { width: 0.025, life: 0.06, branches: false });
      zapT -= dt;
      if (zapT <= 0) {
        zapT = o.every;
        const t = nearest(p.pos, o.range); // 不排除施法者：谁近电谁
        if (t) {
          ctx.arcs.zap(p.pos, chest(t, c), { width: 0.07, life: 0.18 });
          const dx = t.pos.x - p.pos.x, dz = t.pos.z - p.pos.z, d = Math.max(0.5, Math.hypot(dx, dz));
          hit(t, { by: b, dmg: 1, shock: true, impulse: V().set((dx / d) * 2.5, 2, (dz / d) * 2.5), stun: 0.3, spell: 'lightning+lightning' });
          if (t.inWater) conduct(t.pos, b);
          flash(p.pos, '#ffe135', 12, 0.2);
          ctx.sfx('zap', p.pos);
        }
      }
    },
    onEnd(p) { ctx.particles.emit('spark', p.pos, { count: 14, color: '#fff6a8' }); ctx.arcs.burst(p.pos, 4); },
  });
}
