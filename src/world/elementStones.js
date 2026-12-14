// 四枚元素徽上方各悬浮一块元素石（纯装饰：没有碰撞，不进物理，不影响战斗，也不参与射线拾取）。
// 质感做法（不加后处理、不用 transmission，开销很小）：
//   · 晶核 + 外壳：里面一个不受色调映射影响的发光晶核（MeshBasicMaterial, toneMapped: false），颜色不会被 ACES 冲淡；
//     外面一层半透明外壳（MeshPhysicalMaterial：清漆高光 + 菲涅尔边缘光），透过外壳能看到里面的光。
//   · 火 / 雷的晶核在外壳之后画、叠加混合，外壳盖不住它，看着像里面在发光；外壳本身带一点元素色自发光，不会被蓝天透成灰白。
//   · 石头周围一张朝向镜头的柔光片（Sprite，普通混合：叠加混合压在蓝天上会发白）假装辉光；脚下石徽上一圈元素色光晕（叠加混合）。
//   · 四块石头都不投实影：火 / 雷 / 水只靠脚下光晕接地；石石脚下改成一团淡淡的软影（实影太黑，还会盖住元素徽）。
// 火：双尖六棱主晶 + 四周斜插的小晶，像一簇火苗，里面一根亮橙晶核，旁边浮着三粒火星晶；
// 雷：双尖六棱碎晶簇，主晶里嵌两道交叉的闪电，平时隔几秒闪一下；
// 水：半透明水滴，里面一颗发光的小水滴，周围三粒水泡；
// 石：粗糙的菱形石（呼应石徽上的 ◆），表面几道折线发光裂纹（带分叉），绕着三粒小菱形碎石。
// 呼吸：石头和脚下的元素徽共用一个呼吸节拍。徽上的符号（形状和石头对应，见 sundial.js 的 GLYPHS）盖一层元素色发光片跟着明暗；
// 石座上 10 道分格是充能进度条（玩法在 spells/stonePower.js）：越满石头越亮、呼吸和自转越快，快满时高频闪，释放时整块闪一下。
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ELEMENTS as EMBLEMS, EMBLEM_RADIUS, LAWN_Y, glyphPts, lawnSigil } from './sundial.js';

const SIZE = 3; // 四块石头的整体尺寸倍数（最初 1 → 1.5 → 3）
const Y = 0.75 + 0.55 * SIZE; // 石心悬浮高度：跟着尺寸抬高，免得下尖贴地
const BY_GLYPH = { fire: 'fire', bolt: 'lightning', water: 'water', stone: 'rock' };
const UP = new THREE.Vector3(0, 1, 0);
const TAU = Math.PI * 2;
const WHITE = new THREE.Color('#ffffff');
const CORRUPT = new THREE.Color('#6a2bc0'), CORRUPT_HALO = '#7b35e0'; // 被老院长污染后的暗紫色
const noRay = () => {};
const INNER = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }; // 晶核：在外壳之后叠加画上去
// 和 sundial.js 的 GLYPHS.bolt 同一个闪电轮廓
const BOLT = [[0.2, -1], [-0.5, 0.12], [-0.05, 0.12], [-0.25, 1], [0.5, -0.18], [0.05, -0.18]];

// 沿 y 的顶点色渐变（底 → 顶），pow 越大亮色越集中在顶端
function gradient(geo, bottom, top, pow = 1.4) {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox, p = geo.attributes.position;
  const a = new THREE.Color(bottom), b = new THREE.Color(top), c = new THREE.Color();
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    c.copy(a).lerp(b, Math.pow((p.getY(i) - min.y) / (max.y - min.y || 1), pow));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

// 菲涅尔边缘光：越是侧对镜头的面越亮（加在自发光上）。uniform 挂在 material.userData.rim，呼吸时改 rimStrength
function withRim(mat, color, strength, pow = 2.5) {
  const u = { rimColor: { value: new THREE.Color(color) }, rimStrength: { value: strength }, rimPow: { value: pow } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rimColor;\nuniform float rimStrength;\nuniform float rimPow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += rimColor * rimStrength * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), rimPow);');
  };
  mat.userData.rim = u;
  return mat;
}

