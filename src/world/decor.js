// 纯装饰小物件：魔法灯柱、长椅、路牌、告示板、木桶堆、麻袋、干草垛、柴堆、砧木、花坛、花盆、晾衣绳、篱笆、
// 训练木人、武器架、扫帚、书堆、书页、小菜园、药剂箱。
// 没有碰撞体、不进物理：只是摆在场景里看的（摆放位置和体检见 decorSites.js）。
// 每种物件先各自建好，再整场按材质合并（mergeStatic）：七十来件物件缩成“每种材质一次”的 draw call。
// 约定：物件正面朝局部 +z（灯柱的灯臂伸向局部 +x），底面轮廓见 decorSites.js 的 DECOR_FOOT。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clay, glowMaterial, mergeStatic, mulberry32, canvasTexture } from '../util.js';
import { surface, scaleUV } from './textures.js';
import { groundAO } from './contactShadows.js';
import { DECOR_SITES, DECOR_FOOT } from './decorSites.js';

const SINK = 0.03; // 地砖顶面有 ±0.03 的高低差：整体下沉一点，底座不会悬在低砖上方
const rr = (r, a, b) => a + (b - a) * r();
const pick = (arr, r) => arr[Math.floor(r() * arr.length)];
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const rot = (m, rx, ry, rz) => { m.rotation.set(rx, ry, rz); return m; };
const box = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const rbox = (w, h, d, mat, x, y, z, rad = 0.03) => mesh(new RoundedBoxGeometry(w, h, d, 1, Math.max(0.004, Math.min(rad, w / 2 - 0.003, h / 2 - 0.003, d / 2 - 0.003))), mat, x, y, z);
const cyl = (rt, rb, h, mat, x, y, z, seg = 8) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
const ico = (mat, x, y, z, sx, sy = sx, sz = sx, detail = 1) => { const m = mesh(new THREE.IcosahedronGeometry(1, detail), mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
const lathe = (pts, seg = 12) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg);
const disc = (rad, seg = 10) => new THREE.CircleGeometry(rad, seg).rotateX(-Math.PI / 2);
function make() { const g = new THREE.Group(); return [g, (m) => (g.add(m), m)]; }
// 微微弯起的圆片：圆面按弧长弯到半径 R 的柱面上，圆心在 z = z0（靶子用）
function wrapDisc(rad, R, z0) {
  const g = new THREE.CircleGeometry(rad, 20), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / R;
    p.setXYZ(i, Math.sin(a) * R, p.getY(i), z0 - R + Math.cos(a) * R);
  }
  g.computeVertexNormals();
  return g;
}
function part(x, y, z, yaw, ...meshes) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; for (const m of meshes) g.add(m); return g; }

