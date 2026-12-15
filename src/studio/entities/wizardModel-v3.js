// 主角 Q 版黏土程序化建模（含通用关节骨骼 rig 与程序化动作驱动）：支持默认法师、豆包（'doubao'）、双奶龙（'nailong' / 'nailong_baby'）、双雪王（'xuewang' / 'xuewang_ball'）、露比（'lubi' / 'loopy'）、猪猪侠（'zhuzhuxia' / 'ggbond'）与牢大（'laoda' / 'kobe'）
import * as THREE from 'three';
import { refineCharacter } from './refineCharacter.js';
import { PALETTE, SPELLS } from '../config.js';
import { clay, glowMaterial, haloSprite, trimCasters } from '../util.js';

const V2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y));
const _c = new THREE.Color();
const _v = new THREE.Vector3();

function paintGeo(geo, fn) {
  const pos = geo.attributes.position;
  const arr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    fn(pos.getX(i), pos.getY(i), pos.getZ(i), _c);
    arr[i * 3] = _c.r;
    arr[i * 3 + 1] = _c.g;
    arr[i * 3 + 2] = _c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

function fillColor(geo, hex) {
  return paintGeo(geo, (_, __, ___, c) => c.set(hex));
}

function smoothSeamNormals(geo) {
  geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const sums = new Map();
  for (let i = 0; i < pos.count; i++) {
    const k = `${Math.round(pos.getX(i) * 1e4) || 0},${Math.round(pos.getY(i) * 1e4) || 0},${Math.round(pos.getZ(i) * 1e4) || 0}`;
    let s = sums.get(k);
    if (!s) { s = [0, 0, 0]; sums.set(k, s); }
    s[0] += norm.getX(i);
    s[1] += norm.getY(i);
    s[2] += norm.getZ(i);
  }
  for (let i = 0; i < pos.count; i++) {
    const k = `${Math.round(pos.getX(i) * 1e4) || 0},${Math.round(pos.getY(i) * 1e4) || 0},${Math.round(pos.getZ(i) * 1e4) || 0}`;
    const s = sums.get(k);
    _v.set(s[0], s[1], s[2]).normalize();
    norm.setXYZ(i, _v.x, _v.y, _v.z);
  }
  norm.needsUpdate = true;
  return geo;
}

function taperTube(pts, segs, rFn, radial = 8) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
  const pos = geo.attributes.position;
  const tan = [];
  for (let i = 0; i <= segs; i++) tan.push(curve.getTangentAt(i / segs).normalize());
  const ref = Math.abs(tan[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const n0 = new THREE.Vector3().crossVectors(tan[0], ref).normalize();
  const b0 = new THREE.Vector3().crossVectors(tan[0], n0).normalize();
  const q = new THREE.Quaternion();
  const ringStride = radial + 1;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    if (i > 0) {
      q.setFromUnitVectors(tan[i - 1], tan[i]);
      n0.applyQuaternion(q).normalize();
      b0.crossVectors(tan[i], n0).normalize();
    }
    const c = curve.getPointAt(t);
    const rv = rFn(t);
    const rx = Array.isArray(rv) ? rv[0] : rv;
    const ry = Array.isArray(rv) ? rv[1] : rv;
    for (let j = 0; j < ringStride; j++) {
      const a = (j / radial) * Math.PI * 2;
      _v.copy(c).addScaledVector(n0, Math.cos(a) * rx).addScaledVector(b0, Math.sin(a) * ry);
      pos.setXYZ(i * ringStride + j, _v.x, _v.y, _v.z);
    }
  }
  pos.needsUpdate = true;
  smoothSeamNormals(geo);
  return geo;
}

export const RIG_ACTIONS = ['idle', 'run', 'cast', 'jump', 'hit', 'victory', 'down'];

// 构建统一通用关节骨骼层次：yaw → hips → { spine → { head, armL, armR, cape }, legL, legR, tail }
function createRig(yaw, spec) {
  const mk = (name, parent, worldPos, parentWorld = [0, 0, 0]) => {
    const g = new THREE.Group();
    g.name = `rig_${name}`;
    g.position.set(worldPos[0] - parentWorld[0], worldPos[1] - parentWorld[1], worldPos[2] - parentWorld[2]);
    g.userData.worldOrigin = worldPos;
    parent.add(g);
    return g;
  };
  const hp = spec.hips ?? [0, 0.32, 0];
  const sp = spec.spine ?? hp;
  const hips = mk('hips', yaw, hp, [0, 0, 0]);
  const spine = mk('spine', hips, sp, hp);
  const head = mk('head', spine, spec.head ?? [0, sp[1] + 0.45, 0], sp);
  const armL = mk('armL', spine, spec.armL ?? [-0.36, sp[1] + 0.16, 0.04], sp);
  const armR = mk('armR', spine, spec.armR ?? [0.36, sp[1] + 0.16, 0.08], sp);
  const cape = mk('cape', spine, spec.cape ?? [0, sp[1] + 0.2, -0.25], sp);
  const legL = mk('legL', hips, spec.legL ?? [-0.13, hp[1], 0], hp);
  const legR = mk('legR', hips, spec.legR ?? [0.13, hp[1], 0], hp);
  const tail = mk('tail', hips, spec.tail ?? [0, hp[1], -0.28], hp);

  const add = (parent, geo, mat, wx = 0, wy = 0, wz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    const [jx, jy, jz] = parent.userData.worldOrigin ?? [0, 0, 0];
    m.position.set(wx - jx, wy - jy, wz - jz);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const place = (joint, obj, wx = 0, wy = 0, wz = 0) => {
    const [jx, jy, jz] = joint.userData.worldOrigin ?? [0, 0, 0];
    obj.position.set(wx - jx, wy - jy, wz - jz);
    joint.add(obj);
    return obj;
  };

  return {
    hips, spine, head, armL, armR, cape, legL, legR, tail,
    add, place,
    meta: {
      hasLegs: true, hasSeparateHead: true, hasCape: false, hasTail: false,
      strideAmp: 0.52, hopStyle: false, ...(spec.meta ?? {}),
    },
  };
}

// 固化骨骼初始姿态快照，确保动作驱动零漂移并可随时复位
function finalizeRig(w) {
  const { rig } = w;
  rig.handL = w.handL;
  rig.handR = w.handR;
  rig.staff = w.staff;
  rig.hat = w.hat;
  rig.hatSegs = w.hatSegs;
  rig.joints = {
    hips: rig.hips, spine: rig.spine, head: rig.head,
    armL: rig.armL, armR: rig.armR, handL: w.handL, handR: w.handR,
    legL: rig.legL, legR: rig.legR, cape: rig.cape, tail: rig.tail, staff: w.staff,
  };
  rig.rest = {};
  for (const [k, j] of Object.entries(rig.joints)) {
    rig.rest[k] = { pos: j.position.toArray(), rot: j.rotation.toArray(), scale: j.scale.toArray() };
  }
  rig.restHatSegs = (w.hatSegs ?? []).map((s) => s.rotation.toArray());
  rig.restEyes = (w.eyes ?? []).map((e) => ({
    ws: e.white.scale.toArray(), ps: e.pupil.scale.toArray(), pp: e.pupil.position.toArray(),
  }));
  rig.restTilt = w.tilt.rotation.toArray();
  rig.restSquash = w.squash.scale.toArray();
  rig.state = { time: 0, action: 'idle', actionTime: 0, blinkTimer: 2.2, blinkPhase: 0 };
  return rig;
}

// 重置角色通用骨骼与眼神至默认静态站姿
export function resetWizardRig(w) {
  const rig = w?.rig;
  if (!rig?.rest) return;
  for (const [k, snap] of Object.entries(rig.rest)) {
    const j = rig.joints[k];
    if (!j) continue;
    j.position.fromArray(snap.pos);
    j.rotation.fromArray(snap.rot);
    j.scale.fromArray(snap.scale);
  }
  rig.restHatSegs.forEach((rot, i) => w.hatSegs?.[i]?.rotation.fromArray(rot));
  rig.restEyes.forEach((es, i) => {
    const e = w.eyes?.[i];
    if (!e) return;
    e.white.scale.fromArray(es.ws);
    e.pupil.scale.fromArray(es.ps);
    e.pupil.position.fromArray(es.pp);
  });
  w.tilt?.rotation.fromArray(rig.restTilt);
  w.squash?.scale.fromArray(rig.restSquash);
}

// 通用程序化动作驱动器：根据角色骨骼特征自动适配待机/奔跑/施法/跳跃/受击/胜利/倒地
export function animateWizardRig(w, dt = 0, opts = {}) {
  const rig = w?.rig;
  if (!rig?.rest) return;
  const action = opts.action ?? rig.state.action ?? 'idle';
  const speed = opts.speed ?? 1;
  const progress = opts.progress ?? null;
  if (action !== rig.state.action) {
    rig.state.action = action;
    rig.state.actionTime = 0;
  }
  const d = Math.max(0, dt) * speed;
  rig.state.time += d;
  rig.state.actionTime += d;
  if (opts.blink !== false && progress === null) {
    rig.state.blinkTimer -= Math.max(0, dt);
    if (rig.state.blinkTimer <= 0) {
      rig.state.blinkPhase = 1;
      rig.state.blinkTimer = 2.4 + (rig.state.time * 1.7 % 1.8);
    }
    if (rig.state.blinkPhase > 0) rig.state.blinkPhase = Math.max(0, rig.state.blinkPhase - Math.max(0, dt) * 6.5);
  }

  resetWizardRig(w);
  const { hips, spine, head, armL, armR, legL, legR, cape, tail, staff } = rig.joints;
  const { hasLegs, hasSeparateHead, hasCape, hasTail, strideAmp } = rig.meta;
  const t = progress !== null ? progress * Math.PI * 2 : rig.state.time;
  const at = rig.state.actionTime;
  const squashY = (s) => {
    const inv = 1 / Math.sqrt(Math.max(0.4, s));
    w.squash.scale.set(inv, s, inv);
  };
  let eyeSquint = 0;
  let hatLagX = 0;
  let hatLagZ = 0;

  if (action === 'idle') {
    const p = progress !== null ? t : rig.state.time * 2.2;
    const b = Math.sin(p);
    spine.scale.set(1 - b * 0.014, 1 + b * 0.024, 1 - b * 0.014);
    spine.rotation.z += Math.sin(p * 0.5) * 0.025;
    if (hasSeparateHead) {
      head.rotation.x += b * 0.032;
      head.rotation.y += Math.sin(p * 0.5) * 0.055;
    }
    armL.rotation.x += b * 0.04;
    armR.rotation.x -= b * 0.04;
    armL.rotation.z -= 0.035 + b * 0.025;
    armR.rotation.z += 0.035 + b * 0.025;
    if (hasCape) cape.rotation.x += 0.03 + b * 0.028;
    if (hasTail) tail.rotation.y += Math.sin(p * 1.4) * 0.18;
    hatLagZ = Math.sin(p - 0.5) * 0.04;
  } else if (action === 'run') {
    const p = progress !== null ? t : at * 10.5;
    const s = Math.sin(p);
    const hop = Math.abs(s);
    if (hasLegs) {
      hips.position.y += 0.022 + hop * 0.038;
      hips.rotation.z += s * 0.055;
      spine.rotation.x += 0.16;
      spine.rotation.y += s * 0.12;
      legL.rotation.x -= s * strideAmp;
      legR.rotation.x += s * strideAmp;
      armL.rotation.x += s * 0.44;
      armR.rotation.x -= s * 0.34 + 0.16;
      armL.rotation.z -= 0.08;
      armR.rotation.z += 0.08;
    } else {
      hips.position.y += hop * 0.095;
      hips.rotation.z += s * 0.095;
      hips.rotation.y += s * 0.14;
      spine.rotation.x += 0.17;
      squashY(1 + (hop - 0.35) * 0.13);
      armL.rotation.x += s * 0.25;
      armR.rotation.x -= s * 0.25;
      armL.rotation.z -= 0.14 + hop * 0.16;
      armR.rotation.z += 0.14 + hop * 0.16;
    }
    if (hasSeparateHead) head.rotation.x -= 0.08;
    if (hasCape) cape.rotation.x += 0.28 + hop * 0.16;
    if (hasTail) tail.rotation.y += Math.sin(p * 1.5) * 0.34;
    hatLagX = -0.14 - hop * 0.1;
    hatLagZ = s * 0.12;
  } else if (action === 'cast') {
    const p = progress !== null ? THREE.MathUtils.clamp(progress, 0, 1) : (at % 0.85) / 0.85;
    if (p < 0.35) {
      const u = THREE.MathUtils.smoothstep(p / 0.35, 0, 1);
      spine.rotation.x -= 0.16 * u;
      spine.rotation.y -= 0.24 * u;
      armR.rotation.z += 0.56 * u;
      armR.rotation.x -= 0.45 * u;
      armL.rotation.z -= 0.26 * u;
      armL.rotation.x += 0.2 * u;
      staff.rotation.x -= 0.24 * u;
      hatLagX = 0.12 * u;
    } else if (p < 0.65) {
      const u = THREE.MathUtils.smoothstep((p - 0.35) / 0.3, 0, 1);
      spine.rotation.x += -0.16 + 0.44 * u;
      spine.rotation.y += -0.24 + 0.58 * u;
      armR.rotation.z += 0.56 - 0.36 * u;
      armR.rotation.x += -0.45 - 0.68 * u;
      armL.rotation.z -= 0.26;
      armL.rotation.x += 0.2 + 0.15 * u;
      staff.rotation.x += -0.24 + 0.46 * u;
      squashY(1 + Math.sin(u * Math.PI) * 0.08);
      if (hasCape) cape.rotation.x += 0.28 * u;
      hatLagX = -0.18 * u;
    } else {
      const v = 1 - THREE.MathUtils.smoothstep((p - 0.65) / 0.35, 0, 1);
      spine.rotation.x += 0.28 * v;
      spine.rotation.y += 0.34 * v;
      armR.rotation.z += 0.2 * v;
      armR.rotation.x -= 1.13 * v;
      armL.rotation.z -= 0.26 * v;
      armL.rotation.x += 0.35 * v;
      staff.rotation.x += 0.22 * v;
      if (hasCape) cape.rotation.x += 0.28 * v;
      hatLagX = -0.16 * v;
    }
  } else if (action === 'jump') {
    const p = progress !== null ? THREE.MathUtils.clamp(progress, 0, 1) : (at % 0.92) / 0.92;
    if (p < 0.16) {
      const u = w.face ? Math.sin(Math.PI * p / .16) ** 2 : THREE.MathUtils.smoothstep(p / 0.16, 0, 1);
      hips.position.y -= 0.055 * u;
      squashY(1 - 0.13 * u);
      spine.rotation.x += 0.12 * u;
    } else if (p <= 0.86) {
      const air = Math.sin(((p - 0.16) / 0.7) * Math.PI);
      hips.position.y += air * 0.34;
      squashY(1 + air * 0.08);
      spine.rotation.x += 0.08 * air;
      armL.rotation.z -= 0.54 * air;
      armR.rotation.z += 0.54 * air;
      armL.rotation.x -= 0.28 * air;
      armR.rotation.x -= 0.28 * air;
      if (hasLegs) {
        legL.rotation.x -= 0.46 * air;
        legR.rotation.x += 0.32 * air;
      }
      if (hasCape) cape.rotation.x += 0.42 * air;
      if (hasTail) tail.rotation.x -= 0.32 * air;
      hatLagX = -0.18 * air;
    } else {
      const land = w.face ? Math.sin(Math.PI * (p - .86) / .14) ** 2 : 1 - THREE.MathUtils.smoothstep((p - 0.86) / 0.14, 0, 1);
      hips.position.y -= 0.055 * land;
      squashY(1 - 0.13 * land);
    }
  } else if (action === 'hit') {
    const p = progress !== null ? THREE.MathUtils.clamp(progress, 0, 1) : Math.min(1, at / 0.55);
    const imp = Math.sin(p * Math.PI);
    hips.position.z -= 0.1 * imp;
    hips.position.y += 0.03 * imp;
    spine.rotation.x -= 0.34 * imp;
    spine.rotation.z += 0.08 * imp;
    if (hasSeparateHead) head.rotation.x -= 0.22 * imp;
    armL.rotation.z -= 0.52 * imp;
    armR.rotation.z += 0.52 * imp;
    armL.rotation.x -= 0.3 * imp;
    armR.rotation.x -= 0.3 * imp;
    if (hasLegs) {
      legL.rotation.x -= 0.22 * imp;
      legR.rotation.x += 0.2 * imp;
    }
    if (hasCape) cape.rotation.x += 0.36 * imp;
    eyeSquint = 0.82 * imp;
    hatLagX = -0.26 * imp;
    hatLagZ = 0.14 * imp;
  } else if (action === 'victory') {
    const p = progress !== null ? t : at * 7.5;
    const bounce = Math.abs(Math.sin(p));
    hips.position.y += bounce * 0.14;
    hips.rotation.z += Math.sin(p * 0.5) * 0.08;
    spine.rotation.x -= 0.08;
    if (hasSeparateHead) head.rotation.z -= Math.sin(p * 0.5) * 0.1;
    armL.rotation.z -= 0.72 + bounce * 0.2;
    armR.rotation.z += 0.72 + bounce * 0.2;
    armL.rotation.x -= 0.24;
    armR.rotation.x -= 0.24;
    staff.rotation.z += Math.sin(p) * 0.14;
    if (hasLegs) {
      legL.rotation.x += Math.sin(p) * 0.22;
      legR.rotation.x -= Math.sin(p) * 0.22;
    }
    if (hasTail) tail.rotation.y += Math.sin(p * 2) * 0.42;
    if (hasCape) cape.rotation.x += 0.22 * bounce;
    hatLagZ = Math.sin(p * 0.5) * 0.14;
  } else if (action === 'down') {
    const p = progress !== null ? THREE.MathUtils.clamp(progress, 0, 1) : Math.min(1, at / 0.65);
    const k = THREE.MathUtils.smoothstep(p, 0, 0.75);
    w.tilt.rotation.x = -1.32 * k;
    const drop = 0.14 * k;
    hips.position.y -= drop;
    if (rig.meta.downLift) {
      // 在倾斜后的局部坐标系中沿竖直方向补偿，关节重置时自动还原。
      const angle = w.tilt.rotation.x;
      const lift = rig.meta.downLift(angle, drop, w.tilt.position.y);
      hips.position.y += lift * Math.cos(angle);
      hips.position.z -= lift * Math.sin(angle);
    }
    armL.rotation.z -= 0.62 * k;
    armR.rotation.z += 0.58 * k;
    if (hasLegs) {
      legL.rotation.z -= 0.16 * k;
      legR.rotation.z += 0.16 * k;
    }
    eyeSquint = 0.88 * k;
    hatLagX = 0.18 * k;
  }

  (w.hatSegs ?? []).forEach((s, i) => {
    const base = rig.restHatSegs[i];
    if (!base) return;
    const wSeg = (i + 1) * 0.65;
    s.rotation.x = base[0] + hatLagX * wSeg;
    s.rotation.z = base[2] + hatLagZ * wSeg;
  });

  const blinkAmt = Math.sin(rig.state.blinkPhase * Math.PI);
  const lid = Math.max(eyeSquint, blinkAmt * 0.86);
  const lx = THREE.MathUtils.clamp(opts.lookX ?? 0, -1, 1) * 0.014;
  const ly = THREE.MathUtils.clamp(opts.lookY ?? 0, -1, 1) * 0.012;
  (w.eyes ?? []).forEach((e, i) => {
    const es = rig.restEyes[i];
    if (!es) return;
    const yScale = Math.max(0.12, 1 - lid);
    e.white.scale.set(es.ws[0], es.ws[1] * yScale, es.ws[2]);
    e.pupil.scale.set(es.ps[0], es.ps[1] * yScale, es.ps[2]);
    e.pupil.position.set(es.pp[0] + lx, es.pp[1] + ly, es.pp[2]);
  });
}

function makeMats(o, P) {
  const crystal = new THREE.MeshStandardMaterial({
    color: SPELLS.neutralColor,
    emissive: SPELLS.neutralColor,
    emissiveIntensity: 2.4,
    roughness: 0.2,
    flatShading: true,
  });
  if (o.look === 'nailong') {
    return {
      robe: clay('#ffffff', { roughness: 0.74, vertexColors: true }),
      trim: clay(o.palette?.robeTrim ?? '#8db564', { roughness: 0.5 }),
      hat: clay(o.palette?.hat ?? '#cc382b', { roughness: 0.52 }),
      face: clay('#efe0ba', { roughness: 0.75 }),
      eye: clay('#9bcda7', { roughness: 0.3, emissive: '#9bcda7', emissiveIntensity: 0.14 }),
      pupil: clay('#120e18', { roughness: 0.2 }),
      glove: clay('#776739', { roughness: 0.68 }),
      staff: clay(o.palette?.staff ?? '#7f9d4e', { roughness: 0.8 }),
      crystal,
    };
  }
  if (o.look === 'nailong_baby') {
    return {
      robe: clay('#ffffff', { roughness: 0.76, vertexColors: true }),
      trim: clay(o.palette?.robeTrim ?? '#8db564', { roughness: 0.5 }),
      hat: clay(o.palette?.hat ?? '#ffdf64', { roughness: 0.76 }),
      face: clay('#f5c956', { roughness: 0.76 }),
      eye: clay('#dbe5ab', { roughness: 0.28, emissive: '#dbe5ab', emissiveIntensity: 0.14 }),
      pupil: clay('#121016', { roughness: 0.16 }),
      glove: clay('#ffffff', { roughness: 0.74, vertexColors: true }),
      staff: clay(o.palette?.staff ?? '#b88346', { roughness: 0.75 }),
      crystal,
    };
  }
  if (o.look === 'doubao') {
    return {
      robe: clay('#ffffff', { roughness: 0.66, vertexColors: true }),
      trim: clay(o.palette?.robeTrim ?? '#ffe27a', { roughness: 0.4, metalness: 0.25 }),
      hat: clay('#ffffff', { roughness: 0.48, vertexColors: true }),
      face: clay('#f49ca4', { roughness: 0.72 }),
      eye: clay('#ffffff', { roughness: 0.25, emissive: '#ffffff', emissiveIntensity: 0.16 }),
      pupil: clay('#201410', { roughness: 0.15 }),
      glove: clay('#fde0cf', { roughness: 0.66 }),
      staff: clay(o.palette?.staff ?? '#8db2f2', { roughness: 0.55 }),
      crystal,
    };
  }
  if (o.look === 'xuewang' || o.look === 'xuewang_ball') {
    return {
      robe: clay('#ffffff', { roughness: 0.72, vertexColors: true }),
      trim: clay(o.palette?.robeTrim ?? '#f4c44e', { roughness: 0.42, metalness: 0.25 }),
      hat: clay('#ffffff', { roughness: 0.56, vertexColors: true }),
      face: clay('#f47c20', { roughness: 0.62 }),
      eye: clay('#1e46a4', { roughness: 0.22, emissive: '#183888', emissiveIntensity: 0.16 }),
      pupil: clay('#ffffff', { roughness: 0.15, emissive: '#ffffff', emissiveIntensity: 0.42 }),
      glove: clay('#f8fbff', { roughness: 0.72 }),
      staff: clay(o.palette?.staff ?? '#eab23d', { roughness: 0.58 }),
      crystal,
    };
  }
  if (o.look === 'lubi' || o.look === 'loopy') {
    return {
      robe: clay('#ffffff', { roughness: 0.72, vertexColors: true }),
      trim: clay(o.palette?.robeTrim ?? '#f47b60', { roughness: 0.45 }),
      hat: clay('#ffffff', { roughness: 0.5, vertexColors: true }),
      face: clay('#9c2266', { roughness: 0.26 }),
      eye: clay('#142a56', { roughness: 0.16, emissive: '#10244a', emissiveIntensity: 0.2 }),
      pupil: clay('#070b14', { roughness: 0.12 }),
      glove: clay('#ffffff', { roughness: 0.72, vertexColors: true }),
      staff: clay(o.palette?.staff ?? '#b86a88', { roughness: 0.65 }),
      crystal,
    };
  }
  if (o.look === 'zhuzhuxia' || o.look === 'ggbond') {
    const suit = o.palette?.robe ?? '#d82522';
    return {
      robe: clay(suit, { roughness: 0.46 }),
      trim: clay(o.palette?.robeTrim ?? '#ffce1b', { roughness: 0.36, metalness: 0.12 }),
      hat: clay(o.palette?.hat ?? suit, { roughness: 0.44 }),
      face: clay('#f6cdb6', { roughness: 0.62 }),
      eye: clay('#ffffff', { roughness: 0.22, emissive: '#ffffff', emissiveIntensity: 0.16 }),
      pupil: clay('#4a2210', { roughness: 0.16 }),
      glove: clay(suit, { roughness: 0.46 }),
      staff: clay(o.palette?.staff ?? '#eab234', { roughness: 0.45 }),
      crystal,
    };
  }
  if (o.look === 'laoda' || o.look === 'kobe') {
    const trim = o.palette?.robeTrim ?? '#5e2899';
    return {
      robe: clay('#ffffff', { roughness: 0.62, vertexColors: true }),
      trim: clay(trim, { roughness: 0.46 }),
      hat: clay(o.palette?.hat ?? '#ffd84d', { roughness: 0.22, metalness: 0.28, emissive: o.palette?.hat ?? '#ffb41f', emissiveIntensity: 0.65 }),
      face: clay('#ffffff', { roughness: 0.54, vertexColors: true }),
      eye: clay('#ffffff', { roughness: 0.22, emissive: '#ffffff', emissiveIntensity: 0.16 }),
      pupil: clay('#1a100b', { roughness: 0.14 }),
      glove: clay('#844b28', { roughness: 0.56 }),
      staff: clay(o.palette?.staff ?? '#64329c', { roughness: 0.48 }),
      crystal,
    };
  }
  return {
    robe: clay(P.robe, { roughness: 0.72 }),
    trim: clay(P.robeTrim, { roughness: 0.4, metalness: 0.35 }),
    hat: clay(P.hat, { roughness: 0.75, side: THREE.DoubleSide }),
    face: clay(P.face, { roughness: 0.6 }),
    eye: clay('#ffffff', { roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 0.18 }),
    pupil: clay('#110e1a', { roughness: 0.25 }),
    glove: clay(P.glove, { roughness: 0.6 }),
    staff: clay(P.staff, { roughness: 0.85 }),
    crystal,
  };
}

function buildDefaultWizard(yaw, mats, add, o) {
  const rig = createRig(yaw, {
    hips: [0, 0.34, 0], spine: [0, 0.34, 0], head: [0, 0.72, 0.02],
    armL: [-0.4, 0.45, 0.05], armR: [0.4, 0.46, 0.08],
    legL: [-0.14, 0.1, 0], legR: [0.14, 0.1, 0],
    cape: [0, 0.45, -0.3], tail: [0, 0.2, -0.35],
    meta: { hasLegs: false, hasSeparateHead: true, hasCape: false, hasTail: false, strideAmp: 0, hopStyle: true },
  });

  // 圆滚滚长袍身体 + 金边饰条
  rig.add(rig.spine, new THREE.LatheGeometry(V2([[0, 0.02], [0.38, 0.03], [0.46, 0.12], [0.48, 0.3], [0.45, 0.52], [0.39, 0.72], [0.3, 0.88], [0.17, 0.98], [0, 1.02]]), 28), mats.robe);
  rig.add(rig.spine, new THREE.TorusGeometry(0.465, 0.04, 8, 32).rotateX(Math.PI / 2), mats.trim, 0, 0.1, 0);
  rig.add(rig.spine, new THREE.TorusGeometry(0.395, 0.033, 8, 32).rotateX(Math.PI / 2), mats.trim, 0, 0.7, 0);
  rig.add(rig.spine, new THREE.BoxGeometry(0.06, 0.56, 0.03), mats.trim, 0, 0.4, 0.466).rotation.x = -0.06;
  rig.add(rig.spine, new THREE.SphereGeometry(0.055, 10, 8), mats.trim, 0, 0.62, 0.43);

  // 帽檐阴影下的深色小脸与大眼睛
  rig.add(rig.head, new THREE.SphereGeometry(0.26, 20, 14), mats.face, 0, 0.84, 0.17).scale.set(1.2, 0.85, 0.75);
  const eyes = [-1, 1].map((sx) => {
    const group = new THREE.Group();
    group.position.set(sx * 0.095, 0.86, 0.33);
    rig.place(rig.head, group, sx * 0.095, 0.86, 0.33);
    const white = add(group, new THREE.SphereGeometry(0.072, 14, 10), mats.eye);
    white.scale.set(1, 1.15, 0.8);
    const pupil = add(group, new THREE.SphereGeometry(0.036, 10, 8), mats.pupil, 0, 0, 0.05);
    return { group, white, pupil };
  });

  // 宽檐大尖帽：帽尖分 4 段，每段独立弹簧
  const hat = new THREE.Group();
  rig.place(rig.head, hat, o.hatTilt ? -o.hatTilt * 0.25 : 0, 0.97, 0);
  add(hat, new THREE.LatheGeometry(V2([[0, 0.05], [0.3, 0.045], [0.56, 0.0], [0.7, -0.07], [0.69, -0.09], [0.55, -0.03], [0.3, 0.0], [0, 0.0]]), 32), mats.hat);
  add(hat, new THREE.CylinderGeometry(0.335, 0.345, 0.1, 24), mats.trim, 0, 0.09, 0);
  const segDims = [[0.34, 0.26, 0.34], [0.26, 0.18, 0.32], [0.18, 0.1, 0.3], [0.1, 0.008, 0.34]];
  const hatSegs = [];
  let parent = hat;
  let y = 0.04;
  for (const [rb, rt, h] of segDims) {
    const seg = new THREE.Group();
    seg.position.y = y;
    parent.add(seg);
    add(seg, new THREE.CylinderGeometry(rt, rb, h, 20), mats.hat, 0, h / 2, 0);
    hatSegs.push(seg);
    parent = seg;
    y = h;
  }
  add(parent, new THREE.OctahedronGeometry(0.06), mats.trim, 0, y + 0.02, 0);
  hat.scale.setScalar(o.hatScale ?? 1);
  hat.rotation.z = o.hatTilt ?? 0;
  if (o.stars) {
    const starMat = glowMaterial('#ffe27a');
    for (const [x, y2, z] of [[0.2, 0.25, 0.22], [-0.18, 0.45, 0.16], [0.05, 0.7, 0.13]]) add(hat, new THREE.OctahedronGeometry(0.05), starMat, x, y2, z).scale.set(1, 1.4, 0.5);
    const moon = add(hat, new THREE.TorusGeometry(0.11, 0.035, 6, 16, Math.PI * 1.2), starMat, -0.12, 0.2, 0.28);
    moon.rotation.z = 2.2;
  }
  if (o.beard) {
    const beardMat = clay('#f4f1ea', { roughness: 0.9 });
    const beard = rig.add(rig.spine, new THREE.ConeGeometry(0.24, 0.62, 14).rotateX(Math.PI), beardMat, 0, 0.5, 0.3);
    beard.scale.set(1, 1, 0.55);
    beard.rotation.x = 0.28;
    for (const s of [-1, 1]) rig.add(rig.spine, new THREE.SphereGeometry(0.09, 10, 8), beardMat, s * 0.1, 0.76, 0.36).scale.set(1.4, 0.6, 0.8);
  }

  // 悬浮手套
  const glove = (joint, x, y0, z) => {
    const g = new THREE.Group();
    rig.place(joint, g, x, y0, z);
    add(g, new THREE.SphereGeometry(0.115, 14, 10), mats.glove).scale.set(1, 0.9, 1.1);
    add(g, new THREE.SphereGeometry(0.05, 8, 6), mats.glove, Math.sign(-x) * 0.08, 0.04, 0.05);
    add(g, new THREE.TorusGeometry(0.085, 0.03, 6, 14).rotateY(Math.PI / 2), mats.glove, Math.sign(-x) * 0.1, 0, -0.01);
    return g;
  };
  const handL = glove(rig.armL, -0.56, 0.42, 0.1);
  const handR = glove(rig.armR, 0.56, 0.46, 0.16);

  // 歪扭木法杖 + 顶端水晶
  const staff = new THREE.Group();
  staff.rotation.set(0.15, 0, -0.12);
  handR.add(staff);
  const curve = new THREE.CatmullRomCurve3([[0, -0.55, 0], [0.03, -0.2, 0.02], [-0.025, 0.15, -0.01], [0.035, 0.5, 0.02], [0, 0.78, 0]].map((p) => new THREE.Vector3(...p)));
  add(staff, new THREE.TubeGeometry(curve, 24, 0.035, 6), mats.staff);
  add(staff, new THREE.TorusGeometry(0.075, 0.025, 6, 14, Math.PI * 1.4), mats.staff, 0, 0.86, 0).rotation.z = -0.6;
  const crystal = add(staff, new THREE.OctahedronGeometry(0.12), mats.crystal, 0, 0.97, 0);
  crystal.scale.set(0.8, 1.3, 0.8);
  crystal.castShadow = false;
  const crystalHalo = haloSprite(SPELLS.neutralColor, 0.75, 0.6);
  crystalHalo.position.y = 0.97;
  staff.add(crystalHalo);

  return { rig, eyes, hat, hatSegs, handL, handR, staff, crystal, crystalHalo };
}

function sculptDoubaoHead(geo) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    // 额头略收窄、下颊饱满、眼窝微平、中间直接雕出小翘鼻
    if (y > 0.08) x *= 1 - THREE.MathUtils.smoothstep(y, 0.08, 0.34) * 0.07;
    const cheek = Math.exp(-Math.pow((y + 0.11) / 0.12, 2)) * THREE.MathUtils.smoothstep(Math.abs(x), 0.1, 0.32);
    x += Math.sign(x) * cheek * 0.016;
    if (z > 0.12) {
      const eyeSocket = (Math.exp(-Math.pow((x - 0.125) / 0.085, 2)) + Math.exp(-Math.pow((x + 0.125) / 0.085, 2)))
        * Math.exp(-Math.pow((y + 0.015) / 0.085, 2));
      z -= eyeSocket * 0.012;
      const nose = Math.exp(-Math.pow(x / 0.034, 2)) * Math.exp(-Math.pow((y + 0.092) / 0.042, 2));
      z += nose * 0.024;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  smoothSeamNormals(geo);
  const baseSkin = new THREE.Color('#fde0cf');
  const blushC = new THREE.Color('#f49aa3');
  const warmC = new THREE.Color('#f4bda8');
  return paintGeo(geo, (x, y, z, out) => {
    out.copy(baseSkin);
    if (z > 0.08) {
      const bL = Math.exp(-((x + 0.185) ** 2 / 0.0065 + (y + 0.125) ** 2 / 0.0032));
      const bR = Math.exp(-((x - 0.185) ** 2 / 0.0065 + (y + 0.125) ** 2 / 0.0032));
      out.lerp(blushC, Math.min(0.68, (bL + bR) * 0.68));
      const noseTint = Math.exp(-(x ** 2 / 0.0016 + (y + 0.095) ** 2 / 0.0018));
      out.lerp(warmC, noseTint * 0.38);
    }
    if (y < -0.22) out.lerp(warmC, THREE.MathUtils.smoothstep(-y, 0.22, 0.35) * 0.35);
  });
}

function sculptDoubaoBackHair(geo) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    // 波波头后脑齐平收尾并刻出偏分顶缝
    if (y < -0.34) y = -0.34 + (y + 0.34) * 0.16;
    const partDip = Math.exp(-Math.pow((x - 0.085) / 0.048, 2)) * THREE.MathUtils.smoothstep(y, 0.14, 0.38);
    y -= partDip * 0.032;
    if (x < 0.06 && z > 0) {
      const leftBang = THREE.MathUtils.smoothstep(0.06 - x, 0, 0.28) * THREE.MathUtils.smoothstep(y, 0.03, 0.32);
      z += leftBang * 0.085;
      y += leftBang * 0.02;
    }
    if (x > 0 && z > -0.04) z -= THREE.MathUtils.smoothstep(x, 0.06, 0.34) * 0.038;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  smoothSeamNormals(geo);
  const rootC = new THREE.Color('#39251c');
  const sheenC = new THREE.Color('#5c4132');
  return paintGeo(geo, (x, y, z, out) => {
    const sheen = Math.exp(-Math.pow((y - 0.16) / 0.22, 2)) * 0.65 + THREE.MathUtils.smoothstep(y, 0.0, 0.36) * 0.35;
    const groove = Math.exp(-Math.pow((x - 0.085) / 0.055, 2)) * THREE.MathUtils.smoothstep(y, 0.15, 0.38);
    out.copy(rootC).lerp(sheenC, THREE.MathUtils.clamp(sheen * (1 - groove * 0.65), 0, 1));
  });
}

function buildDoubao(yaw, mats, add, o) {
  const rig = createRig(yaw, {
    hips: [0, 0.36, 0], spine: [0, 0.36, 0], head: [0, 0.39, 0.01],
    armL: [-0.36, 0.46, 0.06], armR: [0.36, 0.48, 0.1],
    legL: [-0.118, 0.35, 0.005], legR: [0.118, 0.35, 0.005],
    cape: [0, 0.38, -0.18], tail: [0, 0.25, -0.2],
    meta: { hasLegs: true, hasSeparateHead: true, hasCape: false, hasTail: false, strideAmp: 0.56, hopStyle: false },
  });
  const teamMat = o.palette?.robe ? clay(o.palette.robe, { roughness: 0.55 }) : null;
  const hairSheen = new THREE.Color('#5a3f30');
  const hairRoot = new THREE.Color('#3b271d');

  // 雕出婴儿肥颊、小翘鼻与融合腮红的 Q 版大脑袋
  rig.add(rig.head, sculptDoubaoHead(new THREE.SphereGeometry(0.35, 20, 14)), mats.robe, 0, 0.7, 0.02).scale.set(1.02, 1.02, 0.96);

  // 右侧露出的双色立体小肉耳
  const earInner = new THREE.Color('#f3a8aa');
  const earGeo = paintGeo(new THREE.SphereGeometry(0.074, 12, 8), (_, __, z, c) => {
    c.set('#fde0cf').lerp(earInner, THREE.MathUtils.smoothstep(z, 0.01, 0.065) * 0.45);
  });
  const ear = rig.add(rig.head, earGeo, mats.robe, 0.346, 0.59, -0.01);
  ear.scale.set(1.02, 0.92, 0.45);
  ear.rotation.set(0, -0.22, -0.08);

  // 偏分深棕渐层波波头：后脑发壳 + 左侧流畅长刘海弧片 + 右侧绕耳短发缕
  const backHair = rig.add(rig.head, sculptDoubaoBackHair(new THREE.SphereGeometry(0.378, 20, 14)), mats.hat, -0.008, 0.768, -0.05);
  backHair.scale.set(1.01, 1.02, 0.97);
  const leftCurl = taperTube(
    [[0.06, 1.05, 0.03], [-0.14, 1.01, 0.145], [-0.278, 0.84, 0.128], [-0.305, 0.57, 0.095], [-0.275, 0.33, 0.055]],
    18,
    (t) => {
      const endTaper = t > 0.88 ? Math.max(0.06, Math.cos(((t - 0.88) / 0.12) * Math.PI * 0.48)) : 1;
      const startTaper = Math.min(1, 0.45 + t * 3.0);
      const w = (0.06 + Math.sin(t * Math.PI * 0.78) * 0.042) * startTaper * endTaper;
      return [w * 0.84, w * 1.15];
    },
    12,
  );
  paintGeo(leftCurl, (_, y, __, c) => c.copy(hairRoot).lerp(hairSheen, THREE.MathUtils.clamp((y - 0.32) / 0.75, 0.15, 0.9)));
  rig.add(rig.head, leftCurl, mats.hat);

  const rightLock = taperTube(
    [[0.08, 1.03, 0.04], [0.24, 0.92, 0.095], [0.298, 0.66, -0.05], [0.24, 0.38, -0.03]],
    14,
    (t) => {
      const tip = t > 0.75 ? Math.max(0.04, (1 - t) / 0.25) : 1;
      const start = Math.min(1, 0.4 + t * 3);
      const w = (0.044 + Math.sin(t * Math.PI) * 0.022) * start * tip;
      return [w * 0.76, w * 1.15];
    },
    10,
  );
  paintGeo(rightLock, (_, y, __, c) => c.copy(hairRoot).lerp(hairSheen, THREE.MathUtils.clamp((y - 0.35) / 0.7, 0.1, 0.85)));
  rig.add(rig.head, rightLock, mats.hat);

  // 大眼（含高光与柔焦眼线）+ 哑光弯眉 + 贴合微笑唇
  const lashMat = clay('#1d1310', { roughness: 0.55 });
  const browMat = clay('#3b271e', { roughness: 0.84 });
  const eyes = [-1, 1].map((sx) => {
    const group = new THREE.Group();
    group.rotation.y = sx * 0.24;
    group.scale.set(1.05, 0.95, 1);
    rig.place(rig.head, group, sx * 0.125, 0.678, 0.292);
    const white = add(group, new THREE.SphereGeometry(0.078, 14, 10), mats.eye);
    white.scale.set(1, 1.15, 0.8);
    const pupil = add(group, new THREE.SphereGeometry(0.05, 12, 8), mats.pupil, 0, 0, 0.042);
    pupil.scale.set(1, 1.04, 0.62);
    add(pupil, new THREE.SphereGeometry(0.015, 6, 6), mats.eye, -0.016, 0.017, 0.042);
    const lash = add(group, new THREE.TorusGeometry(0.076, 0.011, 6, 14, Math.PI * 0.9), lashMat, 0, 0.016, 0.026);
    lash.rotation.set(-0.22, 0, Math.PI * 0.05 - sx * 0.16);
    return { group, white, pupil };
  });
  for (const sx of [-1, 1]) {
    const brow = rig.add(rig.head, new THREE.TorusGeometry(0.072, 0.012, 6, 12, Math.PI * 0.54), browMat, sx * 0.126, 0.742, 0.342);
    brow.rotation.set(-0.28, sx * 0.24, Math.PI * 0.23 - sx * 0.06);
  }
  const smileLine = taperTube(
    [[-0.048, 0.542, 0.298], [0, 0.526, 0.312], [0.048, 0.542, 0.298]],
    10,
    (t) => 0.0038 + Math.sin(t * Math.PI) * 0.0028,
    6,
  );
  rig.add(rig.head, smileLine, clay('#a85454', { roughness: 0.6 }));
  const lowerLip = rig.add(rig.head, new THREE.CapsuleGeometry(0.006, 0.04, 4, 8).rotateZ(Math.PI / 2), clay('#f19b97', { roughness: 0.68 }), 0, 0.519, 0.306);
  lowerLip.scale.set(1, 0.65, 0.5);

  // 塑形带肉感短光腿 + 柔和透红四趾圆脚丫
  const legPts = [[0, 0.03], [0.06, 0.04], [0.058, 0.1], [0.072, 0.2], [0.08, 0.3], [0.078, 0.355], [0, 0.37]];
  const legGeo = smoothSeamNormals(paintGeo(new THREE.LatheGeometry(V2(legPts), 14, Math.PI, Math.PI * 2), (_, y, z, c) => {
    c.set('#fde0cf').lerp(new THREE.Color('#f4baa4'), (1 - THREE.MathUtils.clamp(y / 0.22, 0, 1)) * 0.35 + (z > 0.04 ? 0.12 : 0));
  }));
  const toeSpec = [[-0.042, 0.022, 0.135, 0.025], [-0.014, 0.021, 0.15, 0.021], [0.016, 0.02, 0.146, 0.019], [0.044, 0.019, 0.132, 0.017]];
  const footGeo = fillColor(new THREE.SphereGeometry(0.082, 12, 8), '#fce0cf');
  for (const sx of [-1, 1]) {
    const legJoint = sx < 0 ? rig.legL : rig.legR;
    const leg = rig.add(legJoint, legGeo, mats.robe, sx * 0.118, 0.005, 0.005);
    leg.rotation.z = sx * 0.04;
    rig.add(legJoint, footGeo, mats.robe, sx * 0.134, 0.036, 0.055).scale.set(1.1, 0.44, 1.26);
    for (const [ox, ty, tz, r] of toeSpec) {
      const toeGeo = fillColor(new THREE.SphereGeometry(r, 8, 6), '#f8cbb8');
      rig.add(legJoint, toeGeo, mats.robe, sx * (0.134 - ox), ty, tz).scale.set(0.92, 0.78, 1.25);
    }
  }

  // 标志性蓬松大红围巾（绕颈一圈并垂落前襟短尾）
  const scarfGeo = taperTube(
    [
      [0.04, 0.382, 0.205], [0.215, 0.388, 0.105], [0.232, 0.394, -0.055], [0.145, 0.398, -0.19],
      [0, 0.4, -0.225], [-0.145, 0.398, -0.19], [-0.232, 0.39, -0.04], [-0.205, 0.376, 0.145],
      [0, 0.358, 0.245], [0.122, 0.346, 0.246], [0.142, 0.275, 0.238], [0.125, 0.205, 0.218],
    ],
    40,
    (t) => {
      const capStart = t < 0.06 ? 0.28 + (t / 0.06) * 0.72 : 1;
      const capEnd = t > 0.92 ? Math.max(0.18, (1 - t) / 0.08) : 1;
      if (t > 0.78) return [0.048 * capEnd, 0.032 * capEnd];
      const fold = 1 + Math.sin(t * Math.PI * 10) * 0.04;
      return [0.052 * capStart * fold, 0.06 * capStart * fold];
    },
    10,
  );
  const scarfMainC = new THREE.Color('#e22830');
  const scarfDeepC = new THREE.Color('#ad1720');
  paintGeo(scarfGeo, (x, y, z, c) => {
    const shade = THREE.MathUtils.smoothstep(0.395 - y, 0, 0.08) * 0.45 + (Math.sin(x * 36 + y * 24 + z * 18) * 0.5 + 0.5) * 0.16;
    c.copy(scarfMainC).lerp(scarfDeepC, THREE.MathUtils.clamp(shade, 0, 0.65));
  });
  rig.add(rig.head, scarfGeo, clay('#ffffff', { roughness: 0.72, vertexColors: true }));

  // 头顶弹性 2 段蓬松发丝弧线（传入队伍色时附带队伍发卡）
  const hat = new THREE.Group();
  rig.place(rig.head, hat, 0.052, 1.084, 0.015);
  const hatSegs = [];
  const seg0 = new THREE.Group();
  hat.add(seg0);
  const wave0 = fillColor(new THREE.CapsuleGeometry(0.042, 0.13, 4, 8), '#583d2e');
  const w0 = add(seg0, wave0, mats.hat, -0.055, 0.015, 0.015);
  w0.scale.set(0.8, 1, 1.45);
  w0.rotation.set(0.12, 0, 1.22);
  hatSegs.push(seg0);
  const seg1 = new THREE.Group();
  seg1.position.set(-0.115, 0.025, 0.015);
  seg0.add(seg1);
  const wave1 = fillColor(new THREE.CapsuleGeometry(0.032, 0.1, 4, 8), '#583d2e');
  const w1 = add(seg1, wave1, mats.hat, -0.055, -0.028, 0.01);
  w1.scale.set(0.78, 1, 1.3);
  w1.rotation.set(0.18, 0, 1.68);
  hatSegs.push(seg1);
  if (teamMat) {
    const clip = add(hat, new THREE.CapsuleGeometry(0.02, 0.095, 4, 8), teamMat, 0.09, 0.03, 0.08);
    clip.rotation.set(0.28, -0.2, -1.15);
  }

  // 悬浮嫩肉小圆手 + 拇指（队伍模式下带手环）
  const hand = (joint, x, y0, z) => {
    const sx = Math.sign(x);
    const g = new THREE.Group();
    rig.place(joint, g, x, y0, z);
    add(g, new THREE.SphereGeometry(0.088, 12, 10), mats.glove).scale.set(0.95, 0.9, 1.1);
    add(g, new THREE.SphereGeometry(0.038, 8, 6), mats.glove, -sx * 0.068, 0.035, 0.045);
    if (teamMat) add(g, new THREE.TorusGeometry(0.066, 0.018, 6, 12).rotateY(Math.PI / 2), teamMat, -sx * 0.055, 0, -0.01);
    return g;
  };
  const handL = hand(rig.armL, -0.56, 0.42, 0.1);
  const handR = hand(rig.armR, 0.56, 0.46, 0.16);

  // 星环简约法杖 + 发光水晶
  const staff = new THREE.Group();
  staff.rotation.set(0.15, 0, -0.12);
  handR.add(staff);
  const curve = new THREE.CatmullRomCurve3([[0, -0.44, 0], [0.018, -0.14, 0.012], [-0.012, 0.16, -0.008], [0.015, 0.45, 0.01], [0, 0.7, 0]].map((p) => new THREE.Vector3(...p)));
  add(staff, new THREE.TubeGeometry(curve, 18, 0.028, 6), mats.staff);
  add(staff, new THREE.TorusGeometry(0.115, 0.018, 6, 14), teamMat ?? mats.trim, 0, 0.84, 0).rotation.y = 0.3;
  const crystal = add(staff, new THREE.OctahedronGeometry(0.105), mats.crystal, 0, 0.84, 0);
  crystal.scale.set(0.8, 1.25, 0.8);
  crystal.castShadow = false;
  const crystalHalo = haloSprite(SPELLS.neutralColor, 0.75, 0.6);
  crystalHalo.position.y = 0.84;
  staff.add(crystalHalo);

  return { rig, eyes, hat, hatSegs, handL, handR, staff, crystal, crystalHalo };
}

function sculptNailongBody(geo) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const zN = r > 1e-4 ? z / r : 0;
    const front = Math.max(0, zN);
    // 前凸大圆肚、微驼后背、喉窝微收、小鸭嘴吻部与柔和眼窝
    const bellyW = Math.exp(-Math.pow((y - 0.49) / 0.24, 2));
    const backSlope = THREE.MathUtils.smoothstep(y, 0.68, 1.15);
    const throatDip = Math.exp(-Math.pow((y - 1.01) / 0.05, 2));
    const snoutW = Math.exp(-Math.pow((y - 1.095) / 0.075, 2));
    x *= 1 - THREE.MathUtils.smoothstep(y, 0.88, 1.14) * 0.06;
    z += bellyW * (front * 0.058 - 0.012) + backSlope * 0.032 - throatDip * front * 0.012 + snoutW * Math.pow(front, 1.35) * 0.05;
    if (z > 0.02 && y > 1.1) {
      const sock = (Math.exp(-Math.pow((x - 0.084) / 0.058, 2)) + Math.exp(-Math.pow((x + 0.084) / 0.058, 2)))
        * Math.exp(-Math.pow((y - 1.182) / 0.058, 2));
      z -= sock * 0.016;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  smoothSeamNormals(geo);
  const yellowC = new THREE.Color('#f7c942');
  const shadeC = new THREE.Color('#da9c22');
  const creamC = new THREE.Color('#efe0ba');
  return paintGeo(geo, (x, y, z, out) => {
    out.copy(yellowC);
    const lowAO = THREE.MathUtils.smoothstep(0.32 - y, 0, 0.14);
    const neckAO = Math.exp(-Math.pow((y - 1.015) / 0.045, 2)) * (z > 0 ? 0.45 : 0.15);
    out.lerp(shadeC, Math.min(0.65, lowAO * 0.55 + neckAO));
    if (z > 0.01 && y > 0.25 && y < 0.91) {
      const ang = Math.atan2(x, z);
      const d = Math.hypot((y - 0.565) / 0.3, ang / 0.97);
      const mask = 1 - THREE.MathUtils.smoothstep(d, 0.78, 1.06);
      out.lerp(creamC, mask);
    }
  });
}

function buildNailong(yaw, mats, add, o) {
  const rig = createRig(yaw, {
    hips: [0, 0.24, 0], spine: [0, 0.24, 0], head: [0, 1.09, 0],
    armL: [-0.28, 0.56, 0.04], armR: [0.28, 0.56, 0.08],
    legL: [-0.142, 0.24, 0.005], legR: [0.142, 0.24, 0.005],
    cape: [0, 0.72, -0.2], tail: [0, 0.24, -0.26],
    meta: { hasLegs: true, hasSeparateHead: false, hasCape: false, hasTail: false, strideAmp: 0.54, hopStyle: false },
  });
  const teamMat = o.palette?.robe ? clay(o.palette.robe, { roughness: 0.62 }) : mats.trim;

  // 梨形黏土主体：适度微缩高度以便头顶吸附马桶搋子，保持无缝奶白大肚皮
  const bodyPts = [
    [0, 0.21], [0.16, 0.22], [0.27, 0.27], [0.34, 0.36], [0.375, 0.46],
    [0.38, 0.56], [0.355, 0.67], [0.305, 0.78], [0.245, 0.88], [0.2, 0.97],
    [0.175, 1.04], [0.165, 1.11], [0.155, 1.175], [0.132, 1.23], [0.09, 1.265], [0.04, 1.28], [0, 1.286],
  ];
  const bodyGeo = sculptNailongBody(new THREE.LatheGeometry(V2(bodyPts), 28, Math.PI, Math.PI * 2));
  bodyGeo.scale(0.94, 0.86, 0.94);
  rig.add(rig.spine, bodyGeo, mats.robe);

  // 微凸肩头肉感过渡
  const shoulderGeo = fillColor(new THREE.SphereGeometry(0.102, 10, 8), '#f7c942');
  for (const sx of [-1, 1]) {
    const sh = rig.add(rig.spine, shoulderGeo, mats.robe, sx * 0.193, 0.615, 0.014);
    sh.scale.set(0.8, 1.15, 0.92);
    sh.rotation.z = sx * 0.3;
  }

  // 浅青绿外凸蛙眼 + 高光黑瞳 + 吻下扁平一字嘴
  const catchMat = clay('#ffffff', { roughness: 0.2, emissive: '#ffffff', emissiveIntensity: 0.3 });
  const eyes = [-1, 1].map((sx) => {
    const group = new THREE.Group();
    group.rotation.set(-0.05, sx * 0.4, 0);
    rig.place(rig.spine, group, sx * 0.079, 1.016, 0.13);
    const white = add(group, new THREE.SphereGeometry(0.058, 14, 10), mats.eye);
    white.scale.set(1, 1.15, 0.8);
    const pupil = add(group, new THREE.SphereGeometry(0.029, 10, 8), mats.pupil, 0, 0, 0.04);
    pupil.scale.set(1, 1, 0.65);
    add(pupil, new THREE.SphereGeometry(0.0088, 6, 6), catchMat, -0.01, 0.01, 0.028);
    return { group, white, pupil };
  });
  rig.add(rig.spine, new THREE.CapsuleGeometry(0.0042, 0.056, 4, 8).rotateZ(Math.PI / 2), mats.pupil, 0, 0.925, 0.224);

  // 黄棕渐变粗短鸡腿 + 橄榄棕三趾脚蹼
  const legPts = [[0, 0.02], [0.044, 0.03], [0.05, 0.09], [0.075, 0.17], [0.105, 0.25], [0.112, 0.3], [0, 0.31]];
  const legGeo = smoothSeamNormals(paintGeo(new THREE.LatheGeometry(V2(legPts), 12, Math.PI, Math.PI * 2), (_, y, __, c) => {
    c.set('#786839').lerp(new THREE.Color('#f7c942'), THREE.MathUtils.smoothstep(y, 0.04, 0.22));
  }));
  legGeo.scale(0.94, 0.86, 0.94);
  for (const sx of [-1, 1]) {
    const legJoint = sx < 0 ? rig.legL : rig.legR;
    const leg = rig.add(legJoint, legGeo, mats.robe, sx * 0.142, 0.025, 0.005);
    leg.rotation.set(0.06, 0, -sx * 0.12);
    rig.add(legJoint, new THREE.SphereGeometry(0.08, 12, 8), mats.glove, sx * 0.172, 0.032, 0.062).scale.set(1.1, 0.39, 1.3);
    for (const a of [-0.42, 0, 0.42]) {
      const toe = rig.add(legJoint, new THREE.CapsuleGeometry(0.019, 0.05, 4, 6), mats.glove, sx * 0.172 + Math.sin(a) * 0.064, 0.02, 0.132 + Math.cos(a) * 0.052);
      toe.rotation.set(Math.PI / 2, 0, -a);
    }
  }

  // 队伍识别小围巾与结（仅传入队伍色时显示）
  if (o.palette?.robe) {
    const scarf = rig.add(rig.spine, new THREE.TorusGeometry(0.174, 0.021, 6, 18).rotateX(Math.PI / 2), teamMat, 0, 0.851, 0.014);
    scarf.rotation.x = 0.22;
    rig.add(rig.spine, new THREE.SphereGeometry(0.032, 8, 6), teamMat, 0.075, 0.835, -0.164);
  }

  // 头顶戳着马桶搋子：红色橡胶吸盘 + 原木搋杆（2 段弹性晃动）
  const hat = new THREE.Group();
  hat.rotation.set(-0.08, 0, -0.14);
  rig.place(rig.head, hat, 0, 1.095, -0.004);
  const hatSegs = [];
  const seg0 = new THREE.Group();
  hat.add(seg0);
  const cupGeo = smoothSeamNormals(new THREE.LatheGeometry(V2([
    [0, 0.016], [0.095, 0.004], [0.112, -0.014], [0.126, -0.008], [0.122, 0.01],
    [0.092, 0.028], [0.072, 0.068], [0.042, 0.092], [0.028, 0.102], [0, 0.105],
  ]), 22, Math.PI, Math.PI * 2));
  add(seg0, cupGeo, mats.hat);
  hatSegs.push(seg0);
  const seg1 = new THREE.Group();
  seg1.position.set(0, 0.088, 0);
  seg0.add(seg1);
  const woodGeo = smoothSeamNormals(new THREE.LatheGeometry(V2([
    [0, 0], [0.023, 0], [0.018, 0.024], [0.016, 0.172], [0.022, 0.19], [0.018, 0.205], [0, 0.21],
  ]), 14, Math.PI, Math.PI * 2));
  add(seg1, woodGeo, clay('#d6a46c', { roughness: 0.72 }));
  hatSegs.push(seg1);

  // 黄棕渐变短腕 + 悬浮四指橄榄棕小爪（左手内收贴近圆肚）
  const armGeo = paintGeo(new THREE.CapsuleGeometry(0.048, 0.045, 4, 10), (_, y, __, c) => {
    c.set('#776739').lerp(new THREE.Color('#f7c942'), THREE.MathUtils.smoothstep(y, -0.025, 0.035));
  });
  const paw = (joint, x, y0, z, isLeft) => {
    const sx = Math.sign(x);
    const g = new THREE.Group();
    rig.place(joint, g, x, y0, z);
    const ox = isLeft ? 0.095 : -0.025;
    const oy = isLeft ? 0.025 : 0;
    const oz = isLeft ? 0.06 : 0;
    const arm = add(g, armGeo, mats.robe, ox - sx * 0.036, oy + 0.016, oz - 0.028);
    arm.rotation.set(0.32, 0, -sx * 0.48);
    add(g, new THREE.SphereGeometry(0.082, 12, 10), mats.glove, ox, oy, oz).scale.set(0.95, 0.85, 1.15);
    for (const a of [-0.52, -0.16, 0.2, 0.56]) {
      const f = add(g, new THREE.CapsuleGeometry(0.019, 0.044, 4, 6), mats.glove, ox - sx * 0.046, oy + Math.sin(a) * 0.044, oz + 0.076 + Math.cos(a) * 0.02);
      f.rotation.set(Math.PI / 2 - a * 0.5, 0, sx * 0.36);
    }
    return g;
  };
  const handL = paw(rig.armL, -0.56, 0.42, 0.1, true);
  const handR = paw(rig.armR, 0.56, 0.46, 0.16, false);

  // 荷叶芦苇法杖 + 发光水晶
  const staff = new THREE.Group();
  staff.rotation.set(0.15, 0, -0.12);
  handR.add(staff);
  const curve = new THREE.CatmullRomCurve3([[0, -0.46, 0], [0.02, -0.15, 0.015], [-0.016, 0.16, -0.01], [0.022, 0.46, 0.015], [0, 0.72, 0]].map((p) => new THREE.Vector3(...p)));
  add(staff, new THREE.TubeGeometry(curve, 20, 0.03, 6), mats.staff);
  add(staff, new THREE.CylinderGeometry(0.038, 0.038, 0.11, 10), teamMat, 0, 0.02, 0);
  add(staff, new THREE.ConeGeometry(0.088, 0.072, 6).rotateX(Math.PI), mats.trim, 0, 0.74, 0);
  const crystal = add(staff, new THREE.OctahedronGeometry(0.112), mats.crystal, 0, 0.86, 0);
  crystal.scale.set(0.8, 1.3, 0.8);
  crystal.castShadow = false;
  const crystalHalo = haloSprite(SPELLS.neutralColor, 0.75, 0.6);
  crystalHalo.position.y = 0.86;
  staff.add(crystalHalo);

  return { rig, eyes, hat, hatSegs, handL, handR, staff, crystal, crystalHalo };
}

function sculptNailongBabyBody(geo) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const front = r > 1e-4 ? Math.max(0, z / r) : 0;
    // 胖墩墩前凸小圆肚、轻柔面颊隆起与眼窝微压平
    const bellyW = Math.exp(-Math.pow((y - 0.4) / 0.22, 2));
    const cheekW = Math.exp(-Math.pow((y - 0.785) / 0.08, 2));
    const chinFold = Math.exp(-Math.pow((y - 0.695) / 0.055, 2));
    z += bellyW * (front * 0.024 - 0.004) + cheekW * front * 0.01 - chinFold * front * 0.006;
    if (z > 0.08 && y > 0.78) {
      const sock = (Math.exp(-Math.pow((x - 0.142) / 0.072, 2)) + Math.exp(-Math.pow((x + 0.142) / 0.072, 2)))
        * Math.exp(-Math.pow((y - 0.875) / 0.072, 2));
      z -= sock * 0.012;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  smoothSeamNormals(geo);
  const baseC = new THREE.Color('#ffe26a');
  const crownC = new THREE.Color('#fff39c');
  const warmAO = new THREE.Color('#ebac3b');
  return paintGeo(geo, (x, y, z, out) => {
    out.copy(baseC);
    const crownMix = THREE.MathUtils.smoothstep(y, 0.88, 1.08) * 0.65;
    const frontBelly = z > 0.12 ? Math.exp(-((x / 0.24) ** 2 + ((y - 0.48) / 0.22) ** 2)) * 0.35 : 0;
    out.lerp(crownC, Math.min(0.72, crownMix + frontBelly));
    const lowAO = THREE.MathUtils.smoothstep(0.28 - y, 0, 0.14) * 0.62;
    const chinAO = z > 0.1 ? Math.exp(-((x / 0.11) ** 2 + ((y - 0.76) / 0.028) ** 2)) * 0.28 : 0;
    out.lerp(warmAO, Math.min(0.65, lowAO + chinAO));
  });
}

function buildNailongBaby(yaw, mats, add, o) {
  const rig = createRig(yaw, {
    hips: [0, 0.19, 0], spine: [0, 0.19, 0], head: [0, 1.08, 0],
    armL: [-0.34, 0.52, 0.04], armR: [0.34, 0.52, 0.08],
    legL: [-0.155, 0.18, 0.015], legR: [0.155, 0.18, 0.015],
    cape: [0, 0.55, -0.32], tail: [0, 0.2, -0.32],
    meta: { hasLegs: true, hasSeparateHead: false, hasCape: false, hasTail: false, strideAmp: 0.44, hopStyle: false },
  });
  const teamMat = o.palette?.robe ? clay(o.palette.robe, { roughness: 0.62 }) : mats.trim;

  // 圆矮胖奶黄团子主躯干（无缝饱满蛋梨形）
  const bodyPts = [
    [0, 0.135], [0.165, 0.14], [0.285, 0.17], [0.36, 0.235], [0.402, 0.32],
    [0.412, 0.415], [0.398, 0.51], [0.368, 0.605], [0.338, 0.695], [0.318, 0.785],
    [0.305, 0.87], [0.282, 0.948], [0.242, 1.012], [0.178, 1.06], [0.095, 1.086], [0, 1.096],
  ];
  rig.add(rig.spine, sculptNailongBabyBody(new THREE.LatheGeometry(V2(bodyPts), 28, Math.PI, Math.PI * 2)), mats.robe);

  // 一对短粗圆墩小黄腿（贴合大圆肚底部）
  const legPts = [
    [0, 0.0], [0.078, 0.003], [0.104, 0.016], [0.112, 0.05],
    [0.114, 0.125], [0.115, 0.2], [0, 0.21],
  ];
  const legGeo = smoothSeamNormals(paintGeo(new THREE.LatheGeometry(V2(legPts), 16, Math.PI, Math.PI * 2), (_, y, __, c) => {
    c.set('#ebac3b').lerp(new THREE.Color('#ffe066'), THREE.MathUtils.smoothstep(y, 0.015, 0.15));
  }));
  for (const sx of [-1, 1]) {
    rig.add(sx < 0 ? rig.legL : rig.legR, legGeo, mats.robe, sx * 0.155, 0, 0.015);
  }

  // 宽距青柠细边大黑圆眼 + 温柔微笑弧嘴
  const rimMat = clay('#76884f', { roughness: 0.55 });
  const catchMat = clay('#ffffff', { roughness: 0.18, emissive: '#ffffff', emissiveIntensity: 0.35 });
  const eyes = [-1, 1].map((sx) => {
    const group = new THREE.Group();
    group.rotation.set(-0.08, sx * 0.28, 0);
    rig.place(rig.spine, group, sx * 0.142, 0.875, 0.246);
    const white = add(group, new THREE.SphereGeometry(0.072, 14, 10), mats.eye);
    white.scale.set(1, 1.08, 0.78);
    add(white, new THREE.TorusGeometry(0.07, 0.0055, 6, 16), rimMat, 0, 0, 0.014);
    const pupil = add(group, new THREE.SphereGeometry(0.049, 12, 8), mats.pupil, 0, 0, 0.044);
    pupil.scale.set(1, 1.05, 0.65);
    add(pupil, new THREE.SphereGeometry(0.011, 6, 6), catchMat, -0.014, 0.016, 0.036);
    return { group, white, pupil };
  });
  const smile = taperTube(
    [[-0.076, 0.794, 0.32], [0, 0.776, 0.333], [0.076, 0.794, 0.32]],
    10,
    (t) => 0.0038 + Math.sin(t * Math.PI) * 0.0042,
    6,
  );
  rig.add(rig.spine, smile, clay('#6e4418', { roughness: 0.58 }));

  // 队伍识别肩环与头饰夹（仅传入队伍色时显示）
  const hat = new THREE.Group();
  rig.place(rig.head, hat, 0, 1.088, -0.005);
  if (o.palette?.robe) {
    const collar = rig.add(rig.spine, new THREE.TorusGeometry(0.348, 0.026, 6, 20).rotateX(Math.PI / 2), teamMat, 0, 0.68, 0.005);
    collar.rotation.x = 0.08;
    const clip = add(hat, new THREE.CapsuleGeometry(0.022, 0.072, 4, 8), teamMat, 0.072, 0.016, 0.045);
    clip.rotation.set(0.2, -0.2, -1.05);
  }

  // 头顶弹性 2 段迷你奶黄呆毛顶芽
  const hatSegs = [];
  const seg0 = new THREE.Group();
  hat.add(seg0);
  add(seg0, new THREE.CapsuleGeometry(0.018, 0.016, 4, 8), mats.hat, 0, 0.008, 0).rotation.set(-0.35, 0, 0);
  hatSegs.push(seg0);
  const seg1 = new THREE.Group();
  seg1.position.set(0, 0.02, -0.006);
  seg0.add(seg1);
  add(seg1, new THREE.CapsuleGeometry(0.013, 0.014, 4, 8), mats.hat, 0, 0.008, -0.004).rotation.set(-0.62, 0, -0.14);
  hatSegs.push(seg1);

  // 短小水滴垂臂（自然贴合身体两侧下垂）
  const armGeo = smoothSeamNormals(paintGeo(new THREE.LatheGeometry(V2([
    [0, -0.11], [0.028, -0.102], [0.052, -0.065], [0.064, 0.0],
    [0.066, 0.062], [0.05, 0.102], [0, 0.115],
  ]), 14, Math.PI, Math.PI * 2), (_, y, __, c) => {
    c.set('#ebac3b').lerp(new THREE.Color('#ffe26a'), THREE.MathUtils.smoothstep(y, -0.09, 0.04));
  }));
  const armHand = (joint, x, y0, z, isLeft) => {
    const g = new THREE.Group();
    rig.place(joint, g, x, y0, z);
    const m = add(g, armGeo, mats.glove, isLeft ? 0.155 : -0.025, isLeft ? 0.035 : 0.01, isLeft ? -0.05 : -0.01);
    m.scale.set(0.88, 1.02, 0.94);
    m.rotation.set(0.08, 0, isLeft ? -0.26 : 0.24);
    return g;
  };
  const handL = armHand(rig.armL, -0.56, 0.42, 0.1, true);
  const handR = armHand(rig.armR, 0.56, 0.46, 0.16, false);

  // 嫩芽木蜜法杖 + 发光水晶
  const staff = new THREE.Group();
  staff.rotation.set(0.15, 0, -0.12);
  handR.add(staff);
  const curve = new THREE.CatmullRomCurve3([[0, -0.44, 0], [0.016, -0.14, 0.012], [-0.014, 0.16, -0.008], [0.018, 0.45, 0.012], [0, 0.7, 0]].map((p) => new THREE.Vector3(...p)));
  add(staff, new THREE.TubeGeometry(curve, 18, 0.028, 6), mats.staff);
  add(staff, new THREE.TorusGeometry(0.036, 0.014, 6, 12).rotateX(Math.PI / 2), teamMat, 0, 0.04, 0);
  add(staff, new THREE.ConeGeometry(0.082, 0.068, 6).rotateX(Math.PI), mats.trim, 0, 0.72, 0);
  const crystal = add(staff, new THREE.OctahedronGeometry(0.105), mats.crystal, 0, 0.84, 0);
  crystal.scale.set(0.8, 1.28, 0.8);
  crystal.castShadow = false;
  const crystalHalo = haloSprite(SPELLS.neutralColor, 0.75, 0.6);
  crystalHalo.position.y = 0.84;
  staff.add(crystalHalo);

  return { rig, eyes, hat, hatSegs, handL, handR, staff, crystal, crystalHalo };
}

function buildSnowCrown(headJoint, mats, add, rig, yBase, scale = 1) {
  // 头顶弹性 2 段雪白珍珠王冠（双壁闭合并带底边浅蓝阴影）
  const hat = new THREE.Group();
  hat.scale.setScalar(scale);
  rig.place(headJoint, hat, 0, yBase, 0.005);
  const hatSegs = [];
  const seg0 = new THREE.Group();
  hat.add(seg0);
  const crownGeo = new THREE.LatheGeometry(V2([
    [0, 0.018], [0.092, 0.02], [0.11, 0.12], [0.132, 0.125], [0.112, 0.025], [0.105, 0], [0, 0],
  ]), 25, Math.PI, Math.PI * 2);
  const pos = crownGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);
    if (y > 0.05) {
      const ang = Math.atan2(x, z);
      y += Math.cos(ang * 5) * 0.032;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  smoothSeamNormals(crownGeo);
  const crownBaseC = new THREE.Color('#cfdcf0');
  const crownTopC = new THREE.Color('#ffffff');
  paintGeo(crownGeo, (_, y, __, c) => c.copy(crownBaseC).lerp(crownTopC, THREE.MathUtils.clamp(y / 0.11, 0, 1)));
  add(seg0, crownGeo, mats.hat);
  hatSegs.push(seg0);

  const seg1 = new THREE.Group();
  seg1.position.y = 0.15;
  seg0.add(seg1);
  const pearlGeo = fillColor(new THREE.SphereGeometry(0.028, 10, 8), '#ffffff');
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    add(seg1, pearlGeo, mats.hat, Math.sin(a) * 0.126, 0.008, Math.cos(a) * 0.126);
  }
  hatSegs.push(seg1);
  return { hat, hatSegs };
}

