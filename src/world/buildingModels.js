// 建筑程序化模型：木棚 / 石塔 / 药剂摊（门朝 +z，spawn 时按朝向转到面向岛中心）。
// 新增部件都收在碰撞圆柱和接触阴影轮廓（buildings.js 的 FOOT）附近，玩法和手感不变。
// 返回 { g, mats, debris, loose, flag, smoke, cracks }：
//   mats    受击闪白、开裂变暗、墙根压暗都作用在这些材质上；发光药瓶、窗玻璃、灯笼不在里面
//   loose   开裂时震落的部件（烟囱、城垛、招牌）；cracks 开裂时才显示的裂缝；flag 随风飘的旗面
//   这三类都标了 userData.keep，buildings.js 里 mergeStatic 合并静态部件时会跳过它们
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clay, glowMaterial, mergeStatic } from '../util.js';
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

// —— 新建筑共用的小工具 ——
// 裂缝贴在圆柱侧面：a0 方位角，d(v) 该高度处离中心多远
const ringAt = (a0, d) => (u, v) => {
  const dd = d(v), a = a0 + u / dd;
  return [Math.sin(a) * dd, v, Math.cos(a) * dd, a];
};
// 贴在朝 +z 的平墙上
const flatAt = (z) => (u, v) => [u, v, z, 0];
// 贴在方位角 a 那一面平墙上（d(v) 是这面墙离中心多远）
const faceAt = (a, d) => (u, v) => {
  const dd = d(v);
  return [Math.sin(a) * dd + Math.cos(a) * u, v, Math.cos(a) * dd - Math.sin(a) * u, a];
};
// 水面不进 mats：受击闪白会把 mats 里材质的 emissive 改成白色并清零
let waterMatC = null;
const waterMat = () => (waterMatC ??= clay('#3fb7c9', { roughness: 0.15, emissive: '#1f8fb8', emissiveIntensity: 0.35 }));
const flagPlane = () => new THREE.PlaneGeometry(0.56, 0.32, 8, 1).translate(0.31, 0, 0);

