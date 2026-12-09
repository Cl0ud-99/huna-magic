// 浮空岛顶面：八边形石台、边缘压条石、倒角石砖、喷泉广场环、苔藓与草簇
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PALETTE, ISLAND } from '../config.js';
import { APOTHEM, octagonExtent, octagonEdge } from '../physics.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32, range, clay, pick, bakeAO, jitterGeometry } from '../util.js';
import { surface, jitterInstanceUV } from './textures.js';
import { grassClump, windy } from './foliage.js';
import { roadEdge, roadQuery, inBuilding, ROAD_SEGS } from './roads.js';

const dummy = new THREE.Object3D();
const col = new THREE.Color();
// 岛边草皮顶面比砖面低一点，砖块像是压在草上；SLAB_Y 是砖缝里露出的石台顶面
// 草皮要比过渡带里歪得最厉害的砖角（约 -0.045）还低，否则会从砖面里穿出来，砖看着缺了一角
const TURF_Y = -0.055, SLAB_Y = -0.08;
// 离岛边 1.6 以内全是草皮，1.6–3.6 方砖由稀到密
const TURF_IN = 1.6, FADE_IN = 3.6;
// 砖心离路边 0.55 以内切成半块；卵石铺到路边外 0.75，填满切砖留下的空
const CUT_BAND = 0.55, COBBLE_BAND = 0.75;
const MOSSY = new THREE.Color('#a8b07a');
const patch = (x, z) => 0.5 + 0.25 * Math.sin(x * 0.9 + 0.3) * Math.sin(z * 1.1 + 1.7) + 0.25 * Math.sin(x * 0.37 - z * 0.53 + 0.9);