function buildIceCreamStaff(handR, mats, add) {
  // 华夫脆筒冰淇淋权杖 + 发光水晶
  const staff = new THREE.Group();
  staff.rotation.set(0.15, 0, -0.12);
  handR.add(staff);
  add(staff, new THREE.CylinderGeometry(0.022, 0.02, 1.0, 10), mats.staff, 0, 0.04, 0);
  add(staff, new THREE.TorusGeometry(0.042, 0.018, 6, 12).rotateX(Math.PI / 2), mats.trim, 0, 0.4, 0);
  add(staff, new THREE.ConeGeometry(0.102, 0.28, 12).rotateX(Math.PI), mats.staff, 0, 0.56, 0);
  const swirlGeo = new THREE.LatheGeometry(V2([
    [0.092, 0.0], [0.098, 0.025], [0.068, 0.055], [0.084, 0.08],
    [0.052, 0.11], [0.064, 0.135], [0.032, 0.165], [0.012, 0.19], [0, 0.2],
  ]), 18, Math.PI, Math.PI * 2);
  const sp = swirlGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 1e-4) {
      const a = Math.atan2(x, z);
      const w = 1 + 0.1 * Math.sin(a * 4 + y * 36);
      sp.setXYZ(i, x * w, y, z * w);
    }
  }
  sp.needsUpdate = true;
  smoothSeamNormals(swirlGeo);
  add(staff, swirlGeo, clay('#fff9eb', { roughness: 0.6 }), 0, 0.68, 0);
  const crystal = add(staff, new THREE.OctahedronGeometry(0.092), mats.crystal, 0, 0.91, 0);
  crystal.scale.set(0.85, 1.2, 0.85);
  crystal.castShadow = false;
  const crystalHalo = haloSprite(SPELLS.neutralColor, 0.72, 0.58);
  crystalHalo.position.y = 0.91;
  staff.add(crystalHalo);
  return { staff, crystal, crystalHalo };
}

