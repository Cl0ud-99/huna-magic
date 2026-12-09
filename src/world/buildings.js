// 可破坏建筑：木棚（怕火，着火后持续掉血直到烧塌）、石塔（只怕重击：石头 / 爆炸 / 铁砧 / 高速撞击）、
// 药剂摊（很脆，塌了会炸出一圈紫色药爆，能连锁）。
// 碰撞体是静态圆柱（physics.addCircle），变羊 / 磁力 / 泥球都挪不动它们。伤害从这些接入点进来：
// 爆炸 explode、铁砧落地 anvilImpact、弹道撞墙 projectileWall、喷火扇形 fireCone、雷电打墙 boltWall、高速物体撞墙 wallHit。
import * as THREE from 'three';
import { BUILDINGS, PHYSICS } from '../config.js';
import { clay, glowMaterial, shadows } from '../util.js';
import { surface, scaleUV, wrapCylinderUV, BRICK_TILE, SHINGLE_TILE } from './textures.js';
import { groundAO } from './contactShadows.js';
import { ctx, explode, hit } from '../spells/core.js';

const FIRE = ['#ff5a2a', '#ffb02e', '#ffe36a'];
const CHUNK = new THREE.BoxGeometry(0.32, 0.26, 0.3);
const tmp = new THREE.Vector3();
const tmp2 = new THREE.Vector3();
const rnd = (a, b) => a + (b - a) * Math.random();
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const top = (b, k = 1) => tmp.set(b.x, b.cfg.height * k + 0.3, b.z);
const hitPoint = (b) => tmp2.set(b.x + rnd(-0.6, 0.6) * b.cfg.radius, rnd(0.4, b.cfg.height * 0.85), b.z + rnd(-0.6, 0.6) * b.cfg.radius);
const hex = (m) => `#${m.color.getHexString()}`;