// 半透明晶壳：清漆给锐利高光，边缘光给“透光”的感觉；不写深度，里面的晶核和后面的东西都透得出来
const shellMat = (rim, strength, opts = {}) => withRim(new THREE.MeshPhysicalMaterial({
  color: '#ffffff', vertexColors: true, transparent: true, opacity: 0.5, roughness: 0.1, metalness: 0, emissive: rim, emissiveIntensity: 0.3,
  clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.5, depthWrite: false, flatShading: true, ...opts,
}), rim, strength);

// 发光晶核：不受光照、不走色调映射，颜色保持饱和。userData.base 是呼吸的基准色
const glowMat = (color, opts = {}) => {
  const m = new THREE.MeshBasicMaterial({ color, toneMapped: false, ...opts });
  m.userData.base = m.color.clone();
  return m;
};

// 双尖六棱晶：下尖在原点，朝 +y，总长 len
function dshard(w, len, sides = 6) {
  const top = w * 2.4, bot = w * 1.5, h = Math.max(0.02, len - top - bot);
  const base = new THREE.ConeGeometry(w, bot, sides, 1, true).rotateX(Math.PI).translate(0, bot / 2, 0);
  const body = new THREE.CylinderGeometry(w, w, h, sides, 1, true).translate(0, bot + h / 2, 0);
  const tip = new THREE.ConeGeometry(w, top, sides, 1, true).translate(0, bot + h + top / 2, 0);
  return mergeGeometries([base, body, tip]);
}

// 把一根朝 +y 的晶体转到（偏离竖直 tilt、朝向 yaw）的方向，再挪到 (x, y, z)
function aim(geo, tilt, yaw, x, y, z) {
  const d = new THREE.Vector3(Math.sin(tilt) * Math.cos(yaw), Math.cos(tilt), Math.sin(tilt) * Math.sin(yaw));
  return geo.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d))).translate(x, y, z);
}

function fireStone() {
  const shellGeo = mergeGeometries([
    dshard(0.15, 1.0).translate(0, -0.42, 0),
    ...[[0.42, 0.3, 0.085, 0.5], [0.5, 1.9, 0.075, 0.44], [0.46, 3.4, 0.08, 0.48], [0.55, 4.9, 0.065, 0.38], [0.62, 5.9, 0.06, 0.32]]
      .map(([tilt, yaw, w, len]) => aim(dshard(w, len), tilt, yaw, 0, -0.3, 0)),
  ]);
  const shell = new THREE.Mesh(gradient(shellGeo, '#a8240a', '#ffc070', 1.2), shellMat('#ff6a1a', 0.9, { opacity: 0.8, envMapIntensity: 0.7, emissiveIntensity: 0.4 }));
  const coreM = glowMat('#ffffff', { vertexColors: true, ...INNER });
  const core = new THREE.Mesh(gradient(dshard(0.08, 0.7).translate(0, -0.3, 0), '#ff2a00', '#ffe27a', 1.1), coreM);
  core.renderOrder = 3;
  const satM = glowMat('#ffffff', { vertexColors: true });
  const spin = new THREE.Group();
  spin.add(core, shell);
  const sats = new THREE.Group();
  const sg = gradient(dshard(0.04, 0.2).translate(0, -0.1, 0), '#ff3a0a', '#ffd070', 1);
  for (const [x, y, z, r] of [[0.55, 0.2, -0.1, 0.3], [-0.52, -0.12, 0.14, -0.35], [0.08, 0.32, 0.5, 0.15]]) {
    const m = new THREE.Mesh(sg, satM);
    m.position.set(x, y, z);
    m.rotation.z = r;
    sats.add(m);
  }
  return { spin, sats, glows: [coreM, satM], rims: [shell.material.userData.rim], shadow: false, halo: '#ff7a3a', haloA: 0.22 };
}

