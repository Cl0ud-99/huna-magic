// 小豆人法师程序化建模：金边深蓝长袍、分段宽檐尖帽、深色小脸 + 大白眼、悬浮手套、歪扭法杖与发光水晶
import * as THREE from 'three';
import { PALETTE, SPELLS } from '../config.js';
import { clay, glowMaterial, haloSprite, trimCasters } from '../util.js';
import { addOrnament, addRegalia, crownSegments } from './wizardCostumes.js';

const V2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y));

export function buildWizard(o = {}) {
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

  const mats = {
    robe: clay(P.robe, { roughness: 0.72 }),
    trim: clay(P.robeTrim, { roughness: 0.4, metalness: 0.35 }),
    hat: clay(P.hat, { roughness: 0.75, side: THREE.DoubleSide }),
    face: clay(P.face, { roughness: 0.6 }),
    eye: clay('#ffffff', { roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 0.18 }),
    pupil: clay('#110e1a', { roughness: 0.25 }),
    glove: clay(P.glove, { roughness: 0.6 }),
    staff: clay(P.staff, { roughness: 0.85 }),
    crystal: new THREE.MeshStandardMaterial({ color: SPELLS.neutralColor, emissive: SPELLS.neutralColor, emissiveIntensity: 2.4, roughness: 0.2, flatShading: true }),
  };
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // 圆滚滚长袍身体 + 金边饰条
  add(yaw, new THREE.LatheGeometry(V2([[0, 0.02], [0.38, 0.03], [0.46, 0.12], [0.48, 0.3], [0.45, 0.52], [0.39, 0.72], [0.3, 0.88], [0.17, 0.98], [0, 1.02]]), 28), mats.robe);
  add(yaw, new THREE.TorusGeometry(0.465, 0.04, 8, 32).rotateX(Math.PI / 2), mats.trim, 0, 0.1, 0);
  add(yaw, new THREE.TorusGeometry(0.395, 0.033, 8, 32).rotateX(Math.PI / 2), mats.trim, 0, 0.7, 0);
  add(yaw, new THREE.BoxGeometry(0.06, 0.56, 0.03), mats.trim, 0, 0.4, 0.466).rotation.x = -0.06;
  add(yaw, new THREE.SphereGeometry(0.055, 10, 8), mats.trim, 0, 0.62, 0.43);

  // 帽檐阴影下的深色小脸与大眼睛
  add(yaw, new THREE.SphereGeometry(0.26, 20, 14), mats.face, 0, 0.84, 0.17).scale.set(1.2, 0.85, 0.75);
  const eyes = [-1, 1].map((sx) => {
    const group = new THREE.Group();
    group.position.set(sx * 0.095, 0.86, 0.33);
    yaw.add(group);
    const white = add(group, new THREE.SphereGeometry(0.072, 14, 10), mats.eye);
    white.scale.set(1, 1.15, 0.8);
    const pupil = add(group, new THREE.SphereGeometry(0.036, 10, 8), mats.pupil, 0, 0, 0.05);
    return { group, white, pupil };
  });

  // 宽檐大尖帽：帽尖分 4 段，每段独立弹簧
  const hat = new THREE.Group();
  hat.position.y = 0.97;
  yaw.add(hat);
  const crown = crownSegments[o.regalia];
  if (crown) {
    add(hat, new THREE.CylinderGeometry(.37, .354, .079, 16), mats.trim, 0, .045, 0);
  } else {
    add(hat, new THREE.LatheGeometry(V2([[0, 0.05], [0.3, 0.045], [0.56, 0.0], [0.7, -0.07], [0.69, -0.09], [0.55, -0.03], [0.3, 0.0], [0, 0.0]]), 32), mats.hat);
    add(hat, new THREE.CylinderGeometry(0.335, 0.345, 0.1, 24), mats.trim, 0, 0.09, 0);
    addOrnament(hat, o.palette);
  }
  const segDims = crown ?? [[0.34, 0.26, 0.34], [0.26, 0.18, 0.32], [0.18, 0.1, 0.3], [0.1, 0.008, 0.34]];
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
  // 外观变体：学徒阿呆的超大歪帽、老院长的星月帽与长白胡子
  hat.scale.setScalar(o.hatScale ?? 1);
  hat.rotation.z = o.hatTilt ?? 0;
  if (o.hatTilt) hat.position.x = -o.hatTilt * 0.25;
  if (o.stars) {
    const starMat = glowMaterial('#ffe27a');
    for (const [x, y2, z] of [[0.2, 0.25, 0.22], [-0.18, 0.45, 0.16], [0.05, 0.7, 0.13]]) add(hat, new THREE.OctahedronGeometry(0.05), starMat, x, y2, z).scale.set(1, 1.4, 0.5);
    const moon = add(hat, new THREE.TorusGeometry(0.11, 0.035, 6, 16, Math.PI * 1.2), starMat, -0.12, 0.2, 0.28);
    moon.rotation.z = 2.2;
  }
  if (o.beard) {
    const beardMat = clay('#f4f1ea', { roughness: 0.9 });
    const beard = add(yaw, new THREE.ConeGeometry(0.24, 0.62, 14).rotateX(Math.PI), beardMat, 0, 0.5, 0.3);
    beard.scale.set(1, 1, 0.55);
    beard.rotation.x = 0.28;
    for (const s of [-1, 1]) add(yaw, new THREE.SphereGeometry(0.09, 10, 8), beardMat, s * 0.1, 0.76, 0.36).scale.set(1.4, 0.6, 0.8);
  }
  root.scale.setScalar(o.scale ?? 1);

  // 悬浮手套
  const glove = (x, y0, z) => {
    const g = new THREE.Group();
    g.position.set(x, y0, z);
    yaw.add(g);
    add(g, new THREE.SphereGeometry(0.115, 14, 10), mats.glove).scale.set(1, 0.9, 1.1);
    add(g, new THREE.SphereGeometry(0.05, 8, 6), mats.glove, Math.sign(-x) * 0.08, 0.04, 0.05);
    add(g, new THREE.TorusGeometry(0.085, 0.03, 6, 14).rotateY(Math.PI / 2), mats.glove, Math.sign(-x) * 0.1, 0, -0.01);
    return g;
  };
  const handL = glove(-0.56, 0.42, 0.1);
  const handR = glove(0.56, 0.46, 0.16);

  // 歪扭木法杖 + 顶端水晶（自带柔和点光源）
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
  // 不再给每根法杖挂真实点光源：场景里灯的数量一变（队友登场、Boss 出场、受伤闪烁、变羊隐藏），
  // three.js 就要把所有材质的着色器重编译一遍，造成 0.3~1.9 秒的卡顿。晶体发光由光晕精灵负责；
  // 这里保留同名接口（color / intensity），调用方无需改动。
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

  const model = { root, tilt, squash, yaw, eyes, hat, hatSegs, handL, handR, staff, crystal, crystalHalo, crystalLight, orbs, pointer, pointerMat: pMat, mats };
  if (crown) model.regalia = addRegalia(model, o.regalia);
  trimCasters(root); // 眼睛 / 瞳孔 / 扣子 / 拇指 / 帽尖这些小件不再进阴影 pass
  return model;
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
