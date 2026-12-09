// 程序化贴图：石面 / 砖墙 / 木板 / 木纹 / 鱼鳞瓦 / 条纹布 / 岩层。
// 全部在 canvas 上逐像素生成，四边无缝平铺；每种只生成一次，所有材质共用同一份。
// 颜色贴图是接近白色的灰度细节，和材质自己的 color 相乘：建筑开裂变暗（color.multiplyScalar）、
// 碎块粒子取色（m.color）、实例色差（setColorAt）、顶点 AO 都照旧生效。
// 每张颜色贴图配一张由同一高度场算出来的法线贴图，砖缝、板缝、瓦片下沿才有立体感。
import * as THREE from 'three';
import { mulberry32 } from '../util.js';

// 一张贴图对应的世界尺寸（wrapCylinderUV / 手写 uv 按这个尺寸铺，砖和瓦片大小才统一）
export const BRICK_TILE = [2.16, 1.7]; // 4 列 × 8 行砖，单块约 0.54 × 0.21
export const SHINGLE_TILE = [2.4, 1.32]; // 8 列 × 6 行瓦，单片约 0.3 × 0.22

const fract = (x) => x - Math.floor(x);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (t) => t * t * (3 - 2 * t);
const sstep = (a, b, x) => smooth(clamp01((x - a) / (b - a)));

// 可平铺值噪声：gx × gy 个格点，(u, v) 每过 1 首尾相接
function lattice(gx, gy, r) {
  const a = new Float32Array(gx * gy);
  for (let i = 0; i < a.length; i++) a[i] = r();
  return (u, v) => {
    const x = fract(u) * gx, y = fract(v) * gy;
    const x0 = Math.min(gx - 1, Math.floor(x)), y0 = Math.min(gy - 1, Math.floor(y));
    const x1 = (x0 + 1) % gx, y1 = (y0 + 1) % gy;
    const fx = smooth(x - x0), fy = smooth(y - y0);
    const top = a[y0 * gx + x0] + (a[y0 * gx + x1] - a[y0 * gx + x0]) * fx;
    const bot = a[y1 * gx + x0] + (a[y1 * gx + x1] - a[y1 * gx + x0]) * fx;
    return top + (bot - top) * fy;
  };
}

function fbm(r, gx, gy, octaves) {
  const layers = [];
  for (let k = 0; k < octaves; k++) layers.push(lattice(gx << k, gy << k, r));
  return (u, v) => {
    let s = 0, amp = 1, n = 0;
    for (const l of layers) { s += l(u, v) * amp; n += amp; amp *= 0.5; }
    return s / n;
  };
}

export const textureStats = { ms: 0, count: 0 }; // 生成耗时，调试用
globalThis.__hmTextures = textureStats;