// —— 炼金温室：石砌矮墙 + 白漆框架玻璃房、双坡玻璃顶、里面两排发光植物、门口花盆 ——
function greenhouse(r) {
  const mats = {
    main: clay('#e8eee2', { roughness: 0.6 }),
    stone: clay('#b9ab94', { roughness: 0.9, ...surface('stone', 0.8) }),
    glass: clay('#c9f3ea', { roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }),
    door: clay('#5f9a6a', { roughness: 0.8, ...surface('planks', 0.8) }),
    wood: clay('#8a5a36', { roughness: 0.85, ...surface('grain', 0.6) }),
    leaf: clay('#5fa64a', { roughness: 0.9, flatShading: true }),
    pot: clay('#c26a45', { roughness: 0.85 }),
    iron: iron(),
  };
  const g = new THREE.Group(), add = (m) => (g.add(m), m);
  const W = 1.0, D = 0.85, B = 0.4, TOP = 1.7, RIDGE = 2.42, MID = (TOP + B) / 2, HH = TOP - B;
  add(rbox(2 * W, B, 2 * D, mats.stone, 0, B / 2, 0, 0.05));
  add(rbox(0.7, 0.08, 0.3, mats.stone, 0, 0.04, D + 0.2, 0.03));
  // 框架：四角立柱、顶梁、腰梁
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(rbox(0.08, HH, 0.08, mats.main, sx * (W - 0.03), MID, sz * (D - 0.03), 0.015));
  for (const sz of [-1, 1]) {
    add(rbox(2 * W, 0.06, 0.07, mats.main, 0, TOP, sz * (D - 0.03), 0.015));
    add(rbox(2 * W, 0.05, 0.06, mats.main, 0, 1.08, sz * (D - 0.02), 0.012));
  }
  for (const sx of [-1, 1]) add(rbox(0.07, 0.06, 2 * D, mats.main, sx * (W - 0.03), TOP, 0, 0.015));
  // 玻璃墙 + 竖棂
  for (const sz of [-1, 1]) add(rbox(2 * W - 0.1, HH, 0.025, mats.glass, 0, MID, sz * (D - 0.03), 0.008));
  for (const sx of [-1, 1]) add(rbox(0.025, HH, 2 * D - 0.1, mats.glass, sx * (W - 0.03), MID, 0, 0.008));
  for (const sz of [-1, 1]) for (const x of [-0.62, -0.31, 0.31, 0.62]) add(rbox(0.035, HH, 0.04, mats.main, x, MID, sz * (D - 0.02), 0.01));
  for (const sx of [-1, 1]) for (const z of [-0.3, 0.3]) add(rbox(0.04, HH, 0.035, mats.main, sx * (W - 0.02), MID, z, 0.01));
  // 双坡玻璃顶 + 椽子 + 屋脊 + 两端山墙玻璃
  const run = D + 0.06, rise = RIDGE - TOP, ang = Math.atan2(rise, run), len = Math.hypot(run, rise) + 0.04;
  for (const s of [-1, 1]) {
    add(rbox(2 * W + 0.1, 0.025, len, mats.glass, 0, TOP + rise / 2, (s * run) / 2, 0.008)).rotation.x = s * ang;
    for (const x of [-W, -0.5, 0, 0.5, W]) add(rbox(0.045, 0.05, len, mats.main, x, TOP + rise / 2 + 0.02, (s * run) / 2, 0.012)).rotation.x = s * ang;
  }
  add(rbox(2 * W + 0.14, 0.07, 0.08, mats.main, 0, RIDGE + 0.02, 0, 0.015));
  const tri = new THREE.Shape([new THREE.Vector2(-run, 0), new THREE.Vector2(run, 0), new THREE.Vector2(0, rise)]);
  for (const sx of [-1, 1]) add(mesh(new THREE.ShapeGeometry(tri).rotateY(Math.PI / 2), mats.glass, sx * (W - 0.03), TOP, 0));
  const fin = add(keep(mesh(FLASK, glow('#7dff6a'), 0, RIDGE + 0.05, 0)));
  fin.scale.setScalar(0.7);
  // 门 + 门楣 + 把手
  const door = add(rbox(0.52, 1.3, 0.05, mats.door, 0, 0.67, D + 0.015, 0.02));
  scaleUV(door.geometry, 1, 0.8, true);
  add(rbox(0.6, 0.07, 0.08, mats.main, 0, 1.35, D + 0.02, 0.015));
  add(mesh(new THREE.SphereGeometry(0.03, 8, 6), mats.iron, 0.18, 0.7, D + 0.05));
  // 里面两排苗床，每格一盆发光植物
  const GLOW = ['#7dffcf', '#c98bff', '#ffe066', '#7fe0ff'];
  for (const sz of [-1, 1]) {
    const z0 = sz * 0.42;
    add(rbox(1.6, 0.1, 0.42, mats.wood, 0, 0.78, z0, 0.02));
    for (const x of [-0.7, 0.7]) add(rbox(0.06, 0.34, 0.06, mats.wood, x, 0.56, z0, 0.012));
    for (let i = 0; i < 5; i++) {
      const x = -0.64 + i * 0.32 + rr(r, -0.04, 0.04), z = z0 + rr(r, -0.06, 0.06), h = rr(r, 0.12, 0.28);
      add(mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.1, 8), mats.pot, x, 0.88, z));
      add(mesh(ICO, mats.leaf, x, 0.95 + h * 0.4, z)).scale.set(0.09, h * 0.5, 0.09);
      add(mesh(new THREE.SphereGeometry(0.045, 8, 6), glow(GLOW[(i + (sz > 0 ? 0 : 2)) % 4]), x, 0.97 + h, z));
    }
  }
  // 门口花盆（一个开裂时被震飞）
  const potGroup = (x, z, s) => {
    const p = new THREE.Group();
    p.add(mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.22, 10), mats.pot, 0, 0.11, 0));
    const lf = mesh(ICO, mats.leaf, 0, 0.3, 0);
    lf.scale.set(0.16, 0.2, 0.16);
    p.add(lf);
    p.position.set(x, 0, z);
    p.scale.setScalar(s);
    return p;
  };
  const pot1 = add(keep(potGroup(0.68, D + 0.24, 1)));
  add(potGroup(-0.7, D + 0.2, 0.85));
  add(potGroup(W + 0.2, 0.3, 0.9));
  const cracks = add(crackMesh([
    { pts: [[-0.75, 0.38], [-0.66, 0.26], [-0.72, 0.15], [-0.62, 0.04]], at: flatAt(D + 0.008) },
    { pts: [[0.47, 1.6], [0.55, 1.4], [0.49, 1.22], [0.58, 1.05]], at: flatAt(D - 0.005) },
  ]));
  return { g, mats, debris: [mats.main, mats.stone, mats.wood], loose: [fin, pot1], cracks };
}

