// 过载惩罚之"自爆鸡"：红冠白身小鸡向四面八方狂奔 1.8~2.5 秒 → 胀红 0.4 秒 → 依次爆炸（引燃油桶、掀飞玩家）
import * as THREE from 'three';
import { ctx, explode } from '../spells/core.js';
import { createBody } from '../physics.js';
import { clay, mergeStatic } from '../util.js';

const list = [];
let template = null;
const RED = new THREE.Color('#ff2a1a');
const rnd = (a, b) => a + (b - a) * Math.random();

function buildChicken() {
  const white = clay('#ffffff', { roughness: 0.8 });
  const red = clay('#e8362a', { roughness: 0.6 });
  const yellow = clay('#ffb52a', { roughness: 0.6 });
  const g = new THREE.Group();
  const body = new THREE.Group();
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    body.add(m);
    return m;
  };
  const ball = new THREE.SphereGeometry(1, 14, 10);
  add(ball, white, 0, 0.3, 0, 0.22, 0.2, 0.26);
  add(ball, white, 0, 0.5, 0.14, 0.12, 0.13, 0.12);
  add(ball, white, 0, 0.36, -0.22, 0.08, 0.12, 0.06);
  for (const s of [-1, 1]) add(ball, white, s * 0.2, 0.32, -0.02, 0.05, 0.1, 0.15);
  for (let i = 0; i < 3; i++) add(ball, red, 0, 0.62 + (i === 1 ? 0.03 : 0), 0.1 + i * 0.05, 0.03, 0.05, 0.03);
  add(ball, red, 0, 0.43, 0.24, 0.025, 0.04, 0.02);
  add(new THREE.ConeGeometry(0.04, 0.09, 6).rotateX(Math.PI / 2), yellow, 0, 0.5, 0.28);
  for (const s of [-1, 1]) {
    add(ball, clay('#111111'), s * 0.06, 0.53, 0.24, 0.018, 0.022, 0.018);
    add(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 4), yellow, s * 0.07, 0.07, 0);
  }
  mergeStatic(body);
  g.add(body);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function spawnChickens(by, count = 4) {
  const { scene, physics } = ctx;
  if (!template) template = buildChicken();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rnd(-0.3, 0.3);
    const body = createBody({ type: 'chicken', x: by.pos.x + Math.sin(a) * 0.7, y: by.pos.y + 0.4, z: by.pos.z + Math.cos(a) * 0.7, radius: 0.25, height: 0.5, mass: 0.3, restitution: 0.3 });
    body.vel.set(Math.sin(a) * 4, 5, Math.cos(a) * 4);
    physics.add(body);
    const g = template.clone();
    g.traverse((o) => { if (o.isMesh) o.material = o.material.clone(); });
    scene.add(g);
    const c = { body, g, by, dir: a, turnT: 0, life: rnd(1.8, 2.5), swell: 0, cluckT: rnd(0, 0.3), t: 0, dead: false };
    body.userData.chicken = c;
    list.push(c);
  }
  ctx.say(by, '咯咯哒？！', '#ffffff');
}

export function updateChickens(dt) {
  const { physics, scene, particles } = ctx;
  for (let i = list.length - 1; i >= 0; i--) {
    const c = list[i];
    const b = c.body;
    c.t += dt;
    if (b.fallen || !physics.bodies.includes(b)) { remove(c); list.splice(i, 1); continue; }
    if (c.t < c.life) {
      c.turnT -= dt;
      if (c.turnT <= 0) { c.dir += rnd(-1.2, 1.2); c.turnT = rnd(0.25, 0.55); }
      b.drive.set(Math.sin(c.dir) * 6.5, 0, Math.cos(c.dir) * 6.5);
      if (b.grounded && Math.random() < dt * 4) b.vel.y = 2.5; // 扑腾小跳
      c.cluckT -= dt;
      if (c.cluckT <= 0) { c.cluckT = rnd(0.18, 0.35); ctx.sfx('cluck', b.pos); }
      if (Math.random() < dt * 6) particles.emit('dust', b.pos);
    } else {
      b.drive.set(0, 0, 0);
      c.swell = Math.min(1, (c.t - c.life) / 0.4);
      if (c.swell >= 1) {
        const p = new THREE.Vector3(b.pos.x, b.pos.y + 0.3, b.pos.z);
        remove(c);
        list.splice(i, 1);
        explode(p, { by: c.by, radius: 2.2, power: 10, lift: 9, dmg: 1, spell: 'chicken', shake: 0.4, smoke: 12 });
        particles.emit('burst', p, { color: '#ffffff', count: 16, size: 0.1 }); // 漫天鸡毛
        ctx.sfx('boom', p, { small: true });
        continue;
      }
    }
    physics.interpolate(b, c.g.position);
    const sp = Math.hypot(b.vel.x, b.vel.z);
    if (sp > 0.2) c.g.rotation.y = Math.atan2(b.vel.x, b.vel.z);
    const s = 1 + c.swell * 0.7 + (c.swell > 0 ? Math.sin(c.t * 60) * 0.05 : 0);
    c.g.scale.set(s, s * (1 + Math.abs(Math.sin(c.t * 22)) * 0.08), s);
    c.g.children[0].rotation.z = Math.sin(c.t * 30) * 0.15;
    c.g.traverse((o) => { if (o.isMesh && c.swell > 0) { o.material.emissive.copy(RED); o.material.emissiveIntensity = c.swell * 0.9; } });
  }
}

function remove(c) {
  ctx.physics.remove(c.body);
  ctx.scene.remove(c.g);
  c.dead = true;
}

export function clearChickens() {
  for (const c of list) remove(c);
  list.length = 0;
}