// 告示板顶上的标题条：羊皮纸底 + 墨字 + 红印
function posterTexture() {
  return canvasTexture(256, 64, (g, w, h) => {
    g.fillStyle = '#f1e2bd'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7a4a2c'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#3a2418'; g.font = 'bold 38px "Microsoft YaHei", "PingFang SC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('考核公告', w / 2 - 16, h / 2 + 2);
    g.fillStyle = '#c0392b'; g.beginPath(); g.arc(w - 30, h / 2, 15, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f1e2bd'; g.font = 'bold 18px sans-serif'; g.fillText('★', w - 30, h / 2 + 1);
  });
}

let shared = null;
function materials() {
  if (shared) return shared;
  const wood = (c, tex = 'grain', n = 0.6) => clay(c, { roughness: 0.85, ...surface(tex, n) });
  const flat = (c, o = {}) => clay(c, { roughness: 0.9, flatShading: true, ...o });
  const M = {
    wood: wood('#8a5a36'), plank: wood('#b07a4a', 'planks', 0.8), dark: wood('#4a2e1e'),
    stone: clay('#b9ab94', { roughness: 0.9, ...surface('stone', 0.8) }),
    iron: clay('#3d3a44', { roughness: 0.45, metalness: 0.55 }),
    rope: clay('#c9a66b', { roughness: 1 }),
    hay: flat('#dcb65c', { roughness: 1 }), hayDark: clay('#a9843c', { roughness: 1 }),
    sack: clay('#cdb48c', { roughness: 0.95 }),
    cut: clay('#e6c690', { roughness: 0.9 }), // 劈开 / 锯断的木茬
    soil: clay('#5c4232', { roughness: 1 }), soilLight: clay('#6f5140', { roughness: 1 }),
    terracotta: clay('#c8704a', { roughness: 0.85 }),
    leaf: flat('#6fae4a'), leafDark: flat('#4f8f3c'),
    paper: clay('#f4ead0', { roughness: 0.9 }),
    pumpkin: clay('#e8862a', { roughness: 0.7 }),
    cat: clay('#e2903c', { roughness: 0.9 }),
    red: clay('#c0392b', { roughness: 0.8 }),
    cloth: ['#7a4fc0', '#f3e6c6', '#c0503a', '#3f8f8a'].map((c) => clay(c, { roughness: 0.85 })),
    flower: ['#ff8fb0', '#ffd34d', '#b99cff', '#fff1d0'].map((c) => flat(c, { roughness: 0.8 })),
    book: ['#b5502a', '#3f6f8f', '#6a4fa0', '#4f8a5a'].map((c) => clay(c, { roughness: 0.8 })),
    poster: clay('#ffffff', { map: posterTexture(), roughness: 0.9 }),
    glow: new Map(),
  };
  for (const k of ['wood', 'plank', 'dark', 'stone', 'iron', 'sack', 'hay', 'terracotta', 'soil']) groundAO(M[k]);
  M.glowOf = (c) => { if (!M.glow.has(c)) M.glow.set(c, glowMaterial(c)); return M.glow.get(c); };
  return (shared = M);
}

// —— 魔法灯柱：石墩 + 铁柱 + 伸向路面的灯臂 + 挂着的发光灯笼，柱顶一颗小晶体 ——
function lamp(M, r, s) {
  const [g, add] = make(), glow = M.glowOf(s.glow);
  add(rbox(0.36, 0.16, 0.36, M.stone, 0, 0.06, 0, 0.04));
  add(cyl(0.07, 0.095, 0.16, M.iron, 0, 0.21, 0));
  add(cyl(0.04, 0.05, 2.0, M.iron, 0, 1.26, 0));
  for (const y of [0.8, 1.55]) add(cyl(0.062, 0.062, 0.05, M.iron, 0, y, 0));
  add(box(0.6, 0.045, 0.045, M.iron, 0.27, 2.22, 0));
  add(rot(box(0.42, 0.03, 0.03, M.iron, 0.18, 2.07, 0), 0, 0, 0.8));
  add(cyl(0.012, 0.012, 0.16, M.iron, 0.5, 2.12, 0, 5));
  add(mesh(new THREE.ConeGeometry(0.16, 0.12, 4).rotateY(Math.PI / 4), M.iron, 0.5, 1.99, 0));
  add(rbox(0.17, 0.22, 0.17, glow, 0.5, 1.82, 0, 0.03));
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add(box(0.024, 0.24, 0.024, M.iron, 0.5 + dx * 0.085, 1.82, dz * 0.085));
  add(box(0.21, 0.03, 0.21, M.iron, 0.5, 1.7, 0));
  add(mesh(new THREE.OctahedronGeometry(0.075), glow, 0, 2.39, 0)).scale.set(1, 1.7, 1);
  return g;
}

// —— 长椅：铁腿 + 三条座板 + 两条靠背板 ——
function bench(M) {
  const [g, add] = make();
  for (const sx of [-1, 1]) {
    const x = sx * 0.62;
    add(box(0.07, 0.42, 0.07, M.iron, x, 0.21, 0.2));
    add(box(0.07, 0.94, 0.07, M.iron, x, 0.47, -0.18));
    add(box(0.07, 0.06, 0.5, M.iron, x, 0.6, 0.02));
    add(box(0.07, 0.05, 0.42, M.iron, x, 0.38, 0.01));
  }
  for (const z of [-0.09, 0.05, 0.19]) add(rbox(1.46, 0.05, 0.13, M.plank, 0, 0.44, z, 0.015));
  for (const y of [0.68, 0.86]) add(rot(rbox(1.46, 0.13, 0.045, M.plank, 0, y, -0.205, 0.015), -0.12, 0, 0));
  return g;
}

// —— 路牌：一根木桩，三块指向不同方向的箭头木牌 ——
function signpost(M) {
  const [g, add] = make();
  add(cyl(0.11, 0.14, 0.14, M.stone, 0, 0.05, 0));
  add(cyl(0.045, 0.055, 1.95, M.wood, 0, 0.97, 0));
  add(mesh(new THREE.ConeGeometry(0.07, 0.1, 8), M.wood, 0, 1.99, 0));
  const arrow = (y, yaw, len, mat) => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.06, -0.075); sh.lineTo(len - 0.13, -0.075); sh.lineTo(len - 0.13, -0.13); sh.lineTo(len, 0);
    sh.lineTo(len - 0.13, 0.13); sh.lineTo(len - 0.13, 0.075); sh.lineTo(-0.06, 0.075); sh.closePath();
    return rot(mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: false }).translate(0, 0, -0.0175), mat, 0, y, 0), 0, yaw, 0);
  };
  add(arrow(1.72, 0.5, 0.6, M.plank));
  add(arrow(1.45, 2.5, 0.54, M.plank));
  add(arrow(1.18, -1.9, 0.5, M.plank));
  return g;
}

