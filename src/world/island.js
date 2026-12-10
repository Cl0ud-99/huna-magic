// 浮空岛顶面：八边形石台、边缘压条石、日晷石盘（sundial.js）、喷泉广场环、苔藓与草簇
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PALETTE, ISLAND } from '../config.js';
import { APOTHEM, octagonExtent, octagonEdge } from '../physics.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32, range, clay, pick, bakeAO } from '../util.js';
import { surface, jitterInstanceUV } from './textures.js';
import { grassClump, windy } from './foliage.js';
import { createSundialGround } from './sundial.js';

const dummy = new THREE.Object3D();
const col = new THREE.Color();
// 岛边草皮顶面比砖面低一点，砖块像是压在草上；SLAB_Y 是砖缝里露出的石台顶面
// 草皮要比过渡带里歪得最厉害的砖角（约 -0.045）还低，否则会从砖面里穿出来，砖看着缺了一角
const TURF_Y = -0.055, SLAB_Y = -0.08;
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

  // 地面：日晷石盘（sundial.js）铺满喷泉广场环到岛边草皮之间。原来的 1×1 方砖、路面卵石和路基已删除
  const edgeIn = (x, z) => APOTHEM - octagonExtent(x, z);
  const sundial = createSundialGround(scene);
  const onTile = sundial.covers;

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

  // groundDetail.js 原来按方砖网格摆裂纹砖、缺砖坑；方砖删掉后这些都是空的，接口保留
  const tileAt = () => null;
  const tileTop = () => null;
  // 地面顶面高度（日晷石盘 / 草皮 / 石台），groundDetail.js 摆碎石、草丛用
  const surfaceY = (x, z) => {
    const t = onTile(x, z, -0.04);
    if (t) return t.y;
    const e = edgeIn(x, z);
    if (e > 0 && e < 4.3) return THREE.MathUtils.lerp(TURF_Y, SLAB_Y + 0.01, THREE.MathUtils.smoothstep(e, 2.6, 4.3));
    return SLAB_Y;
  };
  // 露在外面的草皮（岛边一圈、没被石盘压住的地方）
  const onTurf = (x, z) => edgeIn(x, z) < 3.4 && !onTile(x, z, 0.04);
  return { tileAt, tileTop, holes: sundial.holes, seams: sundial.seams, tiles: [], surfaceY, onTurf, counts: { tilesPlaced: 0, cutTiles: 0, cobbles: 0, ...sundial.mesh.userData.stats } };
}
