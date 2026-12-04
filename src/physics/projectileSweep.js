// Sweep the projectile center against the same expanded footprints used by the point queries.
// t is a fraction of this segment, not a distance. Static colliders retain their center-height rules.
function band(start, delta, min, max) {
  if (delta === 0) return start >= min && start <= max ? [0, 1] : null;
  const a = (min - start) / delta, b = (max - start) / delta;
  return a < b ? [a, b] : [b, a];
}

function disc(x, z, dx, dz, radius) {
  const a = dx * dx + dz * dz;
  const c = x * x + z * z - radius * radius;
  if (a === 0) return c < 0 ? [0, 1] : null;
  const b = x * dx + z * dz;
  const det = b * b - a * c;
  if (det <= 0) return null;
  const half = Math.sqrt(det);
  return [(-b - half) / a, (-b + half) / a];
}

function entry(a, b, earliest = 0) {
  if (!a || !b) return Infinity;
  const t = Math.max(earliest, a[0], b[0]);
  const end = Math.min(1, a[1], b[1]);
  return end > 0 && t <= end ? t : Infinity;
}

function railingEntry(s, from, dx, dy, dz, radius) {
  const height = band(from.y, dy, -Infinity, s.height);
  if (!height) return Infinity;
  const x = from.x - s.ax, z = from.z - s.az;
  const ex = s.bx - s.ax, ez = s.bz - s.az;
  const length = Math.hypot(ex, ez), r = radius + s.thickness;
  const a = entry(disc(x, z, dx, dz, r), height);
  if (!length) return a;
  const b = entry(disc(x - ex, z - ez, dx, dz, r), height);
  const ux = ex / length, uz = ez / length;
  // Capsule = the two round caps plus the strip between them.
  const along = band(x * ux + z * uz, dx * ux + dz * uz, 0, length);
  const across = band(x * uz - z * ux, dx * uz - dz * ux, -r, r);
  if (!along || !across) return Math.min(a, b);
  const strip = entry([Math.max(along[0], across[0]), Math.min(along[1], across[1])], height);
  return Math.min(a, b, strip);
}

export function sweepProjectile(world, from, to, radius, { hitIds, caster, casterStartsAt }) {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  const hits = [];
  for (const wall of world.segments) {
    const t = railingEntry(wall, from, dx, dy, dz, radius);
    if (t <= 1) hits.push({ t, wall });
  }
  for (const wall of world.circles) {
    const height = band(from.y, dy, wall.y0, wall.y0 + wall.height);
    if (!height) continue;
    const t = entry(disc(from.x - wall.x, from.z - wall.z, dx, dz, radius + wall.radius), height);
    if (t <= 1) hits.push({ t, wall });
  }
  for (const body of world.bodies) {
    if (hitIds.has(body.id) || (body === caster && casterStartsAt > 1)) continue;
    const p = body.pos;
    const height = band(from.y, dy, p.y - radius, p.y + body.height + radius);
    if (!height) continue;
    const t = entry(disc(from.x - p.x, from.z - p.z, dx, dz, body.radius + radius), height,
      body === caster ? casterStartsAt : 0);
    if (t <= 1) hits.push({ t, body });
  }
  // When hits are simultaneous, solids shield the actors behind them.
  return hits.sort((a, b) => a.t - b.t || Number(!!b.wall) - Number(!!a.wall));
}

// Called only if an endpoint penetrates the terrain. Clip the sweep at the
// landing so an earlier actor can be hit, but nothing behind the floor can.
export function floorEntry(world, from, to, radius) {
  const touching = (t) => {
    const x = from.x + (to.x - from.x) * t;
    const y = from.y + (to.y - from.y) * t;
    const z = from.z + (to.z - from.z) * t;
    return y - radius < world.groundAt(x, z);
  };
  if (touching(0)) return 0;
  let lo = 0, hi = 1;
  for (let i = 0; i < 13; i++) {
    const mid = (lo + hi) * 0.5;
    if (touching(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}
