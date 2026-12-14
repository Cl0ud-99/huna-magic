// 一圈石护栏：八边形 8 条边都围上，按柱距切成一段一段，每段有自己的碰撞。
// 挨一下就碎：爆炸、铁砧、法术弹、雷电打中，或被击飞的人 / 物高速撞上（走路撞不碎）。碎了就能从缺口掉下去；开新一局全部复原。
// 柱子 / 柱帽 / 横梁各用一个 InstancedMesh，碎掉的那段把实例缩成 0，绘制开销和原来合并后的静态护栏差不多。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PALETTE, ISLAND } from '../config.js';
import { octagonEdge } from '../physics.js';
import { mulberry32, range, clay, bakeAO } from '../util.js';
import { surface, jitterInstanceUV } from './textures.js';
import { ctx } from '../spells/core.js';

const SLAM = 8; // 撞上护栏的速度达到多少才撞碎（正常走路 5.6 撞不碎，被炸飞 / 冲撞能撞碎）
const BLAST_K = 0.6; // 爆炸半径打几折算作震碎护栏的范围，免得一炸碎半条边
const STONE = ['#e6dcc6', '#d3c6ae', '#b8ab92', '#9a8e78'];
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const tmp = new THREE.Vector3();
const tmp2 = new THREE.Vector3();
const rnd = (a, b) => a + (b - a) * Math.random();
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function distToSeg(s, x, z) {
  const ex = s.bx - s.ax, ez = s.bz - s.az;
  const t = Math.min(1, Math.max(0, ((x - s.ax) * ex + (z - s.az) * ez) / (ex * ex + ez * ez || 1)));
  return Math.hypot(x - (s.ax + ex * t), z - (s.az + ez * t));
}