function buildXuewang(yaw, mats, add, o) {
  const rig = createRig(yaw, {
    hips: [0, 0.33, 0], spine: [0, 0.33, 0], head: [0, 0.66, 0.01],
    armL: [-0.34, 0.5, 0.02], armR: [0.34, 0.5, 0.06],
    legL: [-0.14, 0.12, 0], legR: [0.14, 0.12, 0],
    cape: [0, 0.65, -0.08], tail: [0, 0.2, -0.32],
    meta: { hasLegs: false, hasSeparateHead: true, hasCape: true, hasTail: false, strideAmp: 0, hopStyle: true },
  });
  const capeMat = clay(o.palette?.robe ?? '#e0284c', { roughness: 0.56, side: THREE.DoubleSide });
  const snowShade = new THREE.Color('#d6e5f5');
  const snowWhite = new THREE.Color('#ffffff');

  // 经典双球雪人身体（底部微平稳站立）
  const bellyGeo = new THREE.SphereGeometry(0.365, 20, 14);
  const bp = bellyGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const y = bp.getY(i);
    if (y < -0.3) bp.setY(i, -0.3 + (y + 0.3) * 0.4);
  }
  bp.needsUpdate = true;
  smoothSeamNormals(bellyGeo);
  paintGeo(bellyGeo, (_, y, __, c) => c.copy(snowShade).lerp(snowWhite, THREE.MathUtils.smoothstep(y, -0.34, 0.05)));
  rig.add(rig.spine, bellyGeo, mats.robe, 0, 0.326, 0);

  const headGeo = new THREE.SphereGeometry(0.252, 20, 14);
  paintGeo(headGeo, (_, y, __, c) => c.copy(snowShade).lerp(snowWhite, THREE.MathUtils.smoothstep(y, -0.24, -0.02)));
  rig.add(rig.head, headGeo, mats.robe, 0, 0.84, 0.01).scale.set(1.05, 0.98, 0.98);

  // 对开高领红粉大披风（露出正面圆肚与双肩）
  const capeGeo = new THREE.LatheGeometry(V2([
    [0.425, 0.06], [0.432, 0.22], [0.415, 0.42], [0.37, 0.56], [0.275, 0.65], [0.225, 0.69],
  ]), 24, 0.88, Math.PI * 2 - 1.76);
  const cp = capeGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
    const a = Math.atan2(x, z);
    const fold = 1 + 0.022 * Math.cos(a * 7) * THREE.MathUtils.smoothstep(0.62 - y, 0, 0.55);
    cp.setXYZ(i, x * fold, y, z * fold);
  }
  cp.needsUpdate = true;
  smoothSeamNormals(capeGeo);
  const cape = rig.add(rig.cape, capeGeo, capeMat);
  cape.receiveShadow = false;

  const { hat, hatSegs } = buildSnowCrown(rig.head, mats, add, rig, 1.075, 1.02);

  // 经典宝蓝大眼 + 歪弯胡萝卜鼻 + 红舌舔唇微笑
  const eyes = [-1, 1].map((sx) => {
    const group = new THREE.Group();
    group.rotation.y = sx * 0.28;
    group.scale.set(0.92, 1.08, 1);
    rig.place(rig.head, group, sx * 0.09, 0.878, 0.225);
    const white = add(group, new THREE.SphereGeometry(0.048, 14, 10), mats.eye);
    white.scale.set(1, 1.15, 0.8);
    const pupil = add(group, new THREE.SphereGeometry(0.019, 8, 6), mats.pupil, 0, 0, 0.034);
    pupil.scale.set(1, 1.1, 0.55);
    return { group, white, pupil };
  });
  rig.add(rig.head, taperTube([[0, 0.822, 0.228], [0.028, 0.82, 0.3], [0.064, 0.818, 0.358]], 10, (t) => 0.042 * (1 - t * 0.78), 8), mats.face);
  rig.add(rig.head, taperTube([[-0.094, 0.782, 0.228], [0, 0.748, 0.256], [0.094, 0.782, 0.228]], 12, (t) => 0.0085 + Math.sin(t * Math.PI) * 0.002, 6), mats.eye);
  const tongue = rig.add(rig.head, new THREE.SphereGeometry(0.038, 10, 8), clay('#dc2248', { roughness: 0.45 }), -0.096, 0.794, 0.232);
  tongue.scale.set(0.85, 1.25, 0.55);
  tongue.rotation.set(-0.15, -0.35, 0.42);

  // 悬浮圆润白手套 + 短臂连接
  const mitten = (joint, x, y0, z) => {
    const sx = Math.sign(x);
    const g = new THREE.Group();
    rig.place(joint, g, x, y0, z);
    const arm = add(g, new THREE.CapsuleGeometry(0.05, 0.09, 4, 8), mats.glove, -sx * 0.085, 0.045, -0.03);
    arm.rotation.set(0.25, 0, sx * 0.95);
    add(g, new THREE.SphereGeometry(0.088, 12, 10), mats.glove).scale.set(0.95, 0.95, 1.1);
    return g;
  };
  const handL = mitten(rig.armL, -0.56, 0.42, 0.1);
  const handR = mitten(rig.armR, 0.56, 0.46, 0.16);
  const wand = buildIceCreamStaff(handR, mats, add);

  return { rig, eyes, hat, hatSegs, handL, handR, ...wand };
}