// —— 告示板：两根立柱 + 木板 + 小披檐，钉着几张告示和一条“考核公告”标题 ——
function noticeBoard(M, r) {
  const [g, add] = make();
  for (const sx of [-1, 1]) {
    add(box(0.11, 1.95, 0.11, M.dark, sx * 0.72, 0.97, 0));
    add(box(0.16, 0.1, 0.16, M.stone, sx * 0.72, 0.03, 0));
  }
  add(rbox(1.36, 0.92, 0.06, M.plank, 0, 1.3, 0, 0.02));
  for (const s of [-1, 1]) add(rot(box(1.66, 0.04, 0.26, M.dark, 0, 2.02, s * 0.1), s * 0.45, 0, 0));
  add(box(1.7, 0.05, 0.06, M.dark, 0, 2.09, 0));
  add(box(0.92, 0.22, 0.012, M.poster, 0, 1.6, 0.036));
  const sheets = [[-0.42, 1.2, 0.3, 0.4, 0.06, 0], [0.02, 1.16, 0.34, 0.44, -0.05, 1], [0.44, 1.22, 0.28, 0.36, 0.09, 2]];
  for (const [x, y, w, h, tilt, ci] of sheets) {
    const s = new THREE.Group();
    s.add(box(w, h, 0.008, M.paper, 0, 0, 0));
    for (let i = 0; i < 4; i++) s.add(box(w * rr(r, 0.55, 0.8), 0.014, 0.004, M.dark, -w * 0.08, h * 0.26 - i * h * 0.16, 0.006));
    s.add(box(0.05, 0.05, 0.006, M.cloth[ci + 1], w * 0.25, -h * 0.32, 0.006));
    s.add(ico(M.red, 0, h / 2 - 0.03, 0.012, 0.022, 0.022, 0.014, 0));
    s.position.set(x, y, 0.035); s.rotation.z = tilt;
    add(s);
  }
  return g;
}

// —— 木桶堆：三只大小不一的橡木桶，铁箍 ——
const BARREL = [[0, 0], [0.25, 0], [0.29, 0.05], [0.315, 0.24], [0.325, 0.38], [0.315, 0.52], [0.29, 0.71], [0.25, 0.76], [0, 0.76]];
function barrels(M) {
  const [g, add] = make();
  const barrel = (x, z, k) => {
    const b = new THREE.Group();
    b.add(mesh(scaleUV(lathe(BARREL, 12), 1, 2, true), M.plank)); // 木板转成竖向：一片片桶板
    for (const y of [0.13, 0.63]) b.add(mesh(new THREE.TorusGeometry(0.303, 0.02, 4, 12).rotateX(Math.PI / 2), M.iron, 0, y, 0));
    b.add(cyl(0.03, 0.03, 0.03, M.dark, 0.12, 0.77, 0.05, 6));
    b.position.set(x, 0, z); b.scale.setScalar(k);
    return b;
  };
  add(barrel(-0.3, -0.15, 1));
  add(barrel(0.33, -0.2, 1.05));
  add(barrel(0.02, 0.36, 0.72));
  return g;
}

// —— 麻袋：两袋立着，一袋横躺 ——
function sacks(M) {
  const [g, add] = make();
  const sack = (x, y, z, k, tilt, yaw) => {
    const s = new THREE.Group();
    s.add(mesh(new THREE.SphereGeometry(1, 10, 7).scale(0.27, 0.35, 0.22), M.sack, 0, 0.33, 0));
    s.add(cyl(0.06, 0.1, 0.1, M.sack, 0, 0.7, 0, 7));
    s.add(cyl(0.085, 0.085, 0.035, M.rope, 0, 0.66, 0, 7));
    s.add(ico(M.sack, 0, 0.78, 0, 0.11, 0.05, 0.09, 0));
    s.position.set(x, y, z); s.rotation.set(0, yaw, tilt); s.scale.setScalar(k);
    return s;
  };
  add(sack(-0.27, 0, -0.12, 1, 0.06, 0.3));
  add(sack(0.25, 0, -0.16, 0.9, -0.1, -0.5));
  add(sack(0.12, 0.19, 0.26, 0.85, Math.PI / 2, 0.2));
  return g;
}

