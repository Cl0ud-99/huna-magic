// 统一 3D 圆柱刚体物理：玩家、未来的队友/怪物、油桶、木箱共用同一数据结构与固定步长更新
import { Vector3 } from 'three';
import { PHYSICS, ISLAND } from './config.js';
import { resolvePair, resolveStatics, resolvePads, staticHit } from './physics/contacts.js';
import { makeZone, resolveZones } from './physics/zones.js';

let nextId = 1;

export function createBody(opts = {}) {
  const pos = new Vector3(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
  return {
    id: nextId++,
    type: opts.type ?? 'prop',
    pos, // 脚底中心
    vel: new Vector3(),
    radius: opts.radius ?? 0.5,
    height: opts.height ?? 1,
    mass: opts.mass ?? 1,
    grounded: false,
    friction: opts.friction ?? PHYSICS.defaultFriction,
    restitution: opts.restitution ?? 0.2,
    pushable: opts.pushable ?? true,
    knock: opts.knock ?? 1, // 击退倍率：1 = 正常，0 = 推不动（霸体）；精英 / 老院长更难推开
    tenacity: opts.tenacity ?? 0, // 韧性：控制时长（击飞硬直 / 麻痹 / 变羊 / 压扁）按 1 - tenacity 缩短；头目 0.5、老院长 0.7
    statuses: { wet: 0, burn: 0, shock: 0, squashed: 0, sheep: 0 },
    // —— 运行时辅助字段 ——
    prevPos: pos.clone(), // 渲染插值用
    drive: new Vector3(), // 期望水平速度（玩家输入 / 未来 AI 写入）
    stun: 0, // 击飞硬直：期间忽略 drive，摩擦乘以 knockbackDecay
    surfaceFriction: 1, // 地表倍率（冰面 = PHYSICS.iceFriction / defaultFriction）
    supported: true,
    offIsland: false,
    fallen: false,
    inWater: false,
    padCooldown: 0,
    onIce: false,
    slow: 1, // 区域减速倍率（带电水洼等）
    userData: opts.userData ?? {},
  };
}

// 八边形：第 k 条边的外法线角度为 k·45°（sin, cos 约定），顶点位于 k·45° ± 22.5°
export const OCT_NORMALS = Array.from({ length: 8 }, (_, k) => ({
  x: Math.sin((k * Math.PI) / 4),
  z: Math.cos((k * Math.PI) / 4),
}));
export const APOTHEM = ISLAND.radius * Math.cos(Math.PI / 8);

export function octagonExtent(x, z) {
  let m = -Infinity;
  for (const n of OCT_NORMALS) m = Math.max(m, x * n.x + z * n.z);
  return m;
}

export function octagonEdge(k, inset = 0, radius = ISLAND.radius) {
  const a0 = (k * Math.PI) / 4 - Math.PI / 8;
  const a1 = (k * Math.PI) / 4 + Math.PI / 8;
  const n = OCT_NORMALS[k];
  return {
    ax: Math.sin(a0) * radius - n.x * inset,
    az: Math.cos(a0) * radius - n.z * inset,
    bx: Math.sin(a1) * radius - n.x * inset,
    bz: Math.cos(a1) * radius - n.z * inset,
    nx: -n.x, // 指向岛内
    nz: -n.z,
  };
}

const tmp = new Vector3();

export class PhysicsWorld {
  constructor() {
    this.bodies = [];
    this.segments = [];
    this.circles = [];
    this.pads = [];
    this.waters = [];
    this.zones = [];
    this.listeners = new Map();
    this.acc = 0;
    this.alpha = 0;
    this.time = 0;
    this.groundAt = (x, z) => (octagonExtent(x, z) <= APOTHEM ? ISLAND.topY : -Infinity);
  }

  on(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    const list = this.listeners.get(type);
    list.push(fn);
    return () => { const i = list.indexOf(fn); if (i >= 0) list.splice(i, 1); };
  }

  emit(type, data) {
    const list = this.listeners.get(type);
    if (list) for (const fn of list) fn(data);
  }

  add(body) { this.bodies.push(body); return body; }
  remove(body) {
    const i = this.bodies.indexOf(body);
    if (i >= 0) this.bodies.splice(i, 1);
  }
  setGround(fn) { this.groundAt = fn; }
  addSegment(s) { const o = { thickness: 0.2, height: 1, restitution: 0.35, ...s }; this.segments.push(o); return o; }
  // 换成新数组而不是原地删：碰撞循环里打碎护栏时不会跳过下一段
  removeSegment(s) { if (this.segments.includes(s)) this.segments = this.segments.filter((x) => x !== s); }
  restoreSegment(s) { if (!this.segments.includes(s)) this.segments = [...this.segments, s]; }
  addCircle(c) { const o = { y0: -1, height: 2, restitution: 0.3, ...c }; this.circles.push(o); return o; }
  addPad(p) { const pad = { power: 15, push: 2.2, ...p }; this.pads.push(pad); return pad; }
  addWater(w) { this.waters.push(w); }
  removeCircle(c) { const i = this.circles.indexOf(c); if (i >= 0) this.circles.splice(i, 1); }
  addZone(z) { const zone = makeZone(z); this.zones.push(zone); return zone; }
  clearZones() { for (const z of this.zones) z.dead = true; this.zones.length = 0; }
  zonesAt(x, z, type) { return this.zones.filter((q) => (!type || q.type === type) && (x - q.x) ** 2 + (z - q.z) ** 2 < q.radius ** 2); }

  teleport(b, x, y, z) {
    b.pos.set(x, y, z);
    b.prevPos.copy(b.pos);
    b.vel.set(0, 0, 0);
    b.fallen = false;
    b.offIsland = false;
    b.grounded = false;
  }

  step(dt) {
    const h = PHYSICS.fixedDt;
    this.acc += Math.min(dt, 0.25);
    let n = 0;
    while (this.acc >= h && n < PHYSICS.maxSubSteps) {
      this.fixedStep(h);
      this.acc -= h;
      n++;
    }
    if (n >= PHYSICS.maxSubSteps) this.acc = 0;
    this.alpha = this.acc / h;
  }

  fixedStep(h) {
    this.time += h;
    const bodies = this.bodies;
    resolveZones(this, h);
    for (const b of bodies) {
      b.prevPos.copy(b.pos);
      for (const k in b.statuses) if (b.statuses[k] > 0) b.statuses[k] = Math.max(0, b.statuses[k] - h);
      integrate(b, h);
      // 防呆：速度上限 + NaN 回滚
      if (b.vel.lengthSq() > PHYSICS.maxSpeed ** 2) b.vel.setLength(PHYSICS.maxSpeed);
      if (!Number.isFinite(b.pos.x + b.pos.y + b.pos.z + b.vel.x + b.vel.y + b.vel.z)) {
        b.pos.copy(b.prevPos);
        b.vel.set(0, 0, 0);
      }
    }
    for (const b of bodies) this.resolveGround(b);
    // 在实体碰撞产生硬直之前，结算需要固定步长连续路径的攻击。
    this.emit('beforeContacts', { dt: h });
    for (let iter = 0; iter < 2; iter++) {
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) resolvePair(bodies[i], bodies[j], this, iter === 0);
      }
    }
    for (const b of bodies) {
      resolveStatics(b, this);
      resolvePads(b, this);
      this.resolveWater(b);
      if (!b.fallen && b.pos.y < PHYSICS.killY) {
        b.fallen = true;
        this.emit('fell', { body: b });
      }
    }
  }

  resolveGround(b) {
    const g = this.groundAt(b.pos.x, b.pos.z);
    const wasGrounded = b.grounded;
    b.grounded = false;
    b.supported = g > -Infinity;
    if (!b.supported) {
      if (!b.offIsland && b.pos.y < PHYSICS.cliffY) {
        b.offIsland = true;
        this.emit('cliff', { body: b });
      }
      return;
    }
    const below = g - b.pos.y; // > 0：脚底陷入地面
    if (below > PHYSICS.stepHeight) {
      const previousGround = this.groundAt(b.prevPos.x, b.prevPos.z);
      if (previousGround === -Infinity) {
        if (this.ledgeCollision) this.ledgeCollision(b);
        else if (below < 1.6) pushOutOfIsland(b); // 从真正的岛外撞回岩壁。
        return;
      }
      // 池沿的台阶高度与下落造成的穿透深度是两回事。
      if (g - previousGround > PHYSICS.stepHeight || b.prevPos.y < previousGround - 1e-6) return;
    }
    if (below < 0) {
      // 下台阶吸附（走进水池等）
      if (wasGrounded && -below < PHYSICS.stepHeight && b.vel.y <= 0.01) {
        b.pos.y = g;
        b.vel.y = 0;
        b.grounded = true;
      }
      return;
    }
    const impact = -b.vel.y;
    b.pos.y = g;
    if (impact > PHYSICS.bounceThreshold && b.restitution > 0.05) {
      b.vel.y = impact * b.restitution;
    } else {
      b.vel.y = Math.max(0, b.vel.y);
      b.grounded = true;
    }
    b.offIsland = false;
    if (!wasGrounded && impact > 1.5) this.emit('land', { body: b, impact });
  }

  resolveWater(b) {
    let inside = null;
    for (const w of this.waters) {
      const dx = b.pos.x - w.x;
      const dz = b.pos.z - w.z;
      if (dx * dx + dz * dz < w.radius * w.radius && b.pos.y < w.surfaceY + 0.25) { inside = w; break; }
    }
    if (inside) {
      b.statuses.wet = 3; // 踩入水池刷新潮湿 3 秒
      if (!b.inWater) this.emit('splash', { body: b, x: b.pos.x, z: b.pos.z, y: inside.surfaceY, strength: b.vel.length() });
    }
    b.inWater = !!inside;
  }

  applyImpulse(b, j, stun = PHYSICS.stunTime) {
    const k = b.knock ?? 1; // 击退抗性：冲量和硬直都按 knock 缩放
    if (!b.pushable || b.mass <= 0 || k <= 0) return;
    b.vel.addScaledVector(j, k / b.mass);
    if (j.y * k > 0.01) b.grounded = false;
    b.stun = Math.max(b.stun, stun * Math.min(1, k, 1 - (b.tenacity ?? 0)));
  }

  // 径向冲击：速度增量按 1/√质量 缩放（轻的木箱飞得更高更远，重的油桶也能被掀起）
  radialImpulse(center, radius, strength, lift, exclude = null, maxLift = 14) {
    const hits = [];
    for (const b of this.bodies) {
      if (b === exclude || !b.pushable) continue;
      const dx = b.pos.x - center.x;
      const dz = b.pos.z - center.z;
      if (Math.abs(b.pos.y + b.height * 0.5 - center.y) > radius) continue;
      const d = Math.hypot(dx, dz);
      if (d > radius + b.radius) continue;
      const f = Math.max(0.25, 1 - Math.max(d, 0.5) / (radius + b.radius)); // 距离最小钳位 0.5
      const nx = d > 1e-4 ? dx / d : 1;
      const nz = d > 1e-4 ? dz / d : 0;
      const inv = 1 / Math.sqrt(b.mass);
      const dvy = Math.min(maxLift, lift * (0.5 + 0.5 * f) * inv);
      const dvh = Math.min(24, strength * f * inv);
      this.applyImpulse(b, tmp.set(nx * dvh * b.mass, dvy * b.mass, nz * dvh * b.mass));
      hits.push({ body: b, falloff: f });
    }
    return hits;
  }

  // 磁力吸引：每个固定步长调用，加速度随距离衰减；距离钳位 + 单步速度增量上限
  pull(center, radius, strength, h, exclude = null) {
    for (const b of this.bodies) {
      if (b === exclude || !b.pushable) continue;
      const dx = center.x - b.pos.x;
      const dy = center.y - (b.pos.y + b.height * 0.5);
      const dz = center.z - b.pos.z;
      const d = Math.max(0.5, Math.hypot(dx, dy, dz));
      if (d > radius) continue;
      const a = Math.min(60, strength * (0.35 + 0.65 * (1 - d / radius)));
      const dv = Math.min(1.2, a * h);
      b.vel.x += (dx / d) * dv;
      b.vel.y += (dy / d) * dv + -PHYSICS.gravity * h * 0.85; // 抵消大部分重力：被吸到半空
      b.vel.z += (dz / d) * dv;
      b.vel.multiplyScalar(d < 1.2 ? 0.9 : 0.985); // 靠近中心时阻尼，挤成一团而不是来回穿过
      b.grounded = false;
      b.stun = Math.max(b.stun, 0.2);
    }
  }

  queryRadius(p, r, exclude = null) {
    return this.bodies.filter((b) => {
      if (b === exclude) return false;
      if (p.y + r < b.pos.y || p.y - r > b.pos.y + b.height) return false;
      return Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < r + b.radius;
    });
  }

  staticHit(p, r) { return staticHit(this, p, r); }

  interpolate(b, out) { return out.lerpVectors(b.prevPos, b.pos, this.alpha); }
}

