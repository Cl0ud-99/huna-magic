// 路网：从喷泉广场往外，通到每栋建筑门口和炼金锅。只决定地面怎么铺（island.js 铺卵石、切半砖，groundDetail.js 让开），不进物理。
// 每条路是一段三次贝塞尔：起点在广场环里，中段往一侧弯一点，末段顺着门的朝向笔直进门。
import { BUILDINGS } from '../config.js';
import { CAULDRON_POS } from './cauldron.js';
import { mulberry32 } from '../util.js';

const START_R = 3.75;
const SEGS = [];
const LINES = []; // 每条路的折线点、累计弧长和总长（decorSites.js 沿着路摆灯柱用）
const rng = mulberry32(4711);

function addRoad(tx, tz, hw) {
  const a = Math.atan2(tx, tz), sx = Math.sin(a) * START_R, sz = Math.cos(a) * START_R;
  const dx = tx - sx, dz = tz - sz, L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L;
  const bend = (rng() < 0.5 ? -1 : 1) * (0.9 + rng() * 1.1);
  // P1 往一侧偏，P2 在直线上：终点切线和门的朝向一致
  const p1x = sx + dx / 3 + nx * bend, p1z = sz + dz / 3 + nz * bend;
  const p2x = sx + (dx * 2) / 3, p2z = sz + (dz * 2) / 3;
  const pts = [[sx, sz]], cum = [0];
  let px = sx, pz = sz;
  for (let i = 1; i <= 14; i++) {
    const t = i / 14, u = 1 - t;
    const x = u * u * u * sx + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t * t * t * tx;
    const z = u * u * u * sz + 3 * u * u * t * p1z + 3 * u * t * t * p2z + t * t * t * tz;
    SEGS.push({ ax: px, az: pz, bx: x, bz: z, hw });
    cum.push(cum[i - 1] + Math.hypot(x - px, z - pz));
    pts.push([x, z]);
    px = x;
    pz = z;
  }
  LINES.push({ pts, cum, len: cum[cum.length - 1], hw });
}

// 门都朝向岛中心（config.js 的 BUILDINGS.sites），路的终点放在门前踏步外面一点
for (const [kind, x, z, yaw = 0] of BUILDINGS.sites) {
  if (BUILDINGS[kind].road === false) continue;
  const d = BUILDINGS[kind].radius + 0.35;
  addRoad(x + Math.sin(yaw) * d, z + Math.cos(yaw) * d, 0.85);
}
{
  const d = Math.hypot(CAULDRON_POS.x, CAULDRON_POS.z), k = (d - 1.75) / d;
  addRoad(CAULDRON_POS.x * k, CAULDRON_POS.z * k, 0.7);
}

// 所有路段（island.js 沿着它们铺路基）
export const ROAD_SEGS = SEGS;
export const ROAD_COUNT = LINES.length;

// 第 i 条路弧长比例 f 处的位置和单位切线方向（tx, tz）
export function roadAt(i, f) {
  const L = LINES[i], target = Math.min(1, Math.max(0, f)) * L.len;
  let k = 1;
  while (k < L.cum.length - 1 && L.cum[k] < target) k++;
  const [ax, az] = L.pts[k - 1], [bx, bz] = L.pts[k], seg = L.cum[k] - L.cum[k - 1] || 1, t = (target - L.cum[k - 1]) / seg;
  return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, tx: (bx - ax) / seg, tz: (bz - az) / seg };
}

// 离最近一条路的路边多远：负数在路面上
export function roadEdge(x, z) {
  let best = Infinity;
  for (const s of SEGS) {
    const ex = s.bx - s.ax, ez = s.bz - s.az, l2 = ex * ex + ez * ez || 1;
    const t = Math.min(1, Math.max(0, ((x - s.ax) * ex + (z - s.az) * ez) / l2));
    const d = Math.hypot(x - (s.ax + ex * t), z - (s.az + ez * t)) - s.hw;
    if (d < best) best = d;
  }
  return best;
}

// 同上，另外给出离开路面的方向（单位向量）
export function roadQuery(x, z) {
  let best = Infinity, nx = 0, nz = 1;
  for (const s of SEGS) {
    const ex = s.bx - s.ax, ez = s.bz - s.az, l2 = ex * ex + ez * ez || 1;
    const t = Math.min(1, Math.max(0, ((x - s.ax) * ex + (z - s.az) * ez) / l2));
    const qx = x - (s.ax + ex * t), qz = z - (s.az + ez * t), l = Math.hypot(qx, qz);
    if (l - s.hw < best) {
      best = l - s.hw;
      nx = l > 1e-6 ? qx / l : 0;
      nz = l > 1e-6 ? qz / l : 1;
    }
  }
  return { d: best, nx, nz };
}

// 建筑 / 炼金锅脚下（按各自模型的地基轮廓，局部坐标门朝 +z）；m 是外扩余量
export function inBuilding(x, z, m = 0) {
  if (Math.hypot(x - CAULDRON_POS.x, z - CAULDRON_POS.z) < 1.15 + m) return true;
  for (const [kind, bx, bz, yaw = 0] of BUILDINGS.sites) {
    const dx = x - bx, dz = z - bz, c = Math.cos(yaw), s = Math.sin(yaw);
    const lx = dx * c - dz * s, lz = dx * s + dz * c, ax = Math.abs(lx);
    if (kind === 'shed' && ((ax < 1.24 + m && Math.abs(lz) < 1.14 + m) || (ax < 0.4 + m && lz > 0 && lz < 1.37 + m))) return true;
    if (kind === 'tower' && (Math.hypot(lx, lz) < 1.3 + m || (ax < 0.44 + m && lz > 0 && lz < 1.5 + m))) return true;
    if (kind === 'stall' && ((ax < 1.0 + m && Math.abs(lz) < 0.56 + m) || Math.hypot(lx + 1.08, lz - 0.22) < 0.32 + m)) return true;
    // 新建筑：按 config 里的 foot（圆角矩形）判断
    const f = BUILDINGS[kind].foot;
    if (f) {
      const qx = ax - (f.hx - f.rr), qz = Math.abs(lz) - (f.hz - f.rr);
      if (Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - f.rr < m + 0.12) return true;
    }
  }
  return false;
}