export function createRailings(scene, physics, particles) {
  const r = mulberry32(555);
  const posts = Math.round(7 * ISLAND.scale); // 每条边的柱子数，间距和原来一样
  const edges = ISLAND.railEdges;
  const stoneB = jitterInstanceUV(clay(PALETTE.stoneB, { roughness: 0.85, vertexColors: true, ...surface('stone', 0.7) }));
  const stoneA = jitterInstanceUV(clay(PALETTE.stoneA, { roughness: 0.85, vertexColors: true, ...surface('stone', 0.7) }));
  const inst = (geo, mat, n) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0;
    scene.add(m);
    return m;
  };
  const postM = inst(bakeAO(new RoundedBoxGeometry(0.38, 0.95, 0.38, 2, 0.07), (x, y) => 0.62 + 0.38 * THREE.MathUtils.smoothstep(y, -0.475, 0.1)), stoneB, edges.length * posts);
  const capM = inst(bakeAO(new RoundedBoxGeometry(0.5, 0.14, 0.5, 2, 0.05), (x, y) => 0.8 + 0.2 * THREE.MathUtils.smoothstep(y, -0.07, 0.05)), stoneA, edges.length * posts);
  const beamM = inst(bakeAO(new RoundedBoxGeometry(1, 0.2, 0.26, 2, 0.06), (x, y) => 0.8 + 0.2 * THREE.MathUtils.smoothstep(y, -0.1, 0.08)), stoneA, edges.length * (posts - 1) * 2);
  const meshes = [postM, capM, beamM];
  const o = new THREE.Object3D();
  const put = (mesh, x, y, z, rx, ry, rz, sx = 1, sy = 1, sz = 1) => {
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix();
    const i = mesh.count++;
    mesh.setMatrixAt(i, o.matrix);
    return { mesh, i, m: o.matrix.clone() };
  };

  const rails = [];
  for (const k of edges) {
    const e = octagonEdge(k, 0.42);
    const ex = e.bx - e.ax, ez = e.bz - e.az;
    const L = Math.hypot(ex, ez);
    const yaw = Math.atan2(-ez, ex);
    const span = (L * 0.92) / (posts - 1);
    const at = (t) => [e.ax + ex * t, e.az + ez * t];
    const postAt = (t) => {
      const [x, z] = at(t);
      return [put(postM, x, 0.475, z, 0, yaw + range(-0.05, 0.05, r), range(-0.03, 0.03, r)), put(capM, x, 0.99, z, 0, yaw + range(-0.15, 0.15, r), 0)];
    };
    for (let i = 0; i < posts - 1; i++) {
      const t0 = 0.04 + (i / (posts - 1)) * 0.92, t1 = 0.04 + ((i + 1) / (posts - 1)) * 0.92;
      const parts = postAt(t0); // 每段带走自己起点的柱子；最后一段把终点柱也带上
      if (i === posts - 2) parts.push(...postAt(t1));
      const [mx, mz] = at((t0 + t1) / 2);
      parts.push(put(beamM, mx, 0.72, mz, range(-0.02, 0.02, r), yaw, range(-0.025, 0.025, r), span - 0.3, 1, 1));
      parts.push(put(beamM, mx, 0.32, mz, 0, yaw, range(-0.03, 0.03, r), span - 0.34, 0.8, 0.85));
      // 碰撞：首尾两段一直延伸到边的端点，拐角不留缝
      const [ax, az] = at(i === 0 ? 0 : t0), [bx, bz] = at(i === posts - 2 ? 1 : t1);
      const rail = { parts, mx, mz, nx: e.nx, nz: e.nz, broken: false };
      rail.seg = physics.addSegment({ ax, az, bx, bz, thickness: 0.22, height: ISLAND.railHeight, restitution: 0.5, nx: e.nx, nz: e.nz, rail });
      rails.push(rail);
    }
  }
  const dirty = () => { for (const m of meshes) m.instanceMatrix.needsUpdate = true; };
  dirty();

  let enabled = true;
  function setEnabled(value) {
    if (enabled === value) return;
    enabled = value;
    for (const rail of rails) {
      if (!enabled) physics.removeSegment(rail.seg);
      else if (!rail.broken) physics.restoreSegment(rail.seg);
    }
  }
  function smash(rail, by = null) {
    if (!enabled || !rail || rail.broken) return false;
    rail.broken = true;
    physics.removeSegment(rail.seg);
    for (const p of rail.parts) p.mesh.setMatrixAt(p.i, ZERO);
    dirty();
    // 碎石往岛外崩（n 指向岛内，所以取反）
    for (let i = 0; i < 16; i++) {
      particles.spawn({ pos: tmp.set(rail.mx + rnd(-0.6, 0.6), rnd(0.2, 0.95), rail.mz + rnd(-0.6, 0.6)),
        vel: tmp2.set(-rail.nx * rnd(1, 4) + rnd(-1.5, 1.5), rnd(2, 5), -rail.nz * rnd(1, 4) + rnd(-1.5, 1.5)),
        life: rnd(0.6, 1), size: rnd(0.1, 0.18), sizeEnd: 0.05, color: pick(STONE), gravity: -14, drag: 0.6 });
    }
    particles.emit('smoke', tmp.set(rail.mx, 0.5, rail.mz), { count: 6, size: 0.3, colors: ['#cfc6b8', '#b3a998', '#e2dacb'] });
    ctx.sfx?.('thud', tmp.set(rail.mx, 0.5, rail.mz));
    ctx.events?.emit('railBroken', { rail, by });
    return true;
  }

  function smashNear(x, z, radius, by) {
    let n = 0;
    for (const rail of rails) if (!rail.broken && distToSeg(rail.seg, x, z) <= radius && smash(rail, by)) n++;
    return n;
  }

  ctx.events.on('explode', (e) => {
    if (e.pos.y > ISLAND.railHeight + 2 || e.pos.y < -2) return;
    smashNear(e.pos.x, e.pos.z, (e.radius ?? 4.4) * BLAST_K, e.by);
  });
  ctx.events.on('anvilImpact', (e) => smashNear(e.pos.x, e.pos.z, e.radius ?? 1.3, e.by));
  ctx.events.on('projectileWall', ({ wall, by }) => { if (wall?.rail) smash(wall.rail, by); });
  ctx.events.on('boltWall', ({ pos, by }) => smashNear(pos.x, pos.z, 0.7, by));
  physics.on('wallHit', ({ body, impact, src }) => {
    if (src?.rail && impact >= SLAM) smash(src.rail, body.userData?.lastBy?.body ?? null);
  });

  function reset() {
    let changed = false;
    for (const rail of rails) {
      if (!rail.broken) continue;
      rail.broken = false;
      physics.restoreSegment(rail.seg);
      for (const p of rail.parts) p.mesh.setMatrixAt(p.i, p.m);
      changed = true;
    }
    if (changed) dirty();
  }

  return { setEnabled, rails, smash, smashNear, reset, get intact() { return enabled ? rails.filter((x) => !x.broken).length : 0; } };
}