// 四坡屋顶（底面中心在原点）：四个三角面各自按世界尺寸展开 uv，鱼鳞瓦横平竖直，不会像四棱锥那样被拧歪
function hipRoof(half, height) {
  const [TU, TV] = SHINGLE_TILE, L = half * 2, S = Math.hypot(half, height);
  const C = [[-half, half], [half, half], [half, -half], [-half, -half]];
  const pos = [], uv = [];
  for (let k = 0; k < 4; k++) {
    const [x0, z0] = C[k], [x1, z1] = C[(k + 1) % 4];
    pos.push(x0, 0, z0, x1, 0, z1, 0, height, 0);
    uv.push(0, 0, L / TU, 0, L / 2 / TU, S / TV);
  }
  pos.push(-half, 0, -half, half, 0, -half, half, 0, half, -half, 0, -half, half, 0, half, -half, 0, half); // 底面，朝下
  for (let i = 0; i < 6; i++) uv.push(0, 0);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

function box(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

// 程序化模型：门朝 +z（spawn 时按朝向旋转到面向岛中心）
const MODELS = {
  shed() {
    const mats = {
      main: clay('#b07a4a', { roughness: 0.85, ...surface('planks', 0.9) }),
      roof: clay('#c0503a', { roughness: 0.7, ...surface('shingles') }),
      dark: clay('#4a2e1e', surface('grain', 0.6)),
      door: clay('#7a4a2c', { roughness: 0.85, ...surface('planks') }), // 门板单独一种木色，不再是一块纯黑
    };
    const g = new THREE.Group();
    g.add(box(2.1, 1.6, 1.9, mats.main, 0, 0.8, 0));
    const roof = new THREE.Mesh(hipRoof(1.75 * Math.SQRT1_2, 1.1), mats.roof); // 和原来的四棱锥同样大小、同样朝向
    roof.position.y = 1.6;
    g.add(roof);
    const door = box(0.62, 1.05, 0.06, mats.door, 0, 0.52, 0.97);
    scaleUV(door.geometry, 1, 0.67, true); // 木板转成竖向，一扇门 4 块板
    g.add(door);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.16, 1.7, 0.16, mats.dark, sx * 1.04, 0.85, sz * 0.94));
    g.add(box(2.24, 0.12, 0.12, mats.dark, 0, 1.6, 0.97));
    return { g, mats, debris: [mats.main, mats.roof, mats.dark] };
  },
  tower() {
    const mats = { main: clay('#c9bba2', { roughness: 0.9, ...surface('bricks') }), roof: clay('#8f86ad'), dark: clay('#4f4558') };
    const g = new THREE.Group();
    const body = new THREE.Mesh(wrapCylinderUV(new THREE.CylinderGeometry(0.95, 1.1, 3.4, 10), ...BRICK_TILE), mats.main);
    body.position.y = 1.7;
    g.add(body);
    const cap = new THREE.Mesh(wrapCylinderUV(new THREE.CylinderGeometry(1.18, 1.12, 0.36, 10), ...BRICK_TILE), mats.main);
    cap.position.y = 3.56;
    g.add(cap);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const m = box(0.34, 0.42, 0.34, mats.main, Math.sin(a) * 0.98, 3.95, Math.cos(a) * 0.98);
      scaleUV(m.geometry, 0.34 / BRICK_TILE[0], 0.42 / BRICK_TILE[1]);
      m.rotation.y = a;
      g.add(m);
    }
    g.add(box(0.3, 0.55, 0.08, mats.dark, 0, 2.5, 1.0));
    g.add(box(0.4, 0.75, 0.08, mats.dark, 0, 0.37, 1.08));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 6), mats.dark);
    pole.position.y = 4.25;
    g.add(pole);
    g.add(box(0.55, 0.32, 0.04, mats.roof, 0.3, 4.55, 0));
    return { g, mats, debris: [mats.main, mats.main, mats.dark] };
  },
  stall() {
    const mats = {
      main: clay('#9a6a40', { roughness: 0.85, ...surface('planks', 0.9) }),
      roof: clay('#7a4fc0', { roughness: 0.7, ...surface('cloth', 0.6) }),
      dark: clay('#4a2e1e', surface('grain', 0.6)),
    };
    const g = new THREE.Group();
    g.add(box(1.8, 0.82, 1.0, mats.main, 0, 0.41, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.1, 1.95, 0.1, mats.dark, sx * 0.86, 0.97, sz * 0.46));
    const awning = box(2.15, 0.12, 1.35, mats.roof, 0, 1.98, 0.05);
    awning.rotation.x = 0.16;
    g.add(awning);
    ['#7dff6a', '#b46bff', '#29c7ff', '#ff6a86', '#ffe135'].forEach((c, i) => {
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.3, 8), glowMaterial(c));
      bottle.position.set(-0.64 + i * 0.32, 0.97, i % 2 ? 0.12 : -0.12);
      g.add(bottle);
    });
    return { g, mats, debris: [mats.main, mats.roof, mats.dark] };
  },
};

// 接触阴影的底面轮廓（模型局部坐标，门朝 +z）：hx / hz 半宽，rr 圆角（= 半宽就是圆），spread 暗部往外扩多远
const FOOT = {
  shed: { hx: 1.12, hz: 1.02, rr: 0.1, spread: 0.6, a: 0.9 },
  tower: { hx: 1.1, hz: 1.1, rr: 1.1, spread: 0.7, a: 0.9 },
  stall: { hx: 0.92, hz: 0.52, rr: 0.08, spread: 0.5, a: 0.85 },
};

