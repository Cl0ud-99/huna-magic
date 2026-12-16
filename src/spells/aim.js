// 法术瞄准与范围查询小工具：施法点、地面落点钳制、扇形 / 射线 / 最近目标查询
import * as THREE from 'three';
import { octagonExtent, APOTHEM } from '../physics.js';
import { ctx } from './core.js';

export function originOf(caster, out = new THREE.Vector3()) {
  if (caster.castOrigin) return caster.castOrigin(out);
  const b = caster.body;
  return out.set(b.pos.x, b.pos.y + b.height * 0.7, b.pos.z);
}

export function projectileOrigin(caster) {
  const origin = originOf(caster);
  const { pos, height } = caster.body;
  origin.y = Math.max(origin.y, pos.y + height * .7);
  return origin;
}

function rangedPoint(caster, maxRange, out) {
  const origin = caster.body.pos;
  const aim = caster.aimPoint ?? origin;
  const distance = Math.hypot(aim.x - origin.x, aim.z - origin.z);
  if (distance <= maxRange) return out.copy(aim);
  return out.set(aim.x - origin.x, 0, aim.z - origin.z).multiplyScalar(maxRange / distance).add(origin);
}

export function groundTarget(caster, maxRange, out = new THREE.Vector3()) {
  rangedPoint(caster, maxRange, out).setY(0);
  if (ctx.physics.landing) return Object.assign(out, ctx.physics.landing(out, .3, caster.body.pos, maxRange));
  const ext = octagonExtent(out.x, out.z);
  const lim = APOTHEM - 1.2;
  if (ext > lim) out.multiplyScalar(lim / ext);
  const g = ctx.physics.groundAt(out.x, out.z);
  out.y = g === -Infinity ? 0 : g;
  return out;
}

export function freeTarget(caster, maxRange, out = new THREE.Vector3()) {
  if (caster.team === 'enemy') return groundTarget(caster, maxRange, out);
  rangedPoint(caster, maxRange, out);
  const ground = ctx.physics.groundAt(out.x, out.z);
  return out.setY(Number.isFinite(ground) ? ground : caster.aimPoint?.y ?? caster.body.pos.y);
}

export function cone(origin, dir, range, halfAngle, exclude = null) {
  const out = [];
  const cos = Math.cos(halfAngle);
  const horizontal = Math.hypot(dir.x, dir.z);
  for (const b of ctx.physics.bodies) {
    if (b === exclude) continue;
    const dx = b.pos.x - origin.x;
    const dz = b.pos.z - origin.z;
    const dy = b.pos.y + b.height * 0.5 - origin.y;
    const d = Math.hypot(dx, dz);
    if (Math.abs(dy) > range + b.height * 0.5) continue;
    if (Math.abs(dy * horizontal - d * dir.y) > 2.2) continue;
    if (d > range * horizontal + b.radius) continue;
    if (d > 0.6 && dx * dir.x + dz * dir.z < cos * d * horizontal) continue;
    out.push({ body: b, d, f: 1 - Math.min(1, d / (range + b.radius)) });
  }
  return out;
}

export function sweep(from, dir, len, width, exclude = null) {
  const step = 0.25;
  let L = len;
  const p = new THREE.Vector3();
  for (let s = step; s <= len; s += step) {
    p.copy(from).addScaledVector(dir, s);
    if (ctx.physics.staticHit(p, 0.08)) { L = s; break; }
  }
  const hits = [];
  const horizontalSq = dir.x ** 2 + dir.z ** 2;
  for (const b of ctx.physics.bodies) {
    if (b === exclude) continue;
    const cx = b.pos.x - from.x;
    const cz = b.pos.z - from.z;
    const t = horizontalSq > 1e-6 ? (cx * dir.x + cz * dir.z) / horizontalSq
      : (b.pos.y + b.height * 0.5 - from.y) / dir.y;
    if (t < 0 || t > L + b.radius) continue;
    const py = from.y + dir.y * t;
    if (py < b.pos.y - 0.3 || py > b.pos.y + b.height + 0.3) continue;
    const ox = cx - dir.x * t;
    const oz = cz - dir.z * t;
    if (ox * ox + oz * oz < (width + b.radius) ** 2) hits.push({ body: b, t });
  }
  hits.sort((a, b) => a.t - b.t);
  return { hits, length: L };
}

export function nearest(pos, radius, skip = null) {
  let best = null;
  let bd = radius;
  for (const b of ctx.physics.bodies) {
    if (skip && (skip === b || skip.has?.(b))) continue;
    const d = Math.hypot(b.pos.x - pos.x, b.pos.y + b.height * 0.5 - pos.y, b.pos.z - pos.z);
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}

export const yawDir = (a, out = new THREE.Vector3()) => out.set(Math.sin(a), 0, Math.cos(a));