export function createIslandTop(scene) {
  const r = mulberry32(1337);
  const R = ISLAND.radius;

  // 石台主体（顶面 -0.08，砖缝处可见）
  const slab = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R * 0.985, 0.8, 8, 1, false, Math.PI / 8),
    // 砖缝里看到的就是这块石台：压暗一截、少反环境光，缝才读得出来
    clay(new THREE.Color(PALETTE.slab).multiplyScalar(0.62), { roughness: 0.95, envMapIntensity: 0.3 }),
  );
  slab.position.y = -0.48;
  slab.receiveShadow = true;
  slab.castShadow = true;
  scene.add(slab);

  // 边缘压条石：每条边 5 块，高低略有错落
  // 顶点 AO：越靠下越暗，石块之间的缝和贴地处压出暗部
  const borderGeo = bakeAO(new RoundedBoxGeometry(1, 0.34, 0.72, 1, 0.08), (x, y) => 0.55 + 0.45 * THREE.MathUtils.smoothstep(y, -0.17, 0.14));
  const PER_EDGE = Math.round(5 * ISLAND.scale); // 边变长后每条边多铺几块，单块尺寸基本不变
  const border = new THREE.InstancedMesh(borderGeo, jitterInstanceUV(clay('#ffffff', { roughness: 0.85, envMapIntensity: 0.35, vertexColors: true, ...surface('stone', 0.7) })), 8 * PER_EDGE);
  const stoneTints = [PALETTE.stoneB, PALETTE.stoneDark, PALETTE.stoneA];
  let bi = 0;
  for (let k = 0; k < 8; k++) {
    const e = octagonEdge(k, 0.36);
    const ex = e.bx - e.ax;
    const ez = e.bz - e.az;
    const L = Math.hypot(ex, ez);
    for (let i = 0; i < PER_EDGE; i++) {
      const t = (i + 0.5) / PER_EDGE;
      dummy.position.set(e.ax + ex * t, -0.12 + range(-0.02, 0.03, r), e.az + ez * t);
      dummy.rotation.set(range(-0.02, 0.02, r), Math.atan2(-ez, ex) + range(-0.02, 0.02, r), range(-0.02, 0.02, r));
      dummy.scale.set(L / PER_EDGE - 0.07, 1, 1);
      dummy.updateMatrix();
      border.setMatrixAt(bi, dummy.matrix);
      border.setColorAt(bi, col.set(pick(stoneTints, r)).offsetHSL(0, 0, range(-0.03, 0.03, r)));
      bi++;
    }
  }
  border.castShadow = true; // 压条石高出地砖一截，投一点影更有体积
  border.receiveShadow = true;
  scene.add(border);

  // 倒角石砖：暖灰 / 米黄微色差 + 高低错落 + 偶尔缺砖
  // 顶点 AO：砖的侧面越往下越暗，砖缝里看下去是暗的；顶面（y = 0.15）不变
  const tileGeo = bakeAO(new RoundedBoxGeometry(0.93, 0.3, 0.93, 1, 0.07), (x, y) => 0.5 + 0.5 * THREE.MathUtils.smoothstep(y, -0.15, 0.13));
  const tiles = [];
  const holes = []; // 随机缺掉的砖位，groundDetail.js 在里面种草和青苔
  const tileMap = new Map(); // "gx,gz" -> { gx, gz, y: 砖顶高度, matrix }（只收整块砖）
  const rects = new Map(); // "gx,gz" -> 砖块实际占的矩形 { cx, cz, hx, hz, y }（含切半的砖），卵石和草皮避开它们
  const edgeIn = (x, z) => APOTHEM - octagonExtent(x, z);
  let cut = 0;
  const G = Math.ceil(APOTHEM);
  for (let gx = -G; gx <= G; gx++) {
    for (let gz = -G; gz <= G; gz++) {
      let ext = -Infinity;
      for (const [cx, cz] of [[-0.47, -0.47], [0.47, -0.47], [-0.47, 0.47], [0.47, 0.47]]) {
        ext = Math.max(ext, octagonExtent(gx + cx, gz + cz));
      }
      if (ext > APOTHEM - 0.7) continue;
      if (Math.hypot(gx, gz) < ISLAND.rimOuter + 1.25) continue;
      const e = edgeIn(gx, gz);
      if (e < TURF_IN) continue;
      // 过渡带：越往外缺得越多，按片区缺（噪声），不是均匀撒点
      if (e < FADE_IN && 0.65 * patch(gx * 1.7, gz * 1.7) + 0.35 * r() < 0.85 * ((FADE_IN - e) / (FADE_IN - TURF_IN)) ** 1.3) continue;
      const re = inBuilding(gx, gz) ? Infinity : roadEdge(gx, gz);
      if (re < 0) continue;
      if (re < CUT_BAND) { tiles.push([gx, gz, re]); continue; }
      if (r() < 0.025 && Math.hypot(gx - ISLAND.spawn.x, gz - ISLAND.spawn.z) > 2) { holes.push([gx, gz]); continue; }
      tiles.push([gx, gz]);
    }
  }
  const tileMesh = new THREE.InstancedMesh(tileGeo, jitterInstanceUV(clay('#ffffff', { roughness: 0.82, envMapIntensity: 0.25, vertexColors: true, ...surface('stone', 0.7) })), tiles.length);
  const tileTints = [PALETTE.stoneA, PALETTE.stoneA, PALETTE.stoneB, PALETTE.stoneC];
  tiles.forEach(([x, z, re], i) => {
    // 路边的砖：沿离路方向那根轴切成半块，往外让开
    let sx = 1, sz = 1, ox = 0, oz = 0;
    if (re !== undefined) {
      const q = roadQuery(x, z), s = THREE.MathUtils.clamp(0.45 + (0.4 * re) / CUT_BAND, 0.45, 0.85), off = (1 - s) * 0.465;
      if (Math.abs(q.nx) > Math.abs(q.nz)) { sx = s; ox = Math.sign(q.nx) * off; } else { sz = s; oz = Math.sign(q.nz) * off; }
      cut++;
    }
    // 岛边过渡带：砖更歪、更低、更绿
    const fade = 1 - THREE.MathUtils.smoothstep(edgeIn(x, z), TURF_IN, FADE_IN), tilt = 0.015 + 0.025 * fade;
    dummy.position.set(x + ox + range(-0.02, 0.02, r), -0.15 + range(-0.025, 0.03, r), z + oz + range(-0.02, 0.02, r));
    dummy.rotation.set(range(-tilt, tilt, r), range(-0.035, 0.035, r) * (1 + 2 * fade), range(-tilt, tilt, r));
    dummy.scale.set(sx, 1, sz);
    dummy.updateMatrix();
    tileMesh.setMatrixAt(i, dummy.matrix);
    const y = dummy.position.y + 0.15;
    rects.set(`${x},${z}`, { cx: x + ox, cz: z + oz, hx: 0.465 * sx, hz: 0.465 * sz, y });
    if (re === undefined) tileMap.set(`${x},${z}`, { gx: x, gz: z, y, matrix: dummy.matrix.clone() });
    // 大片区的冷暖深浅，免得整座岛一个色
    const n = patch(x * 0.23 + 3.1, z * 0.23 - 1.7);
    col.set(pick(tileTints, r)).offsetHSL(range(-0.01, 0.01, r) + 0.018 * (n - 0.5), 0, range(-0.035, 0.03, r) + 0.07 * (n - 0.5));
    if (fade > 0) col.lerp(MOSSY, 0.25 * fade);
    tileMesh.setColorAt(i, col);
  });
  tileMesh.receiveShadow = true;
  tileMesh.castShadow = false;
  scene.add(tileMesh);

  const onTile = (x, z, m = 0) => {
    const gx = Math.round(x), gz = Math.round(z);
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) {
        const t = rects.get(`${gx + a},${gz + b}`);
        if (t && Math.abs(x - t.cx) < t.hx + m && Math.abs(z - t.cz) < t.hz + m) return t;
      }
    }
    return null;
  };

  // 路面卵石：抖动网格撒点，避开方砖、建筑脚下、喷泉广场和岛边；路边缘一圈颜色深一点，读得出路的轮廓
  const cobbleGeo = bakeAO(jitterGeometry(new THREE.LatheGeometry([[0, -0.07], [1, -0.07], [1, 0], [0.8, 0.05], [0, 0.05]].map(([a, b]) => new THREE.Vector2(a, b)), 6), 0.12, { r, yScale: 0.15 }),
    (x, y) => 0.55 + 0.45 * THREE.MathUtils.smoothstep(y, -0.07, 0.04));
  const cobbles = [], STEP = 0.27, PLAZA = ISLAND.rimOuter + 1.08;
  for (let x = -APOTHEM; x <= APOTHEM; x += STEP) {
    for (let z = -APOTHEM; z <= APOTHEM; z += STEP) {
      const px = x + range(-0.05, 0.05, r), pz = z + range(-0.05, 0.05, r);
      if (Math.hypot(px, pz) < PLAZA || edgeIn(px, pz) < FADE_IN) continue;
      const re = roadEdge(px, pz);
      if (re > COBBLE_BAND || inBuilding(px, pz, 0.05) || onTile(px, pz, 0.09)) continue;
      cobbles.push([px, pz, re]);
    }
  }
  const ROAD = ['#cdb595', '#c2a989', '#d6c0a1', '#b9a084'], CURB = ['#a08e7a', '#948371', '#ab9983'];
  const cobbleMesh = new THREE.InstancedMesh(cobbleGeo, jitterInstanceUV(clay('#ffffff', { roughness: 0.88, envMapIntensity: 0.3, vertexColors: true, ...surface('stone', 0.6) })), Math.max(1, cobbles.length));
  cobbleMesh.count = cobbles.length;
  cobbles.forEach(([x, z, re], i) => {
    const edge = re > -0.25, s = range(0.125, 0.15, r) * (edge ? 1.1 : 1);
    dummy.position.set(x, -0.05 + range(-0.014, 0.004, r), z);
    dummy.rotation.set(range(-0.03, 0.03, r), r() * 6.28, range(-0.03, 0.03, r));
    dummy.scale.set(s * range(0.95, 1.15, r), range(0.68, 0.88, r), s * range(0.85, 1.05, r));
    dummy.updateMatrix();
    cobbleMesh.setMatrixAt(i, dummy.matrix);
    cobbleMesh.setColorAt(i, col.set(pick(edge ? CURB : ROAD, r)).offsetHSL(0, 0, range(-0.04, 0.03, r)));
  });
  cobbleMesh.receiveShadow = true;
  scene.add(cobbleMesh);

  // 路基：卵石底下一层暖褐色灰浆，卵石之间的缝读成灰浆而不是黑洞；伸进方砖底下的部分被砖盖住
  const bedPts = [];
  for (const s of ROAD_SEGS) {
    for (const t of [0, 0.5, 1]) bedPts.push([s.ax + (s.bx - s.ax) * t, s.az + (s.bz - s.az) * t, s.hw + 0.62]);
  }
  const bed = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.02, 20), clay('#8a735c', { roughness: 1, envMapIntensity: 0.3 }), bedPts.length);
  bedPts.forEach(([x, z, rad], i) => {
    dummy.position.set(x, -0.066, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(rad, 1, rad);
    dummy.updateMatrix();
    bed.setMatrixAt(i, dummy.matrix);
  });
  bed.receiveShadow = true;
  scene.add(bed);

  // 岛边草皮：护栏内侧一圈，压在方砖下面；往里渐渐压低、压暗成石台色，和砖缝里看到的石台接上
  {
    const RINGS = [0.4, 0.9, 1.5, 2.2, 2.9, 3.6, 4.3], NT = 384, pos = [], cols = [], idx = [];
    const cA = new THREE.Color('#86b35a'), cB = new THREE.Color('#a0c266'), cC = new THREE.Color('#6d9947');
    const cDirt = new THREE.Color('#9a8660'), cSlab = new THREE.Color(PALETTE.slab).multiplyScalar(0.62), c = new THREE.Color();
    for (const e of RINGS) {
      const k = THREE.MathUtils.smoothstep(e, 2.6, 4.3);
      for (let i = 0; i <= NT; i++) {
        const th = (i / NT) * Math.PI * 2;
        const d = ((((th + Math.PI / 8) % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4)) - Math.PI / 8;
        const rad = (APOTHEM - e) / Math.cos(d), x = Math.sin(th) * rad, z = Math.cos(th) * rad;
        const n = patch(x * 0.6, z * 0.6), n2 = patch(x * 1.9 + 5, z * 1.9 - 3);
        pos.push(x, THREE.MathUtils.lerp(TURF_Y + 0.012 * (n2 - 0.5), SLAB_Y + 0.01, k), z);
        c.copy(cA).lerp(cB, n).lerp(cC, 0.5 * n2);
        if (e < 1.2) c.lerp(cDirt, 0.35 * (1 - n));
        c.lerp(cSlab, k);
        cols.push(c.r, c.g, c.b);
      }
    }
    for (let j = 0; j + 1 < RINGS.length; j++) {
      for (let i = 0; i < NT; i++) {
        const a = j * (NT + 1) + i, b = a + NT + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    if (geo.attributes.normal.getY(0) < 0) {
      const ix = geo.index.array;
      for (let q = 0; q < ix.length; q += 3) {
        const tmp = ix[q + 1];
        ix[q + 1] = ix[q + 2];
        ix[q + 2] = tmp;
      }
      geo.index.needsUpdate = true;
      geo.computeVertexNormals();
    }
    const turf = new THREE.Mesh(geo, clay('#ffffff', { vertexColors: true, roughness: 1, envMapIntensity: 0.35 }));
    turf.receiveShadow = true;
    scene.add(turf);
  }

  // 喷泉广场环：18 块弧形石
  const plazaPts = [
    new THREE.Vector2(4.02, -0.3), new THREE.Vector2(4.02, -0.1), new THREE.Vector2(3.94, -0.02),
    new THREE.Vector2(ISLAND.rimOuter - 0.02, -0.02), new THREE.Vector2(ISLAND.rimOuter - 0.02, -0.3),
  ];
  const seg = (Math.PI * 2) / 18;
  const wedges = [];
  for (let i = 0; i < 18; i++) {
    wedges.push(new THREE.LatheGeometry(plazaPts, 4, i * seg + 0.012, seg - 0.024).translate(0, range(-0.015, 0.012, r), 0));
  }
  const plazaGeo = bakeAO(mergeGeometries(wedges), (x, y) => 0.55 + 0.45 * THREE.MathUtils.smoothstep(y, -0.3, -0.05));
  const plaza = new THREE.Mesh(plazaGeo, clay(PALETTE.stoneC, { roughness: 0.8, envMapIntensity: 0.25, vertexColors: true, ...surface('stone', 0.7) }));
  plaza.receiveShadow = true;
  scene.add(plaza);

  // 苔藓片 + 草簇（沿边缘与护栏脚下）
  const mossGeo = new THREE.IcosahedronGeometry(1, 1);
  const MOSS = Math.round(22 * ISLAND.scale), GRASS = MOSS * 6;
  const moss = new THREE.InstancedMesh(mossGeo, clay(PALETTE.moss, { roughness: 0.95, flatShading: true }), MOSS);
  // 草簇：6 片弯曲草叶，根暗梢亮，随风轻摆（foliage.js）
  const grass = new THREE.InstancedMesh(grassClump(), windy(clay(PALETTE.leaf, { roughness: 0.9, flatShading: true, side: THREE.DoubleSide, vertexColors: true })), GRASS);
  let gi = 0;
  for (let i = 0; i < MOSS; i++) {
    const k = Math.floor(r() * 8);
    const e = octagonEdge(k, range(0.9, 1.6, r));
    const t = range(0.1, 0.9, r);
    const x = e.ax + (e.bx - e.ax) * t;
    const z = e.az + (e.bz - e.az) * t;
    dummy.position.set(x, TURF_Y, z);
    dummy.rotation.set(0, r() * 6.28, 0);
    dummy.scale.set(range(0.35, 0.8, r), 0.06, range(0.3, 0.6, r));
    dummy.updateMatrix();
    moss.setMatrixAt(i, dummy.matrix);
    moss.setColorAt(i, col.set(PALETTE.moss).offsetHSL(range(-0.02, 0.02, r), 0, range(-0.05, 0.04, r)));
    for (let j = 0; j < 6 && gi < GRASS; j++, gi++) {
      dummy.position.set(x + range(-0.5, 0.5, r), TURF_Y, z + range(-0.4, 0.4, r));
      dummy.rotation.set(range(-0.35, 0.35, r), r() * 6.28, range(-0.35, 0.35, r));
      dummy.scale.setScalar(range(0.6, 1.3, r));
      dummy.updateMatrix();
      grass.setMatrixAt(gi, dummy.matrix);
      grass.setColorAt(gi, col.set(PALETTE.leaf).offsetHSL(0, 0, range(-0.08, 0.06, r)));
    }
  }
  grass.count = gi;
  moss.receiveShadow = true;
  grass.castShadow = true;
  scene.add(moss, grass);

  const tileAt = (gx, gz) => tileMap.get(`${gx},${gz}`) ?? null;
  // 砖顶高度；落在砖缝、缺砖坑或岛外时返回 null
  const tileTop = (x, z) => {
    const gx = Math.round(x), gz = Math.round(z), t = tileAt(gx, gz);
    return t && Math.abs(x - gx) <= 0.41 && Math.abs(z - gz) <= 0.41 ? t.y : null;
  };
  // 地面顶面高度（砖 / 卵石 / 草皮 / 石台），groundDetail.js 摆碎石、草丛用
  const surfaceY = (x, z) => {
    const t = onTile(x, z, -0.04);
    if (t) return t.y;
    const e = edgeIn(x, z);
    if (e > 0 && e < 4.3) return THREE.MathUtils.lerp(TURF_Y, SLAB_Y + 0.01, THREE.MathUtils.smoothstep(e, 2.6, 4.3));
    if (Math.hypot(x, z) > PLAZA && roadEdge(x, z) < COBBLE_BAND) return -0.005;
    return SLAB_Y;
  };
  // 露在外面的草皮（岛边一圈、没被砖压住的地方）
  const onTurf = (x, z) => edgeIn(x, z) < 3.4 && !onTile(x, z, 0.04);
  return { tileAt, tileTop, holes, tiles: [...tileMap.values()], surfaceY, onTurf, counts: { tilesPlaced: tiles.length, cutTiles: cut, cobbles: cobbles.length } };
}