// —— 干草垛：两捆垫底、一捆压顶，草绳扎着；cat: true 时顶上趴着一只橘猫 ——
function hay(M, r, s) {
  const [g, add] = make();
  const bale = (x, y, z, yaw) => part(x, y, z, yaw,
    rbox(0.66, 0.36, 0.42, M.hay, 0, 0, 0, 0.05),
    box(0.025, 0.375, 0.435, M.hayDark, -0.18, 0, 0), box(0.025, 0.375, 0.435, M.hayDark, 0.18, 0, 0));
  add(bale(-0.34, 0.18, 0, 0.06)); add(bale(0.36, 0.18, 0.03, -0.08)); add(bale(0, 0.54, 0, 0.12));
  for (let i = 0; i < 7; i++) {
    const a = r() * 6.28, d = rr(r, 0.55, 0.95);
    add(rot(box(rr(r, 0.18, 0.32), 0.012, 0.022, M.hay, Math.sin(a) * d, SINK + 0.012, Math.cos(a) * d), 0, r() * 6.28, 0));
  }
  if (s.cat) {
    const c = new THREE.Group();
    c.add(ico(M.cat, 0, 0.09, 0, 0.11, 0.09, 0.17, 1));
    c.add(ico(M.cat, 0, 0.17, 0.17, 0.085, 0.08, 0.08, 1));
    for (const sx of [-1, 1]) c.add(mesh(new THREE.ConeGeometry(0.03, 0.06, 4), M.cat, sx * 0.05, 0.25, 0.17));
    c.add(rot(cyl(0.018, 0.014, 0.26, M.cat, 0.1, 0.05, -0.14, 5), 0, 0.9, Math.PI / 2));
    c.position.set(0.05, 0.72, 0.02); c.rotation.y = 0.5;
    add(c);
  }
  return g;
}

// —— 柴堆：劈好的圆木码成三层的垛，两侧木桩夹住 ——
function firewood(M, r) {
  const [g, add] = make();
  const log = (x, y, len, yaw) => part(x, y, 0, yaw,
    mesh(new THREE.CylinderGeometry(0.075, 0.075, len, 7).rotateX(Math.PI / 2), M.dark),
    mesh(new THREE.CircleGeometry(0.07, 7), M.cut, 0, 0, len / 2 + 0.001),
    mesh(new THREE.CircleGeometry(0.07, 7).rotateY(Math.PI), M.cut, 0, 0, -len / 2 - 0.001));
  [[-0.3, -0.1, 0.1, 0.3], [-0.2, 0, 0.2], [-0.1, 0.1]].forEach((xs, k) => xs.forEach((x) => add(log(x + rr(r, -0.015, 0.015), 0.07 + k * 0.135, 0.62 + rr(r, -0.06, 0.06), rr(r, -0.08, 0.08)))));
  for (const sx of [-1, 1]) add(box(0.06, 0.62, 0.06, M.wood, sx * 0.4, 0.31, 0));
  return g;
}

// —— 砧木：树桩上插着一把斧子，旁边几块劈好的木柴 ——
function chopBlock(M) {
  const [g, add] = make();
  add(cyl(0.21, 0.25, 0.4, M.dark, 0, 0.2, 0, 10));
  add(mesh(disc(0.205, 10), M.cut, 0, 0.402, 0));
  add(rot(box(0.035, 0.5, 0.035, M.wood, 0.12, 0.6, 0), 0, 0, -0.5));
  add(rot(box(0.2, 0.13, 0.035, M.iron, 0.02, 0.43, 0), 0, 0, -0.5));
  for (const [x, z, a] of [[0.36, 0.12, 0.4], [0.3, -0.2, 1.9], [-0.34, 0.16, 2.6]]) add(rot(cyl(0.06, 0.06, 0.3, M.cut, x, 0.06, z, 6), Math.PI / 2, 0, a));
  return g;
}

// —— 花坛：石条围边、翻过的土、两排开着的花 ——
function flowerBed(M, r) {
  const [g, add] = make(), L = 1.44, W = 0.72, H = 0.2;
  for (const sz of [-1, 1]) add(rbox(L, H, 0.1, M.stone, 0, H / 2, sz * (W / 2 - 0.05), 0.03));
  for (const sx of [-1, 1]) add(rbox(0.1, H, W - 0.2, M.stone, sx * (L / 2 - 0.05), H / 2, 0, 0.03));
  add(box(L - 0.18, 0.14, W - 0.18, M.soil, 0, 0.07, 0));
  for (let i = 0; i < 9; i++) {
    const x = -0.58 + (i % 5) * 0.29 + rr(r, -0.05, 0.05), z = (i < 5 ? -0.14 : 0.14) + rr(r, -0.04, 0.04), h = rr(r, 0.2, 0.36);
    add(cyl(0.012, 0.016, h, M.leafDark, x, 0.14 + h / 2, z, 4));
    add(ico(pick(M.flower, r), x, 0.16 + h, z, 0.075, 0.05, 0.075, 0));
    add(ico(M.leaf, x + 0.05, 0.2, z, 0.08, 0.04, 0.06, 0));
  }
  return g;
}

