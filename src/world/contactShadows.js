// 接触阴影：所有物理刚体脚下，以及建筑 / 蘑菇 / 炼金锅底下，各垫一张暗片。
// 原因：俯视角下太阳投影大多被物体自己挡住，normalBias 又让影子和物体底部之间露一条亮缝，物体看着是浮的。
// 暗片按“到底面轮廓的距离”衰减：轮廓上最深（贴地那条暗线），往外 spread 距离内淡出；轮廓是圆角矩形（圆角 = 半宽时就是圆）。
// 离地越高，轮廓越小、暗部越散越淡（跳起 / 被击飞时能看出会落在哪）。全部走一个 InstancedMesh，只多 1 次 draw call。
// 另：groundAO(mat) 给建筑这类静态物体的材质加“越贴地越暗”的墙根压暗。
import * as THREE from 'three';
import { ISLAND } from '../config.js';

const MAX = 192;
const LIFT = 0.04; // 地砖顶面有约 ±0.03 的高低差，抬一点，避免被砖面吃掉
const FADE_H = 3.2; // 离地这么高时完全消失

const vertexShader = /* glsl */ `
attribute vec4 aShape; // 浓度, 轮廓半宽 x, 半宽 z, 圆角半径（世界单位）
varying vec2 vL;
varying vec2 vHs;
varying vec4 vShape;
void main() {
  vec4 p = vec4(position, 1.0);
  vec2 hs = vec2(0.5);
  #ifdef USE_INSTANCING
    hs = 0.5 * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz));
    p = instanceMatrix * p;
  #endif
  vL = position.xz * 2.0 * hs; // 片内局部坐标，世界单位
  vHs = hs;
  vShape = aShape;
  gl_Position = projectionMatrix * modelViewMatrix * p;
}`;

const fragmentShader = /* glsl */ `
uniform float uStrength;
varying vec2 vL;
varying vec2 vHs;
varying vec4 vShape;
void main() {
  vec2 b = vShape.yz;
  float rr = min(vShape.w, min(b.x, b.y));
  vec2 q = abs(vL) - (b - rr);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rr; // 到底面轮廓的有符号距离
  float spread = max(1e-3, min(vHs.x - b.x, vHs.y - b.y));
  float f = 1.0 - clamp(d / spread, 0.0, 1.0);
  float a = f * f * vShape.x * uStrength;
  if (a < 0.003) discard;
  gl_FragColor = vec4(0.04, 0.03, 0.07, a); // 略带冷色，和天空补光的阴影色一致
}`;

// statics(): 每帧返回 [{ x, z, yaw, hx, hz, rr, spread, a }]（建筑塌了就不再返回它）
export function createContactShadows(scene, physics, { statics = () => [], strength = 0.55 } = {}) {
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shape = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  shape.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aShape', shape);
  const mat = new THREE.ShaderMaterial({
    vertexShader, fragmentShader,
    uniforms: { uStrength: { value: strength } },
    transparent: true, depthWrite: false, toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, MAX);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = false;
  mesh.renderOrder = -1; // 先于水面、粒子这些透明物体画
  mesh.name = 'contactShadows';
  mesh.count = 0;
  scene.add(mesh);

  const m4 = new THREE.Matrix4(), sv = new THREE.Vector3();
  let n = 0;
  function put(x, z, g, yaw, hx, hz, rr, spread, a) {
    if (n >= MAX || a <= 0.01) return;
    m4.makeRotationY(yaw);
    m4.scale(sv.set(2 * (hx + spread), 1, 2 * (hz + spread)));
    m4.setPosition(x, g + LIFT, z);
    mesh.setMatrixAt(n, m4);
    shape.setXYZW(n, a, hx, hz, rr);
    n++;
  }

  function update() {
    n = 0;
    for (const b of physics.bodies) {
      if (b.fallen || b.offIsland || !b.supported || b.userData?.noContactShadow) continue;
      const g = physics.groundAt(b.pos.x, b.pos.z);
      if (!(g > -Infinity)) continue;
      const k = 1 - Math.min(1, Math.max(0, b.pos.y - g) / FADE_H);
      const core = b.radius * 0.9 * k;
      const spread = 0.22 + 0.55 * b.radius + 0.5 * b.radius * (1 - k);
      put(b.pos.x, b.pos.z, g, 0, core, core, core, spread, k * k * (b.inWater ? 0.5 : 1));
    }
    for (const s of statics()) {
      const g = physics.groundAt(s.x, s.z);
      if (g > -Infinity) put(s.x, s.z, g, s.yaw ?? 0, s.hx, s.hz, s.rr ?? 0, s.spread ?? 0.6, s.a ?? 1);
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    shape.needsUpdate = true;
  }

  return { mesh, update, get count() { return n; } };
}

// 墙根压暗：世界高度越接近地面越暗（h 以内从 1 - k 过渡到 1）。和材质原有的 onBeforeCompile 叠加。
export function groundAO(mat, h = 0.6, k = 0.4) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey();
  const y0 = (ISLAND.topY ?? 0).toFixed(3), y1 = ((ISLAND.topY ?? 0) + h).toFixed(3), lo = (1 - k).toFixed(3);
  mat.onBeforeCompile = (shader, renderer) => {
    prev.call(mat, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vHmWy;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  {
    vec4 hmP = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      hmP = instanceMatrix * hmP;
    #endif
    vHmWy = (modelMatrix * hmP).y;
  }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vHmWy;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  diffuseColor.rgb *= mix(${lo}, 1.0, smoothstep(${y0}, ${y1}, vHmWy));`);
  };
  mat.customProgramCacheKey = () => `${prevKey}|hm-ground-ao-${h}-${k}`;
  return mat;
}
