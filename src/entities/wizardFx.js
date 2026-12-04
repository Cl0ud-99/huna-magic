// 法师的元素球环绕 / 过载抖动，以及状态形变视觉：shock 抽搐、burn 焦黑冒烟、wet 滴水
import * as THREE from 'three';
import { damp } from '../util.js';

const RED = new THREE.Color('#ff2a1a');
const WHITE = new THREE.Color('#ffffff');
const CHAR = new THREE.Color('#1c1515');
const SHOCK = new THREE.Color('#ffe135');
const tmpV = new THREE.Vector3();
const jit = (a) => (Math.random() - 0.5) * a;

export function updateOrbs(v, dt, t, s) {
  const { orbs } = v.m;
  const over = v.overload > 0;
  if (over) v.overload = Math.max(0, v.overload - dt);
  const n = v.slots.length;
  const baseY = 0.78 * (1 - v.pancake * 0.75);
  orbs.forEach((o, i) => {
    const el = v.slots[i];
    o.group.visible = !!el && !s.falling;
    if (!el) return;
    const a = t * 3.2 + (i * Math.PI * 2) / Math.max(1, n);
    o.group.position.set(Math.cos(a) * 0.86, baseY + Math.sin(t * 4 + i * 2) * 0.07, Math.sin(a) * 0.86);
    if (over) {
      // 过载：剧烈红闪抖动 + 炸膛预警火花
      o.group.position.x += jit(0.24);
      o.group.position.y += jit(0.2);
      o.group.position.z += jit(0.24);
      const flash = Math.sin(t * 60) > 0;
      o.mat.color.copy(flash ? RED : WHITE);
      o.halo.material.color.copy(RED);
      o.group.scale.setScalar(1 + Math.random() * 0.5);
      if (Math.random() < 0.5) v.particles.emit('spark', tmpV.copy(o.group.position).add(s.pos), { count: 2 });
    } else {
      o.mat.color.set(el.color);
      o.halo.material.color.set(el.color);
      o.group.scale.setScalar(1 + Math.sin(t * 6 + i) * 0.08);
    }
  });
}

export function updateStatusFx(v, dt, t, s) {
  const st = s.statuses;
  const { mats } = v.m;

  // burn：全身焦黑，熄灭后慢慢恢复
  v.char = st.burn > 0 ? damp(v.char, 1, 6, dt) : Math.max(0, v.char - dt * 0.6);
  const wet = Math.min(1, st.wet / 0.6);
  mats.robe.color.copy(v.base.robe).lerp(CHAR, v.char * 0.85).multiplyScalar(1 - wet * 0.2);
  mats.hat.color.copy(v.base.hat).lerp(CHAR, v.char * 0.85).multiplyScalar(1 - wet * 0.2);
  mats.glove.color.copy(v.base.glove).lerp(CHAR, v.char * 0.7);
  mats.robe.roughness = 0.72 - wet * 0.42;
  mats.hat.roughness = 0.75 - wet * 0.4;

  // shock：高频抽搐 + 黄色闪烁
  const shock = st.shock > 0;
  const flick = shock ? (Math.sin(t * 90) > 0 ? 0.9 : 0.12) : 0;
  mats.robe.emissive.copy(SHOCK);
  mats.robe.emissiveIntensity = flick;
  mats.hat.emissive.copy(SHOCK);
  mats.hat.emissiveIntensity = flick * 0.6;
  if (shock) {
    v.m.root.position.x += jit(0.08);
    v.m.root.position.z += jit(0.08);
    v.m.tilt.rotation.x += jit(0.3);
    v.m.tilt.rotation.z += jit(0.3);
  }

  v.fxT -= dt;
  if (v.fxT > 0) return;
  v.fxT = 0.06;
  const p = s.pos;
  if (st.burn > 0) {
    v.particles.emit('smoke', tmpV.set(p.x + jit(0.4), p.y + 1.0 + Math.random() * 0.5, p.z + jit(0.4)), { count: 1, size: 0.14, speed: 0.4, colors: ['#3a3236', '#4a4046', '#2a2428'] });
    if (Math.random() < 0.6) v.particles.emit('ember', tmpV.set(p.x + jit(0.6), p.y + 0.6, p.z + jit(0.6)));
  } else if (v.char > 0.2 && Math.random() < 0.35) {
    v.particles.emit('smoke', tmpV.set(p.x + jit(0.3), p.y + 1.2, p.z + jit(0.3)), { count: 1, size: 0.1, speed: 0.3, colors: ['#6a6266', '#57505a'] });
  }
  if (st.wet > 0 && Math.random() < 0.7) {
    v.particles.emit('drip', tmpV.set(p.x + jit(0.7), p.y + 0.3 + Math.random() * 0.6, p.z + jit(0.7)));
  }
  if (shock) v.particles.emit('shock', p);
}