function buildXuewangBall(yaw, mats, add, o) {
  const rig = createRig(yaw, {
    hips: [0, 0.415, 0], spine: [0, 0.415, 0], head: [0, 0.865, 0.005],
    armL: [-0.44, 0.44, 0.06], armR: [0.44, 0.46, 0.1],
    legL: [-0.14, 0.1, 0], legR: [0.14, 0.1, 0],
    cape: [0, 0.45, -0.05], tail: [0, 0.2, -0.35],
    meta: { hasLegs: false, hasSeparateHead: false, hasCape: true, hasTail: false, strideAmp: 0, hopStyle: true },
  });
  const capeMat = clay(o.palette?.robe ?? '#d92424', { roughness: 0.56, side: THREE.DoubleSide });
  const snowShade = new THREE.Color('#d6e5f5');
  const snowWhite = new THREE.Color('#ffffff');
  const blushC = new THREE.Color('#f48ca6');

  // 单球团子大雪球身体（含柔和雪影与粉腮红）
  const bodyGeo = new THREE.SphereGeometry(0.43, 20, 14);
  const bp = bodyGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const y = bp.getY(i);
    if (y < -0.39) bp.setY(i, -0.39 + (y + 0.39) * 0.35);
  }
  bp.needsUpdate = true;
  smoothSeamNormals(bodyGeo);
  paintGeo(bodyGeo, (x, y, z, out) => {
    out.copy(snowShade).lerp(snowWhite, THREE.MathUtils.smoothstep(y, -0.4, -0.05));
    if (z > 0.14) {
      const bL = Math.exp(-((x + 0.22) ** 2 / 0.0075 + (y - 0.125) ** 2 / 0.0042));
      const bR = Math.exp(-((x - 0.22) ** 2 / 0.0075 + (y - 0.125) ** 2 / 0.0042));
      out.lerp(blushC, Math.min(0.84, (bL + bR) * 0.84));
    }
  });
  rig.add(rig.spine, bodyGeo, mats.robe, 0, 0.415, 0).scale.set(1.01, 1.06, 0.99);

  // 环绕腰赤道前低 V 领、后背外飘拖尾的鲜红短披风
  const segs = 32;
  const rows = 8;
  const capePts = Array.from({ length: rows + 1 }, (_, j) => [0.44, j / rows]);
  const capeGeo = new THREE.LatheGeometry(V2(capePts), segs, Math.PI, Math.PI * 2);
  const cp = capeGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i), u = cp.getY(i), z = cp.getZ(i);
    const a = Math.atan2(x, z);
    const front = Math.cos(a);
    const back = Math.max(0, -front);
    const fPos = Math.max(0, front);
    const vNotch = Math.exp(-Math.pow(a / 0.35, 2)) * 0.04;
    const yTop = 0.48 - Math.pow(fPos, 1.6) * 0.07 - vNotch * 0.35;
    const yBot = 0.06 + Math.pow(Math.max(0, (front + 0.35) / 1.35), 1.4) * 0.3 + vNotch * 0.35;
    const y = THREE.MathUtils.lerp(yBot, yTop, u);
    const dy = (y - 0.415) / 1.06;
    const rSphere = Math.sqrt(Math.max(0.01, 0.43 * 0.43 - dy * dy));
    const backSkirt = back * Math.max(rSphere + 0.016, 0.432 + (1 - u) * 0.008 + 0.006 * Math.cos(a * 6) * (1 - u));
    const r = front > 0 ? Math.min(0.44, rSphere + 0.013 + fPos * 0.007) : Math.min(0.442, backSkirt + (1 - back) * (rSphere + 0.013));
    cp.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r);
  }
  cp.needsUpdate = true;
  smoothSeamNormals(capeGeo);
  const cape = rig.add(rig.cape, capeGeo, capeMat);
  cape.receiveShadow = false;

  const { hat, hatSegs } = buildSnowCrown(rig.head, mats, add, rig, 0.865, 1.36);

  // 星星宝蓝大眼 + 上翘胡萝卜鼻 + 红舌微笑
  const eyes = [-1, 1].map((sx) => {
    const group = new THREE.Group();
    group.rotation.set(-0.2, sx * 0.26, -sx * 0.08);
    group.scale.set(0.95, 1.08, 1);
    rig.place(rig.spine, group, sx * 0.12, 0.635, 0.362);
    const white = add(group, new THREE.SphereGeometry(0.06, 14, 10), mats.eye);
    white.scale.set(1, 1.15, 0.8);
    const pupil = new THREE.Group();
    pupil.position.set(0, 0, 0.044);
    group.add(pupil);
    add(pupil, new THREE.OctahedronGeometry(0.022), mats.pupil, -0.011, 0.015, 0).scale.set(0.85, 1.1, 0.35);
    add(pupil, new THREE.OctahedronGeometry(0.015), mats.pupil, 0.012, -0.014, 0.002).scale.set(0.85, 1.1, 0.35);
    return { group, white, pupil };
  });
  rig.add(rig.spine, taperTube([[0, 0.59, 0.388], [0, 0.634, 0.418], [0, 0.678, 0.428]], 10, (t) => 0.045 * (1 - t * 0.72), 8), mats.face);
  rig.add(rig.spine, taperTube([[-0.125, 0.555, 0.38], [0, 0.505, 0.426], [0.125, 0.555, 0.38]], 12, (t) => 0.009 + Math.sin(t * Math.PI) * 0.0025, 6), clay('#1e46a4', { roughness: 0.6 }));
  const tongue = rig.add(rig.spine, new THREE.SphereGeometry(0.036, 10, 8), clay('#dc2248', { roughness: 0.45 }), -0.124, 0.565, 0.384);
  tongue.scale.set(0.82, 1.25, 0.55);
  tongue.rotation.set(-0.22, -0.38, 0.38);

  // 两侧圆滚滚悬浮雪球手
  const ballHand = (joint, x, y0, z, isLeft) => {
    const g = new THREE.Group();
    rig.place(joint, g, x, y0, z);
    add(g, new THREE.SphereGeometry(0.102, 14, 10), mats.glove, isLeft ? 0.06 : 0, 0, 0);
    return g;
  };
  const handL = ballHand(rig.armL, -0.56, 0.42, 0.1, true);
  const handR = ballHand(rig.armR, 0.56, 0.46, 0.16, false);
  const wand = buildIceCreamStaff(handR, mats, add);

  return { rig, eyes, hat, hatSegs, handL, handR, ...wand };
}

