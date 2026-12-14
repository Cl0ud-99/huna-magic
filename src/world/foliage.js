// 植被几何体与风：草簇（6 片弯曲草叶）、小花（茎叶和花头分成两个几何体，花头按实例上色），共用一个风场 uniform。
// 几何体都只生成一次；顶点色从根部 0.74 渐亮到叶尖 1，和 InstancedMesh 的 setColorAt 相乘。
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../util.js';

export const WIND = { value: 0 }; // 秒；world.update 里推进

const meadowDark = new THREE.Color('#4f995a');
const meadowLight = new THREE.Color('#a1ce72');

export function meadowGrowth(worldX, worldZ) {
  const broad = Math.sin(0.49 * worldX + 0.31 * worldZ) * Math.cos(0.52 * worldZ - 0.16 * worldX);
  const fine = Math.sin(1.31 * worldX - 0.47 * worldZ) * Math.sin(1.66 * worldZ + 0.6 * worldX);
  return 0.5 + 0.34 * broad + 0.16 * fine;
}

export function meadowColor(target, worldX, worldZ) {
  return target.copy(meadowLight).lerp(meadowDark, meadowGrowth(worldX, worldZ));
}

function paint(geo, r, g = r, b = r) {
  const n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = r; a[i * 3 + 1] = g; a[i * 3 + 2] = b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}

// 一片草叶：沿 +y 长、向 +z 弯，越往上越窄，叶尖收成一点
function blade(h, w, bend) {
  const SEG = 2, pos = [], col = [], idx = [];
  for (let j = 0; j <= SEG; j++) {
    const t = j / SEG, y = t * h, z = t * t * bend, hw = (w / 2) * (1 - t) ** 0.8, c = 0.74 + 0.26 * t;
    pos.push(-hw, y, z, hw, y, z);
    col.push(c, c, c, c, c, c);
  }
  for (let j = 0; j < SEG; j++) { const a = j * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

let clump = null, stem = null, head = null;

// 草簇：6 片高矮不一的草叶向外散开，高约 0.2–0.37
export function grassClump() {
  if (clump) return clump;
  const r = mulberry32(909), parts = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + r() * 0.7;
    const g = blade(0.2 + r() * 0.17, 0.065 + r() * 0.04, 0.05 + r() * 0.09);
    g.rotateX(0.12 + r() * 0.25);
    g.rotateY(a);
    g.translate(Math.sin(a) * 0.025, 0, Math.cos(a) * 0.025);
    parts.push(g);
  }
  return (clump = mergeGeometries(parts));
}

// 花茎 + 根部两片小叶（绿色材质）
export function flowerStem() {
  if (stem) return stem;
  const s = paint(new THREE.CylinderGeometry(0.007, 0.01, 0.17, 4, 1).translate(0, 0.085, 0), 0.85);
  s.deleteAttribute('uv');
  const l1 = blade(0.08, 0.035, 0.04).rotateX(0.7);
  const l2 = blade(0.07, 0.03, 0.04).rotateX(0.7).rotateY(Math.PI * 0.9);
  return (stem = mergeGeometries([s, l1, l2]));
}

// 花头：5 片花瓣（顶点色 1，按实例上色）+ 偏暖的花心
export function flowerHead() {
  if (head) return head;
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = new THREE.SphereGeometry(0.026, 6, 4).scale(1, 0.4, 1).translate(Math.sin(a) * 0.028, 0.172, Math.cos(a) * 0.028);
    p.deleteAttribute('uv');
    parts.push(paint(p, 1));
  }
  const c = new THREE.SphereGeometry(0.017, 6, 4).translate(0, 0.18, 0);
  c.deleteAttribute('uv');
  parts.push(paint(c, 1, 0.82, 0.3));
  return (head = mergeGeometries(parts));
}

// 随风摆动：在实例变换之后（网格放在原点，等于世界空间）按离实例原点的高度平方偏移，
// 同一阵风方向一致；相位按实例位置错开，草和同一株花的茎、花头步调一致
export function windy(mat, k = 0.45) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, renderer) => {
    prev.call(mat, shader, renderer);
    shader.uniforms.hmWind = WIND;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float hmWind;')
      .replace('#include <project_vertex>', `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
  vec3 hmO = instanceMatrix[3].xyz;
#else
  vec3 hmO = vec3( 0.0 );
#endif
{
  float hmH = max( mvPosition.y - hmO.y, 0.0 );
  float hmS = sin( hmWind * 1.9 + hmO.x * 0.55 + hmO.z * 0.4 ) + 0.35 * sin( hmWind * 3.3 + hmO.x * 1.7 - hmO.z );
  mvPosition.xz += vec2( 0.8, 0.45 ) * hmS * hmH * hmH * ${k.toFixed(3)};
}
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`);
  };
  mat.customProgramCacheKey = () => `${prevKey}|hm-wind-${k}`;
  return mat;
}
