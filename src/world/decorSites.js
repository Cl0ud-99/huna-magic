// 小物件的摆放表：纯数据 + 校验，不依赖 three（Node 里也能跑）。
// tests/decor.test.js 用 decorProblems() 守住“不压路、不插进建筑、不进刷怪圈、不压道具、不挡门口”。
// 位置分两类：按建筑局部坐标手摆的（门朝 +z，lx / lz 是相对建筑的偏移，ry 是额外朝向），和沿喷泉广场 / 路网自动排的。
import { BUILDINGS, ISLAND } from '../config.js';
import { APOTHEM, octagonExtent } from '../physics.js';
import { CAULDRON_POS } from './cauldron.js';
import { BARRELS, CRATES, MUSHROOMS } from './props.js';
import { ROAD_COUNT, roadAt, roadEdge, inBuilding } from './roads.js';

export const SPAWN_RING = APOTHEM - 2.6 * ISLAND.scale; // 怪物刷新圈（battle.js position）

// 每种小物件：r 占地半径（互相让开用）；hx / hz / rr 接触阴影的底面轮廓（模型局部坐标，正面朝 +z）；spot: false 不垫暗片
// 没写 hx / hz 的（扫帚、书页）按半径 r 的圆算
export const DECOR_FOOT = {
  lamp: { r: 0.3, hx: 0.2, hz: 0.2, rr: 0.2, spread: 0.35, a: 0.8 },
  bench: { r: 0.8, hx: 0.74, hz: 0.24, rr: 0.06 },
  signpost: { r: 0.3, hx: 0.1, hz: 0.1, rr: 0.1, spread: 0.3, a: 0.7 },
  noticeBoard: { r: 0.9, hx: 0.8, hz: 0.08, rr: 0.04 },
  barrels: { r: 0.85, hx: 0.62, hz: 0.6, rr: 0.25 },
  sacks: { r: 0.65, hx: 0.5, hz: 0.4, rr: 0.2 },
  hay: { r: 0.9, hx: 0.72, hz: 0.45, rr: 0.18 },
  firewood: { r: 0.6, hx: 0.42, hz: 0.36, rr: 0.1 },
  chopBlock: { r: 0.45, hx: 0.24, hz: 0.24, rr: 0.24, spread: 0.3, a: 0.8 },
  flowerBed: { r: 0.8, hx: 0.74, hz: 0.38, rr: 0.08 },
  planter: { r: 0.4, hx: 0.27, hz: 0.27, rr: 0.27, spread: 0.3, a: 0.8 },
  clothesline: { r: 1.5, hx: 1.42, hz: 0.16, rr: 0.05, spot: false },
  fence: { r: 1.0, hx: 1.0, hz: 0.06, rr: 0.04, spread: 0.3, a: 0.6 },
  dummy: { r: 0.5, hx: 0.28, hz: 0.22, rr: 0.2, spread: 0.35, a: 0.8 },
  rack: { r: 0.7, hx: 0.58, hz: 0.16, rr: 0.05, spread: 0.3, a: 0.7 },
  broom: { r: 0.3, spot: false },
  books: { r: 0.45, hx: 0.3, hz: 0.17, rr: 0.05, spread: 0.25, a: 0.7 },
  pages: { r: 0.7, spot: false },
  garden: { r: 1.3, hx: 1.05, hz: 1.0, rr: 0.06, spot: false },
  potionCrate: { r: 0.6, hx: 0.4, hz: 0.3, rr: 0.05, spread: 0.3, a: 0.8 },
};

const WARM = '#ffd27a', CYAN = '#8fe9ff', VIOLET = '#c9a8ff';
const sites = [];
const face = (x, z, tx = 0, tz = 0) => Math.atan2(tx - x, tz - z);
const put = (kind, x, z, yaw, extra) => { sites.push({ kind, x, z, yaw, ...extra }); };
// 同一组（group）的小物件是成套摆的，不做互相让开
const clearOf = (x, z, r, group) => sites.every((o) => (group && o.group === group) || Math.hypot(x - o.x, z - o.z) >= r + DECOR_FOOT[o.kind].r + 0.12);
const PROP_SPOTS = [...BARRELS, ...CRATES].map(([x, z]) => [x, z, 0.8]).concat(MUSHROOMS.map(([x, z]) => [x, z, 1.0]));
const clearOfProps = (x, z, m) => PROP_SPOTS.every(([px, pz, pr]) => Math.hypot(x - px, z - pz) >= pr + m);