function boltStone() {
  const shellGeo = mergeGeometries([
    dshard(0.12, 0.95).translate(0, -0.38, 0),
    ...[[0.5, 0.4, 0.065, 0.45], [0.62, 2.5, 0.06, 0.4], [0.55, 4.4, 0.055, 0.36], [0.85, 5.6, 0.045, 0.28], [2.55, 1.4, 0.055, 0.32], [2.7, 3.7, 0.045, 0.26]]
      .map(([tilt, yaw, w, len]) => aim(dshard(w, len), tilt, yaw, 0, -0.12, 0)),
  ]);
  const shell = new THREE.Mesh(gradient(shellGeo, '#b07400', '#ffe23a', 1.2), shellMat('#ffc000', 0.9, { opacity: 0.75, envMapIntensity: 0.7, emissiveIntensity: 0.4 }));
  // 主晶里两道交叉的闪电（转到哪个角度都能看到一道）
  const shape = new THREE.Shape(BOLT.map(([x, y]) => new THREE.Vector2(x * 0.12, -y * 0.3)));
  const one = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false }).translate(0, 0.06, -0.02);
  const coreM = glowMat('#d9a400', INNER); // 叠加在黄色外壳上：颜色太亮会直接加成白色，看不出闪电
  const core = new THREE.Mesh(mergeGeometries([one, one.clone().rotateY(Math.PI / 2)]), coreM);
  core.renderOrder = 3;
  const spin = new THREE.Group();
  spin.add(core, shell);
  const sats = new THREE.Group();
  const satM = glowMat('#fff07a');
  const sg = dshard(0.028, 0.16).translate(0, -0.08, 0);
  for (const [x, y, z, rx, rz] of [[0.45, -0.05, 0.18, -0.4, -0.5], [-0.42, 0.22, -0.2, 0.5, 0.6]]) {
    const s = new THREE.Mesh(sg, satM);
    s.position.set(x, y, z);
    s.rotation.set(rx, 0, rz);
    sats.add(s);
  }
  return { spin, sats, glows: [coreM, satM], rims: [shell.material.userData.rim], shadow: false, halo: '#ffe14a', haloA: 0.2 };
}

function waterStone() {
  // 水滴轮廓：底圆、顶尖
  const pts = [];
  for (let i = 0; i <= 22; i++) {
    const th = Math.PI * (1 - i / 22);
    pts.push(new THREE.Vector2(Math.max(1e-3, 0.4 * Math.sin(th) * Math.sin(th / 2)), 0.46 * Math.cos(th)));
  }
  const drop = new THREE.LatheGeometry(pts, 32);
  const mat = shellMat('#c8f6ff', 0.9, { opacity: 0.55, roughness: 0.03, flatShading: false, envMapIntensity: 1.8 });
  mat.userData.rim.rimPow.value = 2.2;
  const shell = new THREE.Mesh(gradient(drop, '#1a6fb0', '#d6f8ff', 1.1), mat);
  const coreM = glowMat('#ffffff', { vertexColors: true });
  const core = new THREE.Mesh(gradient(drop.clone().scale(0.5, 0.5, 0.5).translate(0, -0.1, 0), '#0f86d6', '#9ff3ff', 1), coreM);
  const spin = new THREE.Group();
  spin.add(core, shell);
  const sats = new THREE.Group();
  const bg = gradient(new THREE.SphereGeometry(0.05, 12, 8), '#2a8cd0', '#e0fbff', 1);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const m = new THREE.Mesh(bg, mat);
    m.position.set(Math.cos(a) * 0.52, [0.12, -0.1, 0.02][i], Math.sin(a) * 0.52);
    sats.add(m);
  }
  return { spin, sats, glows: [coreM], rims: [mat.userData.rim], shadow: false, halo: '#6fdcff', haloA: 0.18 };
}