// —— 花盆：陶盆 + 一丛花；shrub: true 时是一棵圆灌木 ——
const POT = [[0, 0], [0.15, 0], [0.22, 0.28], [0.25, 0.3], [0.25, 0.35], [0.2, 0.35], [0, 0.35]];
function planter(M, r, s) {
  const [g, add] = make();
  add(mesh(lathe(POT, 12), M.terracotta));
  add(mesh(disc(0.2, 12), M.soil, 0, 0.352, 0));
  if (s.shrub) {
    add(ico(M.leaf, 0, 0.56, 0, 0.26, 0.24, 0.26, 1));
    add(ico(M.leafDark, 0.1, 0.48, 0.08, 0.18, 0.16, 0.18, 1));
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; add(ico(pick(M.flower, r), Math.sin(a) * 0.22, 0.6 + 0.08 * Math.cos(a * 2), Math.cos(a) * 0.22, 0.045, 0.035, 0.045, 0)); }
  } else {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26, d = i ? 0.11 : 0, h = rr(r, 0.14, 0.3);
      add(cyl(0.01, 0.014, h, M.leafDark, Math.sin(a) * d, 0.35 + h / 2, Math.cos(a) * d, 4));
      add(ico(pick(M.flower, r), Math.sin(a) * d, 0.37 + h, Math.cos(a) * d, 0.06, 0.045, 0.06, 0));
    }
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.7; add(ico(M.leaf, Math.sin(a) * 0.12, 0.4, Math.cos(a) * 0.12, 0.1, 0.05, 0.08, 0)); }
  }
  return g;
}

// —— 晾衣绳：两根带横担的木杆、一根绳，晾着长袍、毛巾、袜子和一顶挂在杆顶的巫师帽 ——
function clothesline(M) {
  const [g, add] = make();
  for (const sx of [-1, 1]) {
    add(cyl(0.045, 0.055, 1.95, M.wood, sx * 1.36, 0.97, 0));
    add(box(0.06, 0.06, 0.5, M.wood, sx * 1.36, 1.88, 0));
    add(box(0.12, 0.08, 0.12, M.stone, sx * 1.36, 0.02, 0));
  }
  add(rot(cyl(0.012, 0.012, 2.72, M.rope, 0, 1.88, 0, 5), 0, 0, Math.PI / 2));
  const peg = (x) => box(0.025, 0.07, 0.045, M.wood, x, 1.88, 0);
  add(box(0.5, 0.78, 0.03, M.cloth[0], -0.8, 1.48, 0)); add(box(0.7, 0.17, 0.03, M.cloth[0], -0.8, 1.78, 0)); // 长袍
  add(box(0.5, 0.05, 0.034, M.cloth[1], -0.8, 1.16, 0));
  add(peg(-1.0)); add(peg(-0.6));
  add(box(0.36, 0.5, 0.03, M.cloth[1], -0.16, 1.62, 0)); add(box(0.36, 0.06, 0.034, M.cloth[3], -0.16, 1.5, 0)); // 毛巾
  add(peg(-0.3)); add(peg(-0.02));
  for (const x of [0.42, 0.6]) { add(box(0.1, 0.24, 0.03, M.cloth[2], x, 1.75, 0)); add(box(0.1, 0.08, 0.03, M.cloth[2], x + 0.05, 1.66, 0)); add(peg(x)); } // 袜子
  const hat = part(-1.36, 1.95, 0, 0.4, cyl(0.26, 0.26, 0.025, M.cloth[0], 0, 0.012, 0, 12), mesh(new THREE.ConeGeometry(0.16, 0.36, 10), M.cloth[0], 0, 0.2, 0), cyl(0.165, 0.165, 0.05, M.cloth[1], 0, 0.05, 0, 10));
  hat.rotation.z = 0.12;
  add(hat);
  return g;
}

