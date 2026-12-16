// 粒子系统：两层 InstancedMesh（哑光黏土粒子 + 加色发光粒子），预设覆盖水花/灰尘/云雾/泡泡/火花/黑烟等
import * as THREE from 'three';

const MAX = 1400;
const dummy = new THREE.Object3D();
const tmpC = new THREE.Color();
const ZERO = new THREE.Vector3();
const P = new THREE.Vector3();
const V = new THREE.Vector3();
const U = new THREE.Vector3(); // 速度里的附加偏移专用：不能复用 P，否则会覆盖已经算好的生成位置
const rnd = (a, b) => a + (b - a) * Math.random();
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const DUST = ['#e9dfc8', '#dccfb4', '#f2eadb'];

function makeLayer(glow) {
  const geo = new THREE.IcosahedronGeometry(1, glow ? 1 : 0);
  const mat = glow
    ? new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    : new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true });
  const mesh = new THREE.InstancedMesh(geo, mat, MAX);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.setColorAt(0, tmpC.set('#ffffff'));
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.renderOrder = glow ? 5 : 0;
  return { mesh, list: [], pool: [], glow };
}

export class ParticleSystem {
  constructor(scene) {
    this.layers = [makeLayer(false), makeLayer(true)];
    for (const l of this.layers) scene.add(l.mesh);
  }

  spawn(o) {
    const L = this.layers[o.glow ? 1 : 0];
    if (L.list.length >= MAX) return;
    const p = L.pool.pop() || { pos: new THREE.Vector3(), vel: new THREE.Vector3(), color: new THREE.Color() };
    p.pos.copy(o.pos);
    p.vel.copy(o.vel ?? ZERO);
    p.life = p.max = o.life ?? 1;
    p.size = o.size ?? 0.1;
    p.sizeEnd = o.sizeEnd ?? 0;
    p.gravity = o.gravity ?? 0;
    p.drag = o.drag ?? 0;
    p.flat = o.flat ?? 1;
    p.rot = Math.random() * 6.28;
    p.color.set(o.color ?? '#ffffff');
    L.list.push(p);
  }

  emit(name, pos, o = {}) {
    const fn = PRESETS[name];
    if (fn) fn(this, pos, o);
  }

  clear() {
    for (const L of this.layers) { L.pool.push(...L.list); L.list.length = 0; L.mesh.count = 0; }
  }

  update(dt) {
    for (const L of this.layers) {
      const { list, mesh } = L;
      let n = 0;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.life -= dt;
        if (p.life <= 0) { L.pool.push(p); continue; }
        p.vel.y += p.gravity * dt;
        if (p.drag) p.vel.multiplyScalar(Math.exp(-p.drag * dt));
        p.pos.addScaledVector(p.vel, dt);
        const t = 1 - p.life / p.max;
        let s = (p.size + (p.sizeEnd - p.size) * t) * Math.min(1, 0.3 + t * 7);
        if (t > 0.75) s *= (1 - t) / 0.25;
        dummy.position.copy(p.pos);
        dummy.rotation.set(p.rot, p.rot * 1.3, 0);
        dummy.scale.set(s, s * p.flat, s);
        dummy.updateMatrix();
        mesh.setMatrixAt(n, dummy.matrix);
        mesh.setColorAt(n, L.glow ? tmpC.copy(p.color).multiplyScalar(1 - t * t * 0.8) : p.color);
        list[n++] = p;
      }
      list.length = n;
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    }
  }
}

function sphereDir(v, s) {
  const u = Math.random() * 2 - 1;
  const a = Math.random() * Math.PI * 2;
  const k = Math.sqrt(1 - u * u);
  return v.set(Math.cos(a) * k * s, u * s, Math.sin(a) * k * s);
}

