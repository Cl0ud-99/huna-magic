// 场景道具接入统一物理：10 颗爆炸水晶（引信连环爆，玩法和原来的油桶一样，内部 kind 仍叫 barrel）、10 个木箱（重击碎裂）、3 朵弹跳蘑菇
import * as THREE from 'three';
import { createBody } from '../physics.js';
import { buildCrystal, buildCrate, buildMushroom } from './propModels.js';
import { createPropFx } from './propFx.js';

// 岛放大到 1.95 倍：每堆道具的中心按比例外移，堆内相对位置不变（木箱叠放才不会散）；另在内圈补了几堆
export const BARRELS = [[16.75, 2.1], [17.65, 3.0], [16.95, 4.0], [-9.45, 12.85], [-10.35, 13.65], [7.0, -14.8],
  [9.5, -0.5], [10.2, 0.4], [-1.2, -9.5], [-0.3, -10.2]];
export const CRATES = [[10.2, 14.2, 0], [11.15, 14.6, 0], [10.6, 14.35, 0.8], [-3.6, -12.2, 0], [-4.5, -11.5, 0], [-14.4, -9.0, 0],
  [-9.6, 4.6, 0], [-8.65, 5.0, 0], [-9.2, 4.75, 0.8], [4.5, -9.8, 0]];
export const MUSHROOMS = [[-14.05, 3.9], [14.45, -8.2], [2.75, 16.75]];
const CRATE_HOME = 20; // 木箱的 home 编号从 20 起，和油桶不重叠

const UP = new THREE.Vector3(0, 1, 0);
const tmpV = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const axis = new THREE.Vector3();

