// 变羊形态：白色蓬松羊毛 + 黑脸黑耳黑腿；任何带 actor.visualRoot 的角色 statuses.sheep > 0 时隐藏原模型、换成小羊
// 变身 / 变回时各冒一团白烟；羊形态下乱跑（sheepDrive）并不时冒 "咩！"。院长手滑变羊复用这里（actor.sheepScale 放大）
import * as THREE from 'three';
import { ctx } from '../spells/core.js';
import { clay, mergeStatic } from '../util.js';

let template = null;
const forms = new Map(); // body → { g, t, baaT, legs }
const wander = new WeakMap();
const tmp = new THREE.Vector3();
const rnd = (a, b) => a + (b - a) * Math.random();

function buildSheep() {
  const wool = clay('#fbfaf5', { roughness: 0.95 });
  const black = clay('#26232b', { roughness: 0.6 });
  const g = new THREE.Group();
  const fluff = new THREE.Group();
  const puff = new THREE.IcosahedronGeometry(1, 1);
  const spots = [[0, 0.62, 0, 0.42], [0.22, 0.7, 0.18, 0.26], [-0.22, 0.7, 0.18, 0.26], [0.2, 0.66, -0.22, 0.27], [-0.2, 0.66, -0.22, 0.27], [0, 0.86, 0, 0.28], [0, 0.6, -0.36, 0.22]];
  for (const [x, y, z, s] of spots) {
    const m = new THREE.Mesh(puff, wool);
    m.position.set(x, y, z);
    m.scale.setScalar(s);
    fluff.add(m);
  }
  mergeStatic(fluff);
  g.add(fluff);
  const head = new THREE.Group();
  head.position.set(0, 0.78, 0.42);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), black);
  face.scale.set(0.85, 1, 1.15);
  head.add(face);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), black);
    ear.scale.set(1.6, 0.45, 0.8);
    ear.position.set(s * 0.2, 0.06, -0.02);
    ear.rotation.z = s * -0.4;
    head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), clay('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.2 }));
    eye.position.set(s * 0.08, 0.05, 0.19);
    head.add(eye);
  }
  const top = new THREE.Mesh(puff, wool);
  top.scale.setScalar(0.14);
  top.position.set(0, 0.17, 0.02);
  head.add(top);
  g.add(head);
  const legs = [];
  const legGeo = new THREE.CylinderGeometry(0.05, 0.045, 0.38, 6).translate(0, -0.19, 0);
  for (const [x, z] of [[0.16, 0.2], [-0.16, 0.2], [0.16, -0.2], [-0.16, -0.2]]) {
    const l = new THREE.Mesh(legGeo, black);
    l.position.set(x, 0.4, z);
    g.add(l);
    legs.push(l);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  head.name = 'head';
  return g;
}

function poof(pos, s = 1) {
  ctx.particles.emit('smoke', tmp.set(pos.x, pos.y + 0.6 * s, pos.z), { count: 18, size: 0.32 * s, speed: 2, colors: ['#ffffff', '#f4f2ea', '#e9e6dc'] });
  ctx.particles.emit('pop', tmp, { color: '#ffffff' });
}

// 羊形态的随机乱跑：每 0.4~0.9 秒换个方向，靠近岛边时掉头
export function sheepDrive(body, dt, speed = 4.2) {
  let w = wander.get(body);
  if (!w) { w = { t: 0, x: 0, z: 1 }; wander.set(body, w); }
  w.t -= dt;
  if (w.t <= 0) {
    const a = Math.random() * Math.PI * 2;
    w.x = Math.sin(a); w.z = Math.cos(a); w.t = rnd(0.4, 0.9);
    const r = Math.hypot(body.pos.x, body.pos.z);
    if (r > 8.5) { w.x = -body.pos.x / r; w.z = -body.pos.z / r; }
  }
  body.drive.set(w.x * speed, 0, w.z * speed);
  return w;
}

export function updateSheep(dt) {
  const { physics, scene } = ctx;
  for (const b of physics.bodies) {
    const actor = b.userData.actor;
    if (!actor?.visualRoot || b.statuses.sheep <= 0 || forms.has(b)) continue;
    if (!template) template = buildSheep();
    const g = template.clone();
    const s = actor.sheepScale ?? 1;
    g.scale.setScalar(s);
    scene.add(g);
    forms.set(b, { g, s, head: g.getObjectByName('head'), t: 0, baaT: 0.15, yaw: 0, legs: g.children.filter((c) => c.geometry?.type === 'CylinderGeometry') });
    actor.visualRoot.visible = false;
    poof(b.pos, s);
    ctx.events.emit('sheep', { body: b });
  }
  for (const [b, f] of forms) {
    const actor = b.userData.actor;
    if (b.statuses.sheep <= 0 || !physics.bodies.includes(b)) {
      scene.remove(f.g);
      forms.delete(b);
      if (actor?.visualRoot) actor.visualRoot.visible = true;
      poof(b.pos, f.s);
      continue;
    }
    f.t += dt;
    physics.interpolate(b, f.g.position);
    const sp = Math.hypot(b.vel.x, b.vel.z);
    if (sp > 0.3) {
      const yaw = Math.atan2(b.vel.x, b.vel.z);
      f.yaw += Math.atan2(Math.sin(yaw - f.yaw), Math.cos(yaw - f.yaw)) * Math.min(1, dt * 10);
    }
    f.g.rotation.y = f.yaw;
    f.g.position.y += Math.abs(Math.sin(f.t * 14)) * 0.12 * Math.min(1, sp / 3) * f.s;
    f.legs.forEach((l, i) => (l.rotation.x = Math.sin(f.t * 16 + (i % 2) * Math.PI) * 0.6 * Math.min(1, sp / 2)));
    f.head.rotation.x = Math.sin(f.t * 5) * 0.12;
    f.baaT -= dt;
    if (f.baaT <= 0) {
      f.baaT = rnd(0.9, 1.5);
      ctx.say(b, '咩！', '#ffffff');
      ctx.sfx('baa', b.pos, { big: f.s > 1.2 });
    }
  }
}

export function clearSheep() {
  for (const [b, f] of forms) {
    ctx.scene.remove(f.g);
    if (b.userData.actor?.visualRoot) b.userData.actor.visualRoot.visible = true;
  }
  forms.clear();
}