// fn(u, v, rgb) 往 rgb 写颜色（0..1）并返回高度（约 0..1）。画布往下 = 纹理 v 减小（CanvasTexture 默认 flipY）。
function bake(size, strength, fn) {
  const t0 = performance.now();
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  const colorCanvas = mk(), normalCanvas = mk();
  const cg = colorCanvas.getContext('2d'), ng = normalCanvas.getContext('2d');
  const ci = cg.createImageData(size, size), ni = ng.createImageData(size, size);
  const H = new Float32Array(size * size), C = new Float32Array(size * size * 3), rgb = [1, 1, 1];
  let sum = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      rgb[0] = rgb[1] = rgb[2] = 1;
      H[i] = fn((x + 0.5) / size, (y + 0.5) / size, rgb);
      C[i * 3] = rgb[0]; C[i * 3 + 1] = rgb[1]; C[i * 3 + 2] = rgb[2];
      sum += rgb[0] + rgb[1] + rgb[2];
    }
  }
  // 平均亮度低于目标时，朝白色按比例压缩对比度（不截断高光，细节都还在），材质整体不会被贴图压暗太多；
  // 砖缝、板缝的立体感主要靠法线贴图，不靠把颜色压黑
  const mean = sum / (size * size * 3), s = mean < bakeTarget ? (1 - bakeTarget) / (1 - mean) : 1;
  for (let i = 0; i < size * size; i++) {
    for (let c = 0; c < 3; c++) ci.data[i * 4 + c] = clamp01(1 - (1 - C[i * 3 + c]) * s) * 255;
    ci.data[i * 4 + 3] = 255;
  }
  textureStats.maps = textureStats.maps || [];
  textureStats.maps.push({ size, mean: +mean.toFixed(3), squash: +s.toFixed(2) });
  const k = (strength * size) / 512; // 斜率按每个 uv 单位算，换分辨率手感不变
  for (let y = 0; y < size; y++) {
    const yu = ((y - 1 + size) % size) * size, yd = ((y + 1) % size) * size, row = y * size;
    for (let x = 0; x < size; x++) {
      const xl = (x - 1 + size) % size, xr = (x + 1) % size;
      const nx = -(H[row + xr] - H[row + xl]) * k, ny = (H[yd + x] - H[yu + x]) * k;
      const l = Math.hypot(nx, ny, 1), i = (row + x) * 4;
      ni.data[i] = (nx / l * 0.5 + 0.5) * 255; ni.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; ni.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; ni.data[i + 3] = 255;
    }
  }
  cg.putImageData(ci, 0, 0);
  ng.putImageData(ni, 0, 0);
  const map = new THREE.CanvasTexture(colorCanvas), normal = new THREE.CanvasTexture(normalCanvas);
  map.colorSpace = THREE.NoColorSpace; // 当线性系数直接相乘：0.9 就是暗 10%，不会再被 sRGB 解码压成 0.79
  for (const t of [map, normal]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }
  textureStats.ms += performance.now() - t0;
  textureStats.count++;
  return { map, normal };
}

