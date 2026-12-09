// 建筑程序化模型：木棚 / 石塔 / 药剂摊（门朝 +z，spawn 时按朝向转到面向岛中心）。
// 新增部件都收在碰撞圆柱和接触阴影轮廓（buildings.js 的 FOOT）附近，玩法和手感不变。
// 返回 { g, mats, debris, loose, flag, smoke, cracks }：
//   mats    受击闪白、开裂变暗、墙根压暗都作用在这些材质上；发光药瓶、窗玻璃、灯笼不在里面
//   loose   开裂时震落的部件（烟囱、城垛、招牌）；cracks 开裂时才显示的裂缝；flag 随风飘的旗面
//   这三类都标了 userData.keep，buildings.js 里 mergeStatic 合并静态部件时会跳过它们
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clay, glowMaterial } from '../util.js';
import { surface, scaleUV, wrapCylinderUV, BRICK_TILE, SHINGLE_TILE } from './textures.js';

const STONE_TILE = [1.5, 1.5];
const rr = (r, a, b) => a + (b - a) * r();
const keep = (m) => { m.userData.keep = true; return m; };

// 圆角盒：和地砖、压条石同一种倒角，建筑不再比地面“硬”
function rbox(w, h, d, mat, x, y, z, rad = 0.035) {
  const k = Math.max(0.002, Math.min(rad, w / 2 - 0.003, h / 2 - 0.003, d / 2 - 0.003));
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 1, k), mat);
  m.position.set(x, y, z);
  return m;
}
function mesh(geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

// 共用的几何体 / 不参与闪白的材质
const ICO = new THREE.IcosahedronGeometry(1, 0);
const CORK = new THREE.CylinderGeometry(0.036, 0.03, 0.05, 8);
const SCALLOP = new THREE.CylinderGeometry(0.15, 0.15, 0.03, 10, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.6, 1); // 朝下的扁半圆垂边，压扁了才不挡后排货架
const lathe = (pts) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 10);
const FLASK = lathe([[0, 0], [0.06, 0.004], [0.1, 0.045], [0.11, 0.1], [0.09, 0.155], [0.045, 0.185], [0.035, 0.25], [0, 0.25]]);
const BOTTLE = lathe([[0, 0], [0.075, 0], [0.082, 0.02], [0.08, 0.19], [0.045, 0.235], [0.032, 0.29], [0, 0.29]]);
const glowCache = new Map();
const glow = (c) => { if (!glowCache.has(c)) glowCache.set(c, glowMaterial(c)); return glowCache.get(c); };
let glassMat = null, crackMat = null;
const glass = () => (glassMat ??= new THREE.MeshStandardMaterial({ color: '#ffd58a', emissive: '#ff9b3d', emissiveIntensity: 0.5, roughness: 0.3 }));
const iron = () => clay('#3d3a44', { roughness: 0.45, metalness: 0.55 });

// 四坡屋顶（底面中心在原点）：四个三角面各自按世界尺寸展开 uv，鱼鳞瓦横平竖直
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

// 裂缝：lines = [{ pts: [[u, v], ...], at(u, v) => [x, y, z, yaw] }]，(u, v) 是墙面坐标，折线逐段变细；合并成一个网格，默认隐藏
const ONE = new THREE.Vector3(1, 1, 1);
function crackMesh(lines, w = 0.035) {
  crackMat ??= clay('#2b1f19', { roughness: 1 });
  const geos = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3();
  for (const { pts, at } of lines) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [u0, v0] = pts[i], [u1, v1] = pts[i + 1];
      const [x, y, z, yaw] = at((u0 + u1) / 2, (v0 + v1) / 2);
      const geo = new THREE.BoxGeometry(Math.hypot(u1 - u0, v1 - v0) + w * 0.5, w * (1 - (0.5 * i) / pts.length), 0.02);
      geos.push(geo.applyMatrix4(m4.compose(p.set(x, y, z), q.setFromEuler(e.set(0, yaw, Math.atan2(v1 - v0, u1 - u0))), ONE)));
    }
  }
  const m = keep(new THREE.Mesh(mergeGeometries(geos), crackMat));
  m.visible = false;
  return m;
}