// —— 水井：三层错缝石块井圈 + 压顶石、深色井筒里一汪水、木架辘轳、吊桶和摇柄、小双坡顶 ——
function well(r) {
  const mats = {
    main: clay('#b5a78f', { roughness: 0.9, ...surface('stone', 0.9) }),
    trim: clay('#cbbda4', { roughness: 0.85, ...surface('stone', 0.7) }),
    wood: clay('#7a4e2d', { roughness: 0.85, ...surface('grain', 0.6) }),
    roof: clay('#8f86ad', { roughness: 0.75, ...surface('shingles') }),
    dark: clay('#25222c', { roughness: 1, side: THREE.DoubleSide }),
    rope: clay('#c9a66b', { roughness: 1 }),
    iron: iron(),
  };
  const g = new THREE.Group(), add = (m) => (g.add(m), m);
  const R0 = 0.63;
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < 10; i++) {
      const a = ((i + c * 0.5) / 10) * Math.PI * 2, h = 0.2 * rr(r, 0.92, 1.04);
      add(rbox(0.41 * rr(r, 0.93, 1), h, 0.22, mats.main, Math.sin(a) * R0, 0.1 + c * 0.205, Math.cos(a) * R0, 0.05)).rotation.y = a + rr(r, -0.03, 0.03);
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    add(rbox(0.36, 0.08, 0.28, mats.trim, Math.sin(a) * 0.65, 0.655, Math.cos(a) * 0.65, 0.03)).rotation.y = a;
  }
  // 井筒半径要比井圈石块和压顶石的内侧面都小（0.52 / 0.51），不然石块的背面会从筒壁里透出来
  add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.64, 16, 1, true), mats.dark, 0, 0.34, 0));
  g.add(mesh(new THREE.CircleGeometry(0.49, 20).rotateX(-Math.PI / 2), waterMat(), 0, 0.42, 0));
  // 木架、辘轳、铁箍、摇柄
  for (const sx of [-1, 1]) add(rbox(0.11, 1.5, 0.11, mats.wood, sx * 0.62, 1.4, 0, 0.02));
  add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.18, 10).rotateZ(Math.PI / 2), mats.wood, 0, 1.55, 0));
  for (const x of [-0.25, 0.25]) add(mesh(new THREE.TorusGeometry(0.065, 0.012, 4, 12).rotateY(Math.PI / 2), mats.iron, x, 1.55, 0));
  const crank = new THREE.Group();
  crank.add(rbox(0.04, 0.26, 0.04, mats.iron, 0.72, 1.45, 0, 0.01));
  crank.add(rbox(0.04, 0.04, 0.18, mats.iron, 0.74, 1.33, 0.08, 0.01));
  add(keep(crank));
  // 吊桶（开裂时掉下来）
  const bucket = new THREE.Group();
  bucket.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 5), mats.rope, 0, 1.22, 0));
  bucket.add(mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.18, 10), mats.wood, 0, 0.86, 0));
  for (const y of [0.8, 0.92]) bucket.add(mesh(new THREE.TorusGeometry(0.112, 0.012, 4, 14).rotateX(Math.PI / 2), mats.iron, 0, y, 0));
  bucket.add(mesh(new THREE.TorusGeometry(0.11, 0.008, 4, 12, Math.PI), mats.iron, 0, 0.94, 0));
  add(keep(bucket));
  // 井边地上再放一只桶
  add(mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.18, 10), mats.wood, 0.86, 0.09, 0.34));
  add(mesh(new THREE.TorusGeometry(0.112, 0.012, 4, 14).rotateX(Math.PI / 2), mats.iron, 0.86, 0.12, 0.34));
  // 小双坡顶
  for (const s of [-1, 1]) {
    const p = add(rbox(1.55, 0.05, 0.66, mats.roof, 0, 2.2, s * 0.28, 0.015));
    scaleUV(p.geometry, 1.55 / SHINGLE_TILE[0], 0.66 / SHINGLE_TILE[1]);
    p.rotation.x = s * 0.5;
  }
  add(rbox(1.62, 0.07, 0.08, mats.wood, 0, 2.37, 0, 0.015));
  const cracks = add(crackMesh([
    { pts: [[0.02, 0.6], [-0.04, 0.45], [0.03, 0.3], [-0.03, 0.12]], at: ringAt(0.63, () => 0.765) },
    { pts: [[-0.03, 0.45], [-0.1, 0.38]], at: ringAt(0.63, () => 0.765) },
  ]));
  return { g, mats, debris: [mats.main, mats.wood, mats.roof], loose: [bucket, crank], cracks };
}

