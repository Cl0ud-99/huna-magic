// 共享小工具：确定性随机、阻尼插值、黏土材质、发光贴图、几何抖动
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function mulberry32(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 场景生成使用固定种子，保证每次打开的沙盘长得一样
export const rand = mulberry32(20261201);
export const range = (a, b, r = rand) => a + (b - a) * r();
export const pick = (arr, r = rand) => arr[Math.floor(r() * arr.length)];

export function damp(current, target, lambda, dt) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export function clay(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...opts });
}

export function glowMaterial(color, opts = {}) {
  return new THREE.MeshBasicMaterial({ color, toneMapped: false, ...opts });
}

let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  glowTex = canvasTexture(128, 128, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.22, 'rgba(255,255,255,0.7)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.18)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  });
  return glowTex;
}

export function haloSprite(color, scale = 1, opacity = 0.9) {
  const mat = new THREE.SpriteMaterial({
    map: glowTexture(),
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(scale);
  return s;
}

// 对几何体顶点做随机扰动（共享位置的顶点同步移动，避免裂缝），营造手捏黏土感
export function jitterGeometry(geo, amount, { r = rand, minY = -Infinity, maxY = Infinity, yScale = 0.5 } = {}) {
  const pos = geo.attributes.position;
  const offsets = new Map();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (y < minY || y > maxY) continue;
    const key = `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
    let o = offsets.get(key);
    if (!o) {
      o = [(r() - 0.5) * 2 * amount, (r() - 0.5) * 2 * amount * yScale, (r() - 0.5) * 2 * amount];
      offsets.set(key, o);
    }
    pos.setXYZ(i, x + o[0], y + o[1], z + o[2]);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

// 顶点 AO：按 f(x, y, z)（几何体局部坐标）给每个顶点写一个变暗系数（1 = 不变暗）到顶点色。
// 材质要开 vertexColors: true；InstancedMesh 的 setColorAt 会和它相乘，所以原来的随机色差照样保留。
// 注意：mergeStatic 只保留 position / normal / uv，合并过的网格不要用这个。
export function bakeAO(geo, f) {
  const p = geo.attributes.position, n = p.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const k = f(p.getX(i), p.getY(i), p.getZ(i));
    arr[i * 3] = arr[i * 3 + 1] = arr[i * 3 + 2] = k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

export function shadows(obj, cast = true, receive = true) {
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = cast;
      o.receiveShadow = receive;
    }
  });
  return obj;
}

// 关掉投不出可见影子的投影体：每个投影体在阴影 pass 里都要单独一次 draw call。
// - 世界半径 < minR 的小零件（眼睛、瞳孔、扣子、拇指……）：阴影贴图一个像素约 0.027，影子只有几个像素，而且几乎都落在自己身上
// - 不受光的发光件（MeshBasic）：光源本身投影没有意义
// 个别想保留投影的小件设置 userData.keepShadow = true。
export function trimCasters(root, minR = 0.1) {
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || !o.castShadow || o.isInstancedMesh || o.userData.keepShadow) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    const g = o.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    if (m.isMeshBasicMaterial || g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < minR) o.castShadow = false;
  });
  return root;
}

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const _inv = new THREE.Matrix4();
const _rel = new THREE.Matrix4();
const KEEP_ATTRS = ['position', 'normal', 'uv'];

// 把 root 下的静态网格按材质合并成少量网格以减少 draw call（坐标保持在 root 的局部空间）。
// 需要单独动画的物体（及其整棵子树）设置 userData.keep = true 即可跳过。
export function mergeStatic(root, { cast = true, receive = true } = {}) {
  root.updateMatrixWorld(true);
  _inv.copy(root.matrixWorld).invert();
  const meshes = [];
  const walk = (o) => {
    if (o !== root && o.userData.keep) return;
    if (o.isMesh && !o.isInstancedMesh) meshes.push(o);
    for (const c of o.children) walk(c);
  };
  walk(root);
  const buckets = new Map();
  for (const o of meshes) {
    _rel.multiplyMatrices(_inv, o.matrixWorld);
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(_rel);
    for (const k of Object.keys(g.attributes)) if (!KEEP_ATTRS.includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.morphAttributes = {};
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material).push(g);
    o.parent.remove(o);
  }
  for (const [mat, geos] of buckets) {
    const m = new THREE.Mesh(mergeGeometries(geos), mat);
    m.castShadow = cast;
    m.receiveShadow = receive;
    root.add(m);
  }
  return root;
}