const MAKERS = {
  // 铺地石：大块起伏 + 细麻点 + 零星小坑和发丝裂纹；整体偏亮，地面不会变灰
  stone() {
    const r = mulberry32(101);
    const big = fbm(r, 4, 4, 5), fine = fbm(r, 24, 24, 2), pits = lattice(40, 40, r), crack = fbm(r, 3, 3, 4);
    return bake(512, 2.4, (u, v, c) => {
      const a = big(u, v), b = fine(u, v);
      const p = sstep(0.8, 0.92, pits(u, v));
      const vein = 1 - sstep(0.004, 0.02, Math.abs(crack(u, v) - 0.5));
      const g = 0.93 + 0.16 * (a - 0.5) + 0.08 * (b - 0.5) - 0.14 * p - 0.1 * vein;
      c[0] = g; c[1] = g * 0.99; c[2] = g * 0.97;
      return 0.6 * a + 0.25 * b - 0.3 * p - 0.15 * vein;
    });
  },
  // 横向木板 6 块：每块自己的深浅、年轮相位和一道端头接缝，接缝两边各一颗钉子
  planks() {
    const r = mulberry32(202), ROWS = 6;
    const grain = fbm(r, 2, 24, 3), fiber = lattice(6, 192, r);
    const shade = [], seam = [], phase = [];
    for (let k = 0; k < ROWS; k++) { shade.push(0.8 + 0.2 * r()); seam.push(r()); phase.push(r() * 10); }
    return bake(512, 3, (u, v, c) => {
      const y = v * ROWS, k = Math.min(ROWS - 1, Math.floor(y)), t = y - k;
      const ring = 0.5 + 0.5 * Math.sin((t * 1.5 + grain(u, v) * 6 + phase[k]) * Math.PI * 2);
      const f = fiber(u, v);
      const du = Math.abs(fract(u - seam[k] + 0.5) - 0.5);
      const bevel = sstep(0.003, 0.014, Math.min(Math.min(t, 1 - t) / ROWS, du));
      const nail = 1 - sstep(0.004, 0.0075, Math.hypot(du - 0.03, (t - 0.5) / ROWS));
      const g = shade[k] * (0.84 + 0.12 * ring + 0.08 * (f - 0.5)) * (0.5 + 0.5 * bevel) * (1 - 0.45 * nail);
      c[0] = c[1] = c[2] = g;
      return bevel * (0.88 + 0.08 * ring) + 0.04 * f + 0.12 * nail;
    });
  },
  // 不分块的木纹：立柱、木箱框这类细长件用
  grain() {
    const r = mulberry32(303), warp = fbm(r, 2, 8, 3), fiber = lattice(4, 96, r);
    return bake(256, 1.6, (u, v, c) => {
      const ring = 0.5 + 0.5 * Math.sin((v * 7 + warp(u, v) * 4) * Math.PI * 2), f = fiber(u, v);
      const g = 0.82 + 0.12 * ring + 0.1 * (f - 0.5);
      c[0] = c[1] = c[2] = g;
      return 0.6 * ring + 0.3 * f;
    });
  },
  // 错缝砖墙，砖缝宽度按世界尺寸算（BRICK_TILE），砖角偶尔磕掉一小块
  bricks() {
    const r = mulberry32(404), COLS = 4, ROWS = 8, [W, HH] = BRICK_TILE;
    const n = fbm(r, 8, 8, 4), chips = lattice(32, 32, r);
    const shade = Array.from({ length: COLS * ROWS }, () => 0.8 + 0.2 * r());
    return bake(512, 3, (u, v, c) => {
      const y = v * ROWS, row = Math.min(ROWS - 1, Math.floor(y)), t = y - row;
      const x = u * COLS + (row % 2) * 0.5, s = fract(x), col = Math.floor(x) % COLS;
      const ew = Math.min((Math.min(t, 1 - t) / ROWS) * HH, (Math.min(s, 1 - s) / COLS) * W);
      const chip = sstep(0.72, 0.8, chips(u, v)) * (1 - sstep(0.03, 0.06, ew));
      const m = sstep(0.012, 0.035, ew) * (1 - chip);
      const d = n(u, v);
      const g = m * shade[row * COLS + col] * (0.88 + 0.2 * (d - 0.5)) + (1 - m) * 0.6;
      c[0] = g; c[1] = g * 0.98; c[2] = g * 0.95;
      return m * (0.85 + 0.15 * d);
    });
  },
  // 鱼鳞瓦：错缝，下沿是圆弧；每片上半截被上一排压着偏暗，下沿底下一道阴影
  shingles() {
    const r = mulberry32(505), COLS = 8, ROWS = 6;
    const n = fbm(r, 8, 8, 3);
    const shade = Array.from({ length: COLS * ROWS }, () => 0.82 + 0.18 * r());
    const len = Array.from({ length: COLS * ROWS }, () => 0.9 + 0.08 * r());
    return bake(512, 3, (u, v, c) => {
      const y = v * ROWS, row = Math.min(ROWS - 1, Math.floor(y)), t = y - row;
      const x = u * COLS + (row % 2) * 0.5, s = fract(x), id = row * COLS + (Math.floor(x) % COLS);
      const tb = len[id] * (1 - 0.22 * (2 * s - 1) ** 2);
      const d = n(u, v);
      if (t > tb) { const g = 0.42 + 0.1 * d; c[0] = c[1] = c[2] = g; return 0.2; }
      const q = t / tb, side = sstep(0, 0.035, Math.min(s, 1 - s));
      const g = shade[id] * (0.86 + 0.14 * d) * (0.68 + 0.32 * sstep(0, 0.45, q)) * (0.6 + 0.4 * side);
      c[0] = c[1] = c[2] = g;
      return (0.3 + 0.7 * q) * (0.7 + 0.3 * side) + 0.05 * d;
    });
  },
  // 遮阳篷条纹布：8 道深浅相间，每道中间微微鼓起
  cloth() {
    const r = mulberry32(606), n = lattice(96, 96, r);
    return bake(256, 1.2, (u, v, c) => {
      const x = u * 8, k = Math.floor(x) % 2, s = fract(x), w = n(u, v);
      const g = (k ? 1 : 0.66) * (0.92 + 0.08 * Math.sin(s * Math.PI)) * (0.95 + 0.05 * w);
      c[0] = c[1] = c[2] = g;
      return 0.5 * Math.sin(s * Math.PI) + 0.05 * w;
    });
  },
  // 岩层：5 道被扭曲的水平层理，每层顶上一道棱，一张对应 3 × 3 世界单位
  rock() {
    const r = mulberry32(707), BANDS = 5;
    const warp = fbm(r, 3, 3, 3), det = fbm(r, 12, 12, 4);
    const shade = Array.from({ length: BANDS }, () => 0.88 + 0.12 * r());
    return bake(512, 2.6, (u, v, c) => {
      const b = v * BANDS + (warp(u, v) - 0.5) * 1.6;
      const k = ((Math.floor(b) % BANDS) + BANDS) % BANDS, f = fract(b);
      const ledge = sstep(0, 0.2, f), d = det(u, v);
      const g = shade[k] * (0.97 + 0.2 * (d - 0.5)) * (0.82 + 0.18 * ledge);
      c[0] = g; c[1] = g * 0.98; c[2] = g * 0.97;
      return 0.5 * ledge + 0.5 * d;
    });
  },
};