// —— 观星台：八边形石台 + 踏步、一圈铜栏杆、慢慢转的黄铜望远镜、旋转的星盘、放星图的小书桌 ——
function observatory(r) {
  const mats = {
    main: clay('#c2b49c', { roughness: 0.9, ...surface('stone', 0.9) }),
    trim: clay('#a89a84', { roughness: 0.85, ...surface('stone', 0.7) }),
    brass: clay('#c9a24a', { roughness: 0.35, metalness: 0.7 }),
    dark: clay('#3a3142'),
    wood: clay('#7a4e2d', { roughness: 0.85, ...surface('grain', 0.6) }),
    paper: clay('#f2e6c4', { roughness: 0.9 }),
    iron: iron(),
  };
  const g = new THREE.Group(), add = (m) => (g.add(m), m);
  const H = 0.55, C8 = Math.cos(Math.PI / 8);
  add(mesh(wrapCylinderUV(new THREE.CylinderGeometry(1.0, 1.08, H, 8, 1, false, Math.PI / 8), ...STONE_TILE), mats.main, 0, H / 2, 0));
  add(mesh(wrapCylinderUV(new THREE.CylinderGeometry(1.05, 1.05, 0.08, 8, 1, false, Math.PI / 8), ...STONE_TILE), mats.trim, 0, H + 0.04, 0));
  add(rbox(0.78, 0.2, 0.26, mats.trim, 0, 0.1, 1.12, 0.03));
  add(rbox(0.78, 0.4, 0.22, mats.trim, 0, 0.2, 0.98, 0.03));
  // 铜栏杆：前面留口；两侧立柱顶上一颗紫色灯
  for (let i = 1; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    add(rbox(0.07, 0.42, 0.07, mats.brass, Math.sin(a) * 0.93, H + 0.29, Math.cos(a) * 0.93, 0.015));
    if (i === 2 || i === 6) add(mesh(new THREE.SphereGeometry(0.06, 8, 6), glow('#c98bff'), Math.sin(a) * 0.93, H + 0.55, Math.cos(a) * 0.93));
  }
  add(mesh(new THREE.TorusGeometry(0.93, 0.022, 4, 24, Math.PI * 1.5).rotateX(Math.PI / 2).rotateY(Math.PI * 1.25), mats.brass, 0, H + 0.48, 0));
  // 望远镜：底座 + 支架 + 斜指天空的镜筒，整体绕竖轴慢慢转
  const tele = new THREE.Group();
  tele.position.set(0.05, H, -0.15);
  tele.add(mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.62, 10), mats.iron, 0, 0.31, 0));
  tele.add(rbox(0.26, 0.2, 0.12, mats.brass, 0, 0.7, 0, 0.03));
  const tube = new THREE.Group();
  tube.position.set(0, 0.82, 0);
  tube.rotation.x = -0.85;
  tube.add(mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.3, 14), mats.brass, 0, 0.25, 0));
  tube.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 14), mats.dark, 0, 0.9, 0));
  tube.add(mesh(new THREE.CircleGeometry(0.12, 14).rotateX(-Math.PI / 2), glow('#bfe8ff'), 0, 0.945, 0));
  tube.add(mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.22, 8), mats.dark, 0, -0.48, 0));
  for (const y of [-0.15, 0.55]) tube.add(mesh(new THREE.TorusGeometry(0.135, 0.018, 4, 16).rotateX(Math.PI / 2), mats.dark, 0, y, 0));
  tele.add(tube);
  mergeStatic(tele);
  add(keep(tele));
  // 星盘：三道铜环 + 发光的核心
  add(mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.55, 8), mats.brass, -0.55, H + 0.275, 0.35));
  const astro = new THREE.Group();
  astro.position.set(-0.55, H + 0.8, 0.35);
  for (const [rx, rz, rad] of [[Math.PI / 2, 0, 0.24], [0, 0, 0.22], [Math.PI / 2, 0.9, 0.2]]) {
    const t = mesh(new THREE.TorusGeometry(rad, 0.014, 4, 28), mats.brass, 0, 0, 0);
    t.rotation.set(rx, 0, rz);
    astro.add(t);
  }
  astro.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), glow('#ffd27a'), 0, 0, 0));
  astro.rotation.z = 0.4;
  mergeStatic(astro);
  add(keep(astro));
  // 小书桌 + 星图（开裂时星图被震飞）
  add(rbox(0.06, 0.55, 0.06, mats.wood, 0.55, H + 0.275, 0.3, 0.015));
  add(rbox(0.36, 0.04, 0.28, mats.wood, 0.55, H + 0.58, 0.3, 0.012)).rotation.x = 0.45;
  const paper = add(keep(rbox(0.3, 0.012, 0.22, mats.paper, 0.55, H + 0.605, 0.31, 0.004)));
  paper.rotation.x = 0.45;
  const d = (v) => C8 * (1.08 - (0.08 * v) / H) + 0.01;
  const cracks = add(crackMesh([
    { pts: [[-0.15, 0.5], [-0.06, 0.36], [-0.12, 0.22], [-0.02, 0.06]], at: faceAt(Math.PI / 4, d) },
    { pts: [[-0.06, 0.36], [0.12, 0.3]], at: faceAt(Math.PI / 4, d) },
    { pts: [[0.1, 0.48], [0.02, 0.3], [0.09, 0.14]], at: faceAt(-Math.PI / 4, d) },
  ]));
  return { g, mats, debris: [mats.main, mats.trim, mats.brass], loose: [paper],
    spin: [{ mesh: tele, axis: 'y', speed: 0.18 }, { mesh: astro, axis: 'y', speed: 0.7 }], cracks };
}