// 建筑局部坐标 → 世界坐标（和 roads.js 的 inBuilding 同一套换算）
const building = (i) => { const [, x, z, yaw = 0] = BUILDINGS.sites[i]; return { x, z, yaw, c: Math.cos(yaw), s: Math.sin(yaw) }; };
const near = (i, kind, lx, lz, ry = 0, extra) => {
  const b = building(i);
  put(kind, b.x + lx * b.c + lz * b.s, b.z - lx * b.s + lz * b.c, b.yaw + ry, extra);
};
// 相对另一件小物件摆（ox / oz 是它的局部偏移）
const beside = (o, kind, ox, oz, ry = 0, extra) => {
  const c = Math.cos(o.yaw), s = Math.sin(o.yaw);
  put(kind, o.x + ox * c + oz * s, o.z - ox * s + oz * c, o.yaw + ry, extra);
};

// —— 按建筑摆的（sites 下标：0 木棚 1 石塔 2 药剂摊 3 石塔 4 木棚 5 药剂摊 6 温室 7 观星台 8 水井 9 书亭 10 鸡舍 11 风车）——
// 都放在门朝向岛中心的那一侧或镜头能看到的侧面，不塞到建筑背后；物件的正面（局部 +z）朝向见各处注释
near(0, 'clothesline', -2.6, -0.3, -Math.PI / 2); // 木棚朝镜头一侧的晾衣绳
near(0, 'planter', -1.25, 1.5);
near(0, 'bench', 2.1, 0.5, -Math.PI / 2); // 背对木棚、面朝镜头
near(1, 'dummy', 2.6, 0.9, Math.PI / 2 - 0.25); // 石塔旁的小训练场：两个木人面对武器架
near(1, 'dummy', 2.6, -0.9, Math.PI / 2 + 0.2);
near(1, 'rack', 4.1, 0, -Math.PI / 2);
near(2, 'planter', 1.4, 0.55);
near(3, 'bench', -2.25, 0.3, -Math.PI / 2); // 塔脚的观景长椅，背对塔、面朝镜头
near(3, 'planter', -1.25, 1.35);
{
  // 北边木棚的柴垛、靠在柴垛上的扫帚、砧木和橡木桶
  const wood = { x: 2.05, z: -14.75, yaw: 0.2 };
  const b = building(4);
  const local = (lx, lz) => [b.x + lx * b.c + lz * b.s, b.z - lx * b.s + lz * b.c];
  [wood.x, wood.z] = local(2.05, 0.25);
  put('firewood', wood.x, wood.z, wood.yaw, { group: 'wood' });
  beside(wood, 'broom', 0.12, 0.52, 0, { group: 'wood' });
  [wood.x, wood.z] = local(2.75, 1.6);
  put('chopBlock', wood.x, wood.z, 0.6);
  [wood.x, wood.z] = local(-2.15, 0.15);
  put('barrels', wood.x, wood.z, 0.3);
}
near(4, 'planter', -1.35, 1.55);
near(4, 'planter', 1.35, 1.55);
near(5, 'planter', 1.4, 0.5);
near(5, 'sacks', -1.95, -0.5, 0.3);
near(6, 'flowerBed', 1.72, -0.1, Math.PI / 2); // 温室两侧墙外的花坛
near(6, 'flowerBed', -1.72, -0.1, Math.PI / 2);
near(6, 'planter', 1.32, 1.55);
near(6, 'planter', -1.32, 1.55);
near(7, 'bench', 2.05, 0.75); // 观星台旁看星星的长椅
near(7, 'planter', 1.3, 1.4);
near(7, 'planter', -1.3, 1.4);
near(8, 'bench', -1.75, 0.3, -Math.PI / 2); // 水井旁的长椅，背对水井、面朝镜头
near(8, 'planter', -1.15, 1.1);
near(9, 'books', -1.5, 0.45, 0.3); // 书亭旁的书堆和散落的书页
near(9, 'books', 1.3, 1.35, 1.2);
near(9, 'pages', 2.0, 2.2);
near(9, 'bench', 2.3, 0.6);
near(9, 'planter', -1.25, 1.25);
near(10, 'hay', 2.05, 0.15, 0.3, { cat: true }); // 鸡舍旁：草垛（上面趴着一只猫）和一袋饲料
near(10, 'sacks', 1.2, 1.45);
{
  // 鸡舍和药剂摊之间的小菜园，三面篱笆，朝鸡舍的一面敞开
  const garden = { x: -5.76, z: 14.63, yaw: Math.PI / 2 + 0.08 };
  put('garden', garden.x, garden.z, garden.yaw, { group: 'garden' });
  beside(garden, 'fence', 0, -1.05, 0, { group: 'garden' });
  beside(garden, 'fence', 1.1, 0, Math.PI / 2, { group: 'garden' });
  beside(garden, 'fence', -1.1, 0, Math.PI / 2, { group: 'garden' });
}
near(11, 'sacks', 1.8, 0.85, 0.4); // 风车旁的麦袋和干草
near(11, 'hay', -2.15, 0.25, -0.3);
put('potionCrate', -4.4, -16.0, face(-4.4, -16.0, CAULDRON_POS.x, CAULDRON_POS.z)); // 炼金锅旁的药剂箱