// 旗面飘动：越靠旗尾摆得越大
export function waveFlag(f, t) {
  const p = f.mesh.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = f.base[i * 3] - 0.03, k = x / 0.56;
    p.setZ(i, Math.sin(x * 9 - t * 6) * 0.07 * k);
    p.setY(i, f.base[i * 3 + 1] - k * k * 0.025);
  }
  p.needsUpdate = true;
  f.mesh.geometry.computeVertexNormals();
}

// —— 木棚：石砌地基、木构架斜撑、带框的门窗和花箱、出檐四坡顶 + 屋脊、烟囱、门边灯笼 ——
function shed(r) {
  const mats = {
    main: clay('#b07a4a', { roughness: 0.85, ...surface('planks', 0.9) }),
    roof: clay('#c0503a', { roughness: 0.7, ...surface('shingles') }),
    dark: clay('#4a2e1e', surface('grain', 0.6)),
    door: clay('#7a4a2c', { roughness: 0.85, ...surface('planks') }),
    stone: clay('#b9ab94', { roughness: 0.9, ...surface('stone', 0.8) }),
    iron: iron(),
    leaf: clay('#6fae4a', { roughness: 0.9, flatShading: true }),
    petal: clay('#ff8fb0', { roughness: 0.8, flatShading: true }),
  };
  const g = new THREE.Group(), add = (m) => (g.add(m), m);
  const WX = 1.02, WZ = 0.92, FH = 0.24, TOP = FH + 1.4;

  // 石砌地基：一圈大小略有出入的圆角石块
  const course = (len, n, place) => {
    for (let i = 0; i < n; i++) {
      const h = FH * rr(r, 0.9, 1.06);
      const s = add(rbox((len / n - 0.035) * rr(r, 0.93, 1), h, 0.26, mats.stone, 0, h / 2, 0, 0.06));
      place(s, -len / 2 + (i + 0.5) * (len / n));
      s.rotation.y += rr(r, -0.04, 0.04);
    }
  };
  for (const sz of [-1, 1]) course(2 * WX + 0.22, 6, (s, u) => s.position.set(u, s.position.y, sz * (WZ + 0.04)));
  for (const sx of [-1, 1]) course(2 * WZ - 0.04, 5, (s, u) => { s.position.set(sx * (WX + 0.04), s.position.y, u); s.rotation.y = Math.PI / 2; });
  add(rbox(0.72, 0.1, 0.3, mats.stone, 0, 0.05, WZ + 0.28, 0.04)); // 门前踏石

  // 墙身 + 角柱 + 顶圈梁
  add(rbox(2 * WX, 1.4, 2 * WZ, mats.main, 0, FH + 0.7, 0, 0.04));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(rbox(0.17, 1.46, 0.17, mats.dark, sx * WX, FH + 0.73, sz * WZ));
  for (const sz of [-1, 1]) add(rbox(2.22, 0.13, 0.13, mats.dark, 0, TOP + 0.02, sz * (WZ + 0.03)));
  for (const sx of [-1, 1]) add(rbox(0.13, 0.13, 1.98, mats.dark, sx * (WX + 0.03), TOP + 0.02, 0));
  // 侧墙木构架：一道腰梁 + 一根斜撑
  for (const sx of [-1, 1]) {
    add(rbox(0.05, 0.09, 1.7, mats.dark, sx * (WX + 0.015), 0.95, 0, 0.02));
    add(rbox(0.05, 1.9, 0.09, mats.dark, sx * (WX + 0.015), 0.95, 0, 0.02)).rotation.x = sx * 0.9;
  }

  // 门：门框 + 竖板门 + 铰链 + 把手
  for (const sx of [-1, 1]) add(rbox(0.09, 1.1, 0.1, mats.dark, sx * 0.37, FH + 0.55, WZ + 0.03));
  add(rbox(0.88, 0.11, 0.12, mats.dark, 0, FH + 1.12, WZ + 0.03));
  const door = add(rbox(0.64, 1.06, 0.06, mats.door, 0, FH + 0.53, WZ + 0.01, 0.02));
  scaleUV(door.geometry, 1, 0.67, true); // 木板转成竖向
  for (const y of [0.42, 0.98]) add(rbox(0.36, 0.05, 0.02, mats.iron, -0.12, y, WZ + 0.05, 0.008));
  add(mesh(new THREE.SphereGeometry(0.035, 8, 6), mats.iron, 0.2, 0.78, WZ + 0.06));

  // 门两侧的窗：暖光玻璃 + 窗框 + 十字窗棂 + 窗台 + 花箱
  for (const x of [-0.68, 0.68]) {
    const y = FH + 0.84, z = WZ;
    add(rbox(0.34, 0.36, 0.03, glass(), x, y, z + 0.005, 0.01));
    add(rbox(0.46, 0.06, 0.08, mats.dark, x, y + 0.21, z + 0.02));
    add(rbox(0.5, 0.07, 0.12, mats.dark, x, y - 0.21, z + 0.04));
    for (const s of [-1, 1]) add(rbox(0.06, 0.42, 0.08, mats.dark, x + s * 0.2, y, z + 0.02));
    add(rbox(0.03, 0.36, 0.04, mats.dark, x, y, z + 0.025, 0.01));
    add(rbox(0.34, 0.03, 0.04, mats.dark, x, y, z + 0.025, 0.01));
    add(rbox(0.44, 0.12, 0.14, mats.door, x, y - 0.31, z + 0.08, 0.03));
    for (let i = 0; i < 5; i++) {
      const s = rr(r, 0.055, 0.075);
      const lf = add(mesh(ICO, mats.leaf, x - 0.16 + i * 0.08, y - 0.23, z + 0.08 + rr(r, -0.02, 0.02)));
      lf.scale.set(s, s * 0.85, s);
      lf.rotation.set(rr(r, 0, 3), rr(r, 0, 3), 0);
    }
    for (let i = 0; i < 3; i++) add(mesh(ICO, mats.petal, x - 0.12 + i * 0.12, y - 0.17, z + 0.1)).scale.setScalar(rr(r, 0.035, 0.045));
  }

  // 右前角柱上挂一盏灯笼
  add(rbox(0.04, 0.04, 0.22, mats.iron, WX, 1.45, WZ + 0.18, 0.01));
  add(rbox(0.015, 0.05, 0.015, mats.iron, WX, 1.42, WZ + 0.26, 0.004));
  add(rbox(0.15, 0.04, 0.15, mats.iron, WX, 1.405, WZ + 0.26, 0.015));
  add(rbox(0.1, 0.13, 0.1, glow('#ffd27a'), WX, 1.32, WZ + 0.26, 0.02));
  add(rbox(0.12, 0.03, 0.12, mats.iron, WX, 1.24, WZ + 0.26, 0.01));

  // 出檐四坡顶 + 檐口封边 + 四条屋脊 + 宝顶
  const RY = TOP + 0.085, RH = 1.0, HALF = 1.38;
  add(mesh(hipRoof(HALF, RH), mats.roof, 0, RY, 0));
  for (const sz of [-1, 1]) add(rbox(2 * HALF + 0.06, 0.09, 0.09, mats.dark, 0, RY + 0.02, sz * HALF, 0.025));
  for (const sx of [-1, 1]) add(rbox(0.09, 0.09, 2 * HALF + 0.06, mats.dark, sx * HALF, RY + 0.02, 0, 0.025));
  const L = Math.hypot(HALF * Math.SQRT2, RH);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(rbox(0.09, 0.07, L, mats.dark, (sx * HALF) / 2, RY + RH / 2 + 0.03, (sz * HALF) / 2, 0.025)).lookAt(0, RY + RH + 0.03, 0);
  add(mesh(new THREE.SphereGeometry(0.09, 8, 6), mats.dark, 0, RY + RH + 0.06, 0));

  // 烟囱（开裂时震落）
  // 屋面在这个位置约 2.36 高，烟囱要高出屋脊（2.73）一截才看得见
  const chim = add(keep(rbox(0.32, 1.0, 0.32, mats.stone, 0.5, 2.45, -0.48, 0.04)));
  scaleUV(chim.geometry, 0.4, 1.2);
  const cap = add(keep(rbox(0.42, 0.08, 0.42, mats.dark, 0.5, 2.99, -0.48, 0.03)));

  // 裂缝：两面侧墙 + 正面（左窗右上角往上、右窗花箱底下往下）；u 沿墙面水平
  const cracks = add(crackMesh([
    { pts: [[0.5, 1.55], [0.38, 1.32], [0.47, 1.12], [0.28, 0.9], [0.34, 0.66]], at: (u, v) => [WX + 0.008, v, -u, Math.PI / 2] },
    { pts: [[0.38, 1.32], [0.6, 1.2], [0.66, 1.05]], at: (u, v) => [WX + 0.008, v, -u, Math.PI / 2] },
    { pts: [[-0.4, 1.5], [-0.52, 1.28], [-0.36, 1.05], [-0.45, 0.82]], at: (u, v) => [-WX - 0.008, v, u, -Math.PI / 2] },
    { pts: [[-0.47, 1.34], [-0.39, 1.45], [-0.43, 1.52], [-0.36, 1.59]], at: (u, v) => [u, v, WZ + 0.008, 0] },
    { pts: [[-0.39, 1.45], [-0.3, 1.49]], at: (u, v) => [u, v, WZ + 0.008, 0] },
    { pts: [[0.62, 0.69], [0.72, 0.55], [0.65, 0.43], [0.76, 0.3]], at: (u, v) => [u, v, WZ + 0.008, 0] },
  ]));

  return { g, mats, debris: [mats.main, mats.roof, mats.dark], loose: [chim, cap], smoke: new THREE.Vector3(0.5, 3.1, -0.48), cracks };
}

