// 地面细节：砖缝青苔、裂纹砖、碎石、落叶、缺砖坑和墙根的草丛与青苔垫、小花丛。
// 全部 InstancedMesh，一类一次 draw call；纯装饰，不进物理，也不挡射线以外的任何玩法。
// 分布：低频噪声定出“潮湿”的片区，墙根和岛边更密；喷泉广场、道具、炼金锅、出生点和建筑门前留空。
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETTE, ISLAND } from '../config.js';
import { APOTHEM, octagonExtent, octagonEdge } from '../physics.js';
import { mulberry32, range, pick, clay, jitterGeometry, bakeAO } from '../util.js';
import { BARRELS, CRATES, MUSHROOMS } from './props.js';
import { WIND, windy, grassClump, flowerStem, flowerHead, groundFelt, meadowColor, meadowGrowth } from './foliage.js';
import { createDaisies } from './daisies.js';

const dummy = new THREE.Object3D();
const col = new THREE.Color();
const m4 = new THREE.Matrix4();
const UP = new THREE.Vector3(0, 1, 0);
const sstep = THREE.MathUtils.smoothstep;
const FLOWER = ['#fff5cc', '#ffe299'];
const LEAF = ['#8dbf4e', '#a9c44c', '#d6b04a', '#d38a3e', '#b9643a'];
const PEBBLE = [PALETTE.stoneDark, PALETTE.stoneB, PALETTE.cliffTop, '#c9bba2', '#8f8578'];
const SLAB_Y = -0.08; // 砖缝和缺砖坑里露出的石台顶面

