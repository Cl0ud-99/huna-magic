// 残破石护栏：只在八边形 3 条边（远离镜头的一侧）设置，可阻挡击飞
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PALETTE, ISLAND } from '../config.js';
import { octagonEdge } from '../physics.js';
import { mulberry32, range, clay, mergeStatic } from '../util.js';

export function createRailings(scene, physics) {
  const r = mulberry32(555);
  const postGeo = new RoundedBoxGeometry(0.38, 0.95, 0.38, 2, 0.07);
  const capGeo = new RoundedBoxGeometry(0.5, 0.14, 0.5, 2, 0.05);
  const beamGeo = new RoundedBoxGeometry(1, 0.2, 0.26, 2, 0.06);
  const rubbleGeo = new THREE.DodecahedronGeometry(0.17, 0);
  const postMat = clay(PALETTE.stoneB, { roughness: 0.85 });
  const beamMat = clay(PALETTE.stoneA, { roughness: 0.85 });
  const rubbleMat = clay(PALETTE.stoneDark, { roughness: 0.9, flatShading: true });
  const group = new THREE.Group();
  const place = (geo, mat, x, y, z, rx, ry, rz, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  for (const k of ISLAND.railEdges) {
    const e = octagonEdge(k, 0.42);
    const ex = e.bx - e.ax;
    const ez = e.bz - e.az;
    const L = Math.hypot(ex, ez);
    const yaw = Math.atan2(-ez, ex);
    const posts = 7;
    const broken = 1 + Math.floor(r() * 4); // 断掉的一段横梁
    const cracked = (broken + 2) % (posts - 1); // 一根矮断柱
    const span = (L * 0.92) / (posts - 1);
    for (let i = 0; i < posts; i++) {
      const t = 0.04 + (i / (posts - 1)) * 0.92;
      const x = e.ax + ex * t;
      const z = e.az + ez * t;
      if (i === cracked) {
        place(postGeo, postMat, x, 0.26, z, range(-0.08, 0.08, r), yaw + 0.2, 0.12, 1, 0.55, 1);
        place(rubbleGeo, rubbleMat, x + e.nx * 0.5, 0.08, z + e.nz * 0.5, r(), r(), r(), 1.3, 1, 1.1);
      } else {
        place(postGeo, postMat, x, 0.475, z, 0, yaw + range(-0.05, 0.05, r), range(-0.03, 0.03, r));
        place(capGeo, beamMat, x, 0.99, z, 0, yaw + range(-0.15, 0.15, r), 0);
      }
      if (i === posts - 1) continue;
      const t2 = t + span / L / 2;
      const mx = e.ax + ex * t2;
      const mz = e.az + ez * t2;
      if (i === broken) {
        // 半截断梁斜插地面 + 碎石
        const sx = e.ax + ex * (t + span / L * 0.22);
        const sz = e.az + ez * (t + span / L * 0.22);
        place(beamGeo, beamMat, sx, 0.55, sz, 0, yaw, -0.42, span * 0.42, 1, 1);
        for (let j = 0; j < 4; j++) {
          place(rubbleGeo, rubbleMat, mx + e.nx * range(0.2, 0.7, r) + range(-0.4, 0.4, r), 0.06, mz + e.nz * range(0.2, 0.7, r) + range(-0.4, 0.4, r), r() * 3, r() * 3, r() * 3, range(0.6, 1.4, r), range(0.5, 1, r), range(0.6, 1.3, r));
        }
      } else {
        place(beamGeo, beamMat, mx, 0.72, mz, range(-0.02, 0.02, r), yaw, range(-0.025, 0.025, r), span - 0.3, 1, 1);
        if (i !== cracked && i + 1 !== cracked) {
          place(beamGeo, beamMat, mx, 0.32, mz, 0, yaw, range(-0.03, 0.03, r), span - 0.34, 0.8, 0.85);
        }
      }
    }
    // 碰撞覆盖整条边（残破处也挡得住），保证"有护栏"的边不会被击飞出去
    physics.addSegment({ ax: e.ax, az: e.az, bx: e.bx, bz: e.bz, thickness: 0.22, height: ISLAND.railHeight, restitution: 0.5, nx: e.nx, nz: e.nz });
  }
  scene.add(mergeStatic(group));
  return group;
}
