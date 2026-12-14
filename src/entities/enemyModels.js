// 怪物程序化黏土模型：哥布林（大耳朵小木棒）/ 铁盾兵（头盔红缨 + 大圆铁盾）/ 冲锋野猪（獠牙猪鼻）/ 油桶史莱姆（果冻 + 头顶迷你油桶）
// 层级统一为 root(脚底) → squash(压扁缩放) → yaw(朝向)；材质每只独立，便于受击闪白
import * as THREE from 'three';
import { clay, glowMaterial, trimCasters } from '../util.js';
import { buildBarrel } from '../world/propModels.js';

const S = new THREE.SphereGeometry(1, 16, 12);

export function rig() {
  const root = new THREE.Group();
  const squash = new THREE.Group();
  const yaw = new THREE.Group();
  root.add(squash);
  squash.add(yaw);
  const mats = [];
  const mat = (c, o = {}) => { const m = clay(c, o); mats.push(m); return m; };
  const add = (parent, geo, m, x, y, z, sx = 1, sy = sx, sz = sx) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  return { root, squash, yaw, mats, mat, add };
}

function eyes(r, parent, y, z, spread, size, pupil = '#1a1410') {
  const white = r.mat('#fffbe8', { emissive: '#fffbe8', emissiveIntensity: 0.15 });
  const dark = r.mat(pupil);
  for (const s of [-1, 1]) {
    r.add(parent, S, white, s * spread, y, z, size, size * 1.15, size * 0.8);
    r.add(parent, S, dark, s * spread, y, z + size * 0.7, size * 0.5);
  }
}

export function goblinModel() {
  const r = rig();
  const skin = r.mat('#7cc44a', { roughness: 0.7 });
  r.add(r.yaw, S, skin, 0, 0.38, 0, 0.3, 0.32, 0.28);
  r.add(r.yaw, new THREE.CylinderGeometry(0.31, 0.34, 0.18, 14), r.mat('#8a5a2c'), 0, 0.24, 0);
  const head = new THREE.Group();
  head.position.set(0, 0.74, 0.02);
  r.yaw.add(head);
  r.add(head, S, skin, 0, 0, 0, 0.27, 0.24, 0.25);
  for (const s of [-1, 1]) {
    const ear = r.add(head, new THREE.ConeGeometry(0.08, 0.36, 6), skin, s * 0.3, 0.04, -0.02);
    ear.rotation.z = s * -1.25;
  }
  r.add(head, S, r.mat('#5e9e36'), 0, -0.05, 0.24, 0.07, 0.06, 0.07);
  eyes(r, head, 0.06, 0.19, 0.1, 0.06, '#c22a1a');
  for (const s of [-1, 1]) r.add(r.yaw, S, skin, s * 0.13, 0.08, 0.02, 0.08, 0.09, 0.11);
  const arm = new THREE.Group();
  arm.position.set(0.32, 0.42, 0.06);
  r.yaw.add(arm);
  r.add(arm, S, skin, 0, 0, 0, 0.08);
  r.add(arm, new THREE.CylinderGeometry(0.045, 0.075, 0.5, 6).translate(0, 0.25, 0), r.mat('#7a5230'), 0, 0, 0.05).rotation.x = 0.5;
  trimCasters(r.root);
  return { ...r, head, arm };
}

export function shieldModel() {
  const r = rig();
  const steel = r.mat('#9aa3b4', { roughness: 0.35, metalness: 0.6 });
  r.add(r.yaw, new THREE.CylinderGeometry(0.34, 0.42, 0.75, 14), steel, 0, 0.45, 0);
  r.add(r.yaw, new THREE.CylinderGeometry(0.44, 0.46, 0.12, 14), r.mat('#6a5a8a'), 0, 0.12, 0);
  const head = new THREE.Group();
  head.position.set(0, 0.98, 0);
  r.yaw.add(head);
  r.add(head, S, r.mat('#f0c9a0'), 0, -0.04, 0.02, 0.24, 0.22, 0.22);
  r.add(head, new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), steel, 0, 0.02, 0, 0.28, 0.3, 0.28);
  r.add(head, new THREE.BoxGeometry(0.05, 0.22, 0.32), r.mat('#e8362a'), 0, 0.34, -0.02);
  eyes(r, head, -0.02, 0.2, 0.08, 0.045);
  const shield = new THREE.Group();
  shield.position.set(0.05, 0.6, 0.48);
  r.yaw.add(shield);
  const iron = r.mat('#6e7686', { roughness: 0.4, metalness: 0.7 });
  r.add(shield, new THREE.CylinderGeometry(0.46, 0.46, 0.08, 20).rotateX(Math.PI / 2), iron, 0, 0, 0);
  r.add(shield, new THREE.TorusGeometry(0.44, 0.035, 6, 24), r.mat('#d9b04a', { metalness: 0.6, roughness: 0.3 }), 0, 0, 0.04);
  r.add(shield, S, r.mat('#d9b04a', { metalness: 0.6, roughness: 0.3 }), 0, 0, 0.05, 0.1, 0.1, 0.06);
  trimCasters(r.root);
  return { ...r, head, shield, steel };
}