// 整个底面轮廓都不压路、不插进建筑
function fits(kind, x, z, yaw, clearance) {
  return clearOf(x, z, DECOR_FOOT[kind].r) && footSamples({ kind, x, z, yaw }).every(([px, pz]) => roadEdge(px, pz) >= clearance && !inBuilding(px, pz, 0));
}

// —— 喷泉广场一圈：先挑离路最远的位置，再每次挑离已选位置最远的，间隔均匀 ——
const angDist = (a, b) => { const d = Math.abs(a - b) % (Math.PI * 2); return Math.min(d, Math.PI * 2 - d); };
function ring(kind, radius, clearance, count, minGap, yawOf, extra) {
  const cands = [];
  for (let k = 0; k < 120; k++) {
    const a = (k / 120) * Math.PI * 2, x = Math.sin(a) * radius, z = Math.cos(a) * radius, yaw = yawOf({ x, z });
    if (!fits(kind, x, z, yaw, clearance)) continue;
    cands.push({ a, x, z, yaw, e: Math.min(...footSamples({ kind, x, z, yaw }).map(([px, pz]) => roadEdge(px, pz))) });
  }
  const chosen = [];
  while (chosen.length < count && cands.length) {
    let best = 0, bestScore = -1;
    for (let i = 0; i < cands.length; i++) {
      const c = cands[i], score = chosen.length ? Math.min(...chosen.map((o) => angDist(c.a, o.a))) : c.e;
      if (score > bestScore) { bestScore = score; best = i; }
    }
    if (chosen.length && bestScore < minGap) break;
    const c = cands.splice(best, 1)[0];
    chosen.push(c);
    put(kind, c.x, c.z, c.yaw, extra);
  }
}
const inward = (c) => Math.atan2(c.z, -c.x); // 灯臂（局部 +x）指向岛中心
ring('lamp', 4.75, 0.42, 6, 0.6, inward, { glow: WARM });
ring('planter', 5.5, 0.45, 4, 0.7, (c) => face(c.x, c.z), { shrub: true });
ring('bench', 5.95, 0.75, 3, 1.2, (c) => face(c.x, c.z));

// —— 路边灯柱：每条路两根，左右交替，灯臂伸向路面；颜色跟着建筑走（温室 / 观星台青色，炼金锅紫色）——
const ROAD_GLOW = [WARM, WARM, WARM, WARM, WARM, WARM, CYAN, CYAN, VIOLET];
for (let i = 0; i < ROAD_COUNT; i++) {
  [0.44, 0.8].forEach((f, k) => {
    const p = roadAt(i, f), side = (i + k) % 2 ? 1 : -1, nx = -p.tz * side, nz = p.tx * side;
    const x = p.x + nx * 1.42, z = p.z + nz * 1.42;
    if (roadEdge(x, z) < 0.22 || !clearOf(x, z, DECOR_FOOT.lamp.r)) return;
    if (Math.hypot(x - ISLAND.spawn.x, z - ISLAND.spawn.z) < 2.2 || !clearOfProps(x, z, 0.5)) return;
    if (Math.hypot(x - CAULDRON_POS.x, z - CAULDRON_POS.z) < 2.4) return;
    put('lamp', x, z, Math.atan2(nz, -nx), { glow: ROAD_GLOW[i] ?? WARM });
  });
}

