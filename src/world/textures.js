// 程序化贴图：石面 / 木板 / 木纹 / 岩层。
// 全部在 canvas 上逐像素生成，四边无缝平铺；每种只生成一次，所有材质共用同一份。
// 颜色贴图是接近白色的灰度细节，和材质自己的 color 相乘；
// 碎块粒子取色（m.color）、实例色差（setColorAt）、顶点 AO 都照旧生效。
// 每张颜色贴图配一张由同一高度场算出的法线贴图，石面起伏、板缝和木纹因此有立体感。
import * as THREE from 'three';
import { mulberry32 } from '../util.js';

const fract = (x) => x - Math.floor(x);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (t) => t * t * (3 - 2 * t);
const sstep = (a, b, x) => smooth(clamp01((x - a) / (b - a)));

// 可平铺值噪声：gx × gy 个格点，(u, v) 每过 1 首尾相接
export function lattice(gx, gy, r) {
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

export const FELT_SPAN = 8;
let feltCanvas;
const makeCanvas=size=>typeof document==='undefined' ? new OffscreenCanvas(size,size) : document.createElement('canvas');

export function feltTile() {
  if (feltCanvas) return feltCanvas;
  const size = 512, canvas = makeCanvas(size);
  canvas.width = canvas.height = size;
  const brush = canvas.getContext('2d');
  const random = mulberry32(6751);
  const direction = lattice(12, 12, random);
  brush.fillStyle = '#808080';
  brush.fillRect(0, 0, size, size);
  brush.lineCap = 'round';
  for (const [batches, width, opacity, length] of [[32, 2.3, .09, 7], [48, 1, .22, 9], [6, .9, .43, 14]]) {
    brush.lineWidth = width;
    brush.globalAlpha = opacity;
    const margin = length + width;
    for (let batch = 0; batch < batches; batch++) {
      brush.strokeStyle = batch % 2 ? '#ffffff' : '#000000';
      brush.beginPath();
      for (let fiber = 0; fiber < 512; fiber++) {
        const startX = margin + random() * size, startY = margin + random() * size;
        const grain = direction(startX / size, startY / size);
        const angle = Math.PI * (2 * grain + .55 * random());
        const span = length * (.45 + .55 * random()), curl = random() - .5;
        const dx = span * Math.cos(angle), dy = span * Math.sin(angle);
        for (let rootX = startX; rootX >= -margin; rootX -= size) {
          for (let rootY = startY; rootY >= -margin; rootY -= size) {
            brush.moveTo(rootX, rootY);
            brush.quadraticCurveTo(rootX + dx * .5 - dy * curl, rootY + dy * .5 + dx * curl, rootX + dx, rootY + dy);
          }
        }
      }
      brush.stroke();
    }
  }
  feltCanvas = canvas;
  return canvas;
}

export const textureStats = { ms: 0, count: 0 }; // 生成耗时，调试用
globalThis.__hmTextures = textureStats;

// fn(u, v, rgb) 往 rgb 写颜色（0..1）并返回高度（约 0..1）。画布往下 = 纹理 v 减小（CanvasTexture 默认 flipY）。
function bake(size, strength, fn) {
  const t0 = performance.now();
  const mk = () => { const c = makeCanvas(size); c.width = c.height = size; return c; };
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
  lapis() {
    const random = mulberry32(2831);
    const bed = fbm(random, 4, 5, 5), wash = fbm(random, 8, 14, 3);
    const grit = lattice(112, 112, random), chips = lattice(48, 36, random);
    const crystals = lattice(64, 72, random), ore = fbm(random, 3, 3, 4);
    return bake(512, 1.65, (east, north, rgb) => {
      const cloud = bed(east, north) - .5;
      const brush = wash(east + .09 * cloud, north - .24 * cloud) - .5;
      const fleck = grit(east, north) - .5;
      const pit = sstep(.76, .94, chips(east, north) + .08 * fleck);
      const deposit = ore(east + brush * .14, north + cloud * .16);
      const line = 1 - sstep(.003, .02, Math.abs(deposit - .56));
      const vein = line * sstep(-.08, .22, cloud + .5 * brush);
      const glint = sstep(.81, .95, crystals(east, north) + fleck * .11) * sstep(.39, .68, deposit);
      const tone = .79 + .59 * cloud + .29 * brush + .12 * fleck - .18 * pit;
      rgb[0] = tone - .14 * brush + .23 * vein + .6 * glint;
      rgb[1] = tone + .09 * brush + .17 * vein + .36 * glint;
      rgb[2] = tone - .27 * cloud + .05 + .09 * vein - .16 * glint;
      return .52 * cloud + .19 * brush + .035 * fleck - .17 * pit + .034 * vein + .08 * glint;
    });
  },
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

// 每张贴图的目标平均亮度（线性系数）：地面石材要亮，木头可以暗一点、多留些对比度
const TARGET = { lapis: 0.79, stone: 0.94, rock: 0.9, planks: 0.86, grain: 0.88 };
let bakeTarget = 0.88;
const cache = {};
export function acceptSurface(data) {
  function unpack(image) {
    const canvas=makeCanvas(image.width);
    canvas.width=image.width;
    canvas.height=image.height;
    canvas.getContext('2d').drawImage(image,0,0);
    image.close();
    return canvas;
  }
  if (data.name==='felt') {
    feltCanvas ??= unpack(data.image);
    return;
  }
  if (cache[data.name]) return;
  const map=new THREE.CanvasTexture(unpack(data.map)), normal=new THREE.CanvasTexture(unpack(data.normal));
  for (const texture of [map,normal]) {
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.anisotropy=4;
  }
  cache[data.name]={map,normal};
}
// 展开到 clay() 的参数里：clay(color, { roughness, ...surface('planks', 0.8) })
export function surface(name, normal = 1) {
  if (!cache[name]) { bakeTarget = TARGET[name] ?? 0.88; cache[name] = MAKERS[name](); }
  const t = cache[name];
  return { map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(normal, normal) };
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
