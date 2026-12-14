// 中央浅水喷泉池：池底池壁、圆环池沿、戴迷你法师帽的石雕喷水口、动态波纹水面
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PALETTE, ISLAND } from '../config.js';
import { clay, mulberry32, range, mergeStatic, bakeAO } from '../util.js';
import { surface, jitterInstanceUV } from './textures.js';

const MAX_RIPPLES = 6;

export function createFountain(scene, physics, particles) {
  const r = mulberry32(99);
  const R = ISLAND.poolRadius;

  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 48), clay('#5c8d92', { roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = ISLAND.poolFloorY - 0.02;
  floor.receiveShadow = true;
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, 0.36, 48, 1, true),
    clay(PALETTE.poolStone, { side: THREE.BackSide, roughness: 0.9 }),
  );
  wall.position.y = -0.1;
  wall.receiveShadow = true;
  scene.add(floor, wall);

  // 池沿：16 块圆角石
  const rimR = (R + ISLAND.rimOuter) / 2;
  const rim = new THREE.InstancedMesh(bakeAO(new RoundedBoxGeometry(1.0, 0.3, 0.42, 2, 0.09), (x, y) => 0.55 + 0.45 * THREE.MathUtils.smoothstep(y, -0.15, 0.12)),
    jitterInstanceUV(clay('#ffffff', { roughness: 0.8, vertexColors: true, ...surface('stone', 0.8) })), 16); // 顶点 AO：贴地处和石块之间压暗
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    dummy.position.set(Math.sin(a) * rimR, ISLAND.rimY - 0.15 + range(-0.01, 0.015, r), Math.cos(a) * rimR);
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    rim.setMatrixAt(i, dummy.matrix);
    rim.setColorAt(i, col.set(PALETTE.stoneC).offsetHSL(0, 0, range(-0.04, 0.02, r)));
  }
  rim.castShadow = true;
  rim.receiveShadow = true;
  scene.add(rim);

  // 石雕：底座 → 柱 → 承水盘 → 小法师胸像 + 迷你法师帽
  const statue = new THREE.Group();
  const stone = clay(PALETTE.statue, { roughness: 0.75 });
  const hatStone = clay(PALETTE.statueHat, { roughness: 0.7 });
  const add = (geo, mat, y, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.y = y;
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    statue.add(m);
    return m;
  };
  add(new THREE.CylinderGeometry(0.85, 0.95, 0.32, 12), stone, -0.12);
  add(new THREE.CylinderGeometry(0.3, 0.42, 0.95, 10), stone, 0.5);
  add(new THREE.CylinderGeometry(0.95, 0.42, 0.28, 18), stone, 1.06);
  const bowlWater = add(new THREE.CircleGeometry(0.84, 24), clay(PALETTE.waterShallow, { roughness: 0.2, emissive: '#1f9fb0', emissiveIntensity: 0.4 }), 1.2);
  bowlWater.rotation.x = -Math.PI / 2;
  add(new THREE.SphereGeometry(0.36, 18, 12), stone, 1.55, 1, 1.08, 1);
  const eyeMat = clay('#4d4658');
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), eyeMat);
    eye.position.set(sx * 0.12, 1.58, 0.32);
    statue.add(eye);
  }
  add(new THREE.CylinderGeometry(0.52, 0.54, 0.05, 22), hatStone, 1.84);
  const cone = add(new THREE.ConeGeometry(0.3, 0.85, 14), hatStone, 2.25);
  cone.rotation.z = 0.14;
  cone.position.x = -0.05;
  scene.add(mergeStatic(statue));
  const tip = new THREE.Vector3(-0.1, 2.66, 0);

  // 水面：自定义着色（深浅渐变 + 闪烁焦散 + 中心涟漪 + 溅落波纹 + 边缘泡沫）
  const ripples = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0));
  const uniforms = {
    uTime: { value: 0 },
    uRadius: { value: R },
    uShallow: { value: new THREE.Color(PALETTE.waterShallow) },
    uDeep: { value: new THREE.Color(PALETTE.waterDeep) },
    uFoam: { value: new THREE.Color('#f2ffff') },
    uRipples: { value: ripples },
  };
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(R, 64),
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vXZ;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vXZ = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uRadius;
        uniform vec3 uShallow, uDeep, uFoam;
        uniform vec4 uRipples[${MAX_RIPPLES}];
        varying vec2 vXZ;
        void main() {
          float r = length(vXZ);
          vec3 col = mix(uDeep, uShallow, smoothstep(0.4, uRadius, r) * 0.7 + 0.15);
          float center = sin(r * 9.0 - uTime * 3.4) * 0.5 + 0.5;
          center *= smoothstep(uRadius, 1.0, r);
          float c = sin(vXZ.x * 4.1 + uTime * 1.3) * sin(vXZ.y * 3.7 - uTime * 1.1)
                  + 0.5 * sin((vXZ.x + vXZ.y) * 5.3 + uTime * 1.7);
          float spark = smoothstep(0.62, 1.0, c * 0.5 + 0.5);
          float rip = 0.0;
          for (int i = 0; i < ${MAX_RIPPLES}; i++) {
            vec4 R = uRipples[i];
            float age = uTime - R.z;
            if (age < 0.0 || age > 1.6) continue;
            float ring = distance(vXZ, R.xy) - age * 2.3;
            rip += exp(-ring * ring * 38.0) * (1.0 - age / 1.6) * R.w;
          }
          float foam = smoothstep(uRadius - 0.24, uRadius, r) * (0.65 + 0.35 * sin(atan(vXZ.y, vXZ.x) * 14.0 + uTime * 2.0));
          foam += smoothstep(1.15, 0.96, r) * (0.6 + 0.4 * sin(uTime * 5.0 + r * 30.0));
          col += vec3(0.85, 1.0, 1.0) * (spark * 0.2 + center * 0.07 + min(rip, 1.2) * 0.55);
          col = mix(col, uFoam, clamp(foam, 0.0, 1.0) * 0.7);
          gl_FragColor = vec4(col, 0.74 + clamp(foam, 0.0, 1.0) * 0.22 + min(rip, 1.0) * 0.15);
          #include <colorspace_fragment>
        }`,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = ISLAND.waterY;
  water.renderOrder = 2;
  scene.add(water);

  const obstacle = physics.addCircle({ x: 0, z: 0, radius: 0.92, y0: -1, height: 3.6, restitution: 0.45 });
  const pool = { x: 0, z: 0, radius: R, surfaceY: ISLAND.waterY };
  physics.addWater(pool);
  function setEnabled(enabled) {
    if (enabled === physics.waters.includes(pool)) return;
    if (enabled) { physics.circles.push(obstacle); physics.addWater(pool); }
    else { physics.removeCircle(obstacle); physics.waters = physics.waters.filter(w => w !== pool); }
  }

  let rippleIdx = 0;
  function ripple(x, z, strength = 1) {
    ripples[rippleIdx].set(x, z, uniforms.uTime.value, Math.min(1.5, strength));
    rippleIdx = (rippleIdx + 1) % MAX_RIPPLES;
  }

  // 喷水：帽尖喷出的水珠落进承水盘，盘沿再滴落进池子
  let emitAcc = 0;
  const v = new THREE.Vector3();
  const p = new THREE.Vector3();
  function update(dt) {
    uniforms.uTime.value += dt;
    if (!statue.visible) return;
    emitAcc += dt;
    while (emitAcc > 0.022) {
      emitAcc -= 0.022;
      const a = Math.random() * Math.PI * 2;
      const s = 0.7 + Math.random() * 0.5;
      particles.spawn({ pos: tip, vel: v.set(Math.cos(a) * s, 3.0 + Math.random() * 0.8, Math.sin(a) * s), life: 0.75, size: 0.07, sizeEnd: 0.04, color: '#c9f6ff', gravity: -16, glow: Math.random() < 0.3 });
      const b = Math.random() * Math.PI * 2;
      p.set(Math.cos(b) * 0.95, 1.18, Math.sin(b) * 0.95);
      particles.spawn({ pos: p, vel: v.set(Math.cos(b) * 0.35, 0.2, Math.sin(b) * 0.35), life: 0.5, size: 0.06, sizeEnd: 0.035, color: '#aef0ff', gravity: -14 });
    }
  }

  return { setEnabled, update, ripple, statue, rim, waterColors: [uniforms.uShallow.value, uniforms.uDeep.value] };
}
