// 天空渐变穹顶、灯光（暖金太阳 + 冷色半球光 + 轮廓补光）、岛下漂浮云海
import * as THREE from 'three';
import { PALETTE, ISLAND } from '../config.js';
import { mulberry32, range } from '../util.js';

export function createSky(scene) {
  scene.background = new THREE.Color(PALETTE.skyHorizon);
  const S = ISLAND.scale;
  scene.fog = new THREE.Fog(PALETTE.fog, 42 * S, 130 * S);

  // 镜头俯角 48°，画面里能看到的"天空"其实是岛下方的深空，因此渐变按视线俯角映射
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(320, 40, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTop: { value: new THREE.Color(PALETTE.skyTop) },
        uMid: { value: new THREE.Color(PALETTE.skyMid) },
        uLow: { value: new THREE.Color(PALETTE.skyHorizon) },
        uSun: { value: new THREE.Vector3(-0.35, 0.6, 0.72).normalize() },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop, uMid, uLow, uSun;
        varying vec3 vDir;
        void main() {
          float h = vDir.y;
          vec3 c = mix(uLow, uMid, smoothstep(-0.95, -0.58, h));
          c = mix(c, uTop, smoothstep(-0.62, -0.2, h));
          float sunGlow = pow(max(dot(normalize(vDir), uSun), 0.0), 6.0);
          c += vec3(1.0, 0.82, 0.55) * sunGlow * 0.18;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  scene.add(dome);

  // —— 灯光 ——
  // 环境贴图（main.js 的 scene.environment）已经补了一部分漫反射，半球光相应调低，避免整体过曝
  const hemi = new THREE.HemisphereLight(PALETTE.hemiSky, PALETTE.hemiGround, 0.62);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(PALETTE.sun, 3.55); // 太阳压低后地面受光少一点，强度略补
  sun.position.set(-7, 17, 11); // 仰角 57° → 52°：俯视角下影子能从物体旁边露出来
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  const span = 13.6 * S; // 收紧到岛的外接圆（半径约 24.4）再留一点边，阴影贴图精度提高约 25%
  sc.left = -span; sc.right = span; sc.top = span; sc.bottom = -span;
  sc.near = 2; sc.far = 60 * S;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012; // 原来 0.025 把影子推离物体，底部露亮缝
  sun.shadow.radius = 2.5; // PCF 软化半径（r187 已去掉 PCFSoftShadowMap）；太大会把贴地那一段糊掉
  scene.add(sun, sun.target);

  const rim = new THREE.DirectionalLight(PALETTE.rim, 0.9);
  rim.position.set(-12, 7, -14);
  scene.add(rim);

  // —— 云海：低多边形蓬松云团，顶部柔白、底部淡紫 ——
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  const white = new THREE.Color(PALETTE.cloud);
  const shade = new THREE.Color(PALETTE.cloudShade);
  const p = puffGeo.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    c.copy(shade).lerp(white, THREE.MathUtils.smoothstep(p.getY(i), -0.9, 0.5));
    c.toArray(colors, i * 3);
  }
  puffGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const cloudMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    flatShading: true,
    emissive: '#f3ecff',
    emissiveIntensity: 0.22,
  });

  // 所有云团的蓬松球合并为一个 InstancedMesh（1 次 draw call），每帧按云团漂移重算实例矩阵
  const r = mulberry32(77);
  const clouds = [];
  let count = 0;
  const tmpM = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pv = new THREE.Vector3();
  const sv = new THREE.Vector3();
  for (let i = 0; i < 30; i++) {
    const puffs = 3 + Math.floor(r() * 4);
    const parts = [];
    for (let j = 0; j < puffs; j++) {
      const s = range(0.9, 1.8, r) * (j === 0 ? 1.3 : 1);
      sv.set(s, s * range(0.6, 0.8, r), s * range(0.8, 1.1, r));
      pv.set((j - puffs / 2) * range(0.9, 1.3, r), range(-0.2, 0.4, r), range(-0.6, 0.6, r));
      q.setFromEuler(e.set(r() * 6, r() * 6, r() * 6));
      parts.push(new THREE.Matrix4().compose(pv, q, sv));
    }
    const far = i >= 22;
    const ang = r() * Math.PI * 2;
    const rad = (far ? range(42, 70, r) : range(6, 40, r)) * S;
    const baseY = (far ? range(-16, -11, r) : range(-10, -3, r)) * S;
    const pos = new THREE.Vector3(Math.sin(ang) * rad, baseY, Math.cos(ang) * rad);
    const scale = far ? range(2.2, 3.4, r) : range(0.9, 2.1, r);
    const rot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * Math.PI);
    clouds.push({ pos, scale, rot, parts, first: count, baseY, speed: range(0.25, 0.7, r), phase: r() * 6.28 });
    count += parts.length;
  }
  const cloudMesh = new THREE.InstancedMesh(puffGeo, cloudMat, count);
  cloudMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cloudMesh.frustumCulled = false;
  scene.add(cloudMesh);

  const _m = new THREE.Matrix4();
  function update(dt, t) {
    for (const cl of clouds) {
      cl.pos.x += cl.speed * dt;
      if (cl.pos.x > 60) cl.pos.x = -60;
      cl.pos.y = cl.baseY + Math.sin(t * 0.25 + cl.phase) * 0.18;
      tmpM.compose(cl.pos, cl.rot, sv.setScalar(cl.scale));
      for (let j = 0; j < cl.parts.length; j++) {
        cloudMesh.setMatrixAt(cl.first + j, _m.multiplyMatrices(tmpM, cl.parts[j]));
      }
    }
    cloudMesh.instanceMatrix.needsUpdate = true;
  }
  update(0, 0);

  return { sun, hemi, rim, update, dome, clouds: cloudMesh };
}
