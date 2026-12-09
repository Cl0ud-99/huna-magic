// 岛外远景：岛边瀑布（崖壁上的石雕泉口流出，落进云海散成水雾）、崖壁上的发光炼金水晶簇、远处的剪影小岛。
// 都在岛外和崖壁上，纯装饰，不进物理；默认镜头走到岛边（尤其 +X+Z 那条边）时看得最清楚。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETTE } from '../config.js';
import { octagonEdge } from '../physics.js';
import { mulberry32, range, clay, haloSprite, jitterGeometry } from '../util.js';
import { surface } from './textures.js';

// 瀑布：八边形第 1 条边（朝 +X+Z，默认镜头这一侧）沿边 0.6 处；落差 12.5，水平冲出 2.2
// 泉口石台往外探 1.35，默认俯视角从护栏外沿就能看到水从台口翻下去
const WF = { edge: 1, t: 0.6, y0: -0.42, z0: 1.3, drop: 12.5, out: 2.2 };
const UP = new THREE.Vector3(0, 1, 0);
const FOG = new THREE.Color(PALETTE.fog);
const CRYSTAL = ['#c98bff', '#7fe0ff', '#ff9ad8', '#a3ffd6'];
const MIST = ['#ffffff', '#f1f8ff', '#e2f3ff'];
// 远处小岛：[方位角（x = sin, z = cos）, 离岛中心距离, 高度, 顶面半径]
const ISLETS = [[3.75, 62, -24, 6], [4.45, 72, -30, 5], [3.1, 68, -20, 4.2], [5.5, 58, -22, 5.5], [0.9, 75, -28, 6.5], [2.2, 55, -18, 3.6]];
const rnd = (a, b) => a + (b - a) * Math.random();
const anyOf = (a) => a[Math.floor(Math.random() * a.length)];