function sculptLubiBody(geo) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    // 蛋圆粉球身形：头顶略收窄、下颊微饱满、眼窝处微压平
    const topNarrow = 1 - THREE.MathUtils.smoothstep(y, 0.06, 0.42) * 0.11;
    const bellyPuff = 1 + Math.exp(-Math.pow((y + 0.06) / 0.16, 2)) * 0.025;
    x *= topNarrow * bellyPuff;
    z *= topNarrow * bellyPuff;
    if (z > 0.15 && y > 0.04) {
      const sock = (Math.exp(-Math.pow((x - 0.118) / 0.068, 2)) + Math.exp(-Math.pow((x + 0.118) / 0.068, 2)))
        * Math.exp(-Math.pow((y - 0.14) / 0.068, 2));
      z -= sock * 0.01;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  smoothSeamNormals(geo);
  const pinkBase = new THREE.Color('#f59bb8');
  const pinkTop = new THREE.Color('#ffc0d4');
  const pinkShade = new THREE.Color('#d26e92');
  const cheekC = new THREE.Color('#f56888');
  const creamBelly = new THREE.Color('#f7f0ee');
  return paintGeo(geo, (x, y, z, out) => {
    out.copy(pinkBase);
    out.lerp(pinkTop, THREE.MathUtils.smoothstep(y, 0.12, 0.36) * 0.55);
    out.lerp(pinkShade, THREE.MathUtils.smoothstep(-0.18 - y, 0, 0.2) * 0.52);
    if (z > 0.14) {
      const cL = Math.exp(-((x + 0.23) ** 2 / 0.011 + (y - 0.02) ** 2 / 0.008));
      const cR = Math.exp(-((x - 0.23) ** 2 / 0.011 + (y - 0.02) ** 2 / 0.008));
      out.lerp(cheekC, Math.min(0.7, (cL + cR) * 0.7));
    }
    if (z > 0.1 && y < 0.02) {
      const ang = Math.atan2(x, z);
      const d = Math.hypot((y + 0.24) / 0.145, ang / 0.72);
      out.lerp(creamBelly, 1 - THREE.MathUtils.smoothstep(d, 0.56, 1.12));
    }
  });
}

