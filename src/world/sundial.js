// 每块石头都是真几何：倒角石板、之间留石缝（缝里露出下面暗色的石台），高低和倾斜各有一点错落；古铜线是嵌在缝里的金属条。
// 全部合并成一个网格、一次 draw call。
// 只改画面：物理地面仍是 topY = 0 的平面。
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { APOTHEM, octagonExtent, octagonEdge } from '../physics.js';
import { clay, mulberry32 } from '../util.js';
import { meadowColor } from './foliage.js';
import { FELT_SPAN, feltTile } from './textures.js';

const TOP_Y = 0; // 石面顶 = 物理地面
const GAP = 0.06; // 石缝宽
const R_IN = 4.02; // 喷泉广场环外缘
const LAWN_IN = 4.85;
export const LAWN_EDGE = APOTHEM - 4.9;
export const LAWN_Y = -0.018;
export const EMBLEM_RADIUS = 12.3;
const BASE_RADIUS = 1.68;
const A_TRIM = APOTHEM - 4.5; // 收边条石外缘
const A_OUT = APOTHEM - 1.35; // 路缘石外缘，再往外是岛边草皮
const A_HALL = A_OUT - 0.34; // 人字外廊外缘 / 路缘石内缘
const S = APOTHEM + 0.5; // 细节贴图覆盖 [-S, S]²
const TAU = Math.PI * 2;
const WEDGE = TAU / 12;

const COL = {
  ivory: '#e6dcc9', hall: '#c2b29a', trim: '#bba98d', curb: '#ab9a82',
  bronze: '#b8914c', paint: '#c79d55', engrave: '#8a6c3e', inlay: '#efe7d6',
};
const HALL_TINTS = [COL.hall, '#c9baa1', '#bba98f', '#c6b69c'];
// 四元素彩石徽（世界 x / z 平面上的角度）
export const ELEMENTS = [
  { a: -0.75 * Math.PI, color: '#be8473', glyph: 'fire' },
  { a: -0.25 * Math.PI, color: '#cbb06a', glyph: 'bolt' },
  { a: 0.75 * Math.PI, color: '#86a9b4', glyph: 'water' },
  { a: 0.25 * Math.PI, color: '#a39886', glyph: 'stone' },
];
// 水滴符号：底下一个圆，两条切线收到尖上（尖朝 -1，和火的尖同向）；尖角约 53°，倒角不会出毛刺
const DROP = (() => {
  const c = 0.35, r = 0.6, b = Math.acos(r / (1 + c)), pts = [[0, -1]];
  for (let i = 0; i <= 18; i++) { const p = b + ((TAU - 2 * b) * i) / 18; pts.push([r * Math.sin(p), c - r * Math.cos(p)]); }
  return pts;
})();
// 符号形状和悬浮的元素石对应（elementStones.js 也拿它做发光层）：火 = 晶簇剪影，雷 = 闪电，水 = 水滴，石 = 菱形
export const GLYPHS = {
  fire: [[0, -1], [0.24, -0.42], [0.5, -0.62], [0.42, 0.1], [0.3, 0.6], [0, 0.8], [-0.3, 0.6], [-0.42, 0.1], [-0.5, -0.62], [-0.24, -0.42]],
  bolt: [[0.2, -1], [-0.5, 0.12], [-0.05, 0.12], [-0.25, 1], [0.5, -0.18], [0.05, -0.18]],
  water: DROP,
  stone: [[0, -1], [0.72, 0], [0, 1], [-0.72, 0]],
};
// 符号的“尖”（局部 -y）朝外：转到元素徽所在角度 a 的径向方向；s = 符号缩放。sundial.js 的嵌石和 elementStones.js 的发光层共用这一份
export function glyphPts(glyph, a, s = 0.72) {
  const c = Math.cos(a + Math.PI / 2), n = Math.sin(a + Math.PI / 2);
  return GLYPHS[glyph].map(([x, y]) => [(x * c - y * n) * s, (x * n + y * c) * s]);
}
const ELEM_AT = ELEMENTS.map(({ a: angle }) => [EMBLEM_RADIUS * Math.cos(angle), EMBLEM_RADIUS * Math.sin(angle)]);
// 破损斑块：按三圈均匀排布（相邻圈错开半格、每块带一点随机抖动），各个方向都有破损，不会偏到一侧
let RUIN_SPOTS = null;
function ruinZone(x, z) {
  if (!RUIN_SPOTS) {
    RUIN_SPOTS = [];
    let s = 20261210;
    const rr = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const [f, n, size, ph] of [[0.5, 6, 2.6, 0.25], [0.72, 8, 3, 0.75], [0.93, 10, 3.2, 0.1]]) {
      for (let i = 0; i < n; i++) {
        const a = ((i + ph + (rr() - 0.5) * 0.45) / n) * Math.PI * 2, rad = A_OUT * f * (0.94 + 0.12 * rr());
        RUIN_SPOTS.push([rad * Math.cos(a), rad * Math.sin(a), size * (0.75 + 0.5 * rr()), 0.75 + 0.25 * rr()]);
      }
    }
  }
  // 斑块边缘用一点高频扰动打散，别是正圆
  const wob = 0.18 * Math.sin(x * 1.7 + z * 0.9) * Math.sin(z * 1.3 - x * 0.6);
  let best = 0;
  for (const [sx, sz, size, k] of RUIN_SPOTS) {
    const d = Math.hypot(x - sx, z - sz) / size + wob;
    if (d < 1) best = Math.max(best, k * (1 - THREE.MathUtils.smoothstep(d, 0.3, 1)));
  }
  return Math.max(best, 0.12); // 斑块之间也留一点零星小破损
}
function ruinAt(x, z) {
  const ss = THREE.MathUtils.smoothstep, e = A_OUT - octagonExtent(x, z);
  const zone = ruinZone(x, z);
  const ring = 0.5 + 0.5 * (1 - ss(e, 0.5, 7));
  return THREE.MathUtils.clamp(zone * ring + 0.15 * (1 - ss(e, 0, 2.2)), 0, 1);
}
// 点在多边形里（射线法）
function inside(p, x, z) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// 细节凹凸图高度：底 0.6，刻槽和镶线略凹
const H = { base: 0.6, inlay: 0.5, engrave: 0.36, crack: 0.42 };