function flat(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}
// 竖向渐变：底色 → 顶色，按高度插值（远处小岛的岩体和土层用，侧面不再是一片平灰）
function paintGrad(geo, top, bottom, haze) {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox, h = max.y - min.y || 1, p = geo.attributes.position;
  const ct = new THREE.Color(top).lerp(FOG, haze), cb = new THREE.Color(bottom).lerp(FOG, haze), c = new THREE.Color();
  const a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.copy(cb).lerp(ct, THREE.MathUtils.smoothstep((p.getY(i) - min.y) / h, 0, 1)).toArray(a, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}
function paint(geo, hex, haze = 0) {
  const c = new THREE.Color(hex).lerp(FOG, haze), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}

// —— 瀑布 ——
function createWaterfall(scene, particles) {
  const e = octagonEdge(WF.edge, 0);
  const x = e.ax + (e.bx - e.ax) * WF.t, z = e.az + (e.bz - e.az) * WF.t, ox = -e.nx, oz = -e.nz;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  // 局部 +z 朝岛外，+x 沿着边
  g.rotation.y = Math.atan2(ox, oz);
  scene.add(g);

  // 泉口：一块探出崖壁的圆角石台 + 两侧挡石，台面一层浅水
  const stone = clay(PALETTE.stoneB, { roughness: 0.9, ...surface('stone', 0.7) });
  const lip = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.34, 1.6, 2, 0.08), stone);
  lip.position.set(0, WF.y0 - 0.19, 0.55);
  g.add(lip);
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.52, 1.55, 2, 0.08), stone);
    side.position.set(s * 0.66, WF.y0 - 0.06, 0.52);
    side.rotation.y = s * 0.08;
    g.add(side);
  }
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.5).rotateX(-Math.PI / 2),
    clay(PALETTE.waterShallow, { roughness: 0.2, emissive: '#1f9fb0', emissiveIntensity: 0.55 }));
  pool.position.set(0, WF.y0 + 0.005, 0.55);
  g.add(pool);
  for (const m of g.children) { m.castShadow = true; m.receiveShadow = true; }
  // 台口一团淡淡的水光，俯视时更容易注意到
  const glint = haloSprite('#bff4ff', 2.0, 0.3);
  glint.position.set(0, WF.y0 + 0.12, WF.z0 - 0.1);
  g.add(glint);

  // 水帘：沿抛物线往下的一条带子，越往下越宽、越淡；中间微微鼓起，两边轻轻摆
  const at = (t) => [WF.y0 - WF.drop * t * t, WF.z0 + WF.out * t];
  const width = (t) => 0.85 + 1.3 * t ** 0.8;
  const NS = 56, NU = 8, pos = [], uv = [], sv = [], idx = [];
  let arc = 0, prev = null;
  for (let j = 0; j <= NS; j++) {
    const t = j / NS, [y, zz] = at(t), w = width(t);
    if (prev) arc += Math.hypot(y - prev[0], zz - prev[1]);
    prev = [y, zz];
    for (let i = 0; i <= NU; i++) {
      const u = i / NU, k = 2 * u - 1;
      pos.push((k * w) / 2 + Math.sin(t * 8 + u * 4) * 0.05 * t, y, zz + 0.12 * (1 - k * k) * (1 - 0.5 * t));
      uv.push(u, arc);
      sv.push(t);
    }
  }
  for (let j = 0; j < NS; j++) for (let i = 0; i < NU; i++) {
    const a = j * (NU + 1) + i, b = a + NU + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aS', new THREE.Float32BufferAttribute(sv, 1));
  geo.setIndex(idx);
  const uniforms = { uTime: { value: 0 } };
  const fall = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aS;
      varying vec2 vUv;
      varying float vS;
      void main() {
        vUv = uv;
        vS = aS;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying float vS;
      float hash(float n) { return fract(sin(n) * 43758.5453); }
      void main() {
        float u = vUv.x, v = vUv.y;
        float jit = hash(floor(u * 14.0));
        float streak = 0.5 + 0.5 * sin(u * 44.0 + jit * 6.0);
        float flow = fract(v * 0.8 - uTime * (1.4 + jit * 0.8) + jit);
        float band = smoothstep(0.0, 0.2, flow) * smoothstep(0.75, 0.25, flow);
        vec3 deep = vec3(0.30, 0.74, 0.90), light = vec3(0.92, 1.0, 1.0);
        vec3 c = mix(deep, light, clamp(0.25 + 0.45 * band * streak + 0.2 * streak, 0.0, 1.0));
        c = mix(c, light, clamp(smoothstep(0.06, 0.0, vS) + smoothstep(0.7, 1.0, vS) * 0.6, 0.0, 1.0));
        float edge = smoothstep(0.0, 0.14, u) * smoothstep(1.0, 0.86, u);
        float a = edge * mix(0.85, 0.0, smoothstep(0.55, 1.0, vS)) * (0.7 + 0.3 * band);
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  }));
  fall.renderOrder = 2;
  g.add(fall);
  g.updateMatrixWorld(true);

  // 底部水雾 + 半空飞散的水珠
  const p = new THREE.Vector3(), v = new THREE.Vector3();
  let mistT = 0, sprayT = 0, lipT = 0;
  function update(dt, t) {
    uniforms.uTime.value = t;
    // 台口翻水的水花：往上往外溅一小段
    for (lipT -= dt; lipT <= 0; lipT += 0.05) {
      g.localToWorld(p.set(rnd(-0.45, 0.45), WF.y0 + 0.05, WF.z0 - 0.05));
      v.set(rnd(-0.4, 0.4), rnd(1.2, 2.2), rnd(0.3, 1.0)).applyQuaternion(g.quaternion);
      particles.spawn({ pos: p, vel: v, life: rnd(0.35, 0.6), size: rnd(0.06, 0.1), sizeEnd: 0.03, color: '#e9fbff', gravity: -12, glow: Math.random() < 0.4 });
    }
    for (mistT -= dt; mistT <= 0; mistT += 0.11) {
      const [y, zz] = at(1);
      g.localToWorld(p.set(rnd(-1.4, 1.4), y + rnd(-0.4, 0.9), zz + rnd(-0.5, 0.7)));
      v.set(rnd(-0.3, 0.3), rnd(0.3, 0.8), rnd(0.1, 0.6)).applyQuaternion(g.quaternion);
      particles.spawn({ pos: p, vel: v, life: rnd(1.6, 2.4), size: rnd(0.7, 1.1), sizeEnd: rnd(1.6, 2.4), color: anyOf(MIST), gravity: 0.4, drag: 0.8 });
    }
    for (sprayT -= dt; sprayT <= 0; sprayT += 0.07) {
      const s = rnd(0.05, 0.7), [y, zz] = at(s), side = Math.random() < 0.5 ? -1 : 1;
      g.localToWorld(p.set(side * width(s) * rnd(0.3, 0.5), y, zz + 0.1));
      v.set(side * rnd(0.3, 0.9), rnd(-1, 0.5), rnd(0.4, 1.2)).applyQuaternion(g.quaternion);
      particles.spawn({ pos: p, vel: v, life: rnd(0.4, 0.7), size: rnd(0.05, 0.09), sizeEnd: 0.03, color: '#d8f6ff', gravity: -14 });
    }
  }
  return { update, spout: { x, z, ox, oz } };
}