function sculptLubiPaw(geo) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * 1.12;
    let y = pos.getY(i);
    let z = pos.getZ(i) * 1.32;
    // 底面踏实放平，前方深雕出 3 个清晰饱满紫红脚趾
    y = y < 0 ? Math.max(0, y * 0.06 + 0.006) : y * 0.74 + 0.006;
    if (z > 0.01) {
      const ang = Math.atan2(x, z);
      const bump = Math.exp(-Math.pow((ang + 0.48) / 0.14, 2)) + Math.exp(-Math.pow(ang / 0.14, 2)) + Math.exp(-Math.pow((ang - 0.48) / 0.14, 2));
      const valley = Math.exp(-Math.pow((ang + 0.24) / 0.085, 2)) + Math.exp(-Math.pow((ang - 0.24) / 0.085, 2));
      const wFront = THREE.MathUtils.smoothstep(z, 0.01, 0.062);
      const dr = wFront * (1 - THREE.MathUtils.smoothstep(y, 0.052, 0.078)) * (bump * 0.032 - valley * 0.025);
      x += Math.sin(ang) * dr;
      z += Math.cos(ang) * dr;
      y = Math.max(0.004, y + wFront * (bump * 0.008 - valley * 0.024));
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  smoothSeamNormals(geo);
  const pawC = new THREE.Color('#8e266b');
  const toeHi = new THREE.Color('#a4337d');
  const creaseC = new THREE.Color('#470b33');
  return paintGeo(geo, (x, y, z, out) => {
    out.copy(pawC).lerp(toeHi, THREE.MathUtils.smoothstep(y, 0.035, 0.072) * 0.4);
    let shade = THREE.MathUtils.smoothstep(0.016 - y, 0, 0.016) * 0.5;
    if (z > 0.015) {
      const ang = Math.atan2(x, z);
      const valley = Math.exp(-Math.pow((ang + 0.24) / 0.085, 2)) + Math.exp(-Math.pow((ang - 0.24) / 0.085, 2));
      shade += valley * THREE.MathUtils.smoothstep(z, 0.015, 0.065) * 0.78;
    }
    out.lerp(creaseC, Math.min(0.85, shade));
  });
}

function buildLubi(yaw, mats, add, o) {
  const rig = createRig(yaw, {
    hips: [0, 0.26, 0], spine: [0, 0.26, 0], head: [0, 1.045, -0.015],
    armL: [-0.37, 0.53, 0.04], armR: [0.37, 0.53, 0.08],
    legL: [-0.142, 0.25, 0], legR: [0.142, 0.25, 0],
    cape: [0, 0.55, -0.35], tail: [0, 0.22, -0.28],
    meta: { hasLegs: true, hasSeparateHead: false, hasCape: false, hasTail: true, strideAmp: 0.52, hopStyle: false },
  });
  const teamMat = o.palette?.robe ? clay(o.palette.robe, { roughness: 0.54 }) : mats.trim;

  // 蛋圆粉嫩海狸主躯干（含桃红腮红与奶白小圆肚）
  rig.add(rig.spine, sculptLubiBody(new THREE.SphereGeometry(0.42, 20, 14)), mats.robe, 0, 0.635, 0);

  // 两侧粉色外框＋奶白内垫圆耳朵
  const earRimGeo = fillColor(new THREE.TorusGeometry(0.062, 0.024, 8, 16), '#f499b6');
  const earPadMat = clay('#fff0ec', { roughness: 0.72 });
  for (const sx of [-1, 1]) {
    const earG = new THREE.Group();
    earG.rotation.set(0, sx * 0.18, -sx * 0.52);
    rig.place(rig.spine, earG, sx * 0.245, 0.96, 0.01);
    add(earG, earRimGeo, mats.robe);
    add(earG, new THREE.SphereGeometry(0.058, 10, 8), earPadMat, 0, 0, 0.004).scale.set(1, 1, 0.36);
  }

  // 头顶标志性橙红圆润分叉呆毛（2 段嵌套弹簧，水滴圆头无开口）
  const paintTuft = (geo) => paintGeo(geo, (_, y, __, c) => {
    c.set('#f7a623').lerp(new THREE.Color('#f24b43'), THREE.MathUtils.clamp((y + 0.02) / 0.14, 0, 1));
  });
  const clubTip = (t, base, peak) => {
    const end = t > 0.72 ? Math.sqrt(Math.max(0.002, 1 - Math.pow((t - 0.72) / 0.28, 2))) : 1;
    return (base + Math.sin(t * Math.PI * 0.68) * peak) * end;
  };
  const hat = new THREE.Group();
  rig.place(rig.head, hat, 0.035, 1.045, -0.015);
  const hatSegs = [];
  const seg0 = new THREE.Group();
  hat.add(seg0);
  add(seg0, paintTuft(taperTube([[0, -0.01, 0], [0, 0.028, 0], [0, 0.062, 0]], 6, (t) => 0.017 + t * 0.002, 8)), mats.hat);
  add(seg0, paintTuft(taperTube([[0, 0.03, 0], [0.042, 0.078, 0.004], [0.084, 0.105, 0.006], [0.095, 0.11, 0.007]], 10, (t) => clubTip(t, 0.015, 0.008), 8)), mats.hat);
  hatSegs.push(seg0);
  const seg1 = new THREE.Group();
  seg1.position.set(0, 0.056, 0);
  seg0.add(seg1);
  add(seg1, paintGeo(taperTube([[0, -0.006, 0], [-0.006, 0.072, 0.003], [-0.012, 0.145, 0.004], [-0.014, 0.16, 0.005]], 12, (t) => clubTip(t, 0.016, 0.008), 8), (_, y, __, c) => {
    c.set('#f47a32').lerp(new THREE.Color('#f24844'), THREE.MathUtils.clamp(y / 0.15, 0, 1));
  }), mats.hat);
  hatSegs.push(seg1);
  if (o.palette?.robe) {
    add(hat, new THREE.SphereGeometry(0.028, 8, 6), teamMat, 0, 0.02, 0.03);
    for (const sx of [-1, 1]) {
      const loop = add(hat, new THREE.CapsuleGeometry(0.026, 0.054, 4, 8), teamMat, sx * 0.048, 0.022, 0.026);
      loop.rotation.set(0.15, 0, sx * 1.15);
    }
  }

  // 亮面深海蓝椭圆眼 + 桃紫圆润倒三角鼻 + 樱桃红小嘴与单颗小白门牙
  const catchMat = clay('#ffffff', { roughness: 0.15, emissive: '#ffffff', emissiveIntensity: 0.4 });
  const eyes = [-1, 1].map((sx) => {
    const group = new THREE.Group();
    group.rotation.set(-0.22, sx * 0.28, 0);
    rig.place(rig.spine, group, sx * 0.118, 0.775, 0.344);
    const white = add(group, new THREE.SphereGeometry(0.046, 14, 10), mats.eye);
    white.scale.set(0.88, 1.15, 0.78);
    const pupil = add(group, new THREE.SphereGeometry(0.025, 10, 8), mats.pupil, 0, 0, 0.025);
    add(pupil, new THREE.SphereGeometry(0.012, 6, 6), catchMat, -0.012, 0.014, 0.018);
    return { group, white, pupil };
  });

  const noseGeo = new THREE.SphereGeometry(0.058, 14, 10);
  const np = noseGeo.attributes.position;
  for (let i = 0; i < np.count; i++) {
    let x = np.getX(i), y = np.getY(i), z = np.getZ(i);
    x *= y > 0 ? 1.18 + y * 2.5 : Math.max(0.32, 1 + y * 7.5);
    y *= y > 0 ? 0.72 : 1.15;
    z = (z < 0 ? z * 0.45 : z * 0.64) - y * y * 0.8;
    np.setXYZ(i, x, y, z);
  }
  np.needsUpdate = true;
  smoothSeamNormals(noseGeo);
  rig.add(rig.spine, noseGeo, mats.face, 0, 0.675, 0.412);

  const mouth = rig.add(rig.spine, new THREE.SphereGeometry(0.044, 12, 8), clay('#961b34', { roughness: 0.46 }), 0, 0.562, 0.415);
  mouth.scale.set(1.12, 0.64, 0.4);
  mouth.rotation.x = 0.18;
  const tooth = rig.add(rig.spine, new THREE.CapsuleGeometry(0.014, 0.024, 4, 8).rotateZ(Math.PI / 2), clay('#ffffff', { roughness: 0.22, emissive: '#ffffff', emissiveIntensity: 0.1 }), 0, 0.578, 0.427);
  tooth.scale.set(0.95, 0.85, 0.5);
  tooth.rotation.x = 0.16;

  // 短粉小腿 + 塑形三趾紫红脚掌 + 呆萌粉扁海狸尾
  const legGeo = smoothSeamNormals(paintGeo(new THREE.LatheGeometry(V2([
    [0, 0], [0.068, 0.01], [0.082, 0.08], [0.088, 0.18], [0.092, 0.24], [0, 0.25],
  ]), 14, Math.PI, Math.PI * 2), (_, y, __, c) => {
    c.set('#d67498').lerp(new THREE.Color('#f397b5'), THREE.MathUtils.smoothstep(y, 0.02, 0.18));
  }));
  const pawGeo = sculptLubiPaw(new THREE.SphereGeometry(0.092, 20, 12));
  const pawMat = clay('#ffffff', { roughness: 0.48, vertexColors: true });
  for (const sx of [-1, 1]) {
    const legJoint = sx < 0 ? rig.legL : rig.legR;
    rig.add(legJoint, legGeo, mats.robe, sx * 0.142, 0.04, 0);
    rig.add(legJoint, pawGeo, pawMat, sx * 0.148, 0, 0.048);
  }
  const tailGeo = paintGeo(new THREE.SphereGeometry(0.088, 12, 8), (_, y, __, c) => {
    c.set('#cd698b').lerp(new THREE.Color('#ec8eae'), THREE.MathUtils.smoothstep(y, -0.04, 0.06));
  });
  const tail = rig.add(rig.tail, tailGeo, mats.robe, 0, 0.22, -0.32);
  tail.scale.set(0.88, 0.5, 1.22);
  tail.rotation.x = -0.32;

  // 垂抱粉嫩水滴手（内掌泛白）+ 三根小紫红爪
  const armGeo = smoothSeamNormals(paintGeo(new THREE.LatheGeometry(V2([
    [0, -0.12], [0.025, -0.112], [0.05, -0.075], [0.062, -0.01],
    [0.06, 0.065], [0.04, 0.11], [0, 0.125],
  ]), 14, Math.PI, Math.PI * 2), (x, y, z, c) => {
    c.set('#f7a4be');
    if (y < -0.03 && z > -0.02) c.lerp(new THREE.Color('#f7efec'), THREE.MathUtils.smoothstep(-0.03 - y, 0, 0.08) * 0.72);
  }));
  const clawMat = clay('#6d144d', { roughness: 0.35 });
  const lubiHand = (joint, x, y0, z, isLeft) => {
    const sx = isLeft ? -1 : 1;
    const g = new THREE.Group();
    rig.place(joint, g, x, y0, z);
    const ox = isLeft ? 0.145 : -0.025;
    const oy = isLeft ? 0.025 : 0.015;
    const oz = isLeft ? -0.04 : -0.01;
    const arm = add(g, armGeo, mats.glove, ox, oy, oz);
    arm.scale.set(0.94, 1.18, 1.02);
    arm.rotation.set(0.08, 0, isLeft ? -0.22 : 0.22);
    for (let i = -1; i <= 1; i++) {
      const claw = add(g, new THREE.CapsuleGeometry(0.01, 0.028, 4, 6), clawMat, ox + sx * 0.008, oy - 0.132, oz + 0.012 + i * 0.026);
      claw.rotation.set(0.28 + 0.18 * i, 0, sx * -0.18);
    }
    return g;
  };
  const handL = lubiHand(rig.armL, -0.56, 0.42, 0.1, true);
  const handR = lubiHand(rig.armR, 0.56, 0.46, 0.16, false);

  // 莓果木法杖 + 发光水晶
  const staff = new THREE.Group();
  staff.rotation.set(0.15, 0, -0.12);
  handR.add(staff);
  const curve = new THREE.CatmullRomCurve3([[0, -0.44, 0], [0.016, -0.14, 0.012], [-0.014, 0.16, -0.008], [0.018, 0.45, 0.012], [0, 0.7, 0]].map((p) => new THREE.Vector3(...p)));
  add(staff, new THREE.TubeGeometry(curve, 18, 0.028, 6), mats.staff);
  add(staff, new THREE.TorusGeometry(0.036, 0.014, 6, 12).rotateX(Math.PI / 2), teamMat, 0, 0.04, 0);
  add(staff, new THREE.ConeGeometry(0.082, 0.068, 6).rotateX(Math.PI), mats.trim, 0, 0.72, 0);
  const crystal = add(staff, new THREE.OctahedronGeometry(0.105), mats.crystal, 0, 0.84, 0);
  crystal.scale.set(0.8, 1.28, 0.8);
  crystal.castShadow = false;
  const crystalHalo = haloSprite(SPELLS.neutralColor, 0.75, 0.6);
  crystalHalo.position.y = 0.84;
  staff.add(crystalHalo);

  return { rig, eyes, hat, hatSegs, handL, handR, staff, crystal, crystalHalo };
}

function sculptZhuzhuxiaFace(geo) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * 1.05;
    let y = pos.getY(i) * 0.86;
    let z = pos.getZ(i) * 0.73;
    // 腮帮肉嘟嘟微鼓、眼窝处轻柔压平
    const cheekPuff = Math.exp(-Math.pow((y + 0.04) / 0.1, 2)) * THREE.MathUtils.smoothstep(Math.abs(x), 0.1, 0.28);
    x += Math.sign(x) * cheekPuff * 0.016;
    if (z > 0.12) {
      const sock = (Math.exp(-Math.pow((x - 0.118) / 0.078, 2)) + Math.exp(-Math.pow((x + 0.118) / 0.078, 2)))
        * Math.exp(-Math.pow((y - 0.045) / 0.078, 2));
      z -= sock * 0.012;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  smoothSeamNormals(geo);
  const skinC = new THREE.Color('#fad7c0');
  const blushC = new THREE.Color('#f29ca8');
  const chinShade = new THREE.Color('#e5b098');
  return paintGeo(geo, (x, y, z, out) => {
    out.copy(skinC);
    if (z > 0.08) {
      const cL = Math.exp(-Math.pow((x + 0.21) / 0.095, 2) - Math.pow((y + 0.05) / 0.075, 2));
      const cR = Math.exp(-Math.pow((x - 0.21) / 0.095, 2) - Math.pow((y + 0.05) / 0.075, 2));
      out.lerp(blushC, Math.min(0.68, (cL + cR) * 0.68));
    }
    out.lerp(chinShade, THREE.MathUtils.smoothstep(-0.12 - y, 0, 0.14) * 0.42);
  });
}