// 每张贴图的目标平均亮度（线性系数）：地面石材要亮，木头 / 瓦片可以暗一点、多留些对比度
const TARGET = { stone: 0.94, rock: 0.9, bricks: 0.9, planks: 0.86, grain: 0.88, shingles: 0.86, cloth: 0.88 };
let bakeTarget = 0.88;
const cache = {};
// 展开到 clay() 的参数里：clay(color, { roughness, ...surface('planks', 0.8) })
export function surface(name, normal = 1) {
  if (!cache[name]) { bakeTarget = TARGET[name] ?? 0.88; cache[name] = MAKERS[name](); }
  const t = cache[name];
  return { map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(normal, normal) };
}

// 按比例缩放几何体的 uv（swap 先交换 u / v：横向木板转成竖向，比如门板）
export function scaleUV(geo, su, sv, swap = false) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    let u = uv.getX(i), v = uv.getY(i);
    if (swap) [u, v] = [v, u];
    uv.setXY(i, u * su, v * sv);
  }
  uv.needsUpdate = true;
  return geo;
}

// 圆柱 / 圆台：侧面按世界尺寸铺（绕一圈取整数张，接缝对得上），上下盖按 xz 平面投影。要在改顶点之前调用。
export function wrapCylinderUV(geo, tileU, tileV) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const R = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2, h = bb.max.y - bb.min.y;
  const su = Math.max(1, Math.round((2 * Math.PI * R) / tileU)), sv = h / tileV;
  const uv = geo.attributes.uv, p = geo.attributes.position, n = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(n.getY(i)) > 0.999) uv.setXY(i, p.getX(i) / tileU, p.getZ(i) / tileV);
    else uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
  return geo;
}

// InstancedMesh 共用一张贴图时，每个实例按自己的位置把 uv 平移一段，相邻的砖 / 石块不会长得一模一样
const INST_UV = `#include <uv_vertex>
#ifdef USE_INSTANCING
  vec2 hmUvOff = fract(instanceMatrix[3].xz * 0.3713 + instanceMatrix[3].y * 0.217);
  #ifdef USE_MAP
    vMapUv += hmUvOff;
  #endif
  #ifdef USE_NORMALMAP
    vNormalMapUv += hmUvOff;
  #endif
#endif`;
export function jitterInstanceUV(mat) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, renderer) => {
    prev.call(mat, shader, renderer);
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', INST_UV);
  };
  mat.customProgramCacheKey = () => `${prevKey}|hm-inst-uv`;
  return mat;
}