// —— 书亭：木板小亭、三层书架摆满高矮不一的书、柜台上摊开的魔法书和蜡烛、卷轴招牌、四坡顶 ——
function bookstall(r) {
  const BOOK = ['#8b3a3a', '#2f5d8a', '#3f7a4a', '#7a4fc0', '#c9973a', '#5a3e2b'];
  const mats = {
    main: clay('#a06e44', { roughness: 0.85, ...surface('planks', 0.9) }),
    dark: clay('#4a2e1e', surface('grain', 0.6)),
    roof: clay('#3f7f86', { roughness: 0.7, ...surface('shingles') }),
    paper: clay('#f2e6c4', { roughness: 0.9 }),
    iron: iron(),
    ...Object.fromEntries(BOOK.map((c, i) => [`book${i}`, clay(c, { roughness: 0.8 })])),
  };
  const book = () => mats[`book${Math.floor(r() * BOOK.length)}`];
  const g = new THREE.Group(), add = (m) => (g.add(m), m);
  const W = 0.8, D = 0.6, RY = 1.92, CZ = D - 0.12;
  add(rbox(1.72, 0.12, 1.32, mats.dark, 0, 0.06, 0, 0.03));
  add(rbox(2 * W, 1.62, 0.08, mats.main, 0, 0.93, -D + 0.04, 0.02));
  for (const sx of [-1, 1]) add(rbox(0.08, 1.62, 2 * D - 0.1, mats.main, sx * (W - 0.04), 0.93, -0.02, 0.02));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(rbox(0.1, 1.86, 0.1, mats.dark, sx * W, 0.99, sz * D, 0.02));
  // 三层书架
  for (const y of [0.42, 0.86, 1.3]) {
    add(rbox(2 * W - 0.14, 0.04, 0.3, mats.dark, 0, y, -D + 0.22, 0.01));
    for (let x = -W + 0.12; x < W - 0.14;) {
      const w = rr(r, 0.05, 0.1), h = rr(r, 0.2, 0.33);
      if (r() < 0.12) { x += 0.06; continue; }
      const b = add(rbox(w, h, rr(r, 0.18, 0.24), book(), x + w / 2, y + 0.02 + h / 2, -D + 0.22, 0.008));
      if (r() < 0.1) b.rotation.z = rr(r, -0.3, 0.3);
      x += w + 0.008;
    }
  }
  // 柜台：摊开的魔法书（发光符文）、一摞书、蜡烛
  add(rbox(2 * W - 0.1, 0.82, 0.3, mats.main, 0, 0.53, CZ, 0.02));
  add(rbox(2 * W + 0.04, 0.05, 0.4, mats.dark, 0, 0.965, CZ, 0.015));
  add(rbox(0.44, 0.03, 0.3, mats.book1, -0.25, 0.99, CZ, 0.008));
  for (const s of [-1, 1]) add(rbox(0.2, 0.02, 0.26, mats.paper, -0.25 + s * 0.1, 1.012, CZ, 0.005)).rotation.z = s * 0.12;
  add(rbox(0.06, 0.006, 0.06, glow('#b46bff'), -0.15, 1.03, CZ, 0.002));
  let topBook = null;
  for (let k = 0; k < 3; k++) {
    const b = add(rbox(0.24, 0.06, 0.18, book(), 0.35, 1.02 + k * 0.062, CZ, 0.01));
    b.rotation.y = rr(r, -0.25, 0.25);
    if (k === 2) topBook = keep(b);
  }
  add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), mats.paper, 0.64, 1.05, CZ));
  add(mesh(new THREE.SphereGeometry(1, 8, 6), glow('#ffd27a'), 0.64, 1.14, CZ)).scale.set(0.025, 0.045, 0.025);
  // 四坡顶 + 檐口 + 宝顶
  add(mesh(hipRoof(1.02, 0.7), mats.roof, 0, RY, 0));
  for (const sz of [-1, 1]) add(rbox(2.08, 0.07, 0.07, mats.dark, 0, RY + 0.02, sz * 1.02, 0.02));
  for (const sx of [-1, 1]) add(rbox(0.07, 0.07, 2.08, mats.dark, sx * 1.02, RY + 0.02, 0, 0.02));
  add(mesh(new THREE.SphereGeometry(0.07, 8, 6), mats.dark, 0, RY + 0.72, 0));
  // 卷轴招牌（开裂时掉下来）
  const sign = new THREE.Group();
  sign.add(rbox(0.66, 0.3, 0.02, mats.paper, 0, 0, 0, 0.006));
  for (const y of [-0.17, 0.17]) sign.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.74, 8).rotateZ(Math.PI / 2), mats.dark, 0, y, 0));
  sign.add(rbox(0.14, 0.16, 0.012, glow('#b46bff'), 0, 0, 0.014, 0.004));
  for (const x of [-0.28, 0.28]) sign.add(rbox(0.012, 0.14, 0.012, mats.iron, x, 0.24, 0, 0.004));
  sign.position.set(0, RY - 0.3, D + 0.12);
  add(keep(sign));
  const cracks = add(crackMesh([
    { pts: [[0.2, 1.5], [0.12, 1.28], [0.22, 1.05], [0.1, 0.8], [0.16, 0.55]], at: (u, v) => [W + 0.008, v, -u, Math.PI / 2] },
    { pts: [[-0.55, 0.88], [-0.46, 0.66], [-0.56, 0.44], [-0.47, 0.24]], at: flatAt(CZ + 0.158) },
  ]));
  return { g, mats, debris: [mats.main, mats.roof, mats.book1], loose: [sign, topBook], cracks };
}