// 石块参数：bevel 倒角，seg 倒角段数，depth 厚度，lift 抬高，jitter 顶面随机下沉，tilt 随机倾斜，shade 明暗随机
const STONE = { bevel: 0.045, seg: 1, depth: 0.12, lift: 0, jitter: 0.01, tilt: 0.006, shade: 0.045, ruin: 1 }; // ruin：1 = 参与残破，2 = 只会整条缺掉（古铜条），0 = 不破
// 外廊人字砖：boost 把破损度放大（原来缺砖 2.3%、崩角 12.9%，看着太新），loose = 没崩没缺的砖也有一部分松动下沉、歪斜、发暗（不加三角面）
const BRICK = { bevel: 0.03, seg: 1, depth: 0.08, lift: 0, jitter: 0.012, tilt: 0.014, shade: 0.06, ruin: 1, boost: 1.1, loose: 0.3 };
const STRIP = { bevel: 0.012, seg: 1, depth: 0.06, lift: -0.007, jitter: 0, tilt: 0, shade: 0.02, ruin: 2 };
const FLAT = { jitter: 0, tilt: 0, ruin: 0 }; // 元素徽：平、不破

const col = new THREE.Color();
const m4 = new THREE.Matrix4();
const eul = new THREE.Euler();
const sstep = THREE.MathUtils.smoothstep;
const pol = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const gray = (h) => { const v = Math.round(THREE.MathUtils.clamp(h, 0, 1) * 255); return `rgb(${v},${v},${v})`; };