function sculptZhuzhuxiaFoot(geo) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * 1.1;
    let y = pos.getY(i);
    let z = pos.getZ(i) * 1.28;
    // 脚底放平，前方雕出 3 个圆润猪蹄趾缝
    y = y < 0 ? Math.max(0, y * 0.06 + 0.006) : y * 0.72 + 0.006;
    if (z > 0.01) {
      const ang = Math.atan2(x, z);
      const bump = Math.exp(-Math.pow((ang + 0.46) / 0.14, 2)) + Math.exp(-Math.pow(ang / 0.14, 2)) + Math.exp(-Math.pow((ang - 0.46) / 0.14, 2));
      const valley = Math.exp(-Math.pow((ang + 0.23) / 0.085, 2)) + Math.exp(-Math.pow((ang - 0.23) / 0.085, 2));
      const wFront = THREE.MathUtils.smoothstep(z, 0.01, 0.06);
      const dr = wFront * (1 - THREE.MathUtils.smoothstep(y, 0.048, 0.074)) * (bump * 0.026 - valley * 0.02);
      x += Math.sin(ang) * dr;
      z += Math.cos(ang) * dr;
      y = Math.max(0.004, y + wFront * (bump * 0.006 - valley * 0.018));
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  smoothSeamNormals(geo);
  return geo;
}

function buildZhuzhuxia(yaw, mats, add) {
  const rig = createRig(yaw, {
    hips: [0, 0.25, 0], spine: [0, 0.25, 0], head: [0, 0.855, 0.03],
    armL: [-0.37, 0.51, 0.04], armR: [0.37, 0.51, 0.08],
    legL: [-0.132, 0.25, 0], legR: [0.132, 0.25, 0],
    cape: [0, 0.55, -0.34], tail: [0, 0.22, -0.32],
    meta: { hasLegs: true, hasSeparateHead: false, hasCape: false, hasTail: false, strideAmp: 0.5, hopStyle: false },
  });
  const faceSkinMat = clay('#ffffff', { roughness: 0.66, vertexColors: true });

  // 圆滚红色战衣球体 + 前嵌腮红粉肤 Q 脸
  rig.add(rig.spine, new THREE.SphereGeometry(0.405, 20, 14), mats.robe, 0, 0.615, 0).scale.set(1, 0.98, 0.92);
  rig.add(rig.spine, sculptZhuzhuxiaFace(new THREE.SphereGeometry(0.325, 20, 14)), faceSkinMat, 0, 0.688, 0.172);

  // 虎头帽罩、外露黄色双护目镜、眉角小白獠牙与弹性大猪耳（hatSegs 分 2 段）
  const hat = new THREE.Group();
  rig.place(rig.head, hat, 0, 0.855, 0.03);
  const fangMat = clay('#f5f8ff', { roughness: 0.25 });
  for (const sx of [-1, 1]) {
    const fang = add(hat, new THREE.ConeGeometry(0.024, 0.078, 10).rotateX(Math.PI), fangMat, sx * 0.228, -0.032, 0.275);
    fang.rotation.set(0.15, sx * 0.25, sx * 0.12);
  }
  const hatSegs = [];
  const seg0 = new THREE.Group();
  seg0.position.set(0, 0.02, 0);
  hat.add(seg0);
  const hoodGeo = new THREE.SphereGeometry(0.315, 20, 12);
  const hp = hoodGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    let x = hp.getX(i) * 1.05;
    let y = hp.getY(i) * 0.76;
    let z = hp.getZ(i) * 0.98;
    // 帽檐前缘厚实翻卷、正中鼻梁微隆起
    if (z > 0.08 && y < 0.05) z += Math.exp(-Math.pow((y + 0.02) / 0.055, 2)) * 0.036;
    if (z > 0.14 && y > 0.01 && y < 0.17) z += Math.exp(-Math.pow(x / 0.05, 2)) * 0.034;
    hp.setXYZ(i, x, y, z);
  }
  hp.needsUpdate = true;
  smoothSeamNormals(hoodGeo);
  add(seg0, hoodGeo, mats.hat, 0, 0.03, 0.01);
  for (const sx of [-1, 1]) {
    const goggle = add(seg0, new THREE.SphereGeometry(0.082, 14, 10), mats.trim, sx * 0.125, 0.122, 0.248);
    goggle.scale.set(1.14, 0.68, 0.58);
    goggle.rotation.set(-0.55, sx * 0.32, -sx * 0.18);
  }
  hatSegs.push(seg0);

  const seg1 = new THREE.Group();
  seg1.position.set(0, 0.04, -0.04);
  seg0.add(seg1);
  const earGeo = paintGeo(new THREE.SphereGeometry(0.11, 14, 10), (x, _, z, c) => {
    c.set('#f8d5bf').lerp(new THREE.Color('#ebb0a0'), THREE.MathUtils.smoothstep(z, -0.02, 0.08) * 0.45);
  });
  for (const sx of [-1, 1]) {
    const ear = add(seg1, earGeo, faceSkinMat, sx * 0.282, 0.01, -0.03);
    ear.scale.set(0.76, 1.16, 0.42);
    ear.rotation.set(0.16, sx * 0.32, -sx * 0.42);
  }
  hatSegs.push(seg1);

  // 大棕亮眼 + 弯粗眉 + 招牌扁圆双孔猪鼻与微笑弧嘴
  const catchMat = clay('#ffffff', { roughness: 0.16, emissive: '#ffffff', emissiveIntensity: 0.35 });
  const eyes = [-1, 1].map((sx) => {
    const group = new THREE.Group();
    group.rotation.set(-0.08, sx * 0.22, 0);
    rig.place(rig.spine, group, sx * 0.116, 0.732, 0.368);
    const white = add(group, new THREE.SphereGeometry(0.066, 14, 10), mats.eye);
    white.scale.set(0.95, 1.12, 0.72);
    const pupil = add(group, new THREE.SphereGeometry(0.046, 12, 8), mats.pupil, 0, 0, 0.035);
    pupil.scale.set(0.96, 1.08, 0.58);
    add(pupil, new THREE.SphereGeometry(0.014, 6, 6), catchMat, -0.015, 0.017, 0.033);
    return { group, white, pupil };
  });
  const browMat = clay('#6b3b1c', { roughness: 0.72 });
  for (const sx of [-1, 1]) {
    const brow = rig.add(rig.spine, new THREE.TorusGeometry(0.056, 0.012, 6, 12, Math.PI * 0.58), browMat, sx * 0.122, 0.805, 0.366);
    brow.rotation.set(-0.22, sx * 0.22, Math.PI * 0.21 - sx * 0.08);
  }
  rig.add(rig.spine, new THREE.SphereGeometry(0.082, 16, 12), mats.face, 0, 0.625, 0.388).scale.set(1.18, 0.76, 0.54);
  const nostrilMat = clay('#7d4f3d', { roughness: 0.65 });
  for (const sx of [-1, 1]) {
    rig.add(rig.spine, new THREE.SphereGeometry(0.016, 8, 6), nostrilMat, sx * 0.034, 0.628, 0.425).scale.set(0.78, 1.25, 0.45);
  }
  const smile = taperTube(
    [[-0.08, 0.578, 0.386], [0, 0.556, 0.399], [0.08, 0.578, 0.386]],
    10,
    (t) => 0.004 + Math.sin(t * Math.PI) * 0.003,
    6,
  );
  rig.add(rig.spine, smile, clay('#b37a68', { roughness: 0.65 }));

  // 胸口招牌黄色猪鼻盾章
  const emblem = new THREE.Group();
  emblem.rotation.x = 0.54;
  rig.place(rig.spine, emblem, 0, 0.39, 0.305);
  add(emblem, new THREE.SphereGeometry(0.112, 14, 10), mats.robe).scale.set(1.18, 0.82, 0.24);
  add(emblem, new THREE.SphereGeometry(0.095, 14, 10), mats.trim, 0, 0, 0.008).scale.set(1.14, 0.78, 0.26);
  for (const sx of [-1, 1]) {
    add(emblem, new THREE.CapsuleGeometry(0.011, 0.042, 4, 6), mats.robe, sx * 0.032, 0, 0.03);
  }

  // 短粗红小腿 + 塑形猪蹄战靴
  const legGeo = smoothSeamNormals(new THREE.LatheGeometry(V2([
    [0, 0], [0.072, 0.008], [0.086, 0.07], [0.096, 0.16], [0.106, 0.26], [0, 0.27],
  ]), 14, Math.PI, Math.PI * 2));
  const footGeo = sculptZhuzhuxiaFoot(new THREE.SphereGeometry(0.092, 18, 10));
  for (const sx of [-1, 1]) {
    const legJoint = sx < 0 ? rig.legL : rig.legR;
    rig.add(legJoint, legGeo, mats.robe, sx * 0.132, 0.03, 0);
    rig.add(legJoint, footGeo, mats.robe, sx * 0.14, 0, 0.042);
  }

  // 红袖金护腕小圆手（右手持法杖）
  const pigHand = (joint, x, y0, z, isLeft) => {
    const g = new THREE.Group();
    rig.place(joint, g, x, y0, z);
    const ox = isLeft ? 0.14 : -0.025;
    const oy = isLeft ? 0.055 : 0.015;
    const oz = isLeft ? -0.04 : -0.01;
    const sleeve = add(g, new THREE.CapsuleGeometry(0.062, 0.075, 4, 10), mats.robe, ox, oy + 0.04, oz);
    sleeve.rotation.set(0.1, 0, isLeft ? -0.42 : 0.3);
    const cuff = add(g, new THREE.TorusGeometry(0.065, 0.02, 6, 14), mats.trim, ox + (isLeft ? -0.015 : 0.015), oy - 0.005, oz + 0.005);
    cuff.rotation.set(Math.PI / 2, isLeft ? -0.35 : 0.3, 0);
    add(g, new THREE.SphereGeometry(0.08, 12, 10), mats.glove, ox + (isLeft ? -0.02 : 0.02), oy - 0.042, oz + 0.01).scale.set(0.95, 0.95, 1.05);
    return g;
  };
  const handL = pigHand(rig.armL, -0.56, 0.42, 0.1, true);
  const handR = pigHand(rig.armR, 0.56, 0.46, 0.16, false);

  // 金环超级英雄权杖 + 发光水晶
  const staff = new THREE.Group();
  staff.rotation.set(0.15, 0, -0.12);
  handR.add(staff);
  const curve = new THREE.CatmullRomCurve3([[0, -0.44, 0], [0.016, -0.14, 0.012], [-0.014, 0.16, -0.008], [0.018, 0.45, 0.012], [0, 0.7, 0]].map((p) => new THREE.Vector3(...p)));
  add(staff, new THREE.TubeGeometry(curve, 18, 0.028, 6), mats.staff);
  add(staff, new THREE.TorusGeometry(0.036, 0.014, 6, 12).rotateX(Math.PI / 2), mats.robe, 0, 0.04, 0);
  add(staff, new THREE.TorusGeometry(0.11, 0.018, 6, 14), mats.trim, 0, 0.84, 0).rotation.y = 0.3;
  const crystal = add(staff, new THREE.OctahedronGeometry(0.105), mats.crystal, 0, 0.84, 0);
  crystal.scale.set(0.8, 1.28, 0.8);
  crystal.castShadow = false;
  const crystalHalo = haloSprite(SPELLS.neutralColor, 0.75, 0.6);
  crystalHalo.position.y = 0.84;
  staff.add(crystalHalo);

  return { rig, eyes, hat, hatSegs, handL, handR, staff, crystal, crystalHalo };
}

