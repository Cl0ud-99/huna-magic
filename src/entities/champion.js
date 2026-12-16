// 精英怪 / 老院长共用的「不可小视」套件：
//   脚下光环：贴地的发光法阵，狂怒后变红、转得更快；
//   出场从天而降：落点先出红圈，落地震开身边的英雄（只推不扣血）；
//   被推出岛外不会摔死：浮空升到护栏以上，再飘回岛内（老院长闪现好了会直接闪回来，见 boss.js）
import * as THREE from 'three';
import { PHYSICS } from '../config.js';
import { octagonExtent, APOTHEM } from '../physics.js';
import { spellCtx as ctx, hit } from '../spells.js';
import { warningRing } from '../spells/models.js';

const TAU = Math.PI * 2;
const V = new THREE.Vector3();
const TEX = {};

// 符文：一根竖笔 + 按编号组合的几道短笔，看着像某种古老文字就行
function rune(g, i, s) {
  const k = (i * 7 + 3) % 16;
  g.beginPath();
  g.moveTo(0, -s); g.lineTo(0, s);
  if (k & 1) { g.moveTo(0, -s); g.lineTo(s * 0.8, -s * 0.35); }
  if (k & 2) { g.moveTo(0, -s * 0.1); g.lineTo(-s * 0.75, -s * 0.55); }
  if (k & 4) { g.moveTo(-s * 0.7, s * 0.55); g.lineTo(s * 0.7, s * 0.55); }
  if (k & 8) { g.moveTo(0, s * 0.15); g.lineTo(s * 0.7, s * 0.85); }
  if (!(k & 3)) { g.moveTo(-s * 0.55, -s * 0.7); g.lineTo(s * 0.55, -s * 0.7); }
  g.stroke();
}

// 白色法阵贴图（材质 color 负责上色）：outer = 双环 + 刻度 + 一圈符文；inner = 六芒星 + 小环
function auraTexture(kind) {
  if (TEX[kind]) return TEX[kind];
  const N = 512, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.translate(N / 2, N / 2);
  g.strokeStyle = g.fillStyle = '#ffffff';
  g.lineCap = g.lineJoin = 'round';
  g.shadowColor = '#ffffff';
  g.shadowBlur = 10;
  const ring = (r, w, a = 1) => { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
  if (kind === 'outer') {
    ring(240, 7); ring(218, 3, 0.85); ring(160, 4, 0.75);
    g.globalAlpha = 0.7; g.lineWidth = 3;
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * TAU, r0 = 218, r1 = i % 4 ? 208 : 198;
      g.beginPath(); g.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0); g.lineTo(Math.sin(a) * r1, -Math.cos(a) * r1); g.stroke();
    }
    g.globalAlpha = 0.95; g.lineWidth = 4.5;
    for (let i = 0; i < 14; i++) { g.save(); g.rotate((i / 14) * TAU); g.translate(0, -180); rune(g, i, 13); g.restore(); }
  } else {
    ring(236, 5); ring(196, 2.5, 0.7); ring(64, 4, 0.85);
    g.globalAlpha = 0.85; g.lineWidth = 4;
    for (const off of [0, Math.PI / 3]) {
      g.beginPath();
      for (let i = 0; i <= 3; i++) { const a = off + (i / 3) * TAU; g[i ? 'lineTo' : 'moveTo'](Math.sin(a) * 196, -Math.cos(a) * 196); }
      g.stroke();
    }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.beginPath(); g.arc(Math.sin(a) * 196, -Math.cos(a) * 196, 12, 0, TAU); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return (TEX[kind] = t);
}