// ---------- 多边形工具（点都是世界 [x, z]） ----------
function area(p) {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length];
    s += x1 * z2 - x2 * z1;
  }
  return s / 2;
}
// Sutherland–Hodgman：subj 可以是凹的，clip 必须是凸的
function clipConvex(subj, clip) {
  const sg = Math.sign(area(clip));
  let out = subj;
  for (let i = 0; i < clip.length && out.length; i++) {
    const [ax, az] = clip[i], [bx, bz] = clip[(i + 1) % clip.length];
    const side = ([x, z]) => sg * ((bx - ax) * (z - az) - (bz - az) * (x - ax));
    const inp = out;
    out = [];
    for (let j = 0; j < inp.length; j++) {
      const p = inp[j], q = inp[(j + 1) % inp.length], sp = side(p), sq = side(q);
      if (sp >= 0) out.push(p);
      if ((sp >= 0) !== (sq >= 0)) {
        const t = sp / (sp - sq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
  }
  return out;
}
// 凸多边形每条边往里收 h（留石缝）
export function inset(pts, h) {
  const sg = Math.sign(area(pts)), n = pts.length, lines = [];
  for (let i = 0; i < n; i++) {
    const [px, pz] = pts[i], [qx, qz] = pts[(i + 1) % n];
    const L = Math.hypot(qx - px, qz - pz) || 1, dx = (qx - px) / L, dz = (qz - pz) / L;
    lines.push([px - sg * dz * h, pz + sg * dx * h, dx, dz]);
  }
  return lines.map((l1, i) => {
    const l0 = lines[(i + n - 1) % n];
    const cr = l0[2] * l1[3] - l0[3] * l1[2];
    if (Math.abs(cr) < 1e-6) return [l1[0], l1[1]];
    const t = ((l1[0] - l0[0]) * l1[3] - (l1[1] - l0[1]) * l1[2]) / cr;
    return [l0[0] + l0[2] * t, l0[1] + l0[3] * t];
  });
}
// 扇环石块：径向两边按等宽石缝收进去（g = 缝宽，0 = 不留缝）
export function sectorPts(r0, r1, a0, a1, cx = 0, cz = 0, step = 0.3, g = GAP) {
  const h = g / 2, ri = r0 + h, ro = r1 - h, pts = [];
  if (ro - ri < 0.05) return pts;
  const ao0 = a0 + Math.asin(Math.min(1, h / ro)), ao1 = a1 - Math.asin(Math.min(1, h / ro));
  const ai0 = a0 + Math.asin(Math.min(1, h / ri)), ai1 = a1 - Math.asin(Math.min(1, h / ri));
  if (ao1 <= ao0 || ai1 <= ai0) return pts;
  const no = Math.max(1, Math.ceil(((ao1 - ao0) * ro) / step)), ni = Math.max(1, Math.ceil(((ai1 - ai0) * ri) / step));
  for (let j = 0; j <= no; j++) { const a = ao0 + ((ao1 - ao0) * j) / no; pts.push([cx + ro * Math.cos(a), cz + ro * Math.sin(a)]); }
  for (let j = ni; j >= 0; j--) { const a = ai0 + ((ai1 - ai0) * j) / ni; pts.push([cx + ri * Math.cos(a), cz + ri * Math.sin(a)]); }
  return pts;
}
const disc = (cx, cz, rad, n = 32) => Array.from({ length: n }, (_, j) => [cx + rad * Math.cos((j * TAU) / n), cz + rad * Math.sin((j * TAU) / n)]);
// 边心距为 a 的八边形第 k 条边：整只八边形等比缩小，相邻两条边正好交在拐角上。
// 注意不能用 octagonEdge(k, inset)：它只把边往里平移、长度不变，拐角处相邻两边会交叉重叠（人字砖叠成一堆、裁剪多边形变凹）
const oedge = (k, a) => octagonEdge(k, 0, a / Math.cos(Math.PI / 8));
// 边心距为 a 的八边形顶点（按角度排好）
function octVerts(a) {
  const pts = [];
  for (let k = 0; k < 8; k++) {
    const e = oedge(k, a);
    for (const p of [[e.ax, e.az], [e.bx, e.bz]]) if (!pts.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-3)) pts.push(p);
  }
  return pts.sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
}
// 八边形第 k 条边上、边心距 aIn..aOut 之间、沿边 t0..t1 的一段（端点在斜接线上，拐角自然对齐）
function edgeQuad(k, aIn, aOut, t0 = 0, t1 = 1) {
  const e = oedge(k, aOut), f = oedge(k, aIn);
  const at = (E, t) => [E.ax + (E.bx - E.ax) * t, E.az + (E.bz - E.az) * t];
  return [at(e, t0), at(e, t1), at(f, t1), at(f, t0)];
}
const edgeLen = (k, a) => { const e = oedge(k, a); return Math.hypot(e.bx - e.ax, e.bz - e.az); };

// 去掉永远看不到的三角形：朝下的底面，以及整片埋在石台（顶面 y = -0.08）里的底部倒角。大约能砍掉一半
const HIDE_Y = -0.085;
function trimHidden(g) {
  const pos = g.attributes.position, nrm = g.attributes.normal, n = pos.count, keep = [];
  for (let i = 0; i + 2 < n; i += 3) {
    if (Math.max(pos.getY(i), pos.getY(i + 1), pos.getY(i + 2)) < HIDE_Y) continue;
    if (nrm && nrm.getY(i) + nrm.getY(i + 1) + nrm.getY(i + 2) < -1.5) continue;
    keep.push(i);
  }
  if (!keep.length) return null;
  const out = new THREE.BufferGeometry();
  for (const name of Object.keys(g.attributes)) {
    const src = g.attributes[name], sz = src.itemSize, arr = new Float32Array(keep.length * 3 * sz);
    let o = 0;
    for (const i of keep) for (let v = 0; v < 3; v++) for (let c = 0; c < sz; c++) arr[o++] = src.array[(i + v) * sz + c];
    out.setAttribute(name, new THREE.BufferAttribute(arr, sz));
  }
  return out;
}

// ---------- 石块几何 ----------
function builder(r) {
  const parts = [];
  let tris = 0;
  function emit(raw, hex, o = STONE) {
    const { bevel = 0.04, seg = 1, depth = 0.1, lift = 0, jitter = 0, tilt = 0, shade = 0.04 } = o;
    if (raw.length < 3) return;
    const pts = raw.filter((p, i) => { const q = raw[(i + raw.length - 1) % raw.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; });
    if (pts.length < 3) return;
    const A = Math.abs(area(pts));
    let per = 0;
    for (let i = 0; i < pts.length; i++) per += Math.hypot(pts[(i + 1) % pts.length][0] - pts[i][0], pts[(i + 1) % pts.length][1] - pts[i][1]);
    const bv = Math.min(bevel, ((2 * A) / per) * 0.45); // 细长的碎块倒角跟着变小，免得倒角翻面
    if (A < 0.004 || bv < 0.005) return;
    const bt = bv * 0.8;
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), {
      depth, bevelEnabled: true, bevelThickness: bt, bevelSize: bv, bevelOffset: -bv, bevelSegments: seg, curveSegments: 1,
    });
    g.rotateX(-Math.PI / 2); // 形状平面 (x, -z) 转到地面 xz，顶面在 y = depth + bt
    let cx = 0, cz = 0;
    for (const [x, z] of pts) { cx += x; cz += z; }
    cx /= pts.length;
    cz /= pts.length;
    const top = TOP_Y + lift - r() * jitter;
    g.translate(-cx, -(depth + bt), -cz);
    if (tilt) g.applyMatrix4(m4.makeRotationFromEuler(eul.set((r() - 0.5) * 2 * tilt, 0, (r() - 0.5) * 2 * tilt)));
    g.translate(cx, top, cz);
    col.set(hex).offsetHSL(0, 0, (r() - 0.5) * shade);
    const pos = g.attributes.position, uv = g.attributes.uv, n = pos.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (!Number.isFinite(x + y + z)) { g.dispose(); return; }
      // 顶点 AO：顶面全亮，倒角略暗，侧面越往下越暗，石缝读得出深度
      const ao = 0.42 + 0.58 * sstep(y, top - 0.08, top - 0.002);
      c[i * 3] = col.r * ao;
      c[i * 3 + 1] = col.g * ao;
      c[i * 3 + 2] = col.b * ao;
      uv.setXY(i, (x + S) / (2 * S), 1 - (z + S) / (2 * S));
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const t = trimHidden(g);
    g.dispose();
    if (!t) return;
    parts.push(t);
    tris += t.attributes.position.count / 3;
  }
  // ---------- 残破：按 ruinAt 分区，缺块 / 裂成几瓣 / 崩角，石缝位置交给 groundDetail.js 长草 ----------
  const holePolys = [], holeSpots = [], seams = [], stat = { holes: 0, splits: 0, chips: 0, rubble: 0, oct: [0, 0, 0, 0, 0, 0, 0, 0] };
  // 按 8 个方位统计破损（东 = 0，逆时针），用来确认分布均匀
  const bump = ([x, z]) => stat.oct[((Math.round(Math.atan2(z, x) / (Math.PI / 4)) % 8) + 8) % 8]++;
  const rnd = (a, b) => a + (b - a) * r();
  const centroid = (p) => { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; };
  const darker = (hex, k) => '#' + col.set(hex).offsetHSL(0, -0.03 * k, -0.07 * k).getHexString();
  // 半平面裁剪：保留 (q - p)·n >= 0 的一侧
  function clipHalf(poly, px, pz, nx, nz) {
    const out = [];
    for (let j = 0; j < poly.length; j++) {
      const a = poly[j], b = poly[(j + 1) % poly.length];
      const sa = (a[0] - px) * nx + (a[1] - pz) * nz, sb = (b[0] - px) * nx + (b[1] - pz) * nz;
      if (sa >= 0) out.push(a);
      if ((sa >= 0) !== (sb >= 0)) { const t = sa / (sa - sb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return out;
  }
  // 石缝中线上的一段：[x, z, 沿缝方向 dx, dz, 长度, 破损度]
  function seamOn(p, w) {
    const [cx, cz] = centroid(p), i = Math.floor(r() * p.length), a = p[i], b = p[(i + 1) % p.length];
    const ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez);
    if (L < 0.12) return;
    const t = rnd(0.2, 0.8), mx = a[0] + ex * t, mz = a[1] + ez * t;
    let nx = ez / L, nz = -ex / L;
    if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
    seams.push([mx + nx * GAP * 0.5, mz + nz * GAP * 0.5, ex / L, ez / L, Math.min(L, 0.8), w]);
  }
  // 碎石块：歪着半埋在坑里 / 崩角处
  function rubble(x, z, size, hex) {
    const n = 5 + Math.floor(r() * 2), a0 = r() * TAU, pts = [];
    for (let j = 0; j < n; j++) { const a = a0 + (j / n) * TAU, rr = size * rnd(0.65, 1); pts.push([x + Math.cos(a) * rr, z + Math.sin(a) * rr]); }
    emit(pts, darker(hex, 0.8), { bevel: 0.02, seg: 1, depth: 0.05, lift: -rnd(0.035, 0.055), jitter: 0, tilt: 0.14, shade: 0.08 });
    stat.rubble++;
  }
  // 缺块：整块不铺，露出下面的暗色石台（外廊那圈露出草皮），坑里撒碎石；坑位交给 groundDetail.js 种青苔垫和草
  function hole(p, A, hex) {
    let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
    for (const [x, z] of p) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); minz = Math.min(minz, z); maxz = Math.max(maxz, z); }
    holePolys.push({ pts: p, minx, maxx, minz, maxz });
    const k = Math.max(1, Math.min(4, Math.round(A / 0.7)));
    let got = 0;
    for (let tries = 0; got < k && tries < 40; tries++) { const x = rnd(minx, maxx), z = rnd(minz, maxz); if (inside(p, x, z)) { holeSpots.push([x, z]); got++; } }
    if (!got) holeSpots.push(centroid(p));
    const nr = A > 0.5 ? 1 + Math.floor(r() * 3) : r() < 0.5 ? 1 : 0;
    for (let j = 0, tries = 0; j < nr && tries < 30; tries++) {
      const x = rnd(minx, maxx), z = rnd(minz, maxz);
      if (inside(p, x, z)) { rubble(x, z, rnd(0.08, 0.18) * (A > 0.5 ? 1.2 : 0.8), hex); j++; }
    }
    stat.holes++; bump(centroid(p));
  }
  // 崩角：随机一个角斜着切掉一小块
  function chip(p, size) {
    const [cx, cz] = centroid(p), v = p[Math.floor(r() * p.length)];
    let ux = v[0] - cx, uz = v[1] - cz;
    const L = Math.hypot(ux, uz) || 1;
    ux /= L; uz /= L;
    const j = rnd(-0.5, 0.5), c = Math.cos(j), s = Math.sin(j), nx = -(ux * c - uz * s), nz = -(ux * s + uz * c);
    const s0 = Math.min(size, L * 0.45), px = v[0] - ux * s0, pz = v[1] - uz * s0;
    const out = clipHalf(p, px, pz, nx, nz);
    return out.length >= 3 ? { pts: out, x: v[0] - ux * s0 * 0.45, z: v[1] - uz * s0 * 0.45, s: s0 } : null;
  }
  // 裂成两瓣：过中心附近随机方向切一刀，两边各让出半条裂缝
  function split(p) {
    const [cx, cz] = centroid(p), a = r() * Math.PI, nx = Math.cos(a), nz = Math.sin(a);
    const off = rnd(-0.15, 0.15), px = cx + nx * off, pz = cz + nz * off, h = 0.025;
    const A = clipHalf(p, px + nx * h, pz + nz * h, nx, nz), B = clipHalf(p, px - nx * h, pz - nz * h, -nx, -nz);
    if (A.length < 3 || B.length < 3 || Math.abs(area(A)) < 0.06 || Math.abs(area(B)) < 0.06) return null;
    return { parts: [A, B], x: px, z: pz, dx: -nz, dz: nx };
  }
  function slab(raw, hex, o = STONE) {
    if (!o.ruin || raw.length < 3) return emit(raw, hex, o);
    const A = Math.abs(area(raw)), [cx, cz] = centroid(raw), w = Math.min(1, ruinAt(cx, cz) * (o.boost ?? 1));
    if (o.ruin === 2) { if (r() < 0.25 * w) return; return emit(raw, hex, o); }
    if (w < 0.04 || A < 0.004) return emit(raw, hex, o);
    const big = A > 0.35;
    if (r() < (big ? 0.17 : 0.12) * w) { hole(raw, A, hex); return; }
    let pieces = [raw], hurt = false;
    for (let k = 0; k < 2; k++) {
      if (r() >= (k ? 0.35 : 0.6) * w) break;
      const c = chip(pieces[0], big ? rnd(0.14, 0.34) : rnd(0.06, 0.15));
      if (!c) break;
      pieces[0] = c.pts; hurt = true; stat.chips++; bump([c.x, c.z]);
      if (r() < 0.5) rubble(c.x, c.z, c.s * 0.35, hex);
    }
    if (big && r() < 0.5 * w) {
      const s1 = split(pieces[0]);
      if (s1) {
        pieces = s1.parts; hurt = true; stat.splits++; bump([s1.x, s1.z]);
        seams.push([s1.x, s1.z, s1.dx, s1.dz, 0.6, w]);
        if (r() < 0.4 * w) {
          const i = Math.abs(area(pieces[0])) > Math.abs(area(pieces[1])) ? 0 : 1, s2 = split(pieces[i]);
          if (s2) { pieces.splice(i, 1, ...s2.parts); seams.push([s2.x, s2.z, s2.dx, s2.dz, 0.5, w]); }
        }
      }
    }
    if (r() < 0.6 * w) seamOn(raw, w);
    if (!hurt && o.loose && r() < o.loose * w) {
      // 松动的砖：整块往下沉、歪一点、颜色暗一点
      stat.loose = (stat.loose ?? 0) + 1;
      return emit(raw, darker(hex, 0.25 + 0.35 * w * r()), { ...o, lift: (o.lift ?? 0) - (0.008 + 0.03 * w * r()), tilt: (o.tilt ?? 0) + 0.035 + 0.04 * w * r(), jitter: 0 });
    }
    for (const p of pieces) {
      if (!hurt) { emit(p, hex, o); continue; }
      // 破了的石块：各自往下沉一点、歪一点、颜色暗一点
      const sink = (0.006 + 0.03 * w * r()) * (pieces.length > 1 ? 1 : 0.5);
      emit(p, darker(hex, 0.3 * w * r()), { ...o, lift: (o.lift ?? 0) - sink, tilt: (o.tilt ?? 0) + 0.03 * w * r(), jitter: 0 });
    }
  }
  return { slab, emit, parts, tris: () => Math.round(tris), holes: holeSpots, holePolys, seams, stat };
}

// ---------- 细节贴图（颜色 + 凹凸同一条路径一起画） ----------
function painter(N, NB) {
  const mk = (n) => { const cv = document.createElement('canvas'); cv.width = cv.height = n; return cv; };
  const cv = mk(N), bv = mk(NB), c = cv.getContext('2d'), b = bv.getContext('2d');
  const k = N / (2 * S), kb = NB / (2 * S);
  c.setTransform(k, 0, 0, k, S * k, S * k);
  b.setTransform(kb, 0, 0, kb, S * kb, S * kb);
  c.lineJoin = b.lineJoin = 'round';
  return {
    cv, bv, c, b,
    fill(p, color, h, rule = 'nonzero') { c.fillStyle = color; c.fill(p, rule); b.fillStyle = gray(h); b.fill(p, rule); },
    stroke(p, color, w, h) { c.strokeStyle = color; c.lineWidth = w; c.stroke(p); b.strokeStyle = gray(h); b.lineWidth = w; b.stroke(p); },
    frame(dx, dy) { for (const x of [c, b]) { x.save(); x.translate(dx, dy); } },
    restore() { c.restore(); b.restore(); },
  };
}
function path(pts, p = new Path2D()) {
  p.moveTo(...pts[0]);
  for (let i = 1; i < pts.length; i++) p.lineTo(...pts[i]);
  p.closePath();
  return p;
}
function circle(r, p = new Path2D()) {
  p.moveTo(r, 0);
  p.arc(0, 0, r, 0, TAU);
  p.closePath();
  return p;
}

function lawnGeometry() {
  const turf = new THREE.RingGeometry(LAWN_IN - 0.02, LAWN_EDGE, 128)
    .rotateX(-Math.PI / 2).translate(0, LAWN_Y, 0).toNonIndexed();
  const { position, uv } = turf.attributes;
  for (let index = 0; index < position.count; index++) {
    const worldX = position.getX(index), worldZ = position.getZ(index);
    const scale = Math.hypot(worldX, worldZ) > LAWN_IN ? LAWN_EDGE / octagonExtent(worldX, worldZ) : 1;
    const turfX = worldX * scale, turfZ = worldZ * scale;
    position.setXYZ(index, turfX, LAWN_Y, turfZ);
    uv.setXY(index, 0.5 + turfX / (2 * S), 0.5 - turfZ / (2 * S));
  }
  turf.setAttribute('color', new THREE.BufferAttribute(new Float32Array(position.count * 3).fill(1), 3));
  return turf;
}

export function lawnSigil(angle) {
  const shapes = [];
  for (const radius of [8.75, 9.36]) {
    const span = Math.PI / 4 - 0.055;
    shapes.push(sectorPts(radius - 0.045, radius + 0.045, angle - span, angle + span, 0, 0, 0.48, 0));
  }
  for (const offset of [-WEDGE, 0, WEDGE]) {
    const direction = angle + offset;
    const size = offset === 0 ? 1 : 0.55;
    const middle = 8.68 - 0.55 * size;
    shapes.push([pol(8.68 - 1.1 * size, direction), pol(middle, direction + 0.037 * size),
      pol(8.68, direction), pol(middle, direction - 0.037 * size)]);
  }
  shapes.push([pol(9.45, angle), pol(9.83, angle + 0.025), pol(10.45, angle), pol(9.83, angle - 0.025)]);
  return shapes;
}

export function lawnClearance(worldX, worldZ) {
  let distance = Math.min(LAWN_EDGE - octagonExtent(worldX, worldZ), Math.hypot(worldX, worldZ) - LAWN_IN);
  for (const [centerX, centerZ] of ELEM_AT) {
    distance = Math.min(distance, Math.hypot(worldX - centerX, worldZ - centerZ) - BASE_RADIUS);
  }
  return distance;
}

export function lawnDetailWeight(worldX, worldZ) {
  return sstep(Math.abs(Math.hypot(worldX, worldZ) - 9.05), .48, 1.55);
}

function paintSprigs(context) {
  const random = mulberry32(4517);
  const leaves = new Path2D();
  leaves.moveTo(0, .06);
  leaves.quadraticCurveTo(-.13, .06, -.21, -.11);
  leaves.quadraticCurveTo(-.07, -.12, 0, .06);
  leaves.quadraticCurveTo(-.02, -.2, .18, -.23);
  leaves.quadraticCurveTo(.19, -.04, 0, .06);
  const blossom = new Path2D();
  for (let petal = 0; petal < 5; petal++) {
    const angle = petal * TAU / 5;
    const [centerX, centerZ] = pol(.075, angle);
    blossom.moveTo(...pol(.16, angle));
    blossom.ellipse(centerX, centerZ, .085, .061, angle, 0, TAU);
  }
  for (let patch = 0; patch < 320; patch++) {
    const centerX = (2 * random() - 1) * LAWN_EDGE, centerZ = (2 * random() - 1) * LAWN_EDGE;
    if (lawnClearance(centerX, centerZ) < .35 || lawnDetailWeight(centerX, centerZ) < .45) continue;
    const flower = random() < .18;
    const scale = .7 + .48 * random();
    context.save();
    context.translate(centerX, centerZ);
    context.rotate(random() * TAU);
    context.scale(scale, scale);
    if (flower) {
      context.fillStyle = '#fff8ce';
      context.fill(blossom);
      context.fillStyle = '#f6b942';
      context.beginPath();
      context.arc(0, 0, .052, 0, TAU);
      context.fill();
    } else {
      context.fillStyle = random() < .5 ? '#397e5161' : '#e9f99769';
      context.fill(leaves);
    }
    if (flower || random() < .36) {
      context.translate(.29, .18);
      context.rotate(.65);
      context.scale(.65, .65);
      if (flower) context.fillStyle = '#397e517a';
      context.fill(leaves);
    }
    context.restore();
  }
}

function paintLawn({ c: context, b: bump }) {
  const boundary = path(octVerts(LAWN_EDGE), circle(LAWN_IN));
  for (const [centerX, centerZ] of ELEM_AT) {
    boundary.moveTo(centerX + BASE_RADIUS, centerZ);
    boundary.arc(centerX, centerZ, BASE_RADIUS, 0, TAU);
  }
  bump.fillStyle = gray(H.base);
  bump.fill(boundary, 'evenodd');
  context.save();
  context.clip(boundary, 'evenodd');
  const field = document.createElement('canvas');
  field.width = field.height = 256;
  const palette = field.getContext('2d');
  const pixels = palette.createImageData(field.width, field.height);
  const tint = new THREE.Color();
  for (let row = 0; row < field.height; row++) {
    for (let column = 0; column < field.width; column++) {
      const worldX = ((column + 0.5) / field.width * 2 - 1) * LAWN_EDGE;
      const worldZ = ((row + 0.5) / field.height * 2 - 1) * LAWN_EDGE;
      const edge = lawnClearance(worldX, worldZ);
      meadowColor(tint, worldX, worldZ).multiplyScalar(.62 + .38 * sstep(edge, 0, .53)).convertLinearToSRGB();
      const offset = (row * field.width + column) * 4;
      pixels.data[offset] = tint.r * 255;
      pixels.data[offset + 1] = tint.g * 255;
      pixels.data[offset + 2] = tint.b * 255;
      pixels.data[offset + 3] = 255;
    }
  }
  palette.putImageData(pixels, 0, 0);
  context.drawImage(field, -LAWN_EDGE, -LAWN_EDGE, 2 * LAWN_EDGE, 2 * LAWN_EDGE);
  paintSprigs(context);
  const felt = feltTile(), texel = FELT_SPAN / felt.width;
  const extent = Math.ceil(LAWN_EDGE / texel);
  for (const layer of [context, bump]) {
    layer.save();
    if (layer === bump) layer.clip(boundary, 'evenodd');
    layer.globalCompositeOperation = 'overlay';
    layer.globalAlpha = layer === bump ? .75 : .46;
    layer.fillStyle = layer.createPattern(felt, 'repeat');
    layer.scale(texel, texel);
    layer.fillRect(-extent, -extent, extent * 2, extent * 2);
    layer.restore();
  }
  context.fillStyle = 'rgba(244,243,171,0.32)';
  for (const element of ELEMENTS) {
    for (const points of lawnSigil(element.a)) context.fill(path(points));
  }
  context.restore();
}

export function createSundialGround(scene) {
  const t0 = performance.now();
  const r = mulberry32(2026);
  const B = builder(r);
  const pick = (arr) => arr[Math.floor(r() * arr.length)];

  const lawn = lawnGeometry();
  B.parts.push(lawn);
  for (let index = 0; index < 24; index++) {
    B.emit(sectorPts(R_IN, LAWN_IN, index * TAU / 24, (index + 1) * TAU / 24), COL.ivory, { ...STONE, ...FLAT });
  }

  // ④ 八边形一圈：古铜条 → 收边条石 → 人字拼外廊 → 路缘石
  const hh = GAP / 2, W = 0.34; // 外廊砖宽，砖长 2W
  const hall = (B.stat.hall = { n: 0, holes: 0, chips: 0, loose: 0 }); // 外廊人字砖的破损统计
  const c45 = Math.SQRT1_2;
  for (let k = 0; k < 8; k++) {
    B.emit(edgeQuad(k, LAWN_EDGE - 0.045, LAWN_EDGE + 0.045), COL.bronze, STRIP);
    const nt = Math.max(1, Math.round(edgeLen(k, A_TRIM) / 1.5));
    for (let j = 0; j < nt; j++) B.emit(inset(edgeQuad(k, LAWN_EDGE + 0.03, A_TRIM, j / nt, (j + 1) / nt), hh), COL.trim, STONE);
    const nc = Math.max(1, Math.round(edgeLen(k, A_OUT) / 1.3));
    for (let j = 0; j < nc; j++) B.slab(inset(edgeQuad(k, A_HALL, A_OUT, j / nc, (j + 1) / nc), hh), COL.curb, { ...STONE, lift: 0.01, bevel: 0.05 });

    // 人字拼：砖在“沿边方向转 45°”的局部坐标里排，再裁进这条边的梯形
    const trap = inset(edgeQuad(k, A_TRIM, A_HALL), hh);
    const o = oedge(k, A_HALL), L = Math.hypot(o.bx - o.ax, o.bz - o.az);
    const tx = (o.bx - o.ax) / L, tz = (o.bz - o.az) / L;
    const mx = trap.reduce((s, q) => s + q[0], 0) / 4, mz = trap.reduce((s, q) => s + q[1], 0) / 4;
    const toWorld = (x, y) => { const u = (x - y) * c45, v = (x + y) * c45; return [mx + tx * u - tz * v, mz + tz * u + tx * v]; };
    const lim = L / 2 + 0.8, wl = (A_HALL - A_TRIM) / 2 + 0.8, M = Math.ceil(14 / W);
    const brick = (x, y, w, h) => {
      const cx = x + w / 2, cy = y + h / 2;
      if (Math.abs((cx - cy) * c45) > lim || Math.abs((cx + cy) * c45) > wl) return;
      const pts = [[x + hh, y + hh], [x + w - hh, y + hh], [x + w - hh, y + h - hh], [x + hh, y + h - hh]].map(([a, b]) => toWorld(a, b));
      const h0 = B.stat.holes, c0 = B.stat.chips, l0 = B.stat.loose ?? 0;
      B.slab(clipConvex(pts, trap), pick(HALL_TINTS), BRICK);
      hall.n++; hall.holes += B.stat.holes - h0; hall.chips += B.stat.chips - c0; hall.loose += (B.stat.loose ?? 0) - l0;
    };
    for (let a = -M; a <= M; a++) {
      for (let s = -M; s <= M; s++) {
        brick((a + 2 * s) * W, (a - 2 * s) * W, 2 * W, W);
        brick((a + 2 * s) * W, (a + 1 - 2 * s) * W, W, 2 * W);
      }
    }
  }

  for (const el of ELEMENTS) {
    const [cx, cz] = pol(EMBLEM_RADIUS, el.a);
    B.slab(disc(cx, cz, BASE_RADIUS, 44), COL.hall, { ...STONE, ...FLAT, lift: 0.02, bevel: 0.05 });
    B.slab(disc(cx, cz, 1.16, 36), el.color, { ...STONE, ...FLAT, lift: 0.032, bevel: 0.035, shade: 0.02 });
    B.slab(glyphPts(el.glyph, el.a).map(([x, z]) => [cx + x, cz + z]), COL.inlay, { ...STONE, ...FLAT, lift: 0.045, bevel: 0.025, shade: 0 });
  }

  const stones = B.parts.length - 1, tris = B.tris() + lawn.attributes.position.count / 3;
  const geo = mergeGeometries(B.parts, false);
  for (const g of B.parts) g.dispose();
  if (!geo) throw new Error('sundial: mergeGeometries failed');

  const P = painter(3072, 1536); // 原来 4096 / 2048：显存 64 MB + 生成 mipmap 很重，细节层用不着
  P.fill(path([[-S, -S], [S, -S], [S, S], [-S, S]]), '#ffffff', H.base);
  for (const radius of [R_IN + 0.16, LAWN_IN - 0.16]) P.stroke(circle(radius), COL.paint, 0.075, H.inlay);
  for (let index = 0; index < 24; index++) {
    const angle = (index + 0.5) * TAU / 24;
    P.fill(path([pol(4.25, angle), pol(4.43, angle + 0.05), pol(4.61, angle), pol(4.43, angle - 0.05)]), COL.paint, H.inlay);
  }
  // 元素徽石座上的两道古铜环和 10 道分格
  for (const el of ELEMENTS) {
    const [cx, cz] = pol(EMBLEM_RADIUS, el.a);
    P.frame(cx, cz);
    P.stroke(circle(1.52), COL.paint, 0.07, H.inlay);
    P.stroke(circle(1.26), COL.paint, 0.05, H.inlay);
    const seg = new Path2D();
    for (let j = 0; j < 10; j++) { const a = (j * TAU) / 10; seg.moveTo(...pol(1.26, a)); seg.lineTo(...pol(1.52, a)); }
    P.stroke(seg, COL.engrave, 0.035, H.engrave);
    P.restore();
  }
  // 风化：大片冷暖深浅、外廊边上的青苔晕、发丝裂纹、细小斑点
  const c = P.c;
  for (let j = 0; j < 260; j++) {
    const rad = 1.2 + r() * 4, [x, z] = pol(R_IN + r() * (A_OUT - R_IN) * 1.05, r() * TAU);
    const dark = r() < 0.55, a = 0.03 + r() * 0.04, rgb = dark ? '110,88,60' : '255,248,232';
    const g = c.createRadialGradient(x, z, 0, x, z, rad);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(x - rad, z - rad, rad * 2, rad * 2);
  }
  for (let j = 0; j < 90; j++) {
    const e = oedge(Math.floor(r() * 8), A_OUT - 0.1 - r() * 1.6), t = r();
    const x = e.ax + (e.bx - e.ax) * t, z = e.az + (e.bz - e.az) * t, rad = 0.6 + r() * 1.4;
    const g = c.createRadialGradient(x, z, 0, x, z, rad);
    g.addColorStop(0, `rgba(118,140,72,${0.07 + r() * 0.08})`);
    g.addColorStop(1, 'rgba(118,140,72,0)');
    c.fillStyle = g;
    c.fillRect(x - rad, z - rad, rad * 2, rad * 2);
  }
  const cracks = new Path2D();
  for (let j = 0; j < 70; j++) {
    let [x, z] = pol(A_TRIM + r() * (A_OUT - A_TRIM), r() * TAU), a = r() * TAU;
    if (octagonExtent(x, z) > A_OUT - 0.3) continue;
    cracks.moveTo(x, z);
    for (let q = 0, n = 3 + Math.floor(r() * 5); q < n; q++) {
      a += (r() - 0.5) * 1.2;
      const d = 0.1 + r() * 0.2;
      x += Math.cos(a) * d;
      z += Math.sin(a) * d;
      if (octagonExtent(x, z) < A_TRIM) break;
      cracks.lineTo(x, z);
    }
  }
  c.globalAlpha = 0.5;
  P.stroke(cracks, '#8d7b65', 0.022, H.crack);
  c.globalAlpha = 1;
  P.frame(0, 0);
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (const [style, n] of [['rgba(70,55,40,0.10)', 60000], ['rgba(255,250,240,0.10)', 50000], ['rgba(90,75,55,0.06)', 40000]]) {
    c.fillStyle = style;
    for (let j = 0; j < n; j++) c.fillRect(r() * P.cv.width, r() * P.cv.height, 1 + r() * 1.5, 1 + r() * 1.5);
  }
  const b = P.b;
  b.setTransform(1, 0, 0, 1, 0, 0);
  for (const [style, n] of [['rgba(0,0,0,0.12)', 30000], ['rgba(255,255,255,0.10)', 30000]]) {
    b.fillStyle = style;
    for (let j = 0; j < n; j++) b.fillRect(r() * P.bv.width, r() * P.bv.height, 1 + r(), 1 + r());
  }

  P.restore();
  paintLawn(P);

  const map = new THREE.CanvasTexture(P.cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const bump = new THREE.CanvasTexture(P.bv);
  bump.anisotropy = 8;
  const mesh = new THREE.Mesh(geo, clay('#ffffff', { map, bumpMap: bump, bumpScale: 0.6, vertexColors: true, roughness: 0.86, envMapIntensity: 0.25 }));
  mesh.name = 'sundial-ground';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  scene.add(mesh);
  mesh.userData.stats = { stones, tris, ...B.stat, seams: B.seams.length, ms: Math.round(performance.now() - t0) };
  console.info('[sundial]', JSON.stringify(mesh.userData.stats));

  // 和 island.js 里 onTile 同样的接口：点在石盘上就返回顶面高度
  // 缺块的坑里不算石盘：groundDetail.js 摆碎石 / 草丛时会落到坑底
  const HIT = { y: TOP_Y }, HP = B.holePolys;
  const grass = { y: LAWN_Y }, base = { y: 0.02 };
  const inHole = (x, z) => HP.some((h) => x >= h.minx && x <= h.maxx && z >= h.minz && z <= h.maxz && inside(h.pts, x, z));
  function covers(worldX, worldZ, margin = 0) {
    const radius = Math.hypot(worldX, worldZ);
    if (radius < R_IN - margin || octagonExtent(worldX, worldZ) > A_OUT + margin) return null;
    if (radius >= LAWN_IN && octagonExtent(worldX, worldZ) <= LAWN_EDGE) {
      return ELEM_AT.some(([centerX, centerZ]) => Math.hypot(worldX - centerX, worldZ - centerZ) <= BASE_RADIUS) ? base : grass;
    }
    return inHole(worldX, worldZ) ? null : HIT;
  }
  return { mesh, covers, holes: B.holes, seams: B.seams };
}
