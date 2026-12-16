// 油桶引信（胀大 + 红白急闪 + 冒火星）→ 爆炸并引燃半径 4.2 内的油桶（多米诺连环爆）
// 木箱重击碎裂成 6~8 块带重力弹跳的木片，2 秒后缩小消失（所有木片共用一个 InstancedMesh）
import * as THREE from 'three';
import { PROPS_FX, PALETTE, PHYSICS } from '../config.js';
import { explode, ctx } from '../spells/core.js';

const MAXS = 96;
const WHITE = new THREE.Color('#ffffff');
const RED = new THREE.Color('#ff2a1a');
const WOOD = [new THREE.Color(PALETTE.crate), new THREE.Color(PALETTE.crateDark), new THREE.Color('#e0b07a')];
const tmp = new THREE.Vector3();
const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const sv = new THREE.Vector3();
const rnd = (a, b) => a + (b - a) * Math.random();

export function createPropFx(scene, physics, particles, api) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.07, 0.17), new THREE.MeshStandardMaterial({ roughness: 0.85 }), MAXS);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.setColorAt(0, WOOD[0]);
  mesh.count = 0;
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
  const shards = [];
  const fusing = [];

  function ignite(p, by = null) {
    if (!p || p.dead || p.kind !== 'barrel' || p.fuse > 0) return;
    p.fuse = PROPS_FX.fuse;
    p.by = by ?? p.by ?? null;
    fusing.push(p);
  }

  function boom(p) {
    const c = new THREE.Vector3(p.body.pos.x, p.body.pos.y + 0.5, p.body.pos.z);
    api.removeProp(p);
    for (const o of api.props) {
      if (!o.dead && o.kind === 'barrel' && o.body.pos.distanceTo(c) < PROPS_FX.chainRadius) ignite(o, p.by);
    }
    explode(c, { by: p.by, spell: 'barrel', dmg: 2, shake: 0.6 });
    ctx.say(c, '轰！', '#ff8a2a');
    ctx.sfx('crystal', c);
    ctx.events.emit('barrelBoom', { pos: c, by: p.by });
  }

  function shatter(p, impulse) {
    if (!p || p.dead || p.kind !== 'crate') return;
    const c = new THREE.Vector3(p.body.pos.x, p.body.pos.y + 0.4, p.body.pos.z);
    const bx = impulse ? impulse.x * 0.3 : 0;
    const bz = impulse ? impulse.z * 0.3 : 0;
    api.removeProp(p);
    const n = PROPS_FX.shardCount[0] + Math.floor(Math.random() * (PROPS_FX.shardCount[1] - PROPS_FX.shardCount[0] + 1));
    for (let i = 0; i < n; i++) {
      if (shards.length >= MAXS) shards.shift();
      shards.push({
        pos: c.clone().add(tmp.set(rnd(-0.3, 0.3), rnd(-0.25, 0.25), rnd(-0.3, 0.3))),
        vel: new THREE.Vector3(bx + rnd(-4, 4), rnd(3, 7.5), bz + rnd(-4, 4)),
        rot: new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6)),
        spin: new THREE.Vector3(rnd(-14, 14), rnd(-10, 10), rnd(-14, 14)),
        life: PROPS_FX.shardLife, size: rnd(0.8, 1.5), color: WOOD[i % 3],
      });
    }
    particles.emit('burst', c, { color: '#e8bb84', count: 14, size: 0.09 });
    particles.emit('land', tmp.copy(c).setY(c.y - 0.4), { radius: 0.5, strength: 8 });
    ctx.shake(0.15);
    ctx.sfx('crate', c);
    ctx.events.emit('crateBreak', { pos: c });
  }

  function update(dt) {
    for (let i = fusing.length - 1; i >= 0; i--) {
      const p = fusing[i];
      if (p.dead) { fusing.splice(i, 1); continue; }
      p.fuse -= dt;
      const k = Math.min(1, 1 - p.fuse / PROPS_FX.fuse);
      const on = Math.sin(k * k * 70) > 0;
      p.bodyMat.color.copy(on ? WHITE : p.baseColor);
      p.bodyMat.emissive.copy(RED);
      p.bodyMat.emissiveIntensity = on ? 0.15 : 0.4 + k * 0.8;
      p.swell = 1 + k * 0.38 + Math.sin(k * 50) * 0.03;
      if (Math.random() < 0.8) particles.emit('spark', tmp.set(p.body.pos.x, p.body.pos.y + 1.05, p.body.pos.z), { count: 2 });
      if (p.fuse <= 0) { fusing.splice(i, 1); boom(p); }
    }
    let n = 0;
    for (let i = 0; i < shards.length; i++) {
      const s = shards[i];
      s.life -= dt;
      if (s.life <= 0 || s.pos.y < -20) continue;
      s.vel.y += PHYSICS.gravity * dt;
      s.pos.addScaledVector(s.vel, dt);
      s.rot.x += s.spin.x * dt; s.rot.y += s.spin.y * dt; s.rot.z += s.spin.z * dt;
      const g = physics.groundAt(s.pos.x, s.pos.z);
      if (g !== -Infinity && s.pos.y < g + 0.04 && s.pos.y > g - 0.5 && s.vel.y < 0) {
        s.pos.y = g + 0.04;
        s.vel.y = -s.vel.y * 0.35;
        s.vel.x *= 0.55; s.vel.z *= 0.55;
        s.spin.multiplyScalar(0.5);
        if (Math.abs(s.vel.y) < 0.6) { s.vel.y = 0; s.rot.x *= 0.8; s.rot.z *= 0.8; }
      }
      const shrink = Math.min(1, s.life / 0.5);
      m4.compose(s.pos, q.setFromEuler(s.rot), sv.setScalar(s.size * shrink));
      mesh.setMatrixAt(n, m4);
      mesh.setColorAt(n, s.color);
      shards[n++] = s;
    }
    shards.length = n;
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  function clear() {
    shards.length = 0;
    fusing.length = 0;
    mesh.count = 0;
  }

  return { ignite, shatter, update, clear, fusing };
}
