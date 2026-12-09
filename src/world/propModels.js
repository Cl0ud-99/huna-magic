// 可互动道具的程序化模型：红色油桶、木箱、红底白点弹跳蘑菇
// 返回的 pivot 位于物体几何中心，便于被击飞时绕中心翻滚。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETTE } from '../config.js';
import { clay, canvasTexture, shadows, mulberry32, range, mergeStatic } from '../util.js';
import { surface } from './textures.js';

let shared = null;
function assets() {
  if (shared) return shared;
  const barrelProfile = [
    [0, 0], [0.36, 0], [0.4, 0.07], [0.43, 0.3], [0.445, 0.5], [0.43, 0.7], [0.4, 0.93], [0.36, 1.0], [0, 1.0],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const hoop = (y) => new THREE.TorusGeometry(0.423, 0.032, 6, 28).rotateX(Math.PI / 2).translate(0, y, 0);
  const hazardTex = canvasTexture(256, 32, (g, w, h) => {
    g.fillStyle = PALETTE.hazard;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a2320';
    for (let x = -h; x < w + h; x += 32) {
      g.beginPath();
      g.moveTo(x, h); g.lineTo(x + 14, h); g.lineTo(x + 14 + h, 0); g.lineTo(x + h, 0);
      g.closePath();
      g.fill();
    }
  });
  hazardTex.wrapS = THREE.RepeatWrapping;
  hazardTex.repeat.set(2, 1);

  const edges = [];
  const e = 0.37;
  for (const a of [-e, e]) {
    for (const b of [-e, e]) {
      edges.push(new RoundedBoxGeometry(0.86, 0.13, 0.13, 1, 0.04).translate(0, a, b));
      edges.push(new RoundedBoxGeometry(0.13, 0.86, 0.13, 1, 0.04).translate(a, 0, b));
      edges.push(new RoundedBoxGeometry(0.13, 0.13, 0.86, 1, 0.04).translate(a, b, 0));
    }
  }
  for (const s of [-1, 1]) {
    edges.push(new RoundedBoxGeometry(0.95, 0.11, 0.06, 1, 0.025).rotateZ(Math.PI / 4).translate(0, 0, s * 0.385));
    edges.push(new RoundedBoxGeometry(0.06, 0.11, 0.95, 1, 0.025).rotateX(Math.PI / 4).translate(s * 0.385, 0, 0));
  }

  shared = {
    barrelBody: new THREE.LatheGeometry(barrelProfile, 22),
    barrelHoops: mergeGeometries([hoop(0.14), hoop(0.86)]),
    barrelBand: new THREE.CylinderGeometry(0.452, 0.452, 0.2, 28, 1, true),
    bung: new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10),
    crateCore: new RoundedBoxGeometry(0.76, 0.76, 0.76, 2, 0.05),
    crateFrame: mergeGeometries(edges),
    stem: new THREE.CylinderGeometry(0.2, 0.3, 0.32, 12),
    cap: new THREE.SphereGeometry(0.75, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    gills: new THREE.CircleGeometry(0.72, 24).rotateX(Math.PI / 2),
    dot: new THREE.SphereGeometry(0.1, 10, 6),
    mats: {
      barrel: clay(PALETTE.barrel, { roughness: 0.55, metalness: 0.05 }),
      hoop: clay(PALETTE.hoop, { roughness: 0.38, metalness: 0.65 }),
      band: clay('#ffffff', { map: hazardTex, roughness: 0.6, side: THREE.DoubleSide }),
      bung: clay('#7c1d18', { roughness: 0.6 }),
      crate: clay(PALETTE.crate, { roughness: 0.82, ...surface('planks', 0.8) }),
      crateDark: clay(PALETTE.crateDark, { roughness: 0.85, ...surface('grain', 0.6) }),
      stem: clay(PALETTE.mushroomStem, { roughness: 0.8 }),
      cap: clay(PALETTE.mushroomCap, { roughness: 0.5 }),
      gills: clay('#f1d9c0', { roughness: 0.9, side: THREE.DoubleSide }),
      dot: clay(PALETTE.mushroomDot, { roughness: 0.6 }),
    },
  };
  return shared;
}

function mesh(geo, mat, parent, y = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.y = y;
  parent.add(m);
  return m;
}

export function buildBarrel() {
  const a = assets();
  const pivot = new THREE.Group();
  const inner = new THREE.Group();
  inner.position.y = -0.5;
  pivot.add(inner);
  const bodyMat = a.mats.barrel.clone(); // 每个油桶独立材质：引信期可以单独红白急闪
  mesh(a.barrelBody, bodyMat, inner);
  mesh(a.barrelHoops, a.mats.hoop, inner);
  mesh(a.barrelBand, a.mats.band, inner, 0.5);
  mesh(a.bung, a.mats.bung, inner, 1.01).position.x = 0.2;
  return { pivot: shadows(pivot), halfHeight: 0.5, bodyMat };
}

export function buildCrate() {
  const a = assets();
  const pivot = new THREE.Group();
  mesh(a.crateCore, a.mats.crate, pivot);
  mesh(a.crateFrame, a.mats.crateDark, pivot);
  return { pivot: shadows(pivot), halfHeight: 0.4 };
}

export function buildMushroom(seed) {
  const a = assets();
  const r = mulberry32(seed);
  const root = new THREE.Group();
  mesh(a.stem, a.mats.stem, root, 0.16);
  const cap = new THREE.Group();
  cap.position.y = 0.28;
  root.add(cap);
  mesh(a.cap, a.mats.cap, cap).scale.set(1, 0.56, 1);
  mesh(a.gills, a.mats.gills, cap, 0.005);
  for (let i = 0; i < 9; i++) {
    const az = (i / 9) * Math.PI * 2 + range(-0.25, 0.25, r);
    const el = i % 3 === 0 ? range(1.1, 1.35, r) : range(0.35, 0.8, r);
    const n = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    const d = mesh(a.dot, a.mats.dot, cap);
    d.position.set(n.x * 0.73, n.y * 0.41, n.z * 0.73);
    d.lookAt(d.position.clone().multiplyScalar(2));
    d.scale.set(range(0.8, 1.3, r), range(0.8, 1.3, r), 0.35);
  }
  mergeStatic(cap);
  return { root: shadows(root), cap };
}