// 粗糙的菱形石：细分八面体先压回八面体表面（|x|+|y|+|z| = 1），再拉高、按位置轻微起伏。
// 起伏只用位置算，同一位置的重复顶点位移相同，不会裂缝；幅度小、上下两个尖不动，远看还是菱形轮廓
const bump = (x, y, z, amp, seed) => 1 + amp * (Math.sin(x * 9 + seed) * Math.sin(y * 7 + 0.4 + seed) + 0.6 * Math.sin(z * 11 + x * 5 + seed)) * (1 - Math.abs(y));
function roughDiamond(w, h, detail, amp, seed = 0) {
  const geo = new THREE.OctahedronGeometry(1, detail);
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.divideScalar(Math.abs(v.x) + Math.abs(v.y) + Math.abs(v.z));
    const k = bump(v.x, v.y, v.z, amp, seed);
    p.setXYZ(i, v.x * w * k, v.y * h, v.z * w * k);
  }
  geo.computeVertexNormals();
  return geo;
}
// 菱形石表面上的一点（朝向 a、归一化高度 yn），out > 1 往外推一点，裂纹不会埋进石面
function diamondPoint(w, h, amp, seed, a, yn, out) {
  const c = Math.cos(a), s = Math.sin(a), d = Math.abs(c) + Math.abs(s), r = 1 - Math.abs(yn);
  const x = (c / d) * r, z = (s / d) * r, k = bump(x, yn, z, amp, seed) * out;
  return new THREE.Vector3(x * w * k, yn * h, z * w * k);
}

function rockStone() {
  const W = 0.34, H = 0.5, AMP = 0.09, SEED = 1.3;
  const mat = withRim(new THREE.MeshStandardMaterial({
    color: '#ffffff', vertexColors: true, roughness: 0.88, metalness: 0, flatShading: true, envMapIntensity: 0.6,
  }), '#ffcf80', 0.15);
  const rock = new THREE.Mesh(gradient(roughDiamond(W, H, 2, AMP, SEED), '#4e3a28', '#c9a070', 1), mat);
  // 发光裂纹：折线（平滑曲线看着像面条），左右交替折一下；drift 让分叉慢慢偏离主干。主干粗 0.009、分叉 0.006
  const crack = (a0, y0, y1, n, zig, r, drift = 0) => {
    const path = new THREE.CurvePath();
    let prev = null;
    for (let j = 0; j <= n; j++) {
      const f = j / n, side = j === 0 || j === n ? 0 : (j % 2 ? 1 : -1) * zig * (0.6 + 0.4 * Math.sin(j * 3.7 + a0));
      const p = diamondPoint(W, H, AMP, SEED, a0 + drift * f + side, y0 + (y1 - y0) * f, 1.02);
      if (prev) path.add(new THREE.LineCurve3(prev, p));
      prev = p;
    }
    return new THREE.TubeGeometry(path, n * 6, r, 4, false);
  };
  const tubes = [
    crack(0.3, 0.78, -0.25, 6, 0.09, 0.009), crack(0.3, 0.3, 0.0, 3, 0.05, 0.006, 0.35),
    crack(2.4, 0.5, -0.5, 6, 0.1, 0.009), crack(2.4, -0.05, -0.32, 3, 0.05, 0.006, -0.3),
    crack(4.3, 0.65, -0.1, 5, 0.08, 0.009),
  ];
  const crackM = glowMat('#ffbe5c');
  const cracks = new THREE.Mesh(mergeGeometries(tubes), crackM);
  cracks.userData.noShadow = true;
  const spin = new THREE.Group();
  spin.add(rock, cracks);
  const sats = new THREE.Group();
  [[0.09, 0], [0.07, 2.1], [0.06, 4.2]].forEach(([r, a], i) => {
    const s = new THREE.Mesh(gradient(roughDiamond(r, r * 1.45, 0, 0), '#5e4630', '#c49868', 1), mat);
    s.position.set(Math.cos(a) * 0.56, [0.08, -0.12, 0.2][i], Math.sin(a) * 0.56);
    s.rotation.set(a, a * 0.7, 0);
    sats.add(s);
  });
  return { spin, sats, glows: [crackM], rims: [mat.userData.rim], shadow: false, blob: 0.2, mark: '#ff8f1f', halo: '#ffb862', haloA: 0.12 };
}

function haloTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d');
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 地面元素徽的发光层：符号盖一层元素色发光片，10 道分格各一段发光弧。
// 合成一个网格、一次 draw call，每个顶点的亮度写在顶点色的 alpha 里，每帧改 alpha
function emblemGlow(glyph, a, x, z, color) {
  // 和 sundial.js 里的嵌石同一份轮廓（glyphPts：尖朝外）；z 取反再转平，转平后正好落回 (x, z)
  const shape = new THREE.Shape(glyphPts(glyph, a).map(([gx, gz]) => new THREE.Vector2(gx, -gz)));
  const parts = [new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, 0.052, 0)];
  for (let j = 0; j < 10; j++) {
    parts.push(new THREE.RingGeometry(1.3, 1.48, 4, 1, (j * TAU) / 10 + 0.045, TAU / 10 - 0.09).rotateX(-Math.PI / 2).translate(0, 0.028, 0));
  }
  const seg = []; // 每个顶点属于哪一块：-1 = 符号，0..9 = 第几道分格
  parts.forEach((g, j) => { for (let i = 0; i < g.attributes.position.count; i++) seg.push(j - 1); });
  for (const points of lawnSigil(a)) {
    const outline = points.map(([worldX, worldZ]) => new THREE.Vector2(worldX - x, z - worldZ));
    const section = new THREE.ShapeGeometry(new THREE.Shape(outline)).rotateX(-Math.PI / 2).translate(0, LAWN_Y + 0.006, 0);
    parts.push(section);
    for (let index = 0; index < section.attributes.position.count; index++) seg.push(-2);
  }
  const geo = mergeGeometries(parts);
  const c = new THREE.Color(color), col = new Float32Array(seg.length * 4);
  for (let i = 0; i < seg.length; i++) { col[i * 4] = c.r; col[i * 4 + 1] = c.g; col[i * 4 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  mesh.position.set(x, 0, z);
  mesh.renderOrder = 2;
  return { mesh, seg, alpha: geo.attributes.color };
}

const BUILD = { fire: fireStone, water: waterStone, lightning: boltStone, rock: rockStone };

export function createElementStones(scene) {
  const root = new THREE.Group();
  root.name = 'element-stones';
  const halo = haloTexture();
  const stones = EMBLEMS.map((em, i) => {
    const id = BY_GLYPH[em.glyph];
    const s = BUILD[id]();
    const x = EMBLEM_RADIUS * Math.cos(em.a), z = EMBLEM_RADIUS * Math.sin(em.a);
    const g = new THREE.Group();
    g.add(s.spin, s.sats);
    g.scale.setScalar(SIZE);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = s.shadow && !o.userData.noShadow; o.receiveShadow = false; } });
    const pivot = new THREE.Group();
    pivot.position.set(x, Y, z);
    // 石头周围的柔光片：普通混合（叠加混合压在蓝天上会发白），在轮廓外晕出一圈元素色
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: halo, color: s.halo, transparent: true, opacity: s.haloA, depthWrite: false, toneMapped: false,
    }));
    sprite.scale.setScalar(1.25 * SIZE);
    pivot.add(g, sprite);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
      color: s.halo, map: halo, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    }));
    glow.position.set(x, 0.075, z);
    glow.renderOrder = 2;
    if (s.blob) {
      // 软影：深色径向渐变片，普通混合，画在元素徽发光层之前
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
        color: '#2a2018', map: halo, transparent: true, opacity: s.blob, depthWrite: false,
      }));
      blob.position.set(x, 0.07, z);
      blob.renderOrder = 1;
      root.add(blob);
    }
    const emblem = emblemGlow(em.glyph, em.a, x, z, s.mark ?? s.halo);
    root.add(pivot, glow, emblem.mesh);
    return { id, x, z, pivot, ...s, sprite, glow, emblem, rimBase: s.rims.map((u) => u.rimStrength.value), ph: i * 1.7 };
  });
  root.traverse((o) => { o.raycast = noRay; }); // 纯装饰：不让瞄准 / 拾取打到
  scene.add(root);

  let tris = 0;
  root.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  console.info('[stones]', JSON.stringify({ stones: stones.length, tris: Math.round(tris) }));

  // 呼吸 / 自转按帧累加：速度跟着充能变，直接拿 t 乘会跳
  let last = null;
  function update(t) {
    const dt = last === null ? 0 : THREE.MathUtils.clamp(t - last, 0, 0.1);
    last = t;
    for (const s of stones) {
      // charge 0..1 由 spells/stonePower.js 写入：越满越亮、呼吸和自转越快，石座 10 道分格就是进度条；
      // burst = 释放（1）/ 被同元素法术打中（0.35）时的闪光，自己衰减
      const c = THREE.MathUtils.clamp(s.charge ?? 0, 0, 1);
      s.burst = Math.max(0, (s.burst ?? 0) - dt * 1.5);
      s.phase = (s.phase ?? s.ph) + dt * (1.25 + 3 * c * c);
      s.turn = (s.turn ?? 0) + dt * (s.id === 'rock' ? 0.25 : 0.4) * (1 + 4 * c * c);
      const b = 0.5 + 0.5 * Math.sin(s.phase); // 呼吸 0..1
      let flash = 0;
      if (s.id === 'lightning') { const f = (t * 0.37 + s.ph) % 1; if (f < 0.04) flash = 1 - f / 0.04; } // 雷石偶尔闪一下
      flash = Math.max(flash, s.burst);
      const ready = c > 0.85 ? ((c - 0.85) / 0.15) * (0.5 + 0.5 * Math.sin(t * 24)) : 0; // 快满时高频闪
      const k = (0.6 + 0.25 * b) * (1 + 1.2 * c) + 0.35 * ready;
      for (const m of s.glows) {
        m.color.copy(m.userData.base).multiplyScalar(k).lerp(WHITE, Math.min(1, flash * 0.7));
        if (s.corrupt) m.color.copy(CORRUPT).multiplyScalar(0.5 + 0.4 * b); // 被污染：暗紫色，不随充能变亮
      }
      const tint = s.corrupt ? CORRUPT_HALO : s.halo;
      if (s.tint !== tint) { s.tint = tint; s.sprite.material.color.set(tint); s.glow.material.color.set(tint); }
      s.rims.forEach((u, j) => { u.rimStrength.value = s.rimBase[j] * ((0.6 + 0.4 * b) * (1 + 1.8 * c) + 2 * flash + ready); });
      s.sprite.material.opacity = Math.min(0.85, s.haloA * (0.7 + 0.6 * b) * (1 + 2.2 * c) + 0.3 * flash + 0.12 * ready);
      s.sprite.scale.setScalar(1.25 * SIZE * (1 + 0.25 * c + 0.35 * flash));
      s.glow.material.opacity = Math.min(1, 0.14 + 0.1 * b + 0.35 * c + 0.4 * flash);
      // 地面元素徽：符号跟着呼吸和充能变亮；分格是进度条（充到 30% 亮 3 格，正在充的那格边充边亮、轻轻闪）
      const A = s.emblem.alpha.array, seg = s.emblem.seg, p = c * 10;
      for (let i = 0; i < seg.length; i++) {
        const j = seg[i];
        let v;
        if (j === -2) v = s.corrupt ? 0 : 0.58 * Math.max(0, (s.burst - 0.35) / 0.65);
        else if (j < 0) v = 0.3 + 0.3 * b + 0.35 * c + 0.3 * flash;
        else {
          const lit = THREE.MathUtils.clamp(p - j, 0, 1);
          v = 0.12 + 0.06 * b + 0.78 * lit + (lit > 0 && lit < 1 ? 0.15 * (0.5 + 0.5 * Math.sin(t * 9)) : 0) + 0.5 * flash;
        }
        A[i * 4 + 3] = Math.min(1, v);
      }
      s.emblem.alpha.needsUpdate = true;
      s.pivot.position.y = Y + Math.sin(t * 0.8 + s.ph) * 0.12;
      s.spin.rotation.y = s.turn;
      s.sats.rotation.y = -s.turn * 1.4;
    }
  }
  update(0);
  return { root, stones, update, tris: Math.round(tris) };
}
