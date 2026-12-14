// 法术瞄准与范围查询小工具：施法点、地面落点钳制、扇形 / 射线 / 最近目标查询
import * as THREE from 'three';
import { octagonExtent, APOTHEM } from '../physics.js';
import { ctx } from './core.js';

export function originOf(caster, out = new THREE.Vector3()) {
  if (caster.castOrigin) return caster.castOrigin(out);
  const b = caster.body;
  return out.set(b.pos.x, b.pos.y + b.height * 0.7, b.pos.z);
}

// 地面落点：限制在施法距离内，并收进岛内（区域、铁砧不会落到岛外）
export function groundTarget(caster, maxRange, out = new THREE.Vector3()) {
  const b = caster.body;
  const ap = caster.aimPoint ?? b.pos;
  let dx = ap.x - b.pos.x;
  let dz = ap.z - b.pos.z;
  const d = Math.hypot(dx, dz);
  if (d > maxRange) { dx *= maxRange / d; dz *= maxRange / d; }
  out.set(b.pos.x + dx, 0, b.pos.z + dz);
  if (ctx.physics.landing) return Object.assign(out, ctx.physics.landing(out, .3, b.pos, maxRange));
  const ext = octagonExtent(out.x, out.z);
  const lim = APOTHEM - 1.2;
  if (ext > lim) out.multiplyScalar(lim / ext);
  const g = ctx.physics.groundAt(out.x, out.z);
  out.y = g === -Infinity ? 0 : g;
  return out;
}

export function cone(origin, dir, range, halfAngle, exclude = null) {
  const out = [];
  const cos = Math.cos(halfAngle);
  for (const b of ctx.physics.bodies) {
    if (b === exclude) continue;
    const dx = b.pos.x - origin.x;
    const dz = b.pos.z - origin.z;
    const dy = b.pos.y + b.height * 0.5 - origin.y;
    if (Math.abs(dy) > 2.2) continue;
    const d = Math.hypot(dx, dz);
    if (d > range + b.radius) continue;
    if (d > 0.6 && (dx * dir.x + dz * dir.z) / d < cos) continue;
    out.push({ body: b, d, f: 1 - Math.min(1, d / (range + b.radius)) });
  }
  return out;
}

// 射线贴着地面平扫：返回与射线距离 < width 的实体（按距离排序）以及被静态物体截断后的长度
export function sweep(from, dir, len, width, exclude = null) {
  const step = 0.25;
  let L = len;
  const p = new THREE.Vector3();
  for (let s = step; s <= len; s += step) {
    p.copy(from).addScaledVector(dir, s);
    if (ctx.physics.staticHit(p, 0.08)) { L = s; break; }
  }
  const hits = [];
  for (const b of ctx.physics.bodies) {
    if (b === exclude) continue;
    const cx = b.pos.x - from.x;
    const cz = b.pos.z - from.z;
    const t = cx * dir.x + cz * dir.z;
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