export function createProps(scene, physics, particles) {
  const props = [];

  const mushrooms = MUSHROOMS.map(([x, z], i) => {
    const m = buildMushroom(31 + i);
    m.root.position.set(x, 0, z);
    m.root.rotation.y = i * 2.1;
    scene.add(m.root);
    const pad = physics.addPad({ x, z, radius: 0.8, top: 0.62, power: 15, push: 2.2, id: i });
    return { ...m, pad, s: 1, sv: 0 };
  });

  function spawn(kind, x, z, y, i, home = i) {
    const barrel = kind === 'barrel';
    const body = createBody({
      type: kind, x, y, z,
      radius: barrel ? 0.44 : 0.45,
      height: barrel ? 1.0 : 0.8,
      mass: barrel ? 1.6 : 0.7,
      friction: barrel ? 7 : 9,
      restitution: barrel ? 0.3 : 0.45,
    });
    const model = barrel ? buildCrystal() : buildCrate();
    const upright = new THREE.Quaternion().setFromAxisAngle(UP, (i * 1.7) % (Math.PI * 2));
    scene.add(model.pivot);
    physics.add(body);
    const prop = {
      kind, body, pivot: model.pivot, half: model.halfHeight,
      q: upright.clone(), upright, wob: 0, wobV: 0, wobAxis: new THREE.Vector3(1, 0, 0), dead: false,
      home, fuse: 0, swell: 1, by: null, bodyMat: model.bodyMat ?? null, baseColor: model.bodyMat?.color.clone() ?? null,
    };
    body.userData.prop = prop;
    props.push(prop);
    sync(prop, 0);
  }

  function spawnAll() {
    BARRELS.forEach(([x, z], i) => spawn('barrel', x, z, 0, i));
    CRATES.forEach(([x, z, y], i) => spawn('crate', x, z, y, i + CRATE_HOME));
  }

  function removeProp(p) {
    p.dead = true;
    scene.remove(p.pivot);
    physics.remove(p.body);
  }

  const fx = createPropFx(scene, physics, particles, { props, removeProp: (p) => removeProp(p) });

  let enabled = true;
  function setEnabled(value) {
    if (value === enabled) return;
    enabled = value;
    for (const {pad} of mushrooms) {
      if (enabled) physics.pads.push(pad);
      else physics.pads = physics.pads.filter(p => p !== pad);
    }
    reset();
  }
  function reset() {
    fx.clear();
    for (const p of props) if (!p.dead) removeProp(p);
    props.length = 0;
    for (const m of mushrooms) { m.s = 1; m.sv = 0; }
    if (enabled) spawnAll();
  }

  // 波次间补货：在空出来的原始摆放点从天上掉下新的油桶 / 木箱
  function refill(kind, count) {
    if (!enabled) return 0;
    const homes = kind === 'barrel' ? BARRELS : CRATES;
    for (let i = props.length - 1; i >= 0; i--) if (props[i].dead) props.splice(i, 1);
    let added = 0;
    homes.forEach(([x, z], i) => {
      const home = kind === 'barrel' ? i : i + CRATE_HOME;
      if (added >= count || props.some((p) => p.home === home)) return;
      if (physics.bodies.some((b) => Math.hypot(b.pos.x - x, b.pos.z - z) < 1.1)) return;
      spawn(kind, x, z, 7 + added * 1.5, home + added, home);
      added++;
    });
    return added;
  }

  physics.on('collide', ({ a, b, impulse, nx, nz }) => {
    for (const [body, s] of [[a, -1], [b, 1]]) {
      const p = body.userData.prop;
      if (!p) continue;
      p.wobAxis.set(nz * s, 0, -nx * s);
      p.wobV += Math.min(4, impulse * 0.9);
      // 木箱轻质：被撞时会轻轻弹跳
      if (p.kind === 'crate' && body.grounded && impulse > 1.5) body.vel.y += Math.min(3.2, impulse * 0.7);
    }
  });
  physics.on('wallHit', ({ body, impact }) => {
    const p = body.userData.prop;
    if (p) p.wobV += Math.min(4, impact * 0.6);
  });
  physics.on('land', ({ body, impact }) => {
    const p = body.userData.prop;
    if (p && impact > 4) p.wobV += Math.min(3, impact * 0.25);
  });
  physics.on('bounce', ({ pad }) => {
    const m = mushrooms[pad.id];
    if (!m) return;
    m.sv -= 9;
    particles.emit('spores', tmpV.set(pad.x, pad.top, pad.z));
  });
  physics.on('fell', ({ body }) => {
    const p = body.userData.prop;
    if (p && !p.dead) removeProp(p);
  });

  function sync(p, dt) {
    const b = p.body;
    physics.interpolate(b, tmpV);
    p.pivot.position.set(tmpV.x, tmpV.y + p.half, tmpV.z);
    const hs = Math.hypot(b.vel.x, b.vel.z);
    if (!b.grounded && hs > 0.8) {
      // 空中翻滚：绕垂直于速度的水平轴旋转
      axis.set(b.vel.z, 0, -b.vel.x).divideScalar(hs);
      tmpQ.setFromAxisAngle(axis, (hs / (p.half + 0.2)) * 0.55 * dt);
      p.q.premultiply(tmpQ);
    } else if (b.grounded) {
      p.q.slerp(p.upright, 1 - Math.exp(-9 * dt));
    }
    p.wobV += (-140 * p.wob - 9 * p.wobV) * dt;
    p.wob = Math.max(-0.5, Math.min(0.5, p.wob + p.wobV * dt));
    tmpQ.setFromAxisAngle(p.wobAxis, p.wob);
    p.pivot.quaternion.copy(tmpQ).multiply(p.q);
    p.pivot.scale.setScalar(p.swell);
  }

  function update(dt) {
    for (const p of props) {
      if (p.dead) continue;
      // 着火（火径、喷火）或触电的油桶自动进入引信
      if (p.kind === 'barrel' && !p.fuse && (p.body.statuses.burn > 0 || p.body.statuses.shock > 0)) fx.ignite(p);
      sync(p, dt);
    }
    fx.update(dt);
    for (const m of mushrooms) {
      m.sv += (-220 * (m.s - 1) - 10 * m.sv) * dt;
      m.s = Math.max(0.45, Math.min(1.6, m.s + m.sv * dt));
      const w = 1 / Math.sqrt(m.s);
      m.cap.scale.set(w, m.s, w);
    }
  }

  spawnAll();
  return { setEnabled, props, mushrooms, reset, update, refill, ignite: fx.ignite, shatter: fx.shatter, fx };
}
