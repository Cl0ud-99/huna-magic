// 单元素法术：Q 喷火术 / F 高压水枪 / E 折线闪电 / R 扔大石头（左键 'bolt' 朝鼠标，右键 'nova' 对自己）
import * as THREE from 'three';
import { ctx, hit, flash, chest, conduct, grabLight, releaseLight } from './core.js';
import { originOf, projectileOrigin, cone, sweep, nearest } from './aim.js';
import { Projectile } from './projectile.js';
import { rockMesh, waterSlug, pillarMesh } from './models.js';
import { COMBAT as COMBAT_CFG } from '../config.js';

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
    ctx.sfx('fire.nova', c);
    return null;
  }
  // 左键：0.45 秒短距扇形火焰流，火焰方向跟随鼠标
  const seen = new Set();
  const light = grabLight('#ff7a2a', 9);
  const o = originOf(caster, V());
  ctx.sfx('fire.cast', o);
  let t = 0;
  let acc = 0;
  let aired = false;
  return {
    caster, channel: true, done: false,
    update(dt) {
      t += dt;
      acc += dt;
      originOf(caster, o);
      if (!aired && t >= 0.18) {
        aired = true;
        ctx.sfx('fire.air', o, { gap: 280 });
      }
      const d = caster.aimDir ?? dir;
      for (let i = 0; i < 6; i++) {
        const a = rnd(-0.4, 0.4);
        const cs = Math.cos(a), sn = Math.sin(a), sp = rnd(7, 10.5);
        particles.spawn({ pos: o, vel: V().set((d.x * cs + d.z * sn) * sp, d.y * sp + rnd(-0.3, 0.8), (-d.x * sn + d.z * cs) * sp), life: rnd(0.32, 0.48), size: 0.1, sizeEnd: 0.36, color: pick(FIRE), glow: true, drag: 2.4 });
      }
      if (light) { light.light.position.copy(o).addScaledVector(d, 1.6); light.light.intensity = 9 + Math.random() * 4; }
      if (acc >= 0.07) {
        acc = 0;
        const coneHits = cone(o, d, 4.6, 0.42, b);
        if (coneHits.length) ctx.sfx('fire.hit', coneHits[0].body.pos, { gap: 140 });
        for (const { body } of coneHits) {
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
    ctx.sfx('water.nova', b.pos);
    return null;
  }
  const o = originOf(caster, V());
  o.y = b.pos.y + 0.75;
  const slug = waterSlug();
  slug.position.copy(o);
  slug.lookAt(V().copy(o).add(dir));
  physics.applyImpulse(b, V().set(-dir.x * 1.2, 0, -dir.z * 1.2), 0.1);
  ctx.sfx('water.cast', o);
  let aired = false;
  new Projectile({
    pos: o, vel: V().copy(dir).multiplyScalar(24), radius: 0.36, gravity: -1.5, life: 0.62, caster: b, immune: 0.15,
    object: slug, light: '#29c7ff', lightPower: 4, pierce: true,
    buildingHit: { dmg: 0, water: true },
    onStep(p) {
      p.object.lookAt(V().copy(p.pos).add(p.vel));
      if (!aired && p.age >= 0.14) { aired = true; ctx.sfx('water.air', p.pos, { gap: 260 }); }
    },
    onBody(body, p) {
      hit(body, { by: b, dmg: 0, water: true, impulse: V().set(dir.x * 17, 4.5, dir.z * 17), stun: 0.7, spell: 'water' });
      ctx.sfx('water.hit', p.pos, { gap: 120 });
      p.vel.multiplyScalar(0.85);
      return false;
    },
    trail(p) {
      particles.spawn({ pos: p.pos, vel: V().set(rnd(-1, 1), rnd(-0.5, 1.5), rnd(-1, 1)), life: 0.35, size: 0.09, sizeEnd: 0.03, color: pick(['#c4f5ff', '#7fe3ff']), gravity: -10 });
    },
    onEnd(p) { particles.emit('splash', p.pos, { strength: 5 }); ctx.sfx('water.hit', p.pos, { gap: 120 }); },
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
    ctx.sfx('lightning.nova', c);
    return null;
  }
  const from = originOf(caster, V());
  ctx.sfx('lightning.cast', from);
  const start = V().set(b.pos.x, b.pos.y + 0.7, b.pos.z);
  const range = caster.airAim ? Math.min(10, start.distanceTo(caster.aimPoint)) : 10;
  const { hits, length } = sweep(start, dir, range, 0.45, b);
  const first = hits[0]?.body;
  const end = first ? chest(first, V()) : V().copy(start).addScaledVector(dir, length);
  if (!first && caster.airAim && length === range && range < 10) end.copy(caster.aimPoint);
  if (!first && !caster.airAim) { const g = physics.groundAt(end.x, end.z); end.y = g === -Infinity ? b.pos.y : Math.max(g, -0.06); }
  if (!first && length < range - 1e-6) ctx.events.emit('boltWall', { pos: V().copy(end), by: b });
  arcs.zap(from, end, { width: 0.08, life: 0.22 });
  flash(end, '#ffe135', 20, 0.25);
  particles.emit('spark', end, { color: '#fff6a8', count: 10 });
  if (first) {
    ctx.sfx('lightning.hit', end);
    hit(first, { by: b, dmg: 1, shock: true, impulse: V().set(dir.x * 3, 2, dir.z * 3), stun: 0.3, spell: 'lightning' });
    if (first.inWater) conduct(first.pos, b);
    const second = nearest(end, 5, new Set([b, first]));
    if (second) {
      arcs.zap(end, chest(second, V()), { width: 0.06, life: 0.22 });
      ctx.sfx('lightning.air', end);
      hit(second, { by: b, dmg: 1, shock: true, stun: 0.3, spell: 'lightning' });
    }
  } else {
    ctx.sfx('lightning.air', end);
    conduct(end, b);
  }
  ctx.shake(0.1);
  return null;
}

export function rock(caster, dir, mode) {
  if (mode === 'nova') return stoneShield(caster);
  const b = caster.body;
  const { particles, physics } = ctx;
  const o = projectileOrigin(caster);
  physics.applyImpulse(b, V().set(-dir.x * 1.5, 0, -dir.z * 1.5), 0.1);
  ctx.sfx('rock.cast', o);
  let aired = false;
  new Projectile({
    pos: o, vel: V().set(dir.x * 13, 5.5 + dir.y * 13, dir.z * 13), radius: 0.4, gravity: -20, life: 3, caster: b, immune: 0.25,
    object: rockMesh(0.4), ground: 'bounce', maxBounces: 1, groundE: 0.45,
    buildingHit: { dmg: 2, heavy: true },
    onStep(p, dt) {
      p.object.rotation.x += dt * 8; p.object.rotation.z += dt * 5;
      if (!aired && p.age >= 0.18) { aired = true; ctx.sfx('rock.air', p.pos, { gap: 260 }); }
    },
    onBounce(p) { particles.emit('land', V().copy(p.pos).setY(p.pos.y - 0.4), { radius: 0.4, strength: 6 }); ctx.shake(0.08); ctx.sfx('rock.hit', p.pos, { gap: 120 }); },
    onBody(body, p) { hit(body, { by: b, dmg: 2, heavy: true, impulse: V().set(p.vel.x * 0.75, 5, p.vel.z * 0.75), stun: 0.6, spell: 'rock' }); ctx.sfx('rock.hit', p.pos, { gap: 120 }); },
    onEnd(p) { particles.emit('burst', p.pos, { color: '#9b7b5c', count: 16, size: 0.12 }); particles.emit('smoke', p.pos, { count: 6, size: 0.2, colors: ['#d9ccb4', '#bfb196'] }); ctx.sfx('rock.hit', p.pos, { gap: 120 }); },
  });
  return null;
}

// 右键：石甲护盾。身上绕一圈小碎石，先替自己挡下 1 点伤害（COMBAT.stoneArmor），6 秒后自己散掉；顺手把贴身的东西震开一点。
// 以前是顶起一圈有碰撞的石柱，常常把自己围死在里面，现在不留任何障碍物。
// 护盾状态挂在施法者身上：shield（剩几格）/ shieldT（剩几秒）/ shieldDur（总时长），扣血在 hero.js 的 onHit，HUD 读这几个字段画护盾格和进度条。
function stoneShield(caster) {
  const b = caster.body;
  const { physics, scene, particles } = ctx;
  const { hp = 1, time = 6 } = COMBAT_CFG.stoneArmor ?? {};
  caster.shield = Math.max(caster.shield ?? 0, hp);
  caster.shieldT = time;
  caster.shieldDur = time;
  const token = (caster.shieldToken = (caster.shieldToken ?? 0) + 1); // 重复施放时旧的碎石圈让位
  physics.radialImpulse(V().set(b.pos.x, b.pos.y + 0.5, b.pos.z), 2.1, 7, 3, b);
  particles.emit('land', V().copy(b.pos), { radius: 0.6, strength: 5 });
  particles.emit('burst', V().set(b.pos.x, b.pos.y + 0.8, b.pos.z), { color: '#b5895a', count: 14, size: 0.1 });
  ctx.shake(0.15);
  ctx.sfx('rock.nova', b.pos);
  const N = 6, rocks = [];
  for (let i = 0; i < N; i++) {
    const m = rockMesh(1);
    m.userData.size = rnd(0.11, 0.16);
    m.scale.setScalar(0.001);
    scene.add(m);
    rocks.push(m);
  }
  let t = 0;
  return {
    caster, done: false,
    update(dt) {
      t += dt;
      const mine = caster.shieldToken === token;
      if (mine) {
        caster.shieldT = Math.max(0, (caster.shieldT ?? 0) - dt);
        if (caster.shieldT <= 0 || caster.downed) caster.shield = 0;
      }
      if (!mine || !(caster.shield > 0)) {
        // 被打碎（不是自然到时）时崩一下碎石
        if (mine && caster.shieldT > 0) {
          particles.emit('burst', V().set(b.pos.x, b.pos.y + 0.7, b.pos.z), { color: '#c9b79a', count: 18, size: 0.12 });
          particles.emit('smoke', V().set(b.pos.x, b.pos.y + 0.6, b.pos.z), { count: 5, size: 0.18, colors: ['#d9ccb4', '#bfb196'] });
        }
        if (mine) caster.shieldT = 0;
        this.dispose();
        return;
      }
      const p = caster.visualRoot?.position ?? b.pos;
      const k = Math.min(1, t / 0.2) * Math.min(1, caster.shieldT / 0.6);
      for (let i = 0; i < N; i++) {
        const m = rocks[i], a = t * 2.4 + (i * Math.PI * 2) / N;
        m.position.set(p.x + Math.cos(a) * 0.72, p.y + 0.55 + 0.12 * Math.sin(t * 3 + i * 1.7), p.z + Math.sin(a) * 0.72);
        m.rotation.x += dt * 3;
        m.rotation.y += dt * 2;
        m.scale.setScalar(Math.max(0.001, m.userData.size * k));
      }
    },
    dispose() {
      for (const m of rocks) scene.remove(m);
      this.done = true;
    },
  };
}