// —— 鸡舍：架高的小木屋、门洞和坡道、圆窗、双坡顶、干草垛和鸡蛋、三只鸡（开裂时鸡全被震飞） ——
function coop(r) {
  const mats = {
    main: clay('#c08a58', { roughness: 0.85, ...surface('planks', 0.9) }),
    roof: clay('#b5523c', { roughness: 0.7, ...surface('shingles') }),
    dark: clay('#4a2e1e', surface('grain', 0.6)),
    hay: clay('#e2c264', { roughness: 1, flatShading: true }),
    hole: clay('#2b1d16', { roughness: 1 }),
    white: clay('#fbf6ea', { roughness: 0.8 }),
    red: clay('#e0473a', { roughness: 0.7 }),
    beak: clay('#f2b33a', { roughness: 0.7 }),
  };
  const g = new THREE.Group(), add = (m) => (g.add(m), m);
  const HW = 0.55, HD = 0.42, B = 0.45, T = 1.05;
  const chicken = (x, y, z, yaw, s = 1) => {
    const c = new THREE.Group();
    const body = mesh(new THREE.SphereGeometry(1, 10, 8), mats.white, 0, 0.13, 0);
    body.scale.set(0.12, 0.11, 0.15);
    c.add(body);
    c.add(mesh(new THREE.SphereGeometry(0.065, 10, 8), mats.white, 0, 0.27, 0.11));
    c.add(mesh(new THREE.ConeGeometry(0.022, 0.05, 6).rotateX(Math.PI / 2), mats.beak, 0, 0.265, 0.19));
    const comb = mesh(new THREE.SphereGeometry(1, 8, 6), mats.red, 0, 0.335, 0.11);
    comb.scale.set(0.015, 0.03, 0.035);
    c.add(comb);
    const tail = mesh(new THREE.ConeGeometry(0.06, 0.12, 6), mats.white, 0, 0.2, -0.15);
    tail.rotation.x = -0.9;
    c.add(tail);
    for (const sx of [-0.04, 0.04]) c.add(rbox(0.015, 0.06, 0.015, mats.beak, sx, 0.03, 0, 0.004));
    c.position.set(x, y, z);
    c.rotation.y = yaw;
    c.scale.setScalar(s);
    return keep(c);
  };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(rbox(0.08, B + 0.05, 0.08, mats.dark, sx * (HW - 0.06), (B + 0.05) / 2, sz * (HD - 0.06), 0.015));
  add(rbox(2 * HW, T - B, 2 * HD, mats.main, 0, (T + B) / 2, 0, 0.03));
  add(rbox(0.24, 0.3, 0.02, mats.hole, -0.2, B + 0.17, HD + 0.005, 0.01));
  add(mesh(new THREE.CircleGeometry(0.08, 14), mats.hole, 0.25, 0.82, HD + 0.008));
  add(rbox(0.26, 0.035, 0.7, mats.main, -0.2, 0.22, 0.72, 0.01)).rotation.x = 0.6;
  add(mesh(ICO, mats.hay, -0.2, B + 0.03, HD + 0.02)).scale.set(0.12, 0.04, 0.06);
  // 双坡顶 + 屋脊 + 两端山墙
  for (const s of [-1, 1]) {
    const p = add(rbox(1.3, 0.05, 0.62, mats.roof, 0, T + 0.17, s * 0.26, 0.015));
    scaleUV(p.geometry, 1.3 / SHINGLE_TILE[0], 0.62 / SHINGLE_TILE[1]);
    p.rotation.x = s * 0.6;
  }
  add(rbox(1.34, 0.06, 0.07, mats.dark, 0, T + 0.35, 0, 0.015));
  const tri = new THREE.Shape([new THREE.Vector2(-HD, 0), new THREE.Vector2(HD, 0), new THREE.Vector2(0, 0.3)]);
  for (const sx of [-1, 1]) add(mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.04, bevelEnabled: false }).rotateY(Math.PI / 2), mats.main, sx * HW - 0.02, T, 0));
  // 干草垛 + 三颗蛋
  add(rbox(0.46, 0.3, 0.3, mats.hay, HW + 0.2, 0.15, 0.1, 0.06)).rotation.y = 0.2;
  for (let k = 0; k < 3; k++) add(mesh(new THREE.SphereGeometry(1, 8, 6), mats.white, HW + 0.08 + k * 0.09, 0.32, 0.18)).scale.set(0.035, 0.045, 0.035);
  const hens = [chicken(0.28, 0, 0.72, 0.5), chicken(-0.62, 0, -0.32, -1.2, 0.9), chicken(HW + 0.26, 0.3, 0.02, 2.4, 0.85)];
  for (const c of hens) add(c);
  const cracks = add(crackMesh([
    { pts: [[0.44, 1.0], [0.37, 0.86], [0.45, 0.72], [0.38, 0.56]], at: flatAt(HD + 0.008) },
    { pts: [[0.2, 1.0], [0.1, 0.82], [0.18, 0.66]], at: (u, v) => [HW + 0.008, v, -u, Math.PI / 2] },
  ]));
  return { g, mats, debris: [mats.main, mats.roof, mats.hay], loose: hens, cracks };
}