// layers: [{ tex: 'outer' | 'inner', size, color, rage, spin, opacity, y }]；贴图共用，dispose 只释放几何体和材质
export function createAura(scene, layers) {
  const group = new THREE.Group();
  group.name = 'champion-aura';
  const parts = layers.map((l) => {
    const mat = new THREE.MeshBasicMaterial({
      map: auraTexture(l.tex), color: l.color, transparent: true, opacity: l.opacity ?? 0.8,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(l.size, l.size).rotateX(-Math.PI / 2), mat);
    mesh.position.y = l.y ?? 0;
    mesh.renderOrder = 3;
    mesh.raycast = () => {};
    group.add(mesh);
    return { mesh, mat, base: new THREE.Color(l.color), rage: new THREE.Color(l.rage ?? '#ff3b2e'), spin: l.spin ?? 0.4, op: l.opacity ?? 0.8, k: 0 };
  });
  scene.add(group);
  let t = 0;
  return {
    group,
    update(dt, x, z, ground, rage = false) {
      t += dt;
      group.position.set(x, ground + 0.05, z);
      for (const p of parts) {
        p.k = THREE.MathUtils.damp(p.k, rage ? 1 : 0, 4, dt);
        p.mesh.rotation.y += dt * p.spin * (1 + 1.8 * p.k);
        p.mat.color.copy(p.base).lerp(p.rage, p.k);
        p.mat.opacity = p.op * (0.78 + 0.22 * Math.sin(t * (2.2 + 3 * p.k)));
      }
    },
    dispose() {
      group.removeFromParent();
      for (const p of parts) { p.mesh.geometry.dispose(); p.mat.dispose(); }
    },
  };
}

// 出场：把刚体抬到 height 米高处自由落下，落点出红圈；下落期间 updateIntro 返回 true，不行动、推不动
export function dropIn(a, height = 9) {
  if (!a?.body) return a;
  const b = a.body;
  const g = a.env.physics.groundAt(b.pos.x, b.pos.z), gy = Number.isFinite(g) ? g : 0;
  b.pos.y = gy + height;
  b.prevPos.copy(b.pos);
  b.vel.set(0, -2, 0);
  b.grounded = false;
  a.renderPos?.copy(b.pos);
  const ring = warningRing(a.kind === 'boss' ? 3.2 : 2.4);
  ring.position.set(b.pos.x, gy + 0.06, b.pos.z);
  a.env.scene.add(ring);
  a.intro = { t: 0, ring, knock: b.knock };
  b.knock = 0;
  ctx.sfx('warn', V.set(b.pos.x, gy, b.pos.z));
  return a;
}

export function endIntro(a) {
  const it = a.intro;
  if (!it) return;
  a.intro = null;
  a.body.knock = it.knock;
  it.ring.removeFromParent();
  const mats = new Set();
  it.ring.traverse((o) => { o.geometry?.dispose(); if (o.material) mats.add(o.material); });
  for (const m of mats) m.dispose();
}

export function updateIntro(a, dt, heroes) {
  const it = a.intro;
  if (!it) return false;
  const b = a.body;
  it.t += dt;
  b.drive.set(0, 0, 0);
  const g = a.env.physics.groundAt(b.pos.x, b.pos.z), gy = Number.isFinite(g) ? g : 0;
  it.ring.userData.mat.opacity = 0.5 + 0.4 * Math.sin(it.t * 22);
  it.ring.userData.fill.opacity = Math.min(0.4, 0.1 + it.t * 0.3);
  it.ring.userData.cross.rotation.y += dt * 4;
  if (b.pos.y > gy + 0.03 && it.t < 2.5) return true;
  endIntro(a);
  // 落地：震开身边的英雄（只推不扣血）
  const boss = a.kind === 'boss', R = boss ? 3.2 : 2.4;
  for (const h of heroes ?? []) {
    if (h?.state !== 'alive' || h.body.fallen) continue;
    const dx = h.body.pos.x - b.pos.x, dz = h.body.pos.z - b.pos.z, d = Math.hypot(dx, dz) || 1;
    if (d > R + h.body.radius || Math.abs(h.body.pos.y - b.pos.y) > 1.5) continue;
    hit(h.body, { by: b, dmg: 0, heavy: true, impulse: V.set((dx / d) * 7, 4.5, (dz / d) * 7), stun: 0.4, spell: 'champion-land' });
  }
  a.env.particles.emit('land', V.set(b.pos.x, gy, b.pos.z), { radius: boss ? 2 : 1.5, strength: boss ? 18 : 13 });
  a.env.particles.emit('ring', V.set(b.pos.x, gy + 0.05, b.pos.z), { color: boss ? '#d9a8ff' : '#ffc94a' });
  a.env.particles.emit('burst', V.set(b.pos.x, gy + 0.3, b.pos.z), { color: '#c9a36a', count: 28, size: 0.15 });
  ctx.shake(boss ? 0.8 : 0.5);
  ctx.sfx(boss ? 'bossLand' : 'eliteFall', b.pos);
  ctx.say(b, `${a.name}${boss ? '驾到' : '登场'}！`, boss ? '#e8d4ff' : '#ffb347');
  return false;
}

// 被推出岛外（脚下没有地面）：升到护栏以上，再朝岛中心飘回来；回到岛内足够深处就松手落地。
// 飘回期间返回 true（不行动）。8 秒还没回来就直接放回岛上兜底。
export function hover(a, dt) {
  const b = a.body, ph = a.env.physics;
  const out = ph.groundAt(b.pos.x, b.pos.z) === -Infinity;
  if (!a.hovering) {
    if (!out || b.fallen) return false;
    a.hovering = { t: 0, goal: ph.landing?.(b.pos, 2) };
    ctx.say(b, '浮空术！', '#e8d4ff');
    ctx.sfx('whoosh', b.pos);
  }
  const s = a.hovering;
  s.t += dt;
  const ext = octagonExtent(b.pos.x, b.pos.z);
  const dx=(s.goal?.x ?? 0)-b.pos.x, dz=(s.goal?.z ?? 0)-b.pos.z;
  if (!out && (s.goal ? Math.hypot(dx,dz)<.8 : ext < APOTHEM - 2.5)) { a.hovering = null; return false; }
  if (s.t > 8) {
    const k = (APOTHEM - 4) / Math.max(ext, 1e-3);
    b.pos.set(s.goal?.x ?? b.pos.x * k, 1, s.goal?.z ?? b.pos.z * k);
    b.prevPos.copy(b.pos);
    b.vel.set(0, 0, 0);
    a.hovering = null;
    return false;
  }
  const TOP = 2.4; // 比护栏高，飘回来时不会被护栏挡住
  b.drive.set(0, 0, 0);
  b.stun = 0;
  b.vel.y = THREE.MathUtils.clamp((TOP - b.pos.y) * 3.5, -3, 9) - PHYSICS.gravity * dt; // 抵消这一帧的重力
  const d = Math.hypot(dx, dz) || 1, go = b.pos.y > 1.4 ? 5.5 : 0, f = 1 - Math.exp(-5 * dt);
  b.vel.x += ((dx / d) * go - b.vel.x) * f;
  b.vel.z += ((dz / d) * go - b.vel.z) * f;
  if (Math.floor(s.t * 12) !== Math.floor((s.t - dt) * 12)) {
    a.env.particles.emit('burst', V.set(b.pos.x, b.pos.y + 0.1, b.pos.z), { color: '#c99bff', count: 4, size: 0.1 });
  }
  return true;
}