// top：createIslandTop 的返回值 { tileAt, tileTop, tiles, holes }
export function createGroundDetail(scene, top, { grass = false } = {}) {
  const r = mulberry32(8080);
  const rnd = (a, b) => range(a, b, r);
  const sites = []; // 建筑已移出游戏（见 archive/）：墙根草丛、建筑旁的落叶都没有了
  const others = [
    ...BARRELS.map(([x, z]) => [x, z, 0.55]),
    ...CRATES.map(([x, z]) => [x, z, 0.55]),
    ...MUSHROOMS.map(([x, z]) => [x, z, 0.85]),
    [ISLAND.spawn.x, ISLAND.spawn.z, 1.2],
  ];
  const onIsland = (x, z) => octagonExtent(x, z) <= APOTHEM - 0.75 && Math.hypot(x, z) >= ISLAND.rimOuter + 1.3;
  // 小物件（长椅、花盆…）脚下也不长草、不撒碎石：按各自占地半径的包围圆让开
  const decor = [];
  const clearOfProps = (x, z) => others.every(([bx, bz, br]) => Math.hypot(x - bx, z - bz) >= br) && decor.every(([bx, bz, br]) => Math.hypot(x - bx, z - bz) >= br);
  const wallDist = (x, z) => Math.min(...sites.map((s) => Math.hypot(x - s.x, z - s.z) - s.rad));
  const free = (x, z) => onIsland(x, z) && clearOfProps(x, z) && wallDist(x, z) >= 0.3;
  const groundY = (x, z) => top.surfaceY(x, z);
  const noise = (x, z) => 0.5 + 0.3 * Math.sin(x * 0.41 + 1.3) * Math.sin(z * 0.33 + 0.7) + 0.2 * Math.sin(x * 0.19 - z * 0.27 + 2.1);
  const wet = (x, z) => Math.max(sstep(noise(x, z), 0.62, 0.9), 0.8 * (1 - sstep(wallDist(x, z), 0.2, 1.8)),
    0.6 * (1 - sstep(APOTHEM - octagonExtent(x, z), 0.8, 3)));
  const G = Math.ceil(APOTHEM);
  const meshes = [];
  const inst = (geo, mat, n, { cast = false, receive = true } = {}) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
    m.count = n;
    m.castShadow = cast;
    m.receiveShadow = receive;
    meshes.push(m);
    return m;
  };
  const put = (m, i, c) => { dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (c) m.setColorAt(i, c); };

  // —— 砖缝青苔：两块相邻的砖都在才铺，扁胶囊条正好卡在缝里，顶面和砖面齐平 ——
  const seams = [];
  for (let gx = -G; gx <= G; gx++) for (let gz = -G; gz <= G; gz++) {
    const a = top.tileAt(gx, gz);
    if (!a) continue;
    for (const [dx, dz] of [[1, 0], [0, 1]]) {
      const b = top.tileAt(gx + dx, gz + dz);
      if (!b) continue;
      const x = gx + dx * 0.5, z = gz + dz * 0.5;
      if (!free(x, z) || r() > 0.01 + 0.26 * wet(x, z)) continue;
      seams.push({ x, z, alongZ: dx === 1, y: Math.min(a.y, b.y) });
    }
  }
  // 砖缝青苔：暗一点、灰一点，比缝窄，顶面低于砖面，只从缝里露出一线（浮在缝上远看会成一张亮绿网格）
  // 每道缝铺一串大小不一的碎青苔团，偶尔断开；一整根胶囊条近看像根棍子
  const mossShade = (horizontal, height) => .62 + .38 * sstep(height, 0, .85);
  const clumpGeo = jitterGeometry(new THREE.IcosahedronGeometry(1, 1), 0.18, { r });
  const clumps = [];
  for (const s of seams) {
    const len = rnd(0.35, 0.9), c0 = rnd(-1, 1) * (0.93 - len) / 2, n = Math.max(2, Math.round(len * rnd(5, 8)));
    for (let k = 0; k < n; k++) {
      if (r() < 0.15) continue;
      const u = c0 + (k / Math.max(1, n - 1) - 0.5) * len + rnd(-0.03, 0.03), w = rnd(-0.008, 0.008);
      clumps.push([s.x + (s.alongZ ? w : u), s.y, s.z + (s.alongZ ? u : w), rnd(0.026, 0.04)]);
    }
  }
  // 日晷石盘的石缝（sundial.js 的 seams：[x, z, 沿缝方向 dx, dz, 长度, 破损度]）：缝里塞一串碎青苔团，越破越多
  for (const [x, z, dx, dz, len, w] of top.seams ?? []) {
    if (!clearOfProps(x, z) || r() > 0.35 + 0.6 * w) continue;
    const L = len * rnd(0.5, 1), n = Math.max(2, Math.round(L * rnd(5, 8)));
    for (let k = 0; k < n; k++) {
      if (r() < 0.2) continue;
      const u = (k / Math.max(1, n - 1) - 0.5) * L + rnd(-0.03, 0.03), v = rnd(-0.01, 0.01);
      clumps.push([x + dx * u - dz * v, 0.018, z + dz * u + dx * v, rnd(0.024, 0.038)]);
    }
  }
  const moss = inst(bakeAO(clumpGeo, mossShade), groundFelt(), clumps.length);
  moss.name = 'Seam moss';
  clumps.forEach(([x, y, z, sz], i) => {
    dummy.position.set(x, y - 0.042 + rnd(-0.005, 0.005), z);
    dummy.rotation.set(0, r() * 6.28, 0);
    dummy.scale.set(sz * rnd(1, 1.4), sz * rnd(0.55, 0.8), sz);
    put(moss, i, col.set('#6f9850').multiplyScalar(rnd(0.78, 1)));
  });

  // —— 裂纹砖：一道折线主裂 + 一条分叉，贴在砖块自己的变换上（跟着砖的高低和微倾） ——
  const segs = [];
  const MAIN = [[-0.34, 0.05], [-0.19, -0.03], [-0.05, 0.06], [0.1, -0.02], [0.3, 0.05]];
  const BRANCH = [[-0.05, 0.06], [0.02, 0.2], [-0.03, 0.3]];
  for (const line of [MAIN, BRANCH]) for (let i = 0; i + 1 < line.length; i++) {
    const [x0, z0] = line[i], [x1, z1] = line[i + 1], L = Math.hypot(x1 - x0, z1 - z0);
    const w = (line === MAIN ? 0.013 : 0.009) * (1 - (0.35 * i) / line.length);
    segs.push(new THREE.BoxGeometry(L + w, 0.008, w).applyMatrix4(m4.makeRotationY(Math.atan2(-(z1 - z0), x1 - x0)).setPosition((x0 + x1) / 2, 0, (z0 + z1) / 2)));
  }
  const cracked = top.tiles.filter((t) => free(t.gx, t.gz) && r() < 0.035);
  const cracks = inst(mergeGeometries(segs), clay('#5e4e40', { roughness: 1 }), cracked.length);
  const local = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  cracked.forEach((t, i) => {
    const s = rnd(0.8, 1.05);
    // 只比砖面高出 0.0035，贴平不浮
    local.compose(p.set(0, 0.1495, 0), q.setFromAxisAngle(UP, r() * Math.PI * 2), sc.set(s, 1, s * rnd(0.8, 1.1)));
    cracks.setMatrixAt(i, m4.multiplyMatrices(t.matrix, local));
  });

  // —— 碎石：一小堆 1–4 颗，墙根、岛边和潮湿片区更多；落在砖缝里的就沉到石台上 ——
  const pebbles = [];
  for (let tries = 0; pebbles.length < 230 && tries < 4000; tries++) {
    const cx = rnd(-APOTHEM, APOTHEM), cz = rnd(-APOTHEM, APOTHEM);
    if (!free(cx, cz) || r() > 0.25 + 0.75 * wet(cx, cz)) continue;
    const n = 1 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) {
      const x = cx + rnd(-0.3, 0.3), z = cz + rnd(-0.3, 0.3);
      if (free(x, z)) pebbles.push([x, z, 0.028 + 0.06 * r() ** 2]);
    }
  }
  const pebMesh = inst(jitterGeometry(new THREE.DodecahedronGeometry(1, 0), 0.16, { r }), clay('#ffffff', { roughness: 0.9, flatShading: true }), pebbles.length);
  pebbles.forEach(([x, z, s], i) => {
    dummy.position.set(x, groundY(x, z) + s * 0.28, z);
    dummy.rotation.set(rnd(-0.3, 0.3), r() * 6.28, rnd(-0.3, 0.3));
    dummy.scale.set(s * rnd(0.85, 1.25), s * rnd(0.5, 0.7), s * rnd(0.8, 1.1));
    put(pebMesh, i, col.set(pick(PEBBLE, r)).offsetHSL(0, 0, rnd(-0.05, 0.05)));
  });

  // —— 落叶：微微卷起的叶片，大多落在建筑附近 ——
  const leafGeo = new THREE.SphereGeometry(1, 6, 3).scale(1, 0.1, 0.5);
  {
    const lp = leafGeo.attributes.position;
    for (let i = 0; i < lp.count; i++) { const x = lp.getX(i); lp.setY(i, lp.getY(i) + 0.18 * x * x); }
    leafGeo.computeVertexNormals();
  }
  const leaves = [];
  for (let tries = 0; leaves.length < 90 && tries < 3000; tries++) {
    const x = rnd(-APOTHEM, APOTHEM), z = rnd(-APOTHEM, APOTHEM);
    if (!free(x, z) || r() > 0.05 + 0.65 * (1 - sstep(wallDist(x, z), 0.3, 2.4)) + 0.2 * wet(x, z)) continue;
    leaves.push([x, z]);
  }
  const leafMesh = inst(leafGeo, clay('#ffffff', { roughness: 0.85, side: THREE.DoubleSide }), leaves.length);
  leaves.forEach(([x, z], i) => {
    const s = rnd(0.055, 0.085);
    dummy.position.set(x, groundY(x, z) + 0.006, z);
    dummy.rotation.set(rnd(-0.2, 0.2), r() * 6.28, rnd(-0.2, 0.2));
    dummy.scale.setScalar(s);
    put(leafMesh, i, col.set(pick(LEAF, r)).offsetHSL(0, rnd(-0.05, 0.05), rnd(-0.04, 0.04)));
  });

  // —— 草丛 / 青苔垫 / 小花：缺砖坑、建筑背面和侧面的墙根、潮湿片区的砖缝交叉口 ——
  const tufts = [], pads = [], flowers = [];
  const bloom = (x, y, z, n, spread) => {
    const c = pick(FLOWER, r);
    for (let k = 0; k < n; k++) flowers.push([x + rnd(-spread, spread), y, z + rnd(-spread, spread), c, rnd(0.9, 1.35)]);
  };
  const tuftSrc = {}; // 每个来源各撒了多少簇草（进 counts，方便量开销）
  let tuftMark = 0;
  const tally = (k) => { tuftSrc[k] = tufts.length - tuftMark; tuftMark = tufts.length; };
  // 石缝里冒出的小草（破损越厉害越多），偶尔一两朵小花
  for (const [x, z, dx, dz, len, w] of top.seams ?? []) {
    // 石缝草只点缀破损最重的缝（原来 0.15 + 0.55w、每缝 1–3 簇，整场 356 簇，太密也太费三角面）
    if (!onIsland(x, z) || !clearOfProps(x, z) || r() > 0.03 + 0.24 * w) continue;
    const n = grass ? 1 + Math.floor(r() * 2) : 0;
    for (let k = 0; k < n; k++) { const u = rnd(-0.5, 0.5) * len; tufts.push([x + dx * u, SLAB_Y, z + dz * u, rnd(0.45, 0.8)]); }
    if (r() < 0.12) bloom(x, SLAB_Y, z, 1 + Math.floor(r() * 2), 0.08);
  }
  tally('seam');
  for (const [gx, gz] of top.holes) {
    if (!onIsland(gx, gz) || !clearOfProps(gx, gz) || wallDist(gx, gz) < 0.2) continue;
    pads.push([gx, SLAB_Y, gz, rnd(0.34, 0.42)]);
    const n = grass ? 1 + Math.floor(r() * 2) : 0;
    for (let k = 0; k < n; k++) tufts.push([gx + rnd(-0.3, 0.3), SLAB_Y, gz + rnd(-0.3, 0.3), rnd(0.7, 1.15)]);
    if (r() < 0.4) bloom(gx, SLAB_Y, gz, 2 + Math.floor(r() * 3), 0.28);
  }
  tally('hole');
  for (let gx = -G; gx < G; gx++) for (let gz = -G; gz < G; gz++) {
    const x = gx + 0.5, z = gz + 0.5;
    if (!free(x, z) || wet(x, z) < 0.55 || r() > 0.1) continue;
    if (![[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => top.tileAt(gx + a, gz + b))) continue;
    if (grass) tufts.push([x, -0.05, z, rnd(0.55, 0.9)]);
    if (r() < 0.3) bloom(x, null, z, 1 + Math.floor(r() * 2), 0.15);
  }
  tally('wet');

  const perimeterBlooms = [];
  const petalColors = ['#fffefd', '#ffefbf', '#fffefd', '#ffdbe6'];
  for (let side = 0; side < 8; side++) {
    const edge = octagonEdge(side, 0, (APOTHEM - 1.035) / Math.cos(Math.PI / 8));
    const length = Math.hypot(edge.bx - edge.ax, edge.bz - edge.az);
    const pointAt = (distance, offset) => [
      edge.ax + (edge.bx - edge.ax) * distance / length + edge.nx * offset,
      edge.az + (edge.bz - edge.az) * distance / length + edge.nz * offset,
    ];
    for (let distance = rnd(.22, 1.15); distance < length - .2; distance += rnd(1.45, 2.9)) {
      const tint = pick(petalColors, r), count = 1 + Math.floor(3 * r());
      for (let index = 0; index < count; index++) {
        const along = distance + index * .26 + rnd(-.03, .03);
        if (along > length - .12) break;
        const [worldX, worldZ] = pointAt(along, rnd(-.12, .12));
        if (!top.onTurf(worldX, worldZ) || !clearOfProps(worldX, worldZ)) continue;
        const scale = index ? rnd(.64, .88) : rnd(.9, 1.06);
        perimeterBlooms.push([worldX, groundY(worldX, worldZ), worldZ, tint, scale]);
      }
    }
    for (let distance = rnd(.08, .32); distance < length; distance += rnd(.14, .42)) {
      const [worldX, worldZ] = pointAt(distance, rnd(-.19, .19));
      if (!top.onTurf(worldX, worldZ) || !clearOfProps(worldX, worldZ)) continue;
      const growth = meadowGrowth(worldX, worldZ);
      const size = (.38 + .28 * growth) * rnd(.7, 1.18);
      tufts.push([worldX, groundY(worldX, worldZ), worldZ, size]);
    }
  }
  tally('turf');

  const daisies = createDaisies(free, perimeterBlooms);
  meshes.push(daisies.group);
  tally('meadow');

  // 垫子边上补几簇矮草，打散圆片轮廓
  if (grass) for (const [x, y, z, s] of pads) {
    const n = r() < 0.6 ? 1 : 0; // 原来 2–4 簇
    for (let k = 0; k < n; k++) {
      const a = r() * 6.28, d = s * rnd(0.75, 1);
      tufts.push([x + Math.sin(a) * d, y, z + Math.cos(a) * d, rnd(0.4, 0.65)]);
    }
  }
  tally('pad');
  const padGeo = jitterGeometry(new THREE.IcosahedronGeometry(1, 1), 0.14, { r, yScale: 0.2 });
  const padMesh = inst(bakeAO(padGeo, mossShade), groundFelt(), pads.length);
  padMesh.name = 'Missing brick moss';
  pads.forEach(([x, y, z, s], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, r() * 6.28, 0);
    dummy.scale.set(s, 0.022, s * rnd(0.75, 1));
    put(padMesh, i, meadowColor(col, x, z).multiplyScalar(rnd(0.72, 0.9)));
  });
  if (tufts.length) {
    const tuftMesh = inst(grassClump(), windy(clay('#ffffff', { roughness: 0.9, side: THREE.DoubleSide, vertexColors: true })), tufts.length);
    tuftMesh.name = 'Perimeter grass';
    tufts.forEach(([x, y, z, s], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(rnd(-0.15, 0.15), r() * 6.28, rnd(-0.15, 0.15));
      dummy.scale.set(s * .74, s, s * .74);
      put(tuftMesh, i, meadowColor(col, x, z).offsetHSL(rnd(-.06, -.015), .04, rnd(.01, .08)));
    });
  }
  const stems = inst(flowerStem(), windy(clay(PALETTE.leaf, { roughness: 0.9, flatShading: true, side: THREE.DoubleSide, vertexColors: true })), flowers.length);
  const heads = inst(flowerHead(), windy(clay('#ffffff', { roughness: 0.75, vertexColors: true })), flowers.length);
  flowers.forEach(([x, y, z, c, s], i) => {
    dummy.position.set(x, y ?? groundY(x, z), z);
    dummy.rotation.set(rnd(-0.2, 0.2), r() * 6.28, rnd(-0.2, 0.2));
    dummy.scale.setScalar(s);
    put(stems, i);
    put(heads, i, col.set(c).offsetHSL(0, 0, rnd(-0.04, 0.04)));
  });

  scene.add(...meshes);
  const counts = { ...(top.counts ?? {}), seams: seams.length, seamClumps: clumps.length, cracks: cracked.length, pebbles: pebbles.length, leaves: leaves.length,
    tufts: tufts.length, tuftSrc, seamCount: top.seams?.length ?? 0, pads: pads.length, flowers: flowers.length + daisies.count,
    daisies: daisies.count, perimeterDaisies: perimeterBlooms.length, holes: top.holes.length, meshes: meshes.length };
  return { update: (t) => { WIND.value = t; }, counts, holes: top.holes };
}