// —— 风车磨坊：石砌底座、收分的白墙塔身 + 两道木圈梁、尖顶 + 小旗、门和窗、会转的四片帆叶、门口面粉袋 ——
function windmill(r) {
  const mats = {
    main: clay('#e6dac2', { roughness: 0.9, ...surface('bricks', 0.8) }),
    stone: clay('#b2a58f', { roughness: 0.9, ...surface('stone', 0.8) }),
    roof: clay('#b5523c', { roughness: 0.75, flatShading: true }),
    dark: clay('#4a2e1e', surface('grain', 0.6)),
    door: clay('#7a4a2c', { roughness: 0.85, ...surface('planks') }),
    hole: clay('#2b2430', { roughness: 1 }),
    sail: clay('#f4ead2', { roughness: 0.85, side: THREE.DoubleSide, ...surface('cloth', 0.4) }),
    sack: clay('#e9dcc0', { roughness: 1 }),
    flag: clay('#f2c14e', { roughness: 0.8, side: THREE.DoubleSide }),
  };
  const g = new THREE.Group(), add = (m) => (g.add(m), m);
  const Rw = (y) => 1.06 - (0.26 * (y - 0.5)) / 3.4, F10 = Math.cos(Math.PI / 10);
  add(mesh(wrapCylinderUV(new THREE.CylinderGeometry(1.16, 1.24, 0.5, 12), ...STONE_TILE), mats.stone, 0, 0.25, 0));
  add(mesh(wrapCylinderUV(new THREE.CylinderGeometry(Rw(3.9), Rw(0.5), 3.4, 10, 1, false, Math.PI / 10), ...BRICK_TILE), mats.main, 0, 2.2, 0));
  for (const y of [1.7, 3.0]) add(mesh(new THREE.CylinderGeometry(Rw(y) + 0.04, Rw(y) + 0.04, 0.1, 10, 1, false, Math.PI / 10), mats.dark, 0, y, 0));
  add(mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.14, 12), mats.dark, 0, 3.97, 0));
  add(mesh(new THREE.ConeGeometry(0.98, 1.05, 12), mats.roof, 0, 4.565, 0));
  add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 6), mats.dark, 0, 5.35, 0));
  const fin = add(keep(mesh(new THREE.SphereGeometry(0.07, 8, 6), mats.dark, 0, 5.68, 0)));
  const flagGeo = flagPlane();
  const flagMesh = add(keep(mesh(flagGeo, mats.flag, 0, 5.48, 0)));
  // 门 + 门框 + 踏步
  const dz = Rw(0.95) * F10;
  const door = add(rbox(0.5, 0.86, 0.06, mats.door, 0, 0.93, dz + 0.02, 0.02));
  scaleUV(door.geometry, 1, 0.7, true);
  add(rbox(0.62, 0.08, 0.1, mats.dark, 0, 1.4, dz + 0.03, 0.02));
  for (const sx of [-1, 1]) add(rbox(0.07, 0.9, 0.08, mats.dark, sx * 0.29, 0.95, dz + 0.02, 0.015));
  add(rbox(0.66, 0.2, 0.3, mats.stone, 0, 0.1, 1.32, 0.03));
  // 窗
  const win = (a, y) => {
    const s = new THREE.Group();
    s.add(rbox(0.22, 0.3, 0.06, mats.hole, 0, 0, 0, 0.02));
    for (const k of [-1, 1]) {
      s.add(rbox(0.32, 0.05, 0.08, mats.dark, 0, k * 0.17, 0.01, 0.012));
      s.add(rbox(0.05, 0.36, 0.08, mats.dark, k * 0.13, 0, 0.01, 0.012));
    }
    const d = Rw(y) * F10;
    s.position.set(Math.sin(a) * d, y, Math.cos(a) * d);
    s.rotation.y = a;
    g.add(s);
  };
  win(Math.PI / 5, 2.3);
  win(-Math.PI / 5, 2.3);
  win(Math.PI, 3.25);
  // 帆叶：轴 + 轮毂 + 四片带格栅的帆；整体绕 z 轴转，一片在开裂时被甩飞
  const hubZ = Rw(3.5) * F10 + 0.32;
  add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 8).rotateX(Math.PI / 2), mats.dark, 0, 3.5, hubZ - 0.18));
  const hub = new THREE.Group();
  hub.position.set(0, 3.5, hubZ);
  hub.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.16, 10).rotateX(Math.PI / 2), mats.dark, 0, 0, 0));
  let looseBlade = null;
  for (let k = 0; k < 4; k++) {
    const b = new THREE.Group();
    b.add(rbox(0.07, 1.95, 0.06, mats.dark, 0, 1.05, 0, 0.015));
    b.add(rbox(0.44, 1.5, 0.02, mats.sail, 0.25, 1.2, -0.025, 0.006));
    for (const y of [0.55, 1.05, 1.55, 1.95]) b.add(rbox(0.5, 0.035, 0.04, mats.dark, 0.25, y, 0, 0.01));
    b.add(rbox(0.035, 1.5, 0.04, mats.dark, 0.48, 1.2, 0, 0.01));
    b.rotation.z = (k * Math.PI) / 2 + 0.2;
    if (k === 1) looseBlade = keep(b);
    hub.add(b);
  }
  mergeStatic(hub); // 甩飞的那片标了 keep，不并进去
  add(keep(hub));
  // 门口面粉袋
  for (const [x, y, z, s] of [[0.82, 0, 1.0, 1], [1.06, 0, 0.7, 0.85], [0.93, 0.36, 0.86, 0.75]]) {
    add(mesh(new THREE.SphereGeometry(1, 10, 8), mats.sack, x, y + 0.2 * s, z)).scale.set(0.2 * s, 0.24 * s, 0.18 * s);
    add(mesh(new THREE.CylinderGeometry(0.04 * s, 0.06 * s, 0.08 * s, 8), mats.dark, x, y + 0.45 * s, z));
  }
  const cracks = add(crackMesh([
    { pts: [[0.05, 2.6], [-0.06, 2.3], [0.04, 2.0], [-0.04, 1.7], [0.06, 1.35], [-0.02, 1.0]], at: ringAt(0.63, (v) => Rw(v) * 0.955 + 0.012) },
    { pts: [[0.04, 2.0], [0.2, 1.88]], at: ringAt(0.63, (v) => Rw(v) * 0.955 + 0.012) },
  ], 0.045));
  return { g, mats, debris: [mats.main, mats.roof, mats.dark], loose: [fin, looseBlade],
    spin: [{ mesh: hub, axis: 'z', speed: -0.8 }], flag: { mesh: flagMesh, base: Float32Array.from(flagGeo.attributes.position.array) }, cracks };
}

export const MODELS = { shed, tower, stall, greenhouse, well, observatory, bookstall, coop, windmill };