// —— 岔路口的路牌：相邻两条路起点方向的中间，离路最宽的那几个位置 ——
{
  const starts = Array.from({ length: ROAD_COUNT }, (_, i) => { const p = roadAt(i, 0.14); return Math.atan2(p.x, p.z); }).sort((a, b) => a - b);
  const forks = starts.map((a, i) => {
    const b = i + 1 < starts.length ? starts[i + 1] : starts[0] + Math.PI * 2, m = (a + b) / 2;
    const x = Math.sin(m) * 7.3, z = Math.cos(m) * 7.3;
    return { x, z, gap: b - a, e: roadEdge(x, z) };
  }).filter((f) => f.e >= 0.55 && clearOf(f.x, f.z, DECOR_FOOT.signpost.r) && clearOfProps(f.x, f.z, 0.3)).sort((p, q) => q.gap - p.gap).slice(0, 5);
  for (const f of forks) put('signpost', f.x, f.z, face(f.x, f.z));
}

// —— 告示板：广场外圈离路最远的位置，面朝岛中心 ——
{
  let best = null;
  for (let k = 0; k < 120; k++) {
    const a = (k / 120) * Math.PI * 2, x = Math.sin(a) * 6.9, z = Math.cos(a) * 6.9, yaw = face(x, z);
    const e = Math.min(...footSamples({ kind: 'noticeBoard', x, z, yaw }).map(([px, pz]) => roadEdge(px, pz)));
    if (e >= 0.7 && fits('noticeBoard', x, z, yaw, 0.7) && clearOfProps(x, z, 0.3) && (!best || e > best.e)) best = { x, z, e };
  }
  if (best) put('noticeBoard', best.x, best.z, face(best.x, best.z));
}

export const DECOR_SITES = sites;

// 物件底面轮廓上的采样点（世界坐标）：有 hx / hz 的取矩形四角 + 边中点，否则取半径 r 的圆
export function footSamples(s) {
  const f = DECOR_FOOT[s.kind], c = Math.cos(s.yaw), sn = Math.sin(s.yaw), pts = [];
  if (f.hx === undefined) {
    for (let k = 0; k < 8; k++) pts.push([Math.sin((k * Math.PI) / 4) * f.r, Math.cos((k * Math.PI) / 4) * f.r]);
  } else {
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) pts.push([a * f.hx, b * f.hz]);
  }
  return pts.map(([lx, lz]) => [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c]);
}

// 摆位体检：返回问题列表（空数组 = 全部合格）
export function decorProblems(list = DECOR_SITES) {
  const out = [];
  const doors = BUILDINGS.sites.map(([, x, z, yaw = 0]) => ({ x, z, c: Math.cos(yaw), s: Math.sin(yaw) }));
  list.forEach((s, i) => {
    const f = DECOR_FOOT[s.kind], r = f.r, d = Math.hypot(s.x, s.z), tag = `${s.kind}#${i}(${s.x.toFixed(1)},${s.z.toFixed(1)})`;
    const samples = footSamples(s);
    if (samples.some(([x, z]) => APOTHEM - octagonExtent(x, z) < 1.2) || APOTHEM - octagonExtent(s.x, s.z) < 1.8) out.push(`${tag} 太靠岛边`);
    if (Math.abs(d - SPAWN_RING) < 1.0 + r * 0.3) out.push(`${tag} 压在刷怪圈上`);
    if (samples.some(([x, z]) => roadEdge(x, z) < 0.1)) out.push(`${tag} 压在路面上`);
    if (samples.some(([x, z]) => inBuilding(x, z, 0))) out.push(`${tag} 插进建筑里`);
    if (Math.hypot(s.x - CAULDRON_POS.x, s.z - CAULDRON_POS.z) < 1.9 + r * 0.5) out.push(`${tag} 贴着炼金锅`);
    if (Math.hypot(s.x - ISLAND.spawn.x, s.z - ISLAND.spawn.z) < 1.8 + r * 0.5) out.push(`${tag} 压着出生点`);
    for (const [px, pz, pr] of PROP_SPOTS) if (Math.hypot(s.x - px, s.z - pz) < pr + r * 0.6) out.push(`${tag} 压着道具`);
    for (const b of doors) {
      const dx = s.x - b.x, dz = s.z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c;
      if (Math.abs(lx) < 0.7 + r * 0.3 && lz > 0 && lz < 2.4) out.push(`${tag} 挡住门口`);
    }
    for (let j = 0; j < i; j++) {
      const o = list[j];
      if (s.group && s.group === o.group) continue;
      if (Math.hypot(s.x - o.x, s.z - o.z) < (r + DECOR_FOOT[o.kind].r) * 0.8) out.push(`${tag} 和 ${o.kind}#${j} 叠在一起`);
    }
  });
  return out;
}