// —— 篱笆：两米长的一段，三根木桩、两道横档、九片尖头木栅 ——
function fence(M) {
  const [g, add] = make();
  for (const x of [-0.96, 0, 0.96]) add(box(0.1, 0.86, 0.1, M.wood, x, 0.43, 0));
  for (const y of [0.26, 0.62]) add(box(2.0, 0.07, 0.04, M.wood, 0, y, 0.045));
  for (let i = 0; i < 9; i++) {
    const x = -0.8 + i * 0.2;
    add(box(0.11, 0.66, 0.03, M.plank, x, 0.42, 0.08));
    add(mesh(new THREE.ConeGeometry(0.078, 0.08, 4).rotateY(Math.PI / 4), M.plank, x, 0.79, 0.08)).scale.set(1, 1, 0.27);
  }
  return g;
}

// —— 训练木人：十字底座、木桩、草包身体和头、铁锅头盔、横臂，胸口画着靶子 ——
function dummy(M) {
  const [g, add] = make();
  add(box(0.56, 0.07, 0.1, M.wood, 0, 0.035, 0)); add(box(0.1, 0.07, 0.56, M.wood, 0, 0.035, 0));
  add(cyl(0.045, 0.055, 1.3, M.wood, 0, 0.65, 0, 7));
  add(cyl(0.2, 0.17, 0.56, M.sack, 0, 0.98, 0, 9));
  add(ico(M.sack, 0, 1.46, 0, 0.16, 0.17, 0.16, 1));
  add(cyl(0.19, 0.17, 0.14, M.iron, 0, 1.6, 0, 9));
  add(rot(cyl(0.028, 0.028, 0.95, M.wood, 0, 1.14, 0, 6), 0, 0, Math.PI / 2));
  for (const sx of [-1, 1]) add(ico(M.hay, sx * 0.47, 1.14, 0, 0.09, 0.07, 0.07, 0));
  // 靶子：微微弯起的同心圆片，贴在草包身体正面
  for (const [rad, lift, mat] of [[0.12, 0, M.paper], [0.075, 0.003, M.red], [0.032, 0.006, M.paper]]) add(mesh(wrapDisc(rad, 0.3, 0.193 + lift), mat, 0, 1.02, 0));
  return g;
}

// —— 武器架：木架上靠着一把木剑、一根练习法杖、一面盾 ——
function rack(M) {
  const [g, add] = make();
  for (const sx of [-1, 1]) {
    const x = sx * 0.52;
    add(box(0.07, 1.05, 0.07, M.wood, x, 0.525, -0.1));
    add(box(0.07, 0.07, 0.36, M.wood, x, 0.035, 0));
    add(rot(box(0.06, 0.66, 0.06, M.wood, x, 0.31, 0.02), 0.33, 0, 0));
  }
  add(box(1.16, 0.07, 0.07, M.wood, 0, 0.98, -0.1));
  add(box(1.16, 0.06, 0.06, M.wood, 0, 0.32, 0.1));
  const sword = new THREE.Group();
  sword.add(box(0.075, 0.72, 0.025, M.plank, 0, 0.42, 0));
  sword.add(mesh(new THREE.ConeGeometry(0.0375, 0.09, 4).scale(1, 1, 0.33), M.plank, 0, 0.825, 0)); // 扁平的剑尖
  sword.add(box(0.24, 0.045, 0.045, M.dark, 0, 0.06, 0)); sword.add(box(0.045, 0.16, 0.04, M.dark, 0, -0.04, 0));
  sword.position.set(0.22, 0.13, 0.115); sword.rotation.x = -0.2;
  add(sword);
  const staff = new THREE.Group();
  staff.add(cyl(0.02, 0.024, 1.3, M.wood, 0, 0.65, 0, 6));
  staff.add(mesh(new THREE.OctahedronGeometry(0.06).scale(1, 1.5, 1), M.glowOf('#ffd27a'), 0, 1.36, 0));
  staff.position.set(0, 0, 0.14); staff.rotation.x = -0.17;
  add(staff);
  const shield = new THREE.Group();
  shield.add(cyl(0.24, 0.24, 0.04, M.plank, 0, 0, 0, 12));
  shield.add(mesh(new THREE.TorusGeometry(0.24, 0.02, 5, 14).rotateX(Math.PI / 2), M.iron));
  shield.add(box(0.36, 0.012, 0.06, M.red, 0, 0.024, 0)); shield.add(box(0.06, 0.012, 0.36, M.red, 0, 0.024, 0));
  shield.add(ico(M.iron, 0, 0.03, 0, 0.06, 0.035, 0.06, 0));
  shield.position.set(-0.3, 0.25, 0.2); shield.rotation.x = Math.PI / 2 - 0.35;
  add(shield);
  return g;
}