export function boarModel() {
  const r = rig();
  const fur = r.mat('#8a5a3a', { roughness: 0.85 });
  r.add(r.yaw, S, fur, 0, 0.55, -0.05, 0.48, 0.4, 0.62);
  r.add(r.yaw, new THREE.ConeGeometry(0.1, 0.7, 4).rotateX(-Math.PI / 2), r.mat('#4a2e1e'), 0, 0.96, -0.1, 1, 1, 1.2);
  const head = new THREE.Group();
  head.position.set(0, 0.55, 0.55);
  r.yaw.add(head);
  r.add(head, S, fur, 0, 0, 0, 0.32, 0.3, 0.32);
  r.add(head, new THREE.CylinderGeometry(0.15, 0.16, 0.16, 12).rotateX(Math.PI / 2), r.mat('#e89a8a'), 0, -0.06, 0.3);
  const tusk = r.mat('#fffbe8', { roughness: 0.3 });
  for (const s of [-1, 1]) {
    r.add(head, new THREE.ConeGeometry(0.035, 0.2, 6), tusk, s * 0.14, -0.06, 0.3).rotation.set(-0.4, 0, s * -0.5);
    r.add(head, new THREE.ConeGeometry(0.08, 0.16, 4), fur, s * 0.2, 0.26, -0.04).rotation.z = s * -0.4;
  }
  eyes(r, head, 0.1, 0.24, 0.12, 0.05, '#2a0a0a');
  const legs = [];
  for (const [x, z] of [[0.24, 0.3], [-0.24, 0.3], [0.24, -0.38], [-0.24, -0.38]]) {
    const g = new THREE.Group();
    g.position.set(x, 0.32, z);
    r.yaw.add(g);
    r.add(g, new THREE.CylinderGeometry(0.08, 0.07, 0.32, 6).translate(0, -0.16, 0), r.mat('#4a2e1e'), 0, 0, 0);
    legs.push(g);
  }
  const alert = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.6), glowMaterial('#ff2a2a', { transparent: true, depthWrite: false, map: bangTexture() }));
  alert.position.y = 1.55;
  alert.visible = false;
  r.root.add(alert);
  trimCasters(r.root);
  return { ...r, head, legs, alert };
}

let bang = null;
function bangTexture() {
  if (bang) return bang;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 112;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.font = '900 104px Arial Black, Impact, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('!', 32, 60);
  bang = new THREE.CanvasTexture(c);
  bang.colorSpace = THREE.SRGBColorSpace;
  return bang;
}

export function slimeModel() {
  const r = rig();
  const jelly = r.mat('#6fe08a', { roughness: 0.15, transparent: true, opacity: 0.85, emissive: '#2a8a4a', emissiveIntensity: 0.15 });
  const blob = r.add(r.yaw, S, jelly, 0, 0.36, 0, 0.46, 0.38, 0.46);
  r.add(r.yaw, S, r.mat('#3aa85a', { roughness: 0.2 }), 0, 0.3, 0, 0.3, 0.22, 0.3);
  eyes(r, r.yaw, 0.48, 0.36, 0.13, 0.08);
  const { pivot, bodyMat } = buildBarrel();
  pivot.scale.setScalar(0.42);
  pivot.position.set(0, 0.62, -0.05);
  pivot.rotation.z = 0.15;
  r.yaw.add(pivot);
  r.mats.push(bodyMat);
  trimCasters(r.root);
  return { ...r, blob, barrel: pivot, barrelMat: bodyMat };
}