const PRESETS = {
  splash(ps, pos, o) {
    const s = Math.min(1.6, Math.max(0.5, (o.strength ?? 4) / 6));
    for (let i = 0; i < 12 * s + 4; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rnd(1, 3) * s;
      ps.spawn({ pos: P.copy(pos).setY(pos.y + 0.05), vel: V.set(Math.cos(a) * sp, rnd(2.5, 5.5) * s, Math.sin(a) * sp), life: rnd(0.55, 0.85), size: rnd(0.08, 0.13), sizeEnd: 0.03, color: pick(['#c4f5ff', '#7fe3ff', '#ffffff']), gravity: -16, glow: Math.random() < 0.3 });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ps.spawn({ pos: P.copy(pos).setY(pos.y + 0.03), vel: V.set(Math.cos(a) * 1.6, 0.1, Math.sin(a) * 1.6), life: 0.45, size: 0.15, sizeEnd: 0.32, color: '#f4ffff', drag: 4, flat: 0.4 });
    }
  },
  wade(ps, pos) {
    for (let i = 0; i < 4; i++) ps.spawn({ pos, vel: V.set(rnd(-1, 1), rnd(1.2, 2.2), rnd(-1, 1)), life: 0.4, size: 0.07, sizeEnd: 0.03, color: '#c4f5ff', gravity: -14 });
  },
  dust(ps, pos) {
    for (let i = 0; i < 2; i++) ps.spawn({ pos: P.copy(pos).add(V.set(rnd(-0.15, 0.15), 0.05, rnd(-0.15, 0.15))), vel: V.set(rnd(-0.4, 0.4), rnd(0.4, 0.8), rnd(-0.4, 0.4)), life: rnd(0.45, 0.6), size: 0.07, sizeEnd: 0.2, color: pick(DUST), drag: 2 });
  },
  land(ps, pos, o) {
    const n = 8 + Math.min(10, o.strength ?? 4);
    const r = o.radius ?? 0.4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      ps.spawn({ pos: P.set(pos.x + Math.cos(a) * r, pos.y + 0.06, pos.z + Math.sin(a) * r), vel: V.set(Math.cos(a) * rnd(1.5, 3), rnd(0.3, 0.8), Math.sin(a) * rnd(1.5, 3)), life: rnd(0.5, 0.7), size: 0.12, sizeEnd: 0.3, color: pick(DUST), drag: 3 });
    }
  },
  ring(ps, pos, o) {
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      ps.spawn({ pos: P.set(pos.x + Math.cos(a) * 0.6, pos.y + 0.08, pos.z + Math.sin(a) * 0.6), vel: V.set(Math.cos(a) * rnd(5, 8), 0.6, Math.sin(a) * rnd(5, 8)), life: rnd(0.5, 0.7), size: 0.16, sizeEnd: 0.42, color: pick(DUST), drag: 3.5 });
      if (i % 2) ps.spawn({ pos: P, vel: V.set(Math.cos(a) * 7, rnd(1, 3), Math.sin(a) * 7), life: 0.35, size: 0.09, sizeEnd: 0.02, color: o.color ?? '#ffffff', drag: 3, glow: true });
    }
  },
  // 开局魔法阵：内外两圈金紫光点反向旋出 + 六个顶点升起光柱。
  // 圈上的光点走不透明层：加色发光叠在浅色石板上会过曝成白色，看不出金紫。
  magicCircle(ps, pos, o) {
    const cols = o.colors ?? ['#ffc12e', '#9b5cff', '#ffa514', '#7a3cff'];
    for (const [r, n, spin] of [[1.1, 36, 1], [1.9, 48, -1]]) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        ps.spawn({ pos: P.set(pos.x + c * r, pos.y + 0.06, pos.z + s * r), vel: V.set(c * 0.9 - s * spin * 1.6, 0.05, s * 0.9 + c * spin * 1.6),
          life: rnd(0.8, 1.1), size: 0.11, sizeEnd: 0.03, color: cols[i % cols.length], drag: 1.2 });
      }
    }
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      for (let j = 0; j < 4; j++) ps.spawn({ pos: P.set(pos.x + Math.cos(a) * 1.5, pos.y + 0.1, pos.z + Math.sin(a) * 1.5), vel: V.set(0, rnd(2, 4.5), 0),
        life: rnd(0.6, 0.9), size: 0.09, sizeEnd: 0.02, color: j % 2 ? '#d98a00' : '#7a3cff', drag: 1, glow: true });
    }
  },
  cloud(ps, pos) {
    for (let i = 0; i < 14; i++) ps.spawn({ pos: P.copy(pos).add(sphereDir(V, 0.6)), vel: sphereDir(V, 1.4).add(U.set(0, 0.8, 0)), life: rnd(1, 1.5), size: 0.4, sizeEnd: 1.1, color: pick(['#ffffff', '#ece6ff']), drag: 1.5 });
  },
  bubble(ps, pos, o) {
    ps.spawn({ pos, vel: V.set(rnd(-0.15, 0.15), rnd(0.5, 1.1), rnd(-0.15, 0.15)), life: rnd(0.9, 1.5), size: 0.05, sizeEnd: 0.12, color: o.color, gravity: 0.3, drag: 0.5, glow: true });
  },
  pop(ps, pos, o) {
    for (let i = 0; i < 5; i++) ps.spawn({ pos, vel: sphereDir(V, 0.9).add(P.set(0, 0.8, 0)), life: 0.3, size: 0.05, color: o.color, glow: true });
  },
  spores(ps, pos) {
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      ps.spawn({ pos, vel: V.set(Math.cos(a) * 2, rnd(2.5, 4), Math.sin(a) * 2), life: rnd(0.7, 1), size: 0.06, sizeEnd: 0.02, color: pick(['#fff3c4', '#ffb3c8', '#ffffff']), gravity: -4, drag: 1.5, glow: true });
    }
  },
  spark(ps, pos, o) {
    for (let i = 0; i < (o.count ?? 14); i++) ps.spawn({ pos, vel: sphereDir(V, rnd(2, 6)).add(P.set(0, 2, 0)), life: rnd(0.25, 0.5), size: 0.06, sizeEnd: 0.01, color: o.color ?? pick(['#ffcf4a', '#ff7a2a', '#ff3b2a']), gravity: -12, glow: true });
  },
  smoke(ps, pos, o) {
    for (let i = 0; i < (o.count ?? 10); i++) ps.spawn({ pos: P.copy(pos).add(sphereDir(V, 0.25)), vel: sphereDir(V, o.speed ?? 1.2).add(U.set(0, rnd(0.8, 1.6), 0)), life: rnd(0.8, 1.3), size: o.size ?? 0.18, sizeEnd: (o.size ?? 0.18) * 3, color: pick(o.colors ?? ['#2b2530', '#3c3540', '#1d1a22']), drag: 1.6 });
  },
  drip(ps, pos) {
    ps.spawn({ pos, vel: V.set(rnd(-0.3, 0.3), -0.5, rnd(-0.3, 0.3)), life: 0.45, size: 0.05, sizeEnd: 0.03, color: '#8fe6ff', gravity: -12 });
  },
  burst(ps, pos, o) {
    for (let i = 0; i < (o.count ?? 22); i++) ps.spawn({ pos, vel: sphereDir(V, rnd(2, 7)), life: rnd(0.3, 0.55), size: o.size ?? 0.1, sizeEnd: 0.02, color: o.color ?? '#ffffff', drag: 3, glow: true });
  },
  clear(ps, pos) {
    const confetti = ['#ffd93d', '#ff7096', '#4be3b5', '#9d7bff', '#ff9b42'];
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rnd(2.0, 5.0);
      ps.spawn({ pos: P.set(pos.x, pos.y + 0.9, pos.z), vel: V.set(Math.cos(a) * sp, rnd(4.6, 8.2), Math.sin(a) * sp), life: rnd(0.95, 1.45), size: rnd(0.11, 0.17), sizeEnd: 0.03, color: confetti[i % confetti.length], gravity: -9, drag: 1.3 });
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ps.spawn({ pos: P.set(pos.x + Math.cos(a) * 0.5, pos.y + 0.08, pos.z + Math.sin(a) * 0.5), vel: V.set(Math.cos(a) * 4.6, 0.55, Math.sin(a) * 4.6), life: 0.6, size: 0.12, sizeEnd: 0.03, color: i % 2 ? '#ffd93d' : '#ff9b42', drag: 3.0 });
    }
  },
  spawnPop(ps, pos) {
    const cols = ['#d49bff', '#ffe07d', '#ffffff'];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.random() * 0.3;
      const sp = rnd(1.2, 3.0);
      ps.spawn({ pos: P.set(pos.x, pos.y + 0.12, pos.z), vel: V.set(Math.cos(a) * sp, rnd(1.6, 3.6), Math.sin(a) * sp), life: rnd(0.32, 0.52), size: 0.09, sizeEnd: 0.015, color: cols[i % cols.length], drag: 2.5, glow: true });
    }
  },
  trail(ps, pos, o) {
    ps.spawn({ pos: P.copy(pos).add(sphereDir(V, 0.05)), vel: sphereDir(V, 0.4), life: 0.28, size: o.size ?? 0.14, sizeEnd: 0.02, color: o.color, glow: true });
  },
  shock(ps, pos) {
    for (let i = 0; i < 3; i++) ps.spawn({ pos: P.copy(pos).add(V.set(rnd(-0.5, 0.5), rnd(0, 1.3), rnd(-0.5, 0.5))), vel: sphereDir(V, 3), life: rnd(0.12, 0.2), size: 0.05, sizeEnd: 0.02, color: pick(['#fff6a8', '#ffe135', '#ffffff']), glow: true });
  },
  ember(ps, pos) {
    ps.spawn({ pos, vel: V.set(rnd(-0.4, 0.4), 1.2, rnd(-0.4, 0.4)), life: 0.6, size: 0.05, sizeEnd: 0.01, color: '#ff8a3a', gravity: 0.5, glow: true });
  },
  pillar(ps, pos) {
    for (let i = 0; i < 2; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 0.6;
      ps.spawn({ pos: P.set(pos.x + Math.cos(a) * r, pos.y, pos.z + Math.sin(a) * r), vel: V.set(0, rnd(3, 6), 0), life: rnd(0.6, 1), size: 0.07, sizeEnd: 0.02, color: pick(['#ffd27a', '#fff1c4', '#ffb347']), glow: true });
    }
  },
};