// —— 崖壁水晶簇 ——
// layers：islandBase 返回的每层 { top, bottom, rt, rb, segs, theta0 }
function createCrystals(scene, layers, r, avoid) {
  // 一根水晶：六棱柱 + 尖顶；按面朝向烘焙明暗，无光照材质也有棱面，尖头更亮
  const geo = mergeGeometries([
    flat(new THREE.CylinderGeometry(0.15, 0.19, 0.8, 6).translate(0, 0.4, 0)),
    flat(new THREE.ConeGeometry(0.15, 0.32, 6).translate(0, 0.96, 0)),
  ]);
  geo.computeVertexNormals();
  {
    const L = new THREE.Vector3(0.4, 0.8, 0.45).normalize(), n = geo.attributes.normal, ps = geo.attributes.position;
    const col = new Float32Array(ps.count * 3);
    for (let i = 0; i < ps.count; i++) {
      const d = Math.max(0, n.getX(i) * L.x + n.getY(i) * L.y + n.getZ(i) * L.z);
      const k = Math.min(1.15, 0.5 + 0.5 * d + (ps.getY(i) > 0.81 ? 0.2 : 0) + 0.12 * ps.getY(i));
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }

  // 正多边形岩层在方位角 a、高度 y 处的表面半径，以及所在那一面的朝向角
  const polyAt = (Lr, y, a) => {
    const f = (Lr.top - y) / (Lr.top - Lr.bottom), Rc = Lr.rt + (Lr.rb - Lr.rt) * f, step = (Math.PI * 2) / Lr.segs;
    const d = ((((a - Lr.theta0) % step) + step) % step) - step / 2;
    return { rad: (Rc * Math.cos(Math.PI / Lr.segs)) / Math.cos(d), face: a - d };
  };
  const wrap = (a) => ((((a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;

  const PLAN = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3];
  const perLayer = {}, items = [], clusters = [];
  const col = new THREE.Color(), perp = new THREE.Vector3(), q2 = new THREE.Quaternion();
  PLAN.forEach((li) => {
    const Lr = layers[li];
    if (!Lr) return;
    const idx = (perLayer[li] = (perLayer[li] ?? -1) + 1), m = PLAN.filter((k) => k === li).length;
    let a = (idx / m) * Math.PI * 2 + li * 0.7 + range(-0.25, 0.25, r);
    const off = wrap(a - avoid);
    if (Math.abs(off) < 0.4) a += off < 0 ? -0.8 : 0.8; // 让开瀑布
    const y = Lr.top + (Lr.bottom - Lr.top) * range(0.3, 0.8, r);
    const { rad, face } = polyAt(Lr, y, a);
    const slope = ((Lr.rt - Lr.rb) / (Lr.top - Lr.bottom)) * Math.cos(Math.PI / Lr.segs);
    const normal = new THREE.Vector3(Math.sin(face), -slope, Math.cos(face)).normalize();
    const base = new THREE.Vector3(Math.sin(a) * (rad - 0.35), y, Math.cos(a) * (rad - 0.35));
    const Sc = range(1.3, 2.2, r) * (1 + 0.12 * li);
    const color = CRYSTAL[Math.floor(r() * CRYSTAL.length)];
    const A = normal.clone().addScaledVector(UP, range(0.4, 1.0, r)).normalize();
    const T = new THREE.Vector3().crossVectors(UP, normal).normalize();
    clusters.push({ pos: base.clone(), normal, color, Sc, A, layer: li });
    const n = 4 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) {
      const main = k === 0, ax = A.clone();
      if (!main) {
        perp.set(range(-1, 1, r), range(-1, 1, r), range(-1, 1, r)).cross(A).normalize();
        ax.applyAxisAngle(perp, range(0.25, 0.7, r));
      }
      const p = base.clone();
      if (!main) p.addScaledVector(T, range(-0.45, 0.45, r) * Sc).addScaledVector(UP, range(-0.3, 0.3, r) * Sc);
      const q = new THREE.Quaternion().setFromUnitVectors(UP, ax).multiply(q2.setFromAxisAngle(UP, r() * 6.28));
      const len = main ? 1 : range(0.45, 0.85, r), wid = main ? 1 : range(0.7, 1.1, r);
      items.push({ p, q, s: new THREE.Vector3(wid * Sc, len * Sc, wid * Sc), c: col.set(color).offsetHSL(range(-0.02, 0.02, r), 0, range(-0.06, 0.04, r)).clone() });
    }
  });
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  const m4 = new THREE.Matrix4();
  items.forEach((it, i) => { mesh.setMatrixAt(i, m4.compose(it.p, it.q, it.s)); mesh.setColorAt(i, it.c); });
  scene.add(mesh);

  // 上面两层的水晶簇各带一团光晕，轻轻呼吸
  const halos = clusters.filter((c) => c.layer <= 1).slice(0, 9).map((c) => {
    const s = haloSprite(c.color, 3.2 * c.Sc, 0.32);
    s.position.copy(c.pos).addScaledVector(c.A, 0.75 * c.Sc);
    scene.add(s);
    return { s, o: 0.32, ph: r() * 6.28 };
  });
  function update(t) {
    for (const h of halos) h.s.material.opacity = h.o * (0.7 + 0.3 * Math.sin(t * 1.5 + h.ph));
    mat.color.setScalar(0.92 + 0.08 * Math.sin(t * 1.2));
  }
  return { update, clusters, count: items.length, halos: halos.length };
}

// —— 远处剪影小岛：草顶 + 土层 + 倒锥岩体 + 垂石，上面几棵树，偶尔一座小塔；颜色往雾色偏 ——
function createIslets(scene, r) {
  const mat = clay('#ffffff', { vertexColors: true, flatShading: true, roughness: 1, envMapIntensity: 0.5 });
  const list = ISLETS.map(([ang, dist, y, s]) => {
    // 雾化程度按距离：近的 0.12、远的 0.34，远近才有层次
    const parts = [], HAZE = 0.12 + 0.22 * THREE.MathUtils.clamp((dist - 55) / 20, 0, 1);
    const add = (geo, hex, j = 0, bottom = null) => {
      const g = flat(geo);
      if (j) jitterGeometry(g, j, { r });
      parts.push(bottom ? paintGrad(g, hex, bottom, HAZE) : paint(g, hex, HAZE));
    };
    add(new THREE.CylinderGeometry(s, s * 0.94, s * 0.14, 10).translate(0, -s * 0.07, 0), '#86b85c');
    add(new THREE.CylinderGeometry(s * 0.95, s * 0.78, s * 0.3, 10, 2).translate(0, -s * 0.29, 0), '#b8a084', s * 0.04, '#8f765f');
    // 岩体和主岛崖壁同一套颜色：上暖褐、下紫灰，分段多一些，抖动后能看出层叠的棱面
    add(new THREE.CylinderGeometry(s * 0.8, s * 0.1, s * 1.3, 9, 5).translate(0, -s * 1.09, 0), PALETTE.cliffTop, s * 0.08, PALETTE.cliffDeep);
    for (let k = 0; k < 3; k++) {
      const a = r() * 6.28, d = range(0.2, 0.5, r) * s;
      add(new THREE.ConeGeometry(s * 0.1, s * range(0.35, 0.6, r), 5).rotateX(Math.PI).translate(Math.sin(a) * d, -s * range(1.25, 1.45, r), Math.cos(a) * d), '#6d5a6b');
    }
    const trees = 2 + Math.floor(r() * 4);
    for (let k = 0; k < trees; k++) {
      const a = r() * 6.28, d = range(0, 0.65, r) * s, ts = range(0.13, 0.2, r) * s, tx = Math.sin(a) * d, tz = Math.cos(a) * d;
      add(new THREE.CylinderGeometry(ts * 0.18, ts * 0.24, ts * 1.1, 5).translate(tx, ts * 0.55, tz), '#6d4a32');
      add(new THREE.IcosahedronGeometry(ts, 0).translate(tx, ts * 1.6, tz), r() < 0.5 ? '#5f9a48' : '#78b552');
    }
    if (r() < 0.5) {
      const a = r() * 6.28, d = range(0.2, 0.55, r) * s, tx = Math.sin(a) * d, tz = Math.cos(a) * d;
      add(new THREE.CylinderGeometry(s * 0.09, s * 0.11, s * 0.5, 8).translate(tx, s * 0.25, tz), '#d8ccb4');
      add(new THREE.ConeGeometry(s * 0.13, s * 0.24, 8).translate(tx, s * 0.62, tz), '#8f86ad');
    }
    const m = new THREE.Mesh(mergeGeometries(parts), mat);
    m.position.set(Math.sin(ang) * dist, y, Math.cos(ang) * dist);
    m.rotation.y = r() * 6.28;
    scene.add(m);
    return { m, baseY: y, ph: r() * 6.28 };
  });
  function update(dt, t) {
    for (const it of list) {
      it.m.position.y = it.baseY + Math.sin(t * 0.3 + it.ph) * 0.5;
      it.m.rotation.y += 0.01 * dt;
    }
  }
  return { update, list };
}

export function createVista(scene, particles, layers) {
  const r = mulberry32(6060);
  const fall = createWaterfall(scene, particles);
  const crystals = createCrystals(scene, layers, r, Math.atan2(fall.spout.x, fall.spout.z));
  const islets = createIslets(scene, r);
  return {
    update(dt, t) { fall.update(dt, t); crystals.update(t); islets.update(dt, t); },
    spout: fall.spout,
    clusters: crystals.clusters,
    islets: islets.list.map((it) => it.m.position),
    counts: { crystals: crystals.count, clusters: crystals.clusters.length, halos: crystals.halos, islets: islets.list.length },
  };
}
