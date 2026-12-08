// 浮空岛顶面：八边形石台、边缘压条石、倒角石砖、喷泉广场环、苔藓与草簇
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PALETTE, ISLAND } from '../config.js';
import { APOTHEM, octagonExtent, octagonEdge } from '../physics.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32, range, clay, pick } from '../util.js';

const dummy = new THREE.Object3D();
const col = new THREE.Color();

export function createIslandTop(scene) {
  const r = mulberry32(1337);
  const R = ISLAND.radius;

  // 石台主体（顶面 -0.08，砖缝处可见）
  const slab = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R * 0.985, 0.8, 8, 1, false, Math.PI / 8),
    clay(PALETTE.slab, { roughness: 0.92 }),
  );
  slab.position.y = -0.48;
  slab.receiveShadow = true;
  slab.castShadow = true;
  scene.add(slab);

  // 边缘压条石：每条边 5 块，高低略有错落
  const borderGeo = new RoundedBoxGeometry(1, 0.34, 0.72, 1, 0.08);
  const PER_EDGE = Math.round(5 * ISLAND.scale); // 边变长后每条边多铺几块，单块尺寸基本不变
  const border = new THREE.InstancedMesh(borderGeo, clay('#ffffff', { roughness: 0.85 }), 8 * PER_EDGE);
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
  border.castShadow = false;
  border.receiveShadow = true;
  scene.add(border);

  // 倒角石砖：暖灰 / 米黄微色差 + 高低错落 + 偶尔缺砖
  const tileGeo = new RoundedBoxGeometry(0.93, 0.3, 0.93, 1, 0.07);
  const tiles = [];
  const G = Math.ceil(APOTHEM);
  for (let gx = -G; gx <= G; gx++) {
    for (let gz = -G; gz <= G; gz++) {
      let ext = -Infinity;
      for (const [cx, cz] of [[-0.47, -0.47], [0.47, -0.47], [-0.47, 0.47], [0.47, 0.47]]) {
        ext = Math.max(ext, octagonExtent(gx + cx, gz + cz));
      }
      if (ext > APOTHEM - 0.7) continue;
      if (Math.hypot(gx, gz) < ISLAND.rimOuter + 1.25) continue;
      if (r() < 0.025 && Math.hypot(gx - ISLAND.spawn.x, gz - ISLAND.spawn.z) > 2) continue;
      tiles.push([gx, gz]);
    }
  }
  const tileMesh = new THREE.InstancedMesh(tileGeo, clay('#ffffff', { roughness: 0.82 }), tiles.length);
  const tileTints = [PALETTE.stoneA, PALETTE.stoneA, PALETTE.stoneB, PALETTE.stoneC];
  tiles.forEach(([x, z], i) => {
    dummy.position.set(x + range(-0.02, 0.02, r), -0.15 + range(-0.025, 0.03, r), z + range(-0.02, 0.02, r));
    dummy.rotation.set(range(-0.015, 0.015, r), range(-0.035, 0.035, r), range(-0.015, 0.015, r));
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    tileMesh.setMatrixAt(i, dummy.matrix);
    tileMesh.setColorAt(i, col.set(pick(tileTints, r)).offsetHSL(range(-0.01, 0.01, r), 0, range(-0.035, 0.03, r)));
  });
  tileMesh.receiveShadow = true;
  tileMesh.castShadow = false;
  scene.add(tileMesh);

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
  const plaza = new THREE.Mesh(mergeGeometries(wedges), clay(PALETTE.stoneC, { roughness: 0.8 }));
  plaza.receiveShadow = true;
  scene.add(plaza);

  // 苔藓片 + 草簇（沿边缘与护栏脚下）
  const mossGeo = new THREE.IcosahedronGeometry(1, 1);
  const MOSS = Math.round(22 * ISLAND.scale), GRASS = MOSS * 6;
  const moss = new THREE.InstancedMesh(mossGeo, clay(PALETTE.moss, { roughness: 0.95, flatShading: true }), MOSS);
  const grassGeo = new THREE.ConeGeometry(0.06, 0.32, 4);
  grassGeo.translate(0, 0.16, 0);
  const grass = new THREE.InstancedMesh(grassGeo, clay(PALETTE.leaf, { roughness: 0.9, flatShading: true }), GRASS);
  let gi = 0;
  for (let i = 0; i < MOSS; i++) {
    const k = Math.floor(r() * 8);
    const e = octagonEdge(k, range(0.9, 1.6, r));
    const t = range(0.1, 0.9, r);
    const x = e.ax + (e.bx - e.ax) * t;
    const z = e.az + (e.bz - e.az) * t;
    dummy.position.set(x, 0.0, z);
    dummy.rotation.set(0, r() * 6.28, 0);
    dummy.scale.set(range(0.35, 0.8, r), 0.06, range(0.3, 0.6, r));
    dummy.updateMatrix();
    moss.setMatrixAt(i, dummy.matrix);
    moss.setColorAt(i, col.set(PALETTE.moss).offsetHSL(range(-0.02, 0.02, r), 0, range(-0.05, 0.04, r)));
    for (let j = 0; j < 6 && gi < GRASS; j++, gi++) {
      dummy.position.set(x + range(-0.5, 0.5, r), 0, z + range(-0.4, 0.4, r));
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
}