// —— 扫帚：斜靠在柴垛上 ——
function broom(M) {
  const [g, add] = make(), b = new THREE.Group();
  b.add(cyl(0.018, 0.018, 1.25, M.wood, 0, 0.82, 0, 6));
  b.add(cyl(0.035, 0.13, 0.36, M.hay, 0, 0.18, 0));
  b.add(cyl(0.045, 0.045, 0.05, M.rope, 0, 0.36, 0));
  b.rotation.x = -0.3; // 上端往 -z 靠
  add(b);
  return g;
}

// —— 书堆：五本摞着的书 + 地上摊开的一本和羽毛笔 ——
function books(M, r) {
  const [g, add] = make();
  const book = (x, y, z, w, d, h, yaw, mat) => part(x, y, z, yaw,
    box(w, 0.012, d, mat, 0, h / 2 - 0.006, 0), box(w, 0.012, d, mat, 0, -h / 2 + 0.006, 0),
    box(0.016, h, d, mat, -w / 2 + 0.008, 0, 0), box(w - 0.035, h - 0.022, d - 0.03, M.paper, 0.006, 0, 0));
  let y = 0;
  for (let i = 0; i < 5; i++) {
    const h = rr(r, 0.055, 0.085);
    add(book(-0.16 + rr(r, -0.02, 0.02), y + h / 2, rr(r, -0.02, 0.02), rr(r, 0.3, 0.38), rr(r, 0.22, 0.27), h, rr(r, -0.35, 0.35), pick(M.book, r)));
    y += h;
  }
  const open = new THREE.Group();
  open.add(box(0.46, 0.012, 0.31, M.book[1], 0, 0.006, 0));
  for (const sx of [-1, 1]) open.add(rot(box(0.21, 0.022, 0.28, M.paper, sx * 0.108, 0.026, 0), 0, 0, sx * 0.1));
  open.add(rot(box(0.03, 0.004, 0.24, M.cloth[1], 0.08, 0.05, 0.02), 0, 0.6, 0.12));
  open.position.set(0.24, 0, 0.08); open.rotation.y = -0.35;
  add(open);
  return g;
}

// —— 散落的书页：几张纸片落在地上，有的上面还印着符文 ——
function pages(M, r) {
  const [g, add] = make();
  for (let i = 0; i < 8; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 0.62, x = Math.sin(a) * d, z = Math.cos(a) * d, yaw = r() * 6.28;
    add(rot(box(0.19, 0.006, 0.26, M.paper, x, SINK + 0.012, z), rr(r, -0.04, 0.04), yaw, rr(r, -0.04, 0.04)));
    if (i % 2 === 0) add(rot(box(0.05, 0.004, 0.05, pick(M.book, r), x, SINK + 0.017, z), 0, yaw, 0));
  }
  return g;
}

// —— 小菜园：一块翻过的地，三垄菜（南瓜、卷心菜、胡萝卜）和一只喷壶 ——
function garden(M, r) {
  const [g, add] = make();
  add(rbox(2.0, 0.16, 1.9, M.soil, 0, 0.06, 0, 0.05));
  for (const z of [-0.62, 0, 0.62]) add(rbox(1.84, 0.12, 0.34, M.soilLight, 0, 0.16, z, 0.05));
  for (const [x, z, k] of [[-0.62, -0.62, 1], [0.05, -0.6, 0.8], [0.6, -0.64, 0.9]]) {
    add(ico(M.pumpkin, x, 0.2 + 0.15 * k, z, 0.22 * k, 0.17 * k, 0.22 * k, 1));
    add(cyl(0.02, 0.03, 0.08, M.leafDark, x, 0.2 + 0.34 * k, z, 5));
    for (const a of [0.6, 2.7, 4.4]) add(ico(M.leaf, x + Math.sin(a) * 0.24 * k, 0.24, z + Math.cos(a) * 0.24 * k, 0.14 * k, 0.03, 0.11 * k, 0));
  }
  for (const x of [-0.66, -0.22, 0.22, 0.66]) { add(ico(M.leaf, x, 0.3, 0, 0.15, 0.13, 0.15, 1)); add(ico(M.leafDark, x, 0.25, 0, 0.21, 0.05, 0.21, 0)); }
  for (let i = 0; i < 7; i++) {
    const x = -0.72 + i * 0.24;
    add(mesh(new THREE.ConeGeometry(0.05, 0.12, 6).rotateX(Math.PI), M.pumpkin, x, 0.25, 0.62));
    add(mesh(new THREE.ConeGeometry(0.07, 0.16, 5), M.leaf, x, 0.37, 0.62));
  }
  add(part(0.8, 0.14, 0.86, 0.7,
    cyl(0.1, 0.11, 0.2, M.iron, 0, 0.1, 0, 9), rot(cyl(0.018, 0.025, 0.24, M.iron, 0.16, 0.15, 0, 5), 0, 0, -0.9),
    mesh(new THREE.TorusGeometry(0.07, 0.012, 4, 8, Math.PI), M.iron, -0.1, 0.13, 0)));
  return g;
}