// 牢大身体：无袖金紫球衣连短裤与侧边白紫饰条
function sculptLaodaTorso(jerseyHex, trimHex) {
  const profile = V2([
    [0, 0.275], [0.245, 0.278], [0.282, 0.322], [0.288, 0.39],
    [0.28, 0.444], [0.276, 0.468], [0.274, 0.492], [0.272, 0.53],
    [0.268, 0.62], [0.258, 0.705], [0.242, 0.765], [0.224, 0.808],
    [0.185, 0.834], [0.142, 0.846], [0.088, 0.852], [0, 0.854],
  ]);
  const geo = new THREE.LatheGeometry(profile, 32, Math.PI, Math.PI * 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) * 1.04;
    let y = pos.getY(i);
    let z = pos.getZ(i) * 0.78;
    if (z > 0) z += Math.exp(-Math.pow((y - 0.54) / 0.17, 2)) * z * 0.11;
    if (y < 0.33 && Math.abs(x) < 0.095) {
      y += (1 - Math.abs(x) / 0.095) * (1 - Math.max(0, y - 0.275) / 0.055) * 0.036;
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  smoothSeamNormals(geo);

  const cBase = new THREE.Color(jerseyHex);
  const cTrim = new THREE.Color(trimHex);
  const cWhite = new THREE.Color('#f8f9fa');
  paintGeo(geo, (x, y, z, c) => {
    c.copy(cBase);
    const waistW = Math.exp(-Math.pow((y - 0.468) / 0.013, 2));
    c.lerp(cTrim, waistW);
    if (Math.abs(x) > 0.16 && y >= 0.28 && y <= 0.74) {
      const az = Math.abs(z);
      const sideEdge = THREE.MathUtils.smoothstep(Math.abs(x), 0.175, 0.215) * THREE.MathUtils.smoothstep(0.75 - y, 0, 0.035);
      const purpleMask = Math.exp(-Math.pow((az - 0.036) / 0.011, 2)) * sideEdge;
      const whiteMask = THREE.MathUtils.smoothstep(0.025 - az, -0.006, 0.006) * sideEdge;
      c.lerp(cTrim, purpleMask);
      c.lerp(cWhite, whiteMask);
    }
    if (y > 0.775 && z > 0.01 && Math.abs(x) < 0.135) {
      const uLine = 0.798 + 0.38 * x * x;
      const collarW = Math.exp(-Math.pow((y - uLine) / 0.013, 2));
      c.lerp(cTrim, collarW);
    }
  });
  return geo;
}

// 牢大光头造型与暖棕肤色山羊胡渐变
function sculptLaodaHead() {
  const geo = new THREE.SphereGeometry(0.238, 20, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * 0.96;
    let y = pos.getY(i) * 1.06;
    let z = pos.getZ(i) * 0.96;
    if (y > 0.04) { x *= 0.985; z *= 0.985; }
    if (y < -0.05 && z > 0.04) z += (-y - 0.05) * 0.07;
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  smoothSeamNormals(geo);

  const cSkin = new THREE.Color('#8a4f2b');
  const cGlow = new THREE.Color('#a4653d');
  const cBeard = new THREE.Color('#5a2f18');
  paintGeo(geo, (x, y, z, c) => {
    c.copy(cSkin);
    const domeHi = THREE.MathUtils.smoothstep(y, 0.06, 0.22) * THREE.MathUtils.smoothstep(z, -0.1, 0.22) * 0.48;
    c.lerp(cGlow, domeHi);
    const cheekWarm = Math.exp(-Math.pow((Math.abs(x) - 0.115) / 0.072, 2) - Math.pow((y + 0.025) / 0.065, 2)) * THREE.MathUtils.smoothstep(z, 0.05, 0.2);
    c.lerp(cGlow, cheekWarm * 0.62);
    const chinBeard = Math.exp(-Math.pow(x / 0.075, 2) - Math.pow((y + 0.185) / 0.048, 2)) * THREE.MathUtils.smoothstep(z, 0.02, 0.18);
    c.lerp(cBeard, chinBeard * 0.55);
  });
  return geo;
}

// 牢大紫金球鞋：宽厚黄底平贴地与白鞋舌着色
function sculptLaodaShoe(jerseyHex, trimHex) {
  const geo = new THREE.SphereGeometry(0.105, 16, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const nx = pos.getX(i) / 0.105;
    const ny = pos.getY(i) / 0.105;
    const nz = pos.getZ(i) / 0.105;
    const x = nx * 0.074;
    const u = Math.max(0, (ny + 1) * 0.5);
    let y = u < 0.22 ? 0 : Math.pow((u - 0.22) / 0.78, 0.68) * 0.115;
    if (y < 0.028) {
      const flare = 1 + (0.028 - y) * 2.2;
      pos.setXYZ(i, x * Math.min(1.06, flare), y, nz * 0.12 + (nz > 0 ? 0.014 : 0.0));
    } else {
      const z = nz * 0.116 + (nz > 0 ? 0.012 : 0.0);
      pos.setXYZ(i, x, y, z);
    }
  }
  pos.needsUpdate = true;
  smoothSeamNormals(geo);

  const cSole = new THREE.Color(jerseyHex);
  const cUpper = new THREE.Color(trimHex);
  const cWhite = new THREE.Color('#f7f8fc');
  paintGeo(geo, (x, y, z, c) => {
    const soleW = THREE.MathUtils.smoothstep(0.038 - y, -0.007, 0.009);
    c.copy(cUpper).lerp(cSole, soleW);
    const laceW = Math.exp(-Math.pow(x / 0.024, 2)) * THREE.MathUtils.smoothstep(y, 0.048, 0.074) * THREE.MathUtils.smoothstep(z, 0.0, 0.095) * THREE.MathUtils.smoothstep(0.11 - z, 0, 0.02);
    c.lerp(cWhite, laceW * 0.92);
    const rimW = THREE.MathUtils.smoothstep(y, 0.094, 0.11) * THREE.MathUtils.smoothstep(0.02 - z, 0, 0.04);
    c.lerp(cSole, rimW * 0.72);
  });
  return geo;
}

// 牢大权杖篮筐与白网编织纹理
function sculptLaodaHoopNet() {
  const profile = V2([
    [0.056, -0.055], [0.068, -0.02], [0.084, 0.015], [0.094, 0.032],
    [0.112, 0.042], [0.106, 0.054], [0.088, 0.05], [0.082, 0.034],
    [0.074, 0.005], [0.058, -0.048],
  ]);
  const geo = new THREE.LatheGeometry(profile, 24, Math.PI, Math.PI * 2);
  smoothSeamNormals(geo);
  const cRim = new THREE.Color('#ee4a18');
  const cNet = new THREE.Color('#f8fafc');
  const cShade = new THREE.Color('#aeb9c7');
  paintGeo(geo, (x, y, z, c) => {
    if (y > 0.026) {
      c.copy(cRim);
      return;
    }
    const a = Math.atan2(z, x);
    const net = Math.max(0, Math.abs(Math.sin(a * 6 + y * 58)) * Math.abs(Math.sin(a * 6 - y * 58)));
    c.copy(cNet).lerp(cShade, net < 0.28 ? 0.85 : 0.0);
  });
  return geo;
}

function buildLaoda(yaw, mats, add, o) {
  const rig = createRig(yaw, {
    hips: [0, 0.31, 0], spine: [0, 0.32, 0], head: [0, 0.848, 0.008],
    armL: [-0.24, 0.72, 0.01], armR: [0.24, 0.72, 0.02],
    legL: [-0.132, 0.3, 0], legR: [0.132, 0.3, 0],
    cape: [0, 0.55, -0.22], tail: [0, 0.3, -0.22],
    meta: { hasLegs: true, hasSeparateHead: true, hasCape: false, hasTail: false, strideAmp: 0.58, hopStyle: false },
  });
  const jerseyHex = o.palette?.robe ?? '#ffdd24';
  const trimHex = o.palette?.robeTrim ?? '#5e2899';

  // 金紫 24 号球衣短裤主体
  rig.add(rig.spine, sculptLaodaTorso(jerseyHex, trimHex), mats.robe);

  // 胸口紫色队名弧带与立体 24 号描边数字
  const chestZ = (x, y) => {
    const r = y < 0.53 ? 0.273 : y < 0.705 ? 0.270 - (y - 0.53) * 0.068 : 0.258 - (y - 0.705) * 0.266;
    const rx = r * 1.04;
    const under = Math.sqrt(Math.max(0.01, 1 - (x * x) / (rx * rx)));
    const bulge = 1 + Math.exp(-Math.pow((y - 0.54) / 0.17, 2)) * 0.11;
    return r * under * 0.78 * bulge;
  };
  const ptOnChest = (x, y, dz) => new THREE.Vector3(x, y, chestZ(x, y) + dz);
  const bannerCurve = new THREE.CatmullRomCurve3([
    ptOnChest(-0.106, 0.730, 0.012),
    ptOnChest(-0.040, 0.714, 0.014),
    ptOnChest(0.040, 0.714, 0.014),
    ptOnChest(0.106, 0.730, 0.012),
  ]);
  rig.add(rig.spine, new THREE.TubeGeometry(bannerCurve, 16, 0.0135, 6, false), mats.trim);

  const numWhiteMat = clay('#fffef8', { roughness: 0.34 });
  const path2 = new THREE.CurvePath();
  path2.add(new THREE.QuadraticBezierCurve3(ptOnChest(-0.098, 0.635, 0.006), ptOnChest(-0.058, 0.678, 0.007), ptOnChest(-0.022, 0.636, 0.006)));
  path2.add(new THREE.LineCurve3(ptOnChest(-0.022, 0.636, 0.006), ptOnChest(-0.100, 0.562, 0.006)));
  path2.add(new THREE.LineCurve3(ptOnChest(-0.100, 0.562, 0.006), ptOnChest(-0.020, 0.562, 0.006)));
  rig.add(rig.spine, new THREE.TubeGeometry(path2, 22, 0.0115, 6, false), mats.trim);
  const path2Front = new THREE.CurvePath();
  path2Front.add(new THREE.QuadraticBezierCurve3(ptOnChest(-0.098, 0.635, 0.012), ptOnChest(-0.058, 0.678, 0.013), ptOnChest(-0.022, 0.636, 0.012)));
  path2Front.add(new THREE.LineCurve3(ptOnChest(-0.022, 0.636, 0.012), ptOnChest(-0.100, 0.562, 0.012)));
  path2Front.add(new THREE.LineCurve3(ptOnChest(-0.100, 0.562, 0.012), ptOnChest(-0.020, 0.562, 0.012)));
  rig.add(rig.spine, new THREE.TubeGeometry(path2Front, 22, 0.0072, 6, false), numWhiteMat);

  const path4 = new THREE.CurvePath();
  path4.add(new THREE.LineCurve3(ptOnChest(0.076, 0.654, 0.006), ptOnChest(0.018, 0.592, 0.006)));
  path4.add(new THREE.LineCurve3(ptOnChest(0.018, 0.592, 0.006), ptOnChest(0.098, 0.592, 0.006)));
  rig.add(rig.spine, new THREE.TubeGeometry(path4, 14, 0.0115, 6, false), mats.trim);
  const path4Front = new THREE.CurvePath();
  path4Front.add(new THREE.LineCurve3(ptOnChest(0.076, 0.654, 0.012), ptOnChest(0.018, 0.592, 0.012)));
  path4Front.add(new THREE.LineCurve3(ptOnChest(0.018, 0.592, 0.012), ptOnChest(0.098, 0.592, 0.012)));
  rig.add(rig.spine, new THREE.TubeGeometry(path4Front, 14, 0.0072, 6, false), numWhiteMat);
  rig.add(rig.spine, new THREE.CapsuleGeometry(0.0115, 0.088, 4, 6), mats.trim, 0.076, 0.608, chestZ(0.076, 0.608) + 0.006).rotation.x = 0.22;
  rig.add(rig.spine, new THREE.CapsuleGeometry(0.0072, 0.088, 4, 6), numWhiteMat, 0.076, 0.608, chestZ(0.076, 0.608) + 0.012).rotation.x = 0.22;

  // 脖颈、招牌光头与左耳钻钉
  rig.add(rig.head, new THREE.CylinderGeometry(0.076, 0.09, 0.095, 12), mats.glove, 0, 0.848, 0.008);
  rig.add(rig.head, sculptLaodaHead(), mats.face, 0, 1.057, 0.012);
  for (const sx of [-1, 1]) {
    rig.add(rig.head, new THREE.SphereGeometry(0.044, 10, 8), mats.glove, sx * 0.224, 1.04, -0.005).scale.set(0.55, 1.05, 0.72);
  }
  rig.add(rig.head, new THREE.SphereGeometry(0.014, 8, 6), clay('#b8eeff', { roughness: 0.14, emissive: '#6ad2ff', emissiveIntensity: 0.3 }), 0.238, 1.013, 0.014);

  // 微笑大眼、浓眉、宽鼻与露齿灿笑
  const catchMat = clay('#ffffff', { roughness: 0.16, emissive: '#ffffff', emissiveIntensity: 0.35 });
  const eyes = [-1, 1].map((sx) => {
    const group = new THREE.Group();
    group.rotation.set(-0.04, sx * 0.22, 0);
    rig.place(rig.head, group, sx * 0.082, 1.089, 0.205);
    const white = add(group, new THREE.SphereGeometry(0.042, 12, 10), mats.eye);
    white.scale.set(1.06, 0.92, 0.68);
    const pupil = add(group, new THREE.SphereGeometry(0.027, 10, 8), mats.pupil, 0, 0, 0.022);
    pupil.scale.set(0.95, 1.0, 0.56);
    add(pupil, new THREE.SphereGeometry(0.009, 6, 6), catchMat, -0.009, 0.01, 0.02);
    return { group, white, pupil };
  });
  const browMat = clay('#24140c', { roughness: 0.7 });
  for (const sx of [-1, 1]) {
    const brow = rig.add(rig.head, new THREE.TorusGeometry(0.042, 0.009, 6, 12, Math.PI * 0.58), browMat, sx * 0.084, 1.145, 0.208);
    brow.rotation.set(-0.18, sx * 0.2, Math.PI * 0.21 - sx * 0.08);
  }
  rig.add(rig.head, new THREE.SphereGeometry(0.04, 12, 10), mats.glove, 0, 1.031, 0.236).scale.set(1.15, 0.82, 0.88);
  rig.add(rig.head, taperTube([[-0.086, 0.975, 0.205], [0, 0.943, 0.232], [0.086, 0.975, 0.205]], 12, (t) => 0.009 + Math.sin(t * Math.PI) * 0.016, 6), clay('#3b1a12', { roughness: 0.6 }));
  rig.add(rig.head, taperTube([[-0.072, 0.97, 0.213], [0, 0.947, 0.24], [0.072, 0.97, 0.213]], 12, (t) => 0.006 + Math.sin(t * Math.PI) * 0.01, 6), clay('#fffdf6', { roughness: 0.22 }));

  // 头顶悬浮金色光环（2 段弹簧组）
  const hat = new THREE.Group();
  rig.place(rig.head, hat, 0, 1.366, 0.012);
  const hatSegs = [];
  const seg0 = new THREE.Group();
  hat.add(seg0);
  const haloMain = add(seg0, new THREE.TorusGeometry(0.165, 0.015, 10, 28).rotateX(Math.PI / 2), mats.hat);
  haloMain.castShadow = false;
  hatSegs.push(seg0);
  const seg1 = new THREE.Group();
  seg1.position.set(0, 0.004, 0);
  seg0.add(seg1);
  const haloOuter = add(seg1, new THREE.TorusGeometry(0.194, 0.0055, 6, 24).rotateX(Math.PI / 2), mats.hat);
  haloOuter.rotation.z = 0.05;
  haloOuter.castShadow = false;
  const haloAura = haloSprite('#ffe270', 0.42, 0.24);
  seg1.add(haloAura);
  hatSegs.push(seg1);

  // 小腿 + 紫金平底球鞋
  const shoeGeo = sculptLaodaShoe(jerseyHex, trimHex);
  for (const sx of [-1, 1]) {
    const legJoint = sx < 0 ? rig.legL : rig.legR;
    rig.add(legJoint, new THREE.CylinderGeometry(0.064, 0.072, 0.22, 12), mats.glove, sx * 0.132, 0.195, -0.005);
    rig.add(legJoint, shoeGeo, mats.robe, sx * 0.138, 0, 0.042);
  }

  // 不对称护臂护腕双臂（左黄腕带 / 右紫护臂持权杖）
  const wristBandMat = clay(jerseyHex, { roughness: 0.52 });
  const handL = new THREE.Group();
  rig.place(rig.armL, handL, -0.4, 0.56, 0.05);
  add(handL, taperTube([[0.185, 0.175, -0.05], [0.07, 0.06, -0.005], [-0.015, -0.04, 0.03]], 14, (t) => t < 0.15 ? 0.032 + (t / 0.15) * 0.026 : t > 0.88 ? Math.max(0.008, (1 - t) / 0.12 * 0.054) : 0.058 - (t - 0.15) * 0.006, 8), mats.glove);
  const bandL = add(handL, new THREE.CylinderGeometry(0.059, 0.059, 0.064, 12), wristBandMat, 0.02, 0.002, 0.016);
  bandL.rotation.set(0.32, 0, -0.78);

  const handR = new THREE.Group();
  rig.place(rig.armR, handR, 0.42, 0.57, 0.13);
  add(handR, taperTube([[-0.195, 0.165, -0.11], [-0.08, 0.06, -0.035], [0.005, -0.01, 0.01]], 14, (t) => t < 0.15 ? 0.032 + (t / 0.15) * 0.026 : t > 0.88 ? Math.max(0.008, (1 - t) / 0.12 * 0.054) : 0.058 - (t - 0.15) * 0.005, 8), mats.glove);
  const sleeveR = add(handR, new THREE.CylinderGeometry(0.06, 0.061, 0.118, 12), mats.trim, -0.055, 0.042, -0.028);
  sleeveR.rotation.set(0.34, 0, 0.82);

  // 篮筐球网＋黑纹篮球＋发光水晶权杖
  const staff = new THREE.Group();
  staff.rotation.set(0.14, 0, -0.1);
  handR.add(staff);
  const curve = new THREE.CatmullRomCurve3([[0, -0.44, 0], [0.016, -0.14, 0.01], [-0.014, 0.16, -0.01], [0.016, 0.42, 0.01], [0, 0.56, 0]].map((p) => new THREE.Vector3(...p)));
  add(staff, new THREE.TubeGeometry(curve, 18, 0.028, 6), mats.staff);
  add(staff, new THREE.TorusGeometry(0.036, 0.013, 6, 12).rotateX(Math.PI / 2), wristBandMat, 0, 0.04, 0);
  add(staff, sculptLaodaHoopNet(), clay('#ffffff', { roughness: 0.48, vertexColors: true, side: THREE.DoubleSide }), 0, 0.615, 0);
  const ballGroup = new THREE.Group();
  ballGroup.position.set(0, 0.705, 0);
  staff.add(ballGroup);
  add(ballGroup, new THREE.SphereGeometry(0.082, 16, 12), clay('#e66315', { roughness: 0.62 }));
  const seamMat = clay('#1d1412', { roughness: 0.55 });
  add(ballGroup, new THREE.TorusGeometry(0.083, 0.0052, 6, 20).rotateX(Math.PI / 2), seamMat);
  add(ballGroup, new THREE.TorusGeometry(0.083, 0.0052, 6, 20).rotateY(Math.PI / 4), seamMat);
  const crystal = add(staff, new THREE.OctahedronGeometry(0.095), mats.crystal, 0, 0.875, 0);
  crystal.scale.set(0.8, 1.28, 0.8);
  crystal.castShadow = false;
  const crystalHalo = haloSprite(SPELLS.neutralColor, 0.72, 0.58);
  crystalHalo.position.y = 0.875;
  staff.add(crystalHalo);

  return { rig, eyes, hat, hatSegs, handL, handR, staff, crystal, crystalHalo };
}

export function buildWizard(o = {}) { return buildRigged(o); }

// 两代共用动作和容器。只有旧版角色需要后处理。
export function buildRigged(o = {}, sculpt) {
  const P = { ...PALETTE, ...(o.palette ?? {}) };
  // 层级：root(脚底) → tilt(身体中心，倾斜/翻滚) → offset → squash(脚底缩放) → yaw(朝向)
  const root = new THREE.Group();
  const tilt = new THREE.Group();
  tilt.position.y = 0.6;
  const offset = new THREE.Group();
  offset.position.y = -0.6;
  const squash = new THREE.Group();
  const yaw = new THREE.Group();
  root.add(tilt);
  tilt.add(offset);
  offset.add(squash);
  squash.add(yaw);

  const mats = makeMats(o, P);
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const builders = { doubao: buildDoubao, nailong: buildNailong, nailong_baby: buildNailongBaby, xuewang: buildXuewang, xuewang_ball: buildXuewangBall, lubi: buildLubi, loopy: buildLubi, zhuzhuxia: buildZhuzhuxia, ggbond: buildZhuzhuxia, laoda: buildLaoda, kobe: buildLaoda };
  const built = sculpt ? sculpt(yaw,mats,createRig) : (builders[o.look] ?? buildDefaultWizard)(yaw, mats, add, o);
  built._mats = mats;
  if (!sculpt) refineCharacter(o.look, yaw, built, o);
  root.scale.setScalar(o.scale ?? 1);

  const crystalLight = { color: new THREE.Color(SPELLS.neutralColor), intensity: 1.6 };

  // 环绕元素球（世界朝向，挂在 root 上）
  const orbs = [0, 1].map(() => {
    const group = new THREE.Group();
    const mat = glowMaterial('#ffffff');
    group.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), mat));
    const halo = haloSprite('#ffffff', 0.85, 0.85);
    group.add(halo);
    group.visible = false;
    root.add(group);
    return { group, mat, halo };
  });

  // 脚下指向瞄准方向的小箭头
  const pointer = new THREE.Group();
  const pMat = glowMaterial('#ffffff', { transparent: true, opacity: 0.55, depthWrite: false });
  const tri = new THREE.Mesh(new THREE.CircleGeometry(0.12, 3).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), pMat);
  tri.position.set(0, 0.04, 0.82);
  pointer.add(tri);
  root.add(pointer);

  const result = { root, tilt, squash, yaw, ...built, crystalLight, orbs, pointer, pointerMat: pMat, mats };
  if (result.rig) finalizeRig(result);
  trimCasters(root);
  return result;
}

export function buildAimRing() {
  const g = new THREE.Group();
  const mat = glowMaterial('#ffffff', { transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 48).rotateX(-Math.PI / 2), mat);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16).rotateX(-Math.PI / 2), mat);
  g.add(ring, dot);
  for (let i = 0; i < 4; i++) {
    const tick = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.16).rotateX(-Math.PI / 2), mat);
    const a = (i / 4) * Math.PI * 2;
    tick.position.set(Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62);
    tick.rotation.y = a;
    ring.add(tick);
  }
  g.renderOrder = 4;
  return { group: g, ring, mat };
}
