// 浮空岛底部：倒锥形层叠岩石、钟乳垂石、垂落藤蔓、呼吸漂浮的小碎石
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETTE, ISLAND } from '../config.js';
import { octagonEdge } from '../physics.js';
import { mulberry32, range, clay, jitterGeometry, mergeStatic, bakeAO } from '../util.js';
import { surface, wrapCylinderUV } from './textures.js';

export function createIslandBase(scene) {
  const r = mulberry32(4242);
  const R = ISLAND.radius;
  const S = ISLAND.scale;
  const cTop = new THREE.Color(PALETTE.cliffTop);
  const cMid = new THREE.Color(PALETTE.cliffMid);
  const cDeep = new THREE.Color(PALETTE.cliffDeep);

  // 层叠倒锥
  // 半径与厚度随岛一起放大，倒锥比例不变
  const layers = [[R * 0.99, 11.0, 1.4], [11.3, 8.6, 1.7], [8.9, 5.9, 2.0], [6.2, 3.1, 2.2], [3.3, 0.35, 2.6]]
    .map(([rt, rb, h], i) => [i === 0 ? rt : rt * S, rb * S, h * S]);
  let y = -0.82;
  // 每层的上下沿、半径、边数和起始角，vista.js 往崖壁上贴水晶用
  const cliff = [];
  layers.forEach(([rt, rb, h], i) => {
    const segs = i === 0 ? 8 : 8 + Math.floor(r() * 3);
    const theta0 = i === 0 ? Math.PI / 8 : r() * 6.28;
    const geo = new THREE.CylinderGeometry(rt, rb, h, segs, 2, false, theta0);
    wrapCylinderUV(geo, 3, 3); // 岩层贴图一张对应 3 × 3 世界单位；要在 jitter 之前（盖子靠法线识别）
    jitterGeometry(geo, 0.25 + i * 0.12, { r, maxY: i === 0 ? h / 2 - 0.01 : Infinity, yScale: 0.6 });
    const c = i < 2 ? cTop.clone().lerp(cMid, i * 0.45 + 0.15) : cMid.clone().lerp(cDeep, (i - 1) / 3);
    // 顶点 AO：第 2 层起，顶部缩在上一层下沿里的那一圈压暗（悬挑下的阴影）；最底下一截也略暗
    if (i > 0) bakeAO(geo, (x, yy) => (1 - 0.45 * THREE.MathUtils.smoothstep(yy, h * 0.05, h / 2)) * (0.85 + 0.15 * THREE.MathUtils.smoothstep(yy, -h / 2, -h * 0.2)));
    const mesh = new THREE.Mesh(geo, clay(c, { roughness: 0.95, flatShading: true, vertexColors: i > 0, ...surface('rock') }));
    mesh.position.y = y - h / 2;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
    cliff.push({ top: y, bottom: y - h, rt, rb, segs, theta0 });
    y -= h * 0.82;
  });

  // 钟乳垂石
  const stalMat = clay(PALETTE.cliffDeep, { roughness: 0.95, flatShading: true });
  const stalGroup = new THREE.Group();
  for (let i = 0; i < Math.round(10 * S); i++) {
    const h = range(1.2, 3.2, r) * S;
    const geo = new THREE.ConeGeometry(range(0.35, 0.8, r), h, 5);
    jitterGeometry(geo, 0.08, { r });
    geo.rotateX(Math.PI);
    const ang = r() * Math.PI * 2;
    const rad = range(2.5, 9.5, r) * S;
    const surfaceY = -0.82 - ((12.9 * S - rad) / (12.55 * S)) * 8.7 * S;
    const m = new THREE.Mesh(geo, stalMat);
    m.position.set(Math.sin(ang) * rad, surfaceY + 0.35 - h / 2, Math.cos(ang) * rad);
    stalGroup.add(m);
  }
  scene.add(mergeStatic(stalGroup, { cast: false }));

  // 垂落藤蔓：藤条 + 叶片合并成一个几何体（顶点色），整体随风轻摆
  const vineMat = clay('#ffffff', { vertexColors: true, roughness: 0.85, flatShading: true });
  const leafBase = new THREE.SphereGeometry(0.13, 6, 4);
  leafBase.scale(1, 0.32, 0.7);
  const vines = [];
  for (let i = 0; i < Math.round(18 * S); i++) {
    const k = Math.floor(r() * 8);
    const e = octagonEdge(k, -0.04);
    const t = range(0.08, 0.92, r);
    const ox = -e.nx, oz = -e.nz; // 向外
    const tx = e.bx - e.ax, tz = e.bz - e.az;
    const tl = Math.hypot(tx, tz);
    const len = range(1.4, 4.4, r) * S;
    const ph = r() * 6.28;
    const pts = [];
    for (let j = 0; j <= 5; j++) {
      const f = j / 5;
      const out = 0.06 + Math.sin(f * Math.PI) * 0.22;
      const side = Math.sin(f * 5 + ph) * 0.15;
      pts.push(new THREE.Vector3(ox * out + (tx / tl) * side, -f * len, oz * out + (tz / tl) * side));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const parts = [paint(new THREE.TubeGeometry(curve, 24, 0.045, 5), PALETTE.vine)];
    for (let f = 0.12; f < 0.99; f += 0.13) {
      const p = curve.getPointAt(f);
      const leaf = leafBase.clone();
      leaf.rotateY(r() * 6.28);
      leaf.rotateZ(range(-0.6, 0.6, r));
      leaf.translate(p.x + range(-0.08, 0.08, r), p.y, p.z + range(-0.08, 0.08, r));
      parts.push(paint(leaf, PALETTE.leaf, range(-0.06, 0.06, r)));
    }
    const mesh = new THREE.Mesh(mergeGeometries(parts), vineMat);
    mesh.position.set(e.ax + tx * t, -0.1, e.az + tz * t);
    scene.add(mesh);
    vines.push({ mesh, axis: new THREE.Vector3(tx / tl, 0, tz / tl), ph });
  }

  // 呼吸漂浮的小碎石
  const rockGeo = jitterGeometry(new THREE.DodecahedronGeometry(1, 0), 0.18, { r });
  const spikeGeo = jitterGeometry(new THREE.ConeGeometry(0.7, 1.4, 5).rotateX(Math.PI), 0.1, { r });
  const mossCap = new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  const mossMat = clay(PALETTE.moss, { roughness: 0.95, flatShading: true });
  const rocks = [];
  const ROCKS = Math.round(7 * S);
  for (let i = 0; i < ROCKS; i++) {
    const g = new THREE.Group();
    const s = range(0.45, 1.15, r);
    const mat = clay(i % 2 ? PALETTE.cliffTop : PALETTE.cliffMid, { flatShading: true, roughness: 0.95 });
    const rock = new THREE.Mesh(rockGeo, mat);
    rock.scale.set(s, s * 0.75, s);
    const spike = new THREE.Mesh(spikeGeo, mat);
    spike.scale.setScalar(s);
    spike.position.y = -s * 0.9;
    g.add(rock, spike);
    if (r() < 0.65) {
      const cap = new THREE.Mesh(mossCap, mossMat);
      cap.scale.set(s * 0.85, s * 0.28, s * 0.85);
      cap.position.y = s * 0.42;
      g.add(cap);
    }
    mergeStatic(g);
    const ang = (i / ROCKS) * Math.PI * 2 + range(-0.3, 0.3, r);
    const rad = range(15, 19.5, r) * S;
    const baseY = range(-2.6, 1.2, r);
    g.position.set(Math.sin(ang) * rad, baseY, Math.cos(ang) * rad);
    g.rotation.y = r() * 6.28;
    scene.add(g);
    rocks.push({ g, baseY, ph: r() * 6.28, spin: range(-0.15, 0.15, r) });
  }

  function update(dt, t) {
    for (const k of rocks) {
      k.g.position.y = k.baseY + Math.sin(t * 0.6 + k.ph) * 0.35;
      k.g.rotation.y += k.spin * dt;
    }
    for (const v of vines) v.mesh.quaternion.setFromAxisAngle(v.axis, Math.sin(t * 1.3 + v.ph) * 0.07);
  }
  return { update, layers: cliff };
}

function paint(geo, hex, light = 0) {
  const c = new THREE.Color(hex).offsetHSL(0, 0, light);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(arr, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}