// —— 药剂箱：敞口的木箱，垫着稻草，露出一排发光的药剂瓶 ——
function potionCrate(M, r) {
  const [g, add] = make(), W = 0.72, D = 0.5, H = 0.36;
  add(box(W, 0.03, D, M.plank, 0, 0.015, 0));
  for (const sz of [-1, 1]) add(box(W, H, 0.03, M.plank, 0, H / 2, sz * (D / 2 - 0.015)));
  for (const sx of [-1, 1]) add(box(0.03, H, D - 0.06, M.plank, sx * (W / 2 - 0.015), H / 2, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.05, H + 0.02, 0.05, M.dark, sx * (W / 2 - 0.02), H / 2 + 0.01, sz * (D / 2 - 0.02)));
  add(box(W - 0.08, 0.06, D - 0.08, M.hay, 0, 0.27, 0));
  const cols = ['#c9a8ff', '#7dff6a', '#8fe9ff', '#ffd27a'];
  for (let i = 0; i < 8; i++) {
    const x = -0.24 + (i % 4) * 0.16 + rr(r, -0.015, 0.015), z = (i < 4 ? -0.1 : 0.1) + rr(r, -0.015, 0.015), top = rr(r, 0.4, 0.48), rad = rr(r, 0.05, 0.062);
    add(cyl(rad, rad, top - 0.03, M.glowOf(cols[i % 4]), x, (top + 0.03) / 2, z, 8));
    add(cyl(0.022, 0.028, 0.09, M.glowOf(cols[i % 4]), x, top + 0.045, z, 6));
    add(cyl(0.026, 0.022, 0.045, M.cut, x, top + 0.11, z, 6));
  }
  return g;
}

const BUILDERS = { lamp, bench, signpost, noticeBoard, barrels, sacks, hay, firewood, chopBlock, flowerBed, planter, clothesline, fence, dummy, rack, broom, books, pages, garden, potionCrate };

// 返回 { sites, spots（接触阴影的底面轮廓）, counts, update(t) }
export function createDecor(scene) {
  const M = materials();
  const root = new THREE.Group();
  root.name = 'decor';
  const spots = [], counts = {}, tris = {}, sizes = {}, bb = new THREE.Box3(), sz = new THREE.Vector3();
  DECOR_SITES.forEach((s, i) => {
    const g = BUILDERS[s.kind](M, mulberry32(7001 + i * 97), s);
    g.position.set(s.x, -SINK, s.z);
    g.rotation.y = s.yaw;
    root.add(g);
    counts[s.kind] = (counts[s.kind] ?? 0) + 1;
    let n = 0;
    g.traverse((o) => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    tris[s.kind] = Math.round(n);
    g.updateMatrixWorld(true);
    bb.setFromObject(g).getSize(sz);
    sizes[s.kind] = [Math.max(sizes[s.kind]?.[0] ?? 0, sz.x), Math.max(sizes[s.kind]?.[1] ?? 0, sz.y), Math.max(sizes[s.kind]?.[2] ?? 0, sz.z)].map((v) => +v.toFixed(2));
    const f = DECOR_FOOT[s.kind];
    if (f.spot !== false) spots.push({ x: s.x, z: s.z, yaw: s.yaw, hx: f.hx ?? f.r, hz: f.hz ?? f.r, rr: f.rr ?? f.hx ?? f.r, spread: f.spread ?? 0.5, a: f.a ?? 0.85 });
  });
  mergeStatic(root);
  scene.add(root);
  // 灯柱的晶体和灯笼轻轻呼吸
  const seen = new Set(), lamps = [];
  for (const s of DECOR_SITES) {
    if (s.kind !== 'lamp' || seen.has(s.glow)) continue;
    seen.add(s.glow);
    const mat = M.glowOf(s.glow);
    lamps.push({ mat, base: mat.color.clone(), phase: seen.size * 1.7 });
  }
  return {
    root, sites: DECOR_SITES, spots, counts, tris, sizes,
    update(t) { for (const l of lamps) l.mat.color.copy(l.base).multiplyScalar(0.88 + 0.12 * Math.sin(t * 2.6 + l.phase)); },
  };
}