// —— 石塔：石基座、两道腰线、托臂 + 外挑垛口、尖顶 + 飘旗、带框箭窗、石拱门、爬墙藤 ——
function tower(r) {
  const mats = {
    main: clay('#c9bba2', { roughness: 0.9, ...surface('bricks') }),
    trim: clay('#b2a58f', { roughness: 0.9, ...surface('stone', 0.8) }),
    roof: clay('#8f86ad', { roughness: 0.75, flatShading: true }),
    dark: clay('#3a3142'),
    door: clay('#7a4a2c', { roughness: 0.85, ...surface('planks') }),
    iron: iron(),
    leaf: clay('#6fae4a', { roughness: 0.9, flatShading: true }),
    vine: clay('#5c8f45', { roughness: 0.9 }),
    flag: clay('#5b3fa8', { roughness: 0.8, side: THREE.DoubleSide }),
  };
  const g = new THREE.Group(), add = (m) => (g.add(m), m);
  const R = (y) => 1.08 - (0.11 * (y - 0.3)) / 3.3; // 塔身半径随高度收分
  const cyl = (rt, rb, h, mat, y, tile, segs = 14) => add(mesh(wrapCylinderUV(new THREE.CylinderGeometry(rt, rb, h, segs), ...tile), mat, 0, y, 0));

  cyl(1.2, 1.27, 0.3, mats.trim, 0.15, STONE_TILE); // 基座
  cyl(R(3.6), R(0.3), 3.3, mats.main, 1.95, BRICK_TILE); // 塔身
  for (const y of [1.45, 2.85]) cyl(R(y) + 0.06, R(y) + 0.06, 0.12, mats.trim, y, STONE_TILE); // 腰线
  for (let i = 0; i < 12; i++) { // 托臂
    const a = ((i + 0.5) / 12) * Math.PI * 2, d = R(3.5) + 0.06;
    add(rbox(0.15, 0.24, 0.16, mats.trim, Math.sin(a) * d, 3.5, Math.cos(a) * d, 0.03)).rotation.y = a;
  }
  cyl(1.2, R(3.6) + 0.01, 0.26, mats.main, 3.73, BRICK_TILE); // 外挑
  cyl(1.2, 1.2, 0.28, mats.main, 4.0, BRICK_TILE); // 女儿墙
  const loose = [];
  for (let i = 0; i < 8; i++) { // 垛口，门正上方留缺口；开裂时震落两块
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const m = add(rbox(0.36, 0.38, 0.3, mats.main, Math.sin(a) * 1.04, 4.33, Math.cos(a) * 1.04, 0.04));
    scaleUV(m.geometry, 0.36 / BRICK_TILE[0], 0.38 / BRICK_TILE[1]);
    m.rotation.y = a;
    if (i === 0 || i === 5) loose.push(keep(m));
  }
  add(mesh(new THREE.ConeGeometry(0.86, 1.05, 12), mats.roof, 0, 4.14 + 0.525, 0)); // 尖顶
  cyl(0.92, 0.92, 0.06, mats.trim, 4.17, STONE_TILE, 12);
  add(mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.75, 6), mats.iron, 0, 5.45, 0));
  add(mesh(new THREE.SphereGeometry(0.06, 8, 6), mats.iron, 0, 5.85, 0));
  const flagGeo = new THREE.PlaneGeometry(0.56, 0.32, 8, 1).translate(0.31, 0, 0);
  const flagMesh = add(keep(mesh(flagGeo, mats.flag, 0, 5.62, 0)));

  // 箭窗：深色窗洞 + 石框 + 窗台
  const slit = (a, y, k = 1) => {
    const s = new THREE.Group();
    s.add(rbox(0.13, 0.48, 0.1, mats.dark, 0, 0, 0, 0.02));
    for (const k of [-1, 1]) s.add(rbox(0.07, 0.56, 0.12, mats.trim, k * 0.1, 0, 0, 0.02));
    s.add(rbox(0.32, 0.07, 0.15, mats.trim, 0, -0.3, 0.01, 0.02));
    s.add(rbox(0.3, 0.08, 0.13, mats.trim, 0, 0.3, 0, 0.02));
    s.position.set(Math.sin(a) * R(y), y, Math.cos(a) * R(y));
    s.rotation.y = a;
    s.scale.setScalar(k);
    g.add(s);
  };
  // 上层两扇缩小，收在上腰线（2.85）和托臂（3.38 起）之间
  slit(0, 2.2); slit(2.1, 2.2); slit(-2.1, 2.2); slit(1.05, 3.12, 0.72); slit(-1.05, 3.12, 0.72);

  // 石拱门：拱形竖板门 + 门柱 + 半圆拱券 + 拱心石 + 铁箍 + 门环 + 踏步
  const sh = new THREE.Shape();
  sh.moveTo(-0.27, 0); sh.lineTo(0.27, 0); sh.lineTo(0.27, 0.55); sh.absarc(0, 0.55, 0.27, 0, Math.PI, false); sh.lineTo(-0.27, 0);
  const dg = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1, curveSegments: 12 });
  scaleUV(dg, 1, 1.25, true);
  add(mesh(dg, mats.door, 0, 0.3, R(0.7) - 0.05));
  for (const sx of [-1, 1]) add(rbox(0.13, 0.6, 0.14, mats.trim, sx * 0.35, 0.6, 1.03, 0.03));
  add(mesh(new THREE.TorusGeometry(0.35, 0.07, 6, 14, Math.PI), mats.trim, 0, 0.85, 1.04));
  add(rbox(0.13, 0.17, 0.16, mats.trim, 0, 1.2, 1.06, 0.03));
  for (const y of [0.5, 0.82]) add(rbox(0.5, 0.045, 0.02, mats.iron, 0, y, 1.095, 0.008));
  add(mesh(new THREE.TorusGeometry(0.045, 0.012, 4, 10), mats.iron, 0.15, 0.66, 1.1));
  add(rbox(0.84, 0.1, 0.3, mats.trim, 0, 0.05, 1.33, 0.03));

  // 爬墙藤：一根藤条 + 沿途的叶簇
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, y = 0.32 + t * 2.5, a = -0.95 + Math.sin(t * 7) * 0.1 + t * 0.15;
    const d = R(y) + 0.025;
    pts.push(new THREE.Vector3(Math.sin(a) * d, y, Math.cos(a) * d));
    for (let k = 0; k < 3; k++) {
      const s = rr(r, 0.06, 0.11) * (1 - t * 0.35), aa = a + rr(r, -0.12, 0.12), yy = y + rr(r, -0.1, 0.1), d2 = R(yy) + 0.04;
      const lf = add(mesh(ICO, mats.leaf, Math.sin(aa) * d2, yy, Math.cos(aa) * d2));
      lf.rotation.set(0, aa, rr(r, 0, 3));
      lf.scale.set(s, s * 0.8, s * 0.45);
    }
  }
  add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, 0.022, 4), mats.vine, 0, 0, 0));

  // 门右上方的竖向裂缝（u 沿塔身周向）
  // 门右上方，正面看得到，不落在轮廓边上
  const at = (u, v) => { const d = R(v) + 0.008, a = 0.42 + u / d; return [Math.sin(a) * d, v, Math.cos(a) * d, a]; };
  const cracks = add(crackMesh([
    { pts: [[0, 3.45], [-0.08, 3.15], [0.05, 2.95], [-0.03, 2.6], [0.09, 2.3], [0.01, 2.0], [0.06, 1.75]], at },
    { pts: [[-0.03, 2.6], [-0.2, 2.45]], at },
  ], 0.04));

  return { g, mats, debris: [mats.main, mats.main, mats.dark], loose, flag: { mesh: flagMesh, base: Float32Array.from(flagGeo.attributes.position.array) }, cracks };
}

