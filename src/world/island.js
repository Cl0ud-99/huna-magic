// 浮空岛顶面：八边形石台、边缘压条石、日晷石盘（sundial.js）、喷泉广场环、苔藓与草簇
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PALETTE, ISLAND } from '../config.js';
import { APOTHEM, octagonExtent, octagonEdge } from '../physics.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32, range, clay, pick, bakeAO } from '../util.js';
import { surface, jitterInstanceUV } from './textures.js';
import { groundFelt, meadowColor } from './foliage.js';
import { createSundialGround, LAWN_Y } from './sundial.js';

const dummy = new THREE.Object3D();
const col = new THREE.Color();
// 岛边草皮顶面比砖面低一点，砖块像是压在草上；SLAB_Y 是砖缝里露出的石台顶面
// 草皮要比过渡带里歪得最厉害的砖角（约 -0.045）还低，否则会从砖面里穿出来，砖看着缺了一角
const TURF_Y = -0.055, SLAB_Y = -0.08;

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

  const edgeIn = (x, z) => APOTHEM - octagonExtent(x, z);
  const sundial = createSundialGround(scene);
  const onTile = sundial.covers;

  // 岛边草皮：护栏内侧一圈，压在方砖下面；往里渐渐压低、压暗成石台色，和砖缝里看到的石台接上
  {
    const RINGS = [0.4, 0.72, 0.9, 1.12, 1.35, 1.6, 2.2, 2.9, 3.6, 4.3], NT = 384, pos = [], cols = [], idx = [];
    const cSlab = new THREE.Color(PALETTE.slab).multiplyScalar(0.62), c = new THREE.Color();
    for (const e of RINGS) {
      const k = THREE.MathUtils.smoothstep(e, 1.35, 2.25);
      const shade = .72 + .28 * THREE.MathUtils.smoothstep(e, .7, .94) * (1 - THREE.MathUtils.smoothstep(e, 1.12, 1.38));
      for (let i = 0; i <= NT; i++) {
        const th = (i / NT) * Math.PI * 2;
        const d = ((((th + Math.PI / 8) % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4)) - Math.PI / 8;
        const rad = (APOTHEM - e) / Math.cos(d), x = Math.sin(th) * rad, z = Math.cos(th) * rad;
        pos.push(x, THREE.MathUtils.lerp(TURF_Y, SLAB_Y + 0.01, k), z);
        meadowColor(c, x, z).multiplyScalar(shade).lerp(cSlab, k);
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
    const turf = new THREE.Mesh(geo, groundFelt());
    turf.name = 'Perimeter turf';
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

  // groundDetail.js 原来按方砖网格摆裂纹砖、缺砖坑；方砖删掉后这些都是空的，接口保留
  const tileAt = () => null;
  const tileTop = () => null;
  // 地面顶面高度（日晷石盘 / 草皮 / 石台），groundDetail.js 摆碎石、草丛用
  const surfaceY = (x, z) => {
    const t = onTile(x, z, -0.04);
    if (t) return t.y;
    const e = edgeIn(x, z);
    if (e > 0 && e < 4.3) return THREE.MathUtils.lerp(TURF_Y, SLAB_Y + 0.01, THREE.MathUtils.smoothstep(e, 1.35, 2.25));
    return SLAB_Y;
  };
  const onTurf = (worldX, worldZ) => {
    const surface = onTile(worldX, worldZ, 0.04);
    return surface ? surface.y === LAWN_Y : edgeIn(worldX, worldZ) < 1.35;
  };
  return { tileAt, tileTop, holes: sundial.holes, seams: sundial.seams, tiles: [], surfaceY, onTurf, counts: { tilesPlaced: 0, cutTiles: 0, cobbles: 0, ...sundial.mesh.userData.stats } };
}