export function createBuildings(scene, physics, particles) {
  const list = [];
  const chunks = [];
  const rubble = [];

  function spawn([kind, x, z, yaw = 0]) {
    const cfg = BUILDINGS[kind];
    const { g, mats, debris } = MODELS[kind]();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    shadows(g);
    scene.add(g);
    const flashMats = Object.values(mats);
    for (const m of flashMats) groundAO(m); // 墙根压暗：越贴地越暗（碎块落地后也一样）
    for (const m of flashMats) { m.emissive.set('#ffffff'); m.emissiveIntensity = 0; }
    const b = {
      kind, cfg, name: cfg.name, hp: cfg.hp, maxHp: cfg.hp, team: 'neutral', x, z, group: g, mats, flashMats, debris,
      body: { pos: new THREE.Vector3(x, 0, z), height: cfg.height, type: 'building' },
      dead: false, burn: 0, burnT: 0, burnBy: null, lastBy: null, wob: 0, wobV: 0, flash: 0, cracked: false,
      tiltX: 0, tiltZ: 0, pingT: 0, boomT: 0, hitBy: new WeakMap(),
    };
    b.collider = physics.addCircle({ x, z, radius: cfg.radius, y0: -1, height: cfg.height + 1, restitution: 0.35, building: b });
    list.push(b);
  }

  function crack(b) {
    b.cracked = true;
    b.tiltX = rnd(-0.06, 0.06);
    b.tiltZ = rnd(-0.06, 0.06);
    for (const m of b.flashMats) m.color.multiplyScalar(0.78);
    particles.emit('smoke', top(b, 0.7), { count: 12, size: 0.45, speed: 2, colors: ['#9a8f86', '#c9c0b6', '#b3a898'] });
    ctx.say(top(b), '摇摇欲坠…', '#ffd27a');
  }

  // h = { by, dmg, heavy, fire, water, shock }；返回实际扣掉的血量
  function damage(b, h = {}) {
    if (!b || b.dead) return 0;
    const dmg = Math.max(0, h.dmg ?? 0);
    if (h.water && b.burn > 0) {
      b.burn = 0;
      particles.emit('smoke', top(b), { count: 10, size: 0.4, colors: ['#ffffff', '#eef4ff'] });
      ctx.say(top(b), '灭火！', '#bff0ff');
    } else if (h.fire && b.cfg.flammable) {
      if (b.burn <= 0) { ctx.say(top(b), `${b.name}着火了！`, '#ffb35a'); ctx.sfx('burn', b.body.pos); }
      b.burn = BUILDINGS.burnTime;
      b.burnBy = h.by ?? b.burnBy;
    }
    if (b.cfg.armored && !h.heavy) {
      if ((dmg > 0 || h.fire || h.shock) && b.pingT <= 0) {
        b.pingT = 0.6;
        ctx.say(top(b), '叮！纹丝不动', '#d9d2e6');
        ctx.sfx('clang', b.body.pos);
        particles.emit('spark', top(b, 0.5), { count: 6 });
      }
      return 0;
    }
    if (dmg <= 0) return 0;
    b.hp = Math.max(0, b.hp - dmg);
    if (h.by) b.lastBy = h.by;
    b.flash = 0.14;
    b.wobV += 3 + dmg * 2;
    particles.emit('burst', hitPoint(b), { color: hex(b.mats.main), count: 6 + dmg * 4, size: 0.12 });
    ctx.sfx(b.cfg.armored ? 'clang' : 'thud', b.body.pos);
    ctx.events.emit('buildingHit', { building: b, dmg, by: h.by ?? null });
    if (b.hp <= 0) destroy(b);
    else if (!b.cracked && b.hp <= b.maxHp * 0.5) crack(b);
    return dmg;
  }

  function destroy(b) {
    b.dead = true;
    b.hp = 0;
    b.burn = 0;
    physics.removeCircle(b.collider);
    scene.remove(b.group);
    const r = b.cfg.radius, H = b.cfg.height;
    const c = new THREE.Vector3(b.x, H * 0.45, b.z);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(CHUNK, b.debris[i % b.debris.length]);
      m.position.set(b.x + rnd(-r, r) * 0.7, rnd(0.3, H * 0.9), b.z + rnd(-r, r) * 0.7);
      const base = rnd(0.7, 1.5);
      m.scale.setScalar(base);
      m.castShadow = true;
      scene.add(m);
      const dx = m.position.x - b.x, dz = m.position.z - b.z, d = Math.hypot(dx, dz) || 1;
      chunks.push({ m, base, life: rnd(1.4, 2.0), vel: new THREE.Vector3((dx / d) * rnd(2, 6), rnd(3, 8), (dz / d) * rnd(2, 6)),
        spin: new THREE.Vector3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)) });
    }
    // 留一小堆不挡路的瓦砾
    const pile = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const s = box(rnd(0.4, 0.8), rnd(0.15, 0.35), rnd(0.4, 0.8), b.debris[i % b.debris.length], rnd(-r, r) * 0.6, 0.1, rnd(-r, r) * 0.6);
      s.rotation.set(rnd(-0.3, 0.3), rnd(0, 6), rnd(-0.3, 0.3));
      pile.add(s);
    }
    pile.position.set(b.x, 0, b.z);
    shadows(pile);
    scene.add(pile);
    rubble.push(pile);
    particles.emit('smoke', c, { count: 26, size: 0.55, speed: 3 });
    particles.emit('burst', c, { color: hex(b.mats.main), count: 30, size: 0.16 });
    particles.emit('land', tmp.set(b.x, 0, b.z), { radius: r, strength: 14 });
    physics.radialImpulse(c, r + 1.4, 6, 5);
    ctx.shake(0.45);
    ctx.sfx(b.cfg.volatile ? 'poof' : 'thud', c);
    ctx.say(tmp.set(b.x, H + 0.4, b.z), `${b.name}塌了！`, '#ffd27a', { big: true });
    ctx.events.emit('buildingDestroyed', { building: b, kind: b.kind, by: b.lastBy });
    if (b.cfg.volatile) b.boomT = 0.22;
  }

  // 着火的木棚会点燃贴着它的人和物（只点火不扣血，烧伤由各自的燃烧状态结算）
  function igniteAround(b) {
    for (const body of physics.bodies) {
      if (body.pos.y > b.cfg.height) continue;
      if (Math.hypot(body.pos.x - b.x, body.pos.z - b.z) > b.cfg.radius + body.radius + 0.4) continue;
      hit(body, { by: b.burnBy, fire: true, spell: 'burning-shed' });
    }
  }

  const alive = () => list.filter((b) => !b.dead);
  const edge = (b, x, z) => Math.hypot(b.x - x, b.z - z) - b.cfg.radius;

  ctx.events.on('explode', (e) => {
    const R = e.radius ?? 4.4;
    for (const b of alive()) {
      if (e.pos.y > b.cfg.height + 1.5 || e.pos.y < -2) continue;
      const d = Math.max(0, edge(b, e.pos.x, e.pos.z));
      if (d > R) continue;
      const f = Math.max(0.3, 1 - d / R);
      damage(b, { by: e.by, dmg: Math.max(1, Math.round((e.dmg ?? 2) * f + 0.3)), heavy: true, fire: e.fire !== false });
    }
  });
  ctx.events.on('anvilImpact', (e) => {
    for (const b of alive()) if (edge(b, e.pos.x, e.pos.z) <= (e.radius ?? 1.3)) damage(b, { by: e.by, dmg: e.dmg ?? 4, heavy: true });
  });
  ctx.events.on('projectileWall', ({ wall, proj, by }) => {
    const b = wall?.building;
    if (!b || b.dead) return;
    const t = physics.time;
    if ((b.hitBy.get(proj) ?? -Infinity) > t - 0.3) return; // 弹墙的球同一下只算一次
    b.hitBy.set(proj, t);
    damage(b, { by, dmg: 1, ...(proj.o?.buildingHit ?? {}) });
  });
  ctx.events.on('fireCone', ({ origin, dir, range, halfAngle, by }) => {
    for (const b of alive()) {
      const dx = b.x - origin.x, dz = b.z - origin.z, d = Math.hypot(dx, dz);
      if (d - b.cfg.radius > range) continue;
      if (d > b.cfg.radius && (dx * dir.x + dz * dir.z) / d < Math.cos(halfAngle + Math.asin(Math.min(1, b.cfg.radius / d)))) continue;
      damage(b, { by, dmg: 0, fire: true });
    }
  });
  ctx.events.on('boltWall', ({ pos, by }) => {
    for (const b of alive()) if (edge(b, pos.x, pos.z) < 0.7) damage(b, { by, dmg: 1, shock: true });
  });
  physics.on('wallHit', ({ body, impact, src }) => {
    const b = src?.building;
    if (!b || b.dead || impact < BUILDINGS.slamMin) return;
    const t = physics.time;
    if ((b.hitBy.get(body) ?? -Infinity) > t - 0.3) return;
    b.hitBy.set(body, t);
    damage(b, { by: body.userData?.lastBy?.body ?? null, dmg: impact >= 14 ? 2 : 1, heavy: impact >= 11 });
  });

  function update(dt) {
    for (const b of list) {
      if (b.boomT > 0) {
        b.boomT -= dt;
        if (b.boomT <= 0) {
          const c = new THREE.Vector3(b.x, 0.8, b.z);
          explode(c, { by: b.lastBy, radius: 3.2, power: 11, lift: 10, dmg: 2, color: '#b46bff', fire: false, ignite: true, spell: 'potion-stall', shake: 0.55 });
          ctx.say(tmp.set(b.x, 2.4, b.z), '药剂殉爆！', '#d9a8ff', { big: true });
          ctx.sfx('boom', c);
        }
      }
      if (b.dead) continue;
      b.pingT = Math.max(0, b.pingT - dt);
      if (b.burn > 0) {
        b.burn -= dt;
        b.burnT += dt;
        for (let i = 0; i < 2; i++) {
          particles.spawn({ pos: tmp.set(b.x + rnd(-0.7, 0.7) * b.cfg.radius, rnd(0.6, b.cfg.height), b.z + rnd(-0.7, 0.7) * b.cfg.radius),
            vel: new THREE.Vector3(rnd(-0.4, 0.4), rnd(1.6, 3.2), rnd(-0.4, 0.4)), life: rnd(0.35, 0.6), size: 0.3, sizeEnd: 0.05, color: pick(FIRE), glow: true, drag: 1.5 });
        }
        if (Math.random() < 0.15) particles.emit('smoke', tmp.set(b.x, b.cfg.height + 0.3, b.z), { count: 1, size: 0.35 });
        if (b.burnT >= BUILDINGS.burnTick) {
          b.burnT = 0;
          igniteAround(b);
          damage(b, { by: b.burnBy, dmg: 1 });
          if (b.dead) continue;
        }
      } else b.burnT = 0;
      b.flash = Math.max(0, b.flash - dt);
      b.wobV += (-140 * b.wob - 9 * b.wobV) * dt;
      b.wob = Math.max(-1, Math.min(1, b.wob + b.wobV * dt));
      const k = (b.flash / 0.14) * 0.7;
      for (const m of b.flashMats) if (m.emissiveIntensity !== k) m.emissiveIntensity = k;
      b.group.rotation.x = b.tiltX + b.wob * 0.08;
      b.group.rotation.z = b.tiltZ - b.wob * 0.06;
      if (b.cracked && Math.random() < dt * 1.5) {
        particles.emit('smoke', tmp.set(b.x + rnd(-0.5, 0.5), b.cfg.height * 0.8, b.z + rnd(-0.5, 0.5)), { count: 1, size: 0.3, colors: ['#9a8f86', '#c9c0b6'] });
      }
    }
    for (let i = chunks.length - 1; i >= 0; i--) {
      const s = chunks[i], p = s.m.position;
      s.life -= dt;
      if (s.life <= 0 || p.y < -20) { scene.remove(s.m); chunks.splice(i, 1); continue; }
      s.vel.y += PHYSICS.gravity * dt;
      p.addScaledVector(s.vel, dt);
      s.m.rotation.x += s.spin.x * dt; s.m.rotation.y += s.spin.y * dt; s.m.rotation.z += s.spin.z * dt;
      const g = physics.groundAt(p.x, p.z);
      if (g !== -Infinity && p.y < g + 0.12 && p.y > g - 0.6 && s.vel.y < 0) {
        p.y = g + 0.12;
        s.vel.y *= -0.3; s.vel.x *= 0.55; s.vel.z *= 0.55;
        s.spin.multiplyScalar(0.5);
      }
      if (s.life < 0.4) s.m.scale.setScalar(s.base * (s.life / 0.4));
    }
  }

  // 接触阴影用：活着的建筑的底面轮廓（塌了就不再垫，瓦砾自己有投影）
  const spots = [];
  function contactSpots() {
    spots.length = 0;
    for (const b of list) if (!b.dead) spots.push(b.spot ??= { x: b.x, z: b.z, yaw: b.group.rotation.y, ...FOOT[b.kind] });
    return spots;
  }

  function reset() {
    for (const b of list) { scene.remove(b.group); if (!b.dead) physics.removeCircle(b.collider); }
    for (const p of rubble) scene.remove(p);
    for (const s of chunks) scene.remove(s.m);
    list.length = 0;
    rubble.length = 0;
    chunks.length = 0;
    BUILDINGS.sites.forEach(spawn);
  }

  BUILDINGS.sites.forEach(spawn);
  return { contactSpots, list, alive, update, reset, hit: damage };
}