// —— 药剂摊：台面 + 踢脚 + 前挂布幌、后排货架和背板、条纹遮阳篷 + 波浪垂边、带瓶塞的药瓶、吊挂招牌、木箱 ——
function stall(r) {
  const mats = {
    main: clay('#9a6a40', { roughness: 0.85, ...surface('planks', 0.9) }),
    roof: clay('#7a4fc0', { roughness: 0.75 }),
    cream: clay('#f3e6c6', { roughness: 0.75 }),
    dark: clay('#4a2e1e', surface('grain', 0.6)),
    banner: clay('#7a4fc0', { roughness: 0.8, ...surface('cloth', 0.6) }),
    cork: clay('#c49a6c', { roughness: 0.9 }),
    iron: iron(),
    crate: clay('#cf9a5c', { roughness: 0.85, ...surface('planks', 0.8) }),
  };
  const g = new THREE.Group(), add = (m) => (g.add(m), m);
  const potion = (color, x, y, z, s = 1, tall = false) => {
    add(mesh(tall ? BOTTLE : FLASK, glow(color), x, y, z)).scale.setScalar(s);
    add(mesh(CORK, mats.cork, x, y + (tall ? 0.29 : 0.25) * s + 0.015 * s, z)).scale.setScalar(s);
  };
  const COLORS = ['#7dff6a', '#b46bff', '#29c7ff', '#ff6a86', '#ffe135'];

  // 柜台
  add(rbox(1.74, 0.08, 0.9, mats.dark, 0, 0.04, 0, 0.02));
  add(rbox(1.66, 0.7, 0.84, mats.main, 0, 0.43, 0, 0.03));
  add(rbox(1.86, 0.07, 1.0, mats.crate, 0, 0.815, 0.02, 0.025)); // 台面用浅木色，深色会把台面压成一块黑
  add(rbox(0.78, 0.36, 0.025, mats.banner, 0, 0.47, 0.432, 0.01)); // 前挂布幌
  add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 16).rotateX(Math.PI / 2), mats.cream, 0, 0.48, 0.45));
  add(mesh(new THREE.SphereGeometry(1, 10, 8), glow('#7dff6a'), 0, 0.48, 0.462)).scale.set(0.05, 0.05, 0.012);

  // 立柱：前低后高，顶到倾斜的篷布下面
  for (const sx of [-1, 1]) {
    add(rbox(0.1, 1.86, 0.1, mats.dark, sx * 0.86, 0.93, 0.46, 0.02));
    add(rbox(0.1, 2.02, 0.1, mats.dark, sx * 0.86, 1.01, -0.46, 0.02));
  }
  // 背板 + 两层货架
  add(rbox(1.64, 0.95, 0.04, mats.main, 0, 1.35, -0.47, 0.015));
  for (const y of [1.2, 1.5]) add(rbox(1.6, 0.05, 0.22, mats.dark, 0, y, -0.36, 0.015));

  // 药瓶：台面 5 瓶，货架 5 + 4 小瓶
  COLORS.forEach((c, i) => potion(c, -0.64 + i * 0.32, 0.85, i % 2 ? 0.16 : -0.04, 1, i % 2 === 1));
  for (let i = 0; i < 5; i++) potion(COLORS[(i + 2) % 5], -0.6 + i * 0.3, 1.225, -0.34, 0.7, i % 2 === 0);
  for (let i = 0; i < 4; i++) potion(COLORS[(i + 4) % 5], -0.45 + i * 0.3, 1.525, -0.34, 0.65, i % 2 === 1);

  // 条纹遮阳篷：紫 / 米白相间，前沿一排半圆垂边
  const aw = new THREE.Group();
  aw.position.set(0, 1.98, 0.04);
  aw.rotation.x = 0.18;
  for (let i = 0; i < 7; i++) {
    const m = i % 2 ? mats.cream : mats.roof, x = -0.9 + i * 0.3;
    aw.add(rbox(0.3, 0.05, 1.36, m, x, 0, 0, 0.02));
    aw.add(mesh(SCALLOP, m, x, -0.02, 0.665));
  }
  g.add(aw);

  // 吊挂招牌（开裂时掉下来）
  const loose = [];
  for (const sx of [-1, 1]) loose.push(add(keep(rbox(0.015, 0.2, 0.015, mats.iron, 0.62 + sx * 0.17, 1.72, 0.69, 0.004))));
  loose.push(add(keep(rbox(0.46, 0.24, 0.04, mats.crate, 0.62, 1.52, 0.69, 0.015))));
  const icon = add(keep(mesh(new THREE.SphereGeometry(1, 10, 8), glow('#ff6a86'), 0.62, 1.52, 0.715)));
  icon.scale.set(0.06, 0.07, 0.015);
  loose.push(icon);

  // 摊边木箱
  add(rbox(0.34, 0.34, 0.34, mats.crate, -1.08, 0.17, 0.22, 0.03)).rotation.y = 0.35;
  add(rbox(0.24, 0.22, 0.24, mats.crate, -1.06, 0.45, 0.2, 0.025)).rotation.y = -0.2 + rr(r, -0.1, 0.1);

  const at = (u, v) => [u, v, 0.428, 0];
  const cracks = add(crackMesh([
    { pts: [[-0.78, 0.74], [-0.66, 0.56], [-0.72, 0.38], [-0.6, 0.22]], at },
    { pts: [[0.55, 0.7], [0.66, 0.5], [0.6, 0.32]], at },
  ]));

  return { g, mats, debris: [mats.main, mats.roof, mats.dark], loose, cracks };
}

export const MODELS = { shed, tower, stall };