function integrate(b, h) {
  if (b.stun > 0) b.stun -= h;
  if (b.padCooldown > 0) b.padCooldown -= h;
  b.vel.y += PHYSICS.gravity * h;
  const stunned = b.stun > 0;
  const tx = stunned ? 0 : b.drive.x * b.slow;
  const tz = stunned ? 0 : b.drive.z * b.slow;
  if (b.grounded) {
    let k = b.friction * b.surfaceFriction * (stunned ? PHYSICS.knockbackDecay : 1);
    if (b.onIce && (tx !== 0 || tz !== 0)) k = Math.max(k, PHYSICS.iceControl);
    const f = 1 - Math.exp(-k * h);
    b.vel.x += (tx - b.vel.x) * f;
    b.vel.z += (tz - b.vel.z) * f;
  } else if (tx !== 0 || tz !== 0) {
    const f = 1 - Math.exp(-PHYSICS.airControl * h);
    b.vel.x += (tx - b.vel.x) * f;
    b.vel.z += (tz - b.vel.z) * f;
  } else {
    const f = Math.exp(-PHYSICS.airDrag * h);
    b.vel.x *= f;
    b.vel.z *= f;
  }
  b.pos.addScaledVector(b.vel, h);
}

function pushOutOfIsland(b) {
  let best = OCT_NORMALS[0];
  let m = -Infinity;
  for (const n of OCT_NORMALS) {
    const d = b.pos.x * n.x + b.pos.z * n.z;
    if (d > m) { m = d; best = n; }
  }
  const push = APOTHEM - m + 0.02;
  b.pos.x += best.x * push;
  b.pos.z += best.z * push;
  const vn = b.vel.x * best.x + b.vel.z * best.z;
  if (vn < 0) {
    b.vel.x -= best.x * vn;
    b.vel.z -= best.z * vn;
  }
}
