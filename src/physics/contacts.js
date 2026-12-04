// 接触求解：实体间圆-圆弹性碰撞与叠放、静态护栏/柱体、弹跳蘑菇触发区
// 仅由 physics.js 调用；所有实体都是竖直圆柱（pos 为脚底中心）。

const STACK_TOLERANCE = 0.3;

export function resolvePair(a, b, world, emitEvents) {
  const dx = b.pos.x - a.pos.x;
  const dz = b.pos.z - a.pos.z;
  const minD = a.radius + b.radius;
  const d2 = dx * dx + dz * dz;
  if (d2 >= minD * minD) return;
  const aTop = a.pos.y + a.height;
  const bTop = b.pos.y + b.height;
  if (a.pos.y >= bTop || b.pos.y >= aTop) return;

  // 叠放：一方脚底已接近另一方顶面 → 站上去，而不是被侧向挤开
  if (stackOn(a, b, bTop, world) || stackOn(b, a, aTop, world)) return;

  const d = Math.sqrt(d2);
  const nx = d > 1e-5 ? dx / d : 1;
  const nz = d > 1e-5 ? dz / d : 0;
  const ia = a.pushable ? 1 / a.mass : 0;
  const ib = b.pushable ? 1 / b.mass : 0;
  const sum = ia + ib;
  if (sum === 0) return;

  // 位置修正（按质量倒数分配）
  const pen = minD - d;
  a.pos.x -= (nx * pen * ia) / sum;
  a.pos.z -= (nz * pen * ia) / sum;
  b.pos.x += (nx * pen * ib) / sum;
  b.pos.z += (nz * pen * ib) / sum;

  // 动量传递：相对速度沿法线的冲量
  const rel = (b.vel.x - a.vel.x) * nx + (b.vel.z - a.vel.z) * nz;
  if (rel >= 0) return;
  const e = -rel > 1.5 ? (a.restitution + b.restitution) * 0.5 : 0; // 慢速推挤不反弹
  const j = (-(1 + e) * rel) / sum;
  a.vel.x -= nx * j * ia;
  a.vel.z -= nz * j * ia;
  b.vel.x += nx * j * ib;
  b.vel.z += nz * j * ib;
  if (-rel > 4) {
    // 高速撞击：双方短暂硬直，让动量能"滑"出去形成连锁撞击
    a.stun = Math.max(a.stun, 0.2);
    b.stun = Math.max(b.stun, 0.2);
  }
  if (emitEvents && j > 0.3) world.emit('collide', { a, b, impulse: j, nx, nz });
}

function stackOn(top, base, baseTop, world) {
  if (top.pos.y < baseTop - STACK_TOLERANCE) return false;
  if (top.vel.y > base.vel.y + 0.5) return false;
  const impact = base.vel.y - top.vel.y;
  const wasGrounded = top.grounded;
  top.pos.y = baseTop;
  top.vel.y = base.vel.y;
  top.vel.x += (base.vel.x - top.vel.x) * 0.08;
  top.vel.z += (base.vel.z - top.vel.z) * 0.08;
  top.grounded = true;
  top.offIsland = false;
  if (!wasGrounded && impact > 2) world.emit('land', { body: top, impact, on: base });
  return true;
}

export function resolveStatics(b, world) {
  for (const s of world.segments) {
    if (b.pos.y > s.height) continue; // 飞得比护栏高就越过去
    const ex = s.bx - s.ax;
    const ez = s.bz - s.az;
    let t = ((b.pos.x - s.ax) * ex + (b.pos.z - s.az) * ez) / (ex * ex + ez * ez);
    t = Math.min(1, Math.max(0, t));
    pushFromPoint(b, s.ax + ex * t, s.az + ez * t, s.thickness, s.restitution, world, s);
  }
  for (const c of world.circles) {
    if (b.pos.y > c.y0 + c.height || b.pos.y + b.height < c.y0) continue;
    pushFromPoint(b, c.x, c.z, c.radius, c.restitution, world, c);
  }
}

function pushFromPoint(b, cx, cz, r, e, world, src) {
  const dx = b.pos.x - cx;
  const dz = b.pos.z - cz;
  const minD = b.radius + r;
  const d2 = dx * dx + dz * dz;
  if (d2 >= minD * minD) return;
  const d = Math.sqrt(d2);
  const nx = d > 1e-5 ? dx / d : (src.nx ?? 1);
  const nz = d > 1e-5 ? dz / d : (src.nz ?? 0);
  b.pos.x = cx + nx * minD;
  b.pos.z = cz + nz * minD;
  const vn = b.vel.x * nx + b.vel.z * nz;
  if (vn >= 0) return;
  const hard = -vn > 3;
  const k = hard ? 1 + e : 1;
  b.vel.x -= nx * vn * k;
  b.vel.z -= nz * vn * k;
  if (hard) world.emit('wallHit', { body: b, impact: -vn, src });
}

// 弹跳蘑菇：任何实体进入菌盖范围即被高高弹起
export function resolvePads(b, world) {
  if (b.padCooldown > 0) return;
  for (const p of world.pads) {
    const dx = b.pos.x - p.x;
    const dz = b.pos.z - p.z;
    const reach = p.radius + b.radius * 0.4;
    if (dx * dx + dz * dz > reach * reach) continue;
    if (b.pos.y > p.top + 0.2 || b.pos.y + b.height < p.top - 0.45) continue;
    if (b.vel.y > 2) continue;
    const d = Math.hypot(dx, dz) || 1;
    b.pos.y = Math.max(b.pos.y, p.top);
    b.vel.y = p.power * Math.min(1.1, 1 / Math.sqrt(b.mass));
    b.vel.x += (dx / d) * p.push;
    b.vel.z += (dz / d) * p.push;
    b.grounded = false;
    b.padCooldown = 0.35;
    b.stun = Math.max(b.stun, 0.15);
    world.emit('bounce', { body: b, pad: p });
    return;
  }
}

// 供法术弹道检测是否撞上静态物体
export function staticHit(world, p, r) {
  for (const s of world.segments) {
    if (p.y > s.height) continue;
    const ex = s.bx - s.ax;
    const ez = s.bz - s.az;
    let t = ((p.x - s.ax) * ex + (p.z - s.az) * ez) / (ex * ex + ez * ez);
    t = Math.min(1, Math.max(0, t));
    if (Math.hypot(p.x - (s.ax + ex * t), p.z - (s.az + ez * t)) < r + s.thickness) return s;
  }
  for (const c of world.circles) {
    if (p.y > c.y0 + c.height || p.y < c.y0) continue;
    if (Math.hypot(p.x - c.x, p.z - c.z) < r + c.radius) return c;
  }
  return null;
}
