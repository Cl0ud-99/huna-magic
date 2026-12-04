// 法术用到的小模型：铁砧（可印 100t）、粗糙岩石、发光球体（火球 / 雷球 / 磁力奇点）、水柱、泥球、石护盾柱
import * as THREE from 'three';
import { clay, glowMaterial, haloSprite, jitterGeometry, canvasTexture, mergeStatic, mulberry32 } from '../util.js';

const r = mulberry32(2024);
export const GEO = {
  rock: jitterGeometry(new THREE.DodecahedronGeometry(1, 0), 0.16, { r }),
  ball: new THREE.SphereGeometry(1, 20, 14),
  pillar: jitterGeometry(new THREE.CylinderGeometry(0.26, 0.34, 1.1, 6, 2).translate(0, 0.55, 0), 0.05, { r }),
  mud: jitterGeometry(new THREE.IcosahedronGeometry(1, 2), 0.09, { r }),
  slug: new THREE.CapsuleGeometry(0.22, 0.9, 4, 10).rotateX(Math.PI / 2),
  torus: new THREE.TorusGeometry(1, 0.06, 6, 40),
};
const ROCK_MAT = clay('#9b7b5c', { flatShading: true, roughness: 0.95 });
const MUD_MAT = clay('#7a5a3c', { flatShading: true, roughness: 0.55 });

export function rockMesh(size = 0.38) {
  const m = new THREE.Mesh(GEO.rock, ROCK_MAT);
  m.scale.setScalar(size);
  m.castShadow = true;
  return m;
}

export function mudMesh() {
  const m = new THREE.Mesh(GEO.mud, MUD_MAT);
  m.castShadow = true;
  return m;
}

export function pillarMesh() {
  const m = new THREE.Mesh(GEO.pillar, ROCK_MAT);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// 发光球：白芯 + 彩色外壳 + 光晕精灵
export function glowBall(color, size, halo = 2.6) {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(GEO.ball, glowMaterial(color, { transparent: true, opacity: 0.85 }));
  shell.scale.setScalar(size);
  const core = new THREE.Mesh(GEO.ball, glowMaterial('#ffffff'));
  core.scale.setScalar(size * 0.55);
  const h = haloSprite(color, size * halo, 0.9);
  g.add(shell, core, h);
  g.userData = { shell, core, halo: h };
  return g;
}

export function waterSlug() {
  const g = new THREE.Group();
  const m = new THREE.Mesh(GEO.slug, glowMaterial('#8fe8ff', { transparent: true, opacity: 0.8 }));
  g.add(m, haloSprite('#29c7ff', 1.6, 0.7));
  return g;
}

let anvilParts = null;
function anvilLabel() {
  return canvasTexture(256, 128, (c, w, h) => {
    c.fillStyle = '#3d414b';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.font = '900 86px "Arial Black", Impact, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('100t', w / 2, h / 2 + 4);
  });
}

// 巨型深灰铁砧：底座 + 收腰 + 砧面 + 侧伸砧角；label=true 时两侧印白色 100t（模板缓存，clone 共享几何）
const anvilCache = new Map();
export function buildAnvil(label = false) {
  if (!anvilCache.has(label)) anvilCache.set(label, makeAnvil(label));
  return anvilCache.get(label).clone();
}

function makeAnvil(label) {
  if (!anvilParts) {
    const iron = clay('#4a4e58', { roughness: 0.42, metalness: 0.55 });
    const dark = clay('#363942', { roughness: 0.5, metalness: 0.5 });
    anvilParts = { iron, dark, labelMat: clay('#ffffff', { map: anvilLabel(), roughness: 0.5, metalness: 0.3 }) };
  }
  const { iron, dark, labelMat } = anvilParts;
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  add(new THREE.BoxGeometry(1.9, 0.38, 1.3), dark, 0, 0.19, 0);
  add(new THREE.BoxGeometry(1.3, 0.22, 0.95), iron, 0, 0.49, 0);
  add(new THREE.BoxGeometry(0.8, 0.5, 0.7), iron, 0, 0.85, 0);
  add(new THREE.BoxGeometry(2.3, 0.5, 1.15), iron, 0.1, 1.35, 0);
  const horn = add(new THREE.ConeGeometry(0.48, 1.3, 4, 1).rotateY(Math.PI / 4), iron, -1.55, 1.38, 0);
  horn.rotation.z = Math.PI / 2;
  horn.scale.set(1, 1, 0.85);
  mergeStatic(g);
  if (label) {
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.42), labelMat);
      p.position.set(0.1, 1.35, s * 0.585);
      if (s < 0) p.rotation.y = Math.PI;
      g.add(p);
    }
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// 脉冲大红警示圈（铁砧落点）
export function warningRing(radius) {
  const g = new THREE.Group();
  const mat = glowMaterial('#ff2a2a', { transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.86, radius, 48).rotateX(-Math.PI / 2), mat);
  const fill = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.86, 48).rotateX(-Math.PI / 2),
    glowMaterial('#ff4a3a', { transparent: true, opacity: 0.18, depthWrite: false }));
  const cross = new THREE.Mesh(new THREE.RingGeometry(radius * 0.2, radius * 0.3, 32).rotateX(-Math.PI / 2), mat);
  g.add(ring, fill, cross);
  g.renderOrder = 4;
  g.userData = { mat, fill: fill.material, ring, cross };
  return g;
}
