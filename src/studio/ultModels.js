import * as THREE from 'three';
import { ctx } from '../spells/core.js';
import { glowMaterial } from '../util.js';
import { runEffect } from '../spells.js';
import { topper } from './entities/toppers.js';

const TAU = Math.PI * 2;
const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, ...extra });
const glow = (color, extra = {}) => glowMaterial(color, { transparent: true, depthWrite: false, ...extra });

export function spawnUltModel(object, duration, advance) {
  let elapsed = 0;
  ctx.scene.add(object);
  return runEffect({
    done: false,
    update(dt) {
      elapsed += dt;
      const p = Math.min(1, elapsed / duration);
      if (advance(p, elapsed, dt) === true || elapsed >= duration) this.dispose();
    },
    dispose() {
      if (this.done) return;
      this.done = true;
      object.removeFromParent();
      const resources = new Set();
      object.traverse((node) => {
        if (node.isMesh) {
          if (node.geometry) resources.add(node.geometry);
          if (Array.isArray(node.material)) node.material.forEach((m) => m && resources.add(m));
          else if (node.material) resources.add(node.material);
        }
      });
      for (const r of resources) r.dispose();
    },
  });
}

// 将 topper（原本嵌于法杖顶端）平移回自身中心附近再整体缩放，避免 mount 偏移在 10x 下放大数米
function wrappedTopper(key, scale = 10, stamp = false) {
  const holder = new THREE.Group();
  const model = topper(key, stamp);
  model.position.set(0, 0, 0);
  model.traverse((n) => { if (n.isMesh) n.castShadow = true; });
  holder.add(model);
  holder.scale.setScalar(scale);
  return { holder, model };
}

function torusRing(radius, tube, color, opacity = 0.85) {
  const mesh = new THREE.Mesh(
    new THREE.TorusGeometry(radius, tube, 8, 48).rotateX(Math.PI / 2),
    glow(color, { opacity })
  );
  return mesh;
}

function yawFromDir(dir) {
  return Math.atan2(dir.x, dir.z);
}

function musicNoteMesh(color) {
  const g = new THREE.Group();
  const mat = glow(color, { opacity: 0.95 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat);
  head.scale.set(1.25, 0.9, 0.9);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.08), mat);
  stem.position.set(0.12, 0.24, 0);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.08), mat);
  flag.position.set(0.22, 0.45, 0);
  flag.rotation.z = -0.35;
  g.add(head, stem, flag);
  return g;
}

function exclamationMesh(color = '#b26dff', accent = '#ffe46b') {
  const g = new THREE.Group();
  const barMat = glow(color, { opacity: 0.95 });
  const dotMat = glow(accent, { opacity: 1 });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 1.55, 12), barMat);
  bar.position.y = 1.18;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), dotMat);
  dot.position.y = 0.18;
  g.add(bar, dot);
  return g;
}

function parcelBoxMesh() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.95), std('#c98e55', { roughness: 0.72 }));
  box.castShadow = true;
  const tapeMat = std('#e53b4a', { roughness: 0.4 });
  const tapeA = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.16), tapeMat);
  tapeA.position.y = 0.38;
  const tapeB = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.88, 0.98), tapeMat);
  const stamp = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16), glow('#ff3e4f', { opacity: 0.95 }));
  stamp.position.set(0.28, 0.44, 0.22);
  g.add(box, tapeA, tapeB, stamp);
  return g;
}

function heartMesh(color = '#ff72a6') {
  const g = new THREE.Group();
  const mat = glow(color, { opacity: 0.95 });
  const l = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mat);
  l.position.set(-0.12, 0.08, 0);
  const r = l.clone();
  r.position.x = 0.12;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.38, 10), mat);
  tip.rotation.x = Math.PI;
  tip.position.y = -0.14;
  g.add(l, r, tip);
  return g;
}

function watermelonSphere(radius = 1.1) {
  const g = new THREE.Group();
  const rind = new THREE.Mesh(new THREE.SphereGeometry(radius, 22, 16), std('#58bc3c', { roughness: 0.45 }));
  rind.castShadow = true;
  g.add(rind);
  const stripeMat = std('#195d32', { roughness: 0.5 });
  for (let i = 0; i < 6; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.98, radius * 0.075, 6, 28), stripeMat);
    ring.rotation.y = (i / 6) * Math.PI;
    g.add(ring);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, radius * 0.38, 8), std('#296a38'));
  stem.position.y = radius * 1.05;
  stem.rotation.z = -0.35;
  g.add(stem);
  return g;
}

function melonWedge() {
  const g = new THREE.Group();
  const flesh = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.05, 5), std('#ff3859', { roughness: 0.38 }));
  flesh.rotation.x = Math.PI / 2;
  const rind = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.16, 8, 1, false, 0, Math.PI), std('#238544'));
  rind.rotation.z = Math.PI / 2;
  rind.position.z = -0.45;
  g.add(flesh, rind);
  return g;
}

function gachaCapsule(color) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 20, 12, 0, TAU, 0, Math.PI * 0.52),
    new THREE.MeshStandardMaterial({ color, roughness: 0.15, transparent: true, opacity: 0.88 })
  );
  const bottom = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 20, 12, 0, TAU, Math.PI * 0.48, Math.PI * 0.52),
    std('#fff9e8', { roughness: 0.35 })
  );
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.085, 8, 32).rotateX(Math.PI / 2), std('#ffc53d', { metalness: 0.35 }));
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), glow('#ffffff', { opacity: 0.95 }));
  g.add(top, bottom, belt, core);
  return g;
}

export function buildDarioDrop(key = 'dario') {
  const actual = key === 'dario_xmas' ? 'dario_xmas' : 'dario';
  const { holder, model } = wrappedTopper(actual, 1, false);
  const field = model.getObjectByName('lockField');
  if (field) field.scale.setScalar(1.35);
  holder.userData.field = field;
  holder.userData.shackle = model.getObjectByName('shackle');
  return holder;
}

export function castUltVisual(key, opts) {
  const { origin, target, direction, color, marked, radius = 3.5 } = opts;
  const dir = direction ? direction.clone().setY(0).normalize() : new THREE.Vector3(0, 0, 1);
  if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1);
  const facing = yawFromDir(dir);

  if (key === 'spring' || key === 'armor') {
    const g = new THREE.Group();
    g.name = `ult-model-${key}`;
    const { holder, model } = wrappedTopper(key, 10.5);
    holder.position.y = 0.6;
    const finger = model.getObjectByName('snapFinger');
    const thumb = model.getObjectByName('snapThumb');
    const ring = torusRing(1, 0.16, key === 'armor' ? '#ffd75a' : '#d58cff', 0.92);
    const ringOuter = torusRing(1, 0.08, '#ffffff', 0.75);
    ring.position.y = ringOuter.position.y = 0.18;
    const gemColors = ['#f33331', '#36dc83', '#1ab3ff', '#aa40ff', '#ff8128', '#fff845'];
    const gems = gemColors.map((c) => {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), glow(c, { opacity: 0.95 }));
      g.add(m);
      return m;
    });
    g.add(holder, ring, ringOuter);
    g.position.copy(origin);
    spawnUltModel(g, 1.35, (p, elapsed) => {
      const rise = Math.sin(Math.min(1, p * 2.2) * Math.PI * 0.5);
      holder.position.y = 1.6 + rise * 2.4;
      holder.rotation.y = elapsed * 1.4;
      const snap = elapsed >= 0.32 ? Math.sin(Math.min(1, (elapsed - 0.32) / 0.18) * Math.PI) : 0;
      if (finger) finger.rotation.x = snap * 0.85;
      if (thumb) thumb.rotation.x = snap * 0.7;
      for (const [i, gem] of gems.entries()) {
        const a = elapsed * 3.4 + (i / gems.length) * TAU;
        const r = elapsed < 0.32 ? 2.4 - elapsed * 2.5 : 1.6 + (elapsed - 0.32) * 8;
        gem.position.set(Math.cos(a) * r, holder.position.y + Math.sin(a * 2 + i) * 0.5, Math.sin(a) * r);
        gem.rotation.y = elapsed * 4;
        gem.material.opacity = Math.max(0, 1 - Math.max(0, p - 0.45) * 1.9);
      }
      const waveP = THREE.MathUtils.clamp((elapsed - 0.32) / 0.78, 0, 1);
      ring.visible = ringOuter.visible = waveP > 0;
      ring.scale.setScalar(1 + waveP * 17);
      ringOuter.scale.setScalar(1 + waveP * 18.5);
      ring.material.opacity = (1 - waveP) * 0.9;
      ringOuter.material.opacity = (1 - waveP) * 0.65;
      const fade = p > 0.72 ? 1 - (p - 0.72) / 0.28 : 1;
      holder.scale.setScalar(10.5 * Math.max(0.01, fade));
    });
    return;
  }

  switch (key) {
    case 'taffy': {
      const g = new THREE.Group();
      g.name = 'ult-model-taffy';
      const { holder, model } = wrappedTopper('taffy', 10.5);
      holder.rotation.x = Math.PI / 2;
      holder.position.y = 2.9;
      const cog = model.getObjectByName('cog');
      const outer = torusRing(3.9, 0.14, color, 0.9);
      const inner = torusRing(2.3, 0.1, '#ffe694', 0.85);
      outer.position.y = inner.position.y = 0.2;
      g.add(holder, outer, inner);
      g.position.copy(target);
      spawnUltModel(g, 1.15, (p, elapsed) => {
        if (cog) cog.rotation.z = elapsed * 14;
        holder.rotation.z = -elapsed * 3.5;
        holder.position.y = 2.8 + Math.sin(elapsed * 12) * 0.22;
        if (elapsed < 0.6) {
          const pull = 1 - (elapsed % 0.3) / 0.3;
          outer.scale.setScalar(0.55 + 0.45 * pull);
          inner.scale.setScalar(0.5 + 0.5 * pull);
        } else {
          const boom = (elapsed - 0.6) / 0.55;
          outer.scale.setScalar(0.9 + boom * 0.9);
          inner.scale.setScalar(1 + boom * 1.2);
          outer.material.opacity = inner.material.opacity = Math.max(0, 1 - boom);
        }
        if (p > 0.75) holder.scale.setScalar(10.5 * (1 - (p - 0.75) / 0.25));
      });
      break;
    }

    case 'taffy_cat': {
      const g = new THREE.Group();
      g.name = 'ult-model-taffy_cat';
      const mochi = new THREE.Mesh(
        new THREE.SphereGeometry(2.15, 22, 14, 0, TAU, 0, Math.PI * 0.55),
        std('#fff8e6', { roughness: 0.48 })
      );
      mochi.scale.set(1, 0.68, 1);
      mochi.castShadow = true;
      const { holder } = wrappedTopper('taffy_cat', 10);
      holder.position.set(0, 3.6, 0);
      const shock = torusRing(3.4, 0.14, color, 0.85);
      shock.position.y = 0.18;
      g.add(mochi, holder, shock);
      g.position.copy(target);
      spawnUltModel(g, 1.45, (p, elapsed) => {
        const beat = Math.min(2, Math.floor(elapsed / 0.42));
        const bt = (elapsed % 0.42) / 0.42;
        const swing = elapsed < 1.26 ? Math.sin(bt * Math.PI) : 0;
        const squash = elapsed < 1.26 ? Math.max(0, Math.sin(Math.max(0, bt - 0.45) / 0.55 * Math.PI)) : 0;
        holder.position.y = 3.2 - swing * 1.65 + (beat % 2) * 0.12;
        holder.rotation.z = -0.9 + swing * 1.45;
        holder.rotation.y = beat * 1.05;
        mochi.scale.set(1 + squash * 0.42, 0.68 * (1 - squash * 0.48), 1 + squash * 0.42);
        shock.scale.setScalar(0.35 + bt * 0.85);
        shock.material.opacity = (1 - bt) * (p > 0.8 ? 1 - (p - 0.8) / 0.2 : 0.85);
        if (p > 0.82) {
          const k = Math.max(0.01, 1 - (p - 0.82) / 0.18);
          holder.scale.setScalar(10 * k);
          mochi.scale.multiplyScalar(k);
        }
      });
      break;
    }

    case 'doubao': {
      const g = new THREE.Group();
      g.name = 'ult-model-doubao';
      const { holder, model } = wrappedTopper('doubao', 9.5);
      holder.position.y = 2.6;
      const dots = [0, 1, 2].map((i) => model.getObjectByName('dot' + i));
      const reply = model.getObjectByName('reply');
      const ring = torusRing(4.5, 0.14, color, 0.9);
      ring.position.y = 0.2;
      g.add(holder, ring);
      g.position.copy(target);
      spawnUltModel(g, 1.05, (p, elapsed) => {
        holder.rotation.y = Math.sin(elapsed * 3) * 0.35;
        for (const [i, d] of dots.entries()) if (d) d.position.y = 0.02 + Math.sin(elapsed * 16 - i * 1.1) * 0.025;
        if (elapsed < 0.46) {
          const k = elapsed / 0.46;
          ring.scale.setScalar(1 - k * 0.62);
          holder.position.y = 2.6 - k * 0.4;
        } else {
          const b = (elapsed - 0.46) / 0.59;
          if (reply) reply.scale.setScalar(1.9 * Math.sin(Math.min(1, b * 2.2) * Math.PI * 0.5));
          ring.scale.setScalar(0.38 + b * 1.1);
          ring.material.opacity = 1 - b;
          if (p > 0.72) holder.scale.setScalar(9.5 * Math.max(0.01, 1 - (p - 0.72) / 0.28));
        }
      });
      break;
    }

    case 'anon': {
      const g = new THREE.Group();
      g.name = 'ult-model-anon';
      const { holder, model } = wrappedTopper('anon', 9.5);
      holder.position.y = 3.1;
      const spool = model.getObjectByName('spool');
      const needle = new THREE.Mesh(new THREE.ConeGeometry(0.24, 3.6, 12), std('#e6edf7', { metalness: 0.75, roughness: 0.22 }));
      needle.rotation.x = Math.PI;
      needle.position.set(0, 4.4, 0);
      const stitchA = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.14, 0.32), glow(color, { opacity: 0.9 }));
      stitchA.position.y = 0.16;
      stitchA.rotation.y = Math.PI / 4;
      const stitchB = stitchA.clone();
      stitchB.rotation.y = -Math.PI / 4;
      stitchA.scale.x = stitchB.scale.x = 0.01;
      const ring = torusRing(4.5, 0.14, color, 0.9);
      ring.position.y = 0.18;
      g.add(holder, needle, stitchA, stitchB, ring);
      g.position.copy(target);
      spawnUltModel(g, 1.38, (p, elapsed) => {
        if (spool) spool.rotation.z = elapsed * 12;
        if (elapsed < 0.92) {
          const orbitA = elapsed * 8;
          holder.position.set(Math.cos(orbitA) * 1.4, 2.8, Math.sin(orbitA) * 1.4);
          ring.scale.setScalar(1 - ((elapsed % 0.46) / 0.46) * 0.55);
          needle.position.set(Math.cos(-orbitA) * 1.2, 4.1, Math.sin(-orbitA) * 1.2);
          needle.rotation.z = 0.3;
        } else {
          const stab = Math.min(1, (elapsed - 0.92) / 0.24);
          needle.rotation.z = 0;
          needle.position.set(0, 4.1 - stab * 2.4, 0);
          stitchA.scale.x = stitchB.scale.x = stab;
          ring.scale.setScalar(0.55 + stab * 0.75);
          ring.material.opacity = (1 - stab) * 0.9;
        }
        if (p > 0.78) holder.scale.setScalar(9.5 * Math.max(0.01, 1 - (p - 0.78) / 0.22));
      });
      break;
    }

    case 'maodie_maid': {
      const g = new THREE.Group();
      g.name = 'ult-model-maodie_maid';
      const funnel = new THREE.Mesh(
        new THREE.CylinderGeometry(4.4, 0.85, 3.2, 24, 1, true),
        glow(color, { opacity: 0.32, side: THREE.DoubleSide })
      );
      funnel.position.y = 1.65;
      const dusters = [0, 1].map(() => wrappedTopper('maodie_maid', 8.5));
      for (const d of dusters) g.add(d.holder);
      g.add(funnel);
      g.position.copy(origin);
      spawnUltModel(g, 1.05, (p, elapsed) => {
        const pull = elapsed < 0.46;
        funnel.rotation.y = elapsed * 8;
        const rad = pull ? 3.8 - (elapsed / 0.46) * 2.4 : 1.4 + ((elapsed - 0.46) / 0.59) * 3.6;
        funnel.scale.set(rad / 4, 1, rad / 4);
        funnel.material.opacity = pull ? 0.36 : Math.max(0, 0.42 * (1 - (elapsed - 0.46) / 0.59));
        for (const [i, d] of dusters.entries()) {
          const a = elapsed * (pull ? 7 : 12) + i * Math.PI;
          d.holder.position.set(Math.cos(a) * rad * 0.72, 2.2, Math.sin(a) * rad * 0.72);
          d.holder.rotation.set(0.55, -a, Math.sin(elapsed * 18) * 0.4);
          if (p > 0.75) d.holder.scale.setScalar(8.5 * Math.max(0.01, 1 - (p - 0.75) / 0.25));
        }
      });
      break;
    }

    case 'maodie': {
      const g = new THREE.Group();
      g.name = 'ult-model-maodie';
      const { holder, model } = wrappedTopper('maodie', 12);
      holder.rotation.x = Math.PI * 0.38;
      for (let i = 0; i < 4; i++) {
        const toe = model.getObjectByName('toe' + i);
        if (toe) toe.rotation.x = -0.35;
      }
      const arcs = [0, 1, 2].map((i) => {
        const crescent = new THREE.Mesh(
          new THREE.TorusGeometry(2.6 + i * 0.6, 0.14, 8, 28, Math.PI * 0.85).rotateX(Math.PI / 2),
          glow(i === 1 ? '#fff29c' : color, { opacity: 0.92 })
        );
        crescent.rotation.y = Math.PI * 0.08;
        crescent.position.y = 0.7 + i * 0.35;
        g.add(crescent);
        return crescent;
      });
      g.add(holder);
      g.position.copy(origin);
      g.rotation.y = facing;
      spawnUltModel(g, 0.85, (p) => {
        const dash = Math.min(1, p / 0.55);
        holder.position.set(0, 1.5, 1.2 + dash * 5.2);
        holder.scale.setScalar(12 * (1 + Math.sin(dash * Math.PI) * 0.25) * (p > 0.72 ? Math.max(0.01, 1 - (p - 0.72) / 0.28) : 1));
        for (const [i, a] of arcs.entries()) {
          a.position.z = 1.8 + dash * (4.4 + i * 0.9);
          a.scale.setScalar(0.6 + dash * 0.95);
          a.material.opacity = Math.max(0, 1 - Math.max(0, p - 0.3) * 1.45);
        }
      });
      break;
    }

    case 'anon_school': {
      const idx = opts.beatIndex ?? 0;
      if (idx === 0) {
        const g = new THREE.Group();
        g.name = 'ult-model-anon_school-guitar';
        const { holder, model } = wrappedTopper('anon_school', 7.5);
        const chord = model.getObjectByName('chord');
        if (chord) chord.scale.setScalar(1.3);
        holder.position.set(0, 2.2, 0);
        g.add(holder);
        g.position.copy(origin).addScaledVector(dir, 0.8);
        g.rotation.y = facing + 0.6;
        spawnUltModel(g, 1.05, (p, elapsed) => {
          holder.rotation.z = Math.sin(elapsed * 22) * 0.24;
          holder.position.y = 2.2 + Math.sin(elapsed * 12) * 0.25;
          if (p > 0.75) holder.scale.setScalar(7.5 * Math.max(0.01, 1 - (p - 0.75) / 0.25));
        });
      }
      const bang = new THREE.Group();
      bang.name = 'ult-model-anon_school';
      const ex = exclamationMesh(color, '#ffe261');
      const note = musicNoteMesh('#ff8ad2');
      note.position.set(0.75, 1.8, 0);
      const ring = torusRing(2.1, 0.13, color, 0.92);
      ring.position.y = 0.16;
      bang.add(ex, note, ring);
      bang.position.copy(origin).addScaledVector(dir, 2 + idx * 2);
      spawnUltModel(bang, 0.72, (p, elapsed) => {
        const pop = Math.sin(Math.min(1, p * 3.5) * Math.PI * 0.5);
        ex.scale.setScalar((1.15 + idx * 0.08) * pop * (p > 0.65 ? Math.max(0.01, 1 - (p - 0.65) / 0.35) : 1));
        ex.position.y = 0.4 + Math.sin(p * Math.PI) * 0.7;
        note.position.set(Math.cos(elapsed * 7) * 0.85, 1.5 + p * 0.9, Math.sin(elapsed * 7) * 0.85);
        note.rotation.y = elapsed * 4;
        ring.scale.setScalar(0.35 + p * 0.85);
        ring.material.opacity = 1 - p;
      });
      break;
    }

    case 'nailong_baby': {
      const idx = opts.beatIndex ?? 0;
      const dist = 2 + idx * 3;
      const palette = ['#ff6741', '#33b6ee', '#ffdf22'][idx % 3];
      const land = origin.clone().addScaledVector(dir, dist);
      const g = new THREE.Group();
      g.name = 'ult-model-nailong_baby';
      const egg = gachaCapsule(palette);
      const ring = torusRing(3, 0.14, palette, 0.9);
      ring.position.copy(land).setY(origin.y + 0.16);
      g.add(egg, ring);
      spawnUltModel(g, 0.78, (p, elapsed) => {
        const fly = Math.min(1, p / 0.42);
        egg.position.lerpVectors(origin, land, fly);
        egg.position.y = origin.y + 1.0 + Math.sin(fly * Math.PI) * 3.2;
        egg.rotation.set(elapsed * 8, elapsed * 5, 0);
        const pop = p > 0.42 ? (p - 0.42) / 0.58 : 0;
        egg.scale.setScalar(1.05 * (1 + pop * 0.45) * (p > 0.72 ? Math.max(0.01, 1 - (p - 0.72) / 0.28) : 1));
        ring.scale.setScalar(0.2 + pop * 0.95);
        ring.material.opacity = (1 - pop) * 0.9;
      });
      break;
    }

    case 'xuewang': {
      const idx = opts.beatIndex ?? 0;
      if (idx === 0) {
        const g = new THREE.Group();
        g.name = 'ult-model-xuewang';
        const { holder } = wrappedTopper('xuewang', 9.5);
        holder.position.y = 2.6;
        const notes = [0, 1, 2].map((i) => {
          const n = musicNoteMesh(i % 2 ? '#7cefff' : '#ffe975');
          g.add(n);
          return n;
        });
        const ring = torusRing(5, 0.15, color, 0.85);
        ring.position.y = 0.2;
        g.add(holder, ring);
        g.position.copy(origin);
        spawnUltModel(g, 1.15, (p, elapsed) => {
          holder.position.y = 2.5 + Math.sin(elapsed * 7) * 0.35;
          holder.rotation.y = elapsed * 2.8;
          for (const [i, n] of notes.entries()) {
            const a = elapsed * 4 + (i * TAU) / 3;
            n.position.set(Math.cos(a) * 1.9, 2.3 + Math.sin(elapsed * 6 + i) * 0.5, Math.sin(a) * 1.9);
            n.rotation.y = -a;
          }
          ring.scale.setScalar(0.35 + ((elapsed % 0.55) / 0.55) * 0.8);
          ring.material.opacity = (1 - (elapsed % 0.55) / 0.55) * 0.85;
          if (p > 0.78) holder.scale.setScalar(9.5 * Math.max(0.01, 1 - (p - 0.78) / 0.22));
        });
      }
      for (const ally of opts.allies ?? []) {
        const hg = new THREE.Group();
        hg.name = 'ult-model-xuewang-heal';
        const h = heartMesh('#ff75ab');
        const mini = musicNoteMesh('#a6f4ff');
        mini.scale.setScalar(0.75);
        mini.position.set(0.42, 0.15, 0);
        hg.add(h, mini);
        hg.position.copy(ally.pos).setY(ally.pos.y + 1.4);
        spawnUltModel(hg, 0.65, (p, elapsed) => {
          hg.position.y = ally.pos.y + 1.4 + p * 1.3;
          hg.rotation.y = elapsed * 3.5;
          hg.scale.setScalar(Math.sin(p * Math.PI) * 1.15 + 0.01);
        });
      }
      break;
    }

    case 'xuewang_ball': {
      const idx = opts.beatIndex ?? 0;
      const g = new THREE.Group();
      g.name = 'ult-model-xuewang_ball';
      const { holder } = wrappedTopper('xuewang_ball', 8.5);
      holder.position.y = 7;
      const cubes = Array.from({ length: 6 }, () => {
        const c = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.48, 0.48),
          new THREE.MeshStandardMaterial({ color: '#8eeeff', roughness: 0.12, transparent: true, opacity: 0.82 })
        );
        g.add(c);
        return c;
      });
      const ring = torusRing(4, 0.14, color, 0.88);
      ring.position.y = 0.16;
      g.add(holder, ring);
      const scatter = new THREE.Vector3(Math.cos(idx * 2.1) * 0.7, 0, Math.sin(idx * 2.1) * 0.7);
      g.position.copy(target).add(scatter);
      spawnUltModel(g, 0.78, (p, elapsed) => {
        const fall = Math.min(1, p / 0.38);
        holder.position.y = 8.5 * (1 - fall * fall) + 1.2;
        holder.rotation.set((1 - fall) * 0.4, idx * 2 + elapsed * 2, fall > 0.99 ? Math.sin(elapsed * 12) * 0.28 : 0);
        const splat = p > 0.38 ? (p - 0.38) / 0.62 : 0;
        for (const [i, c] of cubes.entries()) {
          c.visible = splat > 0;
          const a = (i / cubes.length) * TAU + idx;
          c.position.set(Math.cos(a) * splat * 3.4, 0.35 + Math.sin(splat * Math.PI) * 1.4, Math.sin(a) * splat * 3.4);
          c.rotation.set(elapsed * 7 + i, elapsed * 5, i);
          c.scale.setScalar(1 - splat * 0.7);
        }
        ring.scale.setScalar(0.25 + splat * 0.9);
        ring.material.opacity = (1 - splat) * 0.88;
        if (p > 0.76) holder.scale.setScalar(8.5 * Math.max(0.01, 1 - (p - 0.76) / 0.24));
      });
      break;
    }

    case 'lubi': {
      const g = new THREE.Group();
      g.name = 'ult-model-lubi';
      const { holder, model } = wrappedTopper('lubi', 11.5);
      holder.position.y = 2.4;
      const lb = model.getObjectByName('leftBell');
      const rb = model.getObjectByName('rightBell');
      const min = model.getObjectByName('minute');
      const r1 = torusRing(6, 0.16, color, 0.9);
      const r2 = torusRing(6, 0.1, '#ffe366', 0.85);
      r1.position.y = r2.position.y = 0.2;
      g.add(holder, r1, r2);
      g.position.copy(origin);
      spawnUltModel(g, 1.05, (p, elapsed) => {
        const jump = Math.sin(Math.min(1, p * 2.5) * Math.PI);
        holder.position.y = 2.3 + jump * 1.3;
        holder.rotation.z = Math.sin(elapsed * 38) * 0.16 * (1 - p);
        if (lb) lb.position.y = 0.164 + Math.abs(Math.sin(elapsed * 42)) * 0.04;
        if (rb) rb.position.y = 0.164 + Math.abs(Math.cos(elapsed * 42)) * 0.04;
        if (min) min.rotation.z = -elapsed * 16;
        r1.scale.setScalar(0.25 + p * 0.9);
        r2.scale.setScalar(0.15 + p * 0.85);
        r1.material.opacity = r2.material.opacity = (1 - p) * 0.9;
        if (p > 0.75) holder.scale.setScalar(11.5 * Math.max(0.01, 1 - (p - 0.75) / 0.25));
      });
      break;
    }

    case 'zhuzhuxia': {
      for (const ally of opts.allies ?? []) {
        const g = new THREE.Group();
        g.name = 'ult-model-zhuzhuxia';
        const { holder } = wrappedTopper('zhuzhuxia', 7.5);
        const r1 = torusRing(3.5, 0.13, color, 0.9);
        const r2 = torusRing(2.1, 0.1, '#fff3b8', 0.85);
        r1.position.y = r2.position.y = 0.18;
        g.add(holder, r1, r2);
        g.position.copy(ally.pos);
        spawnUltModel(g, 0.95, (p, elapsed) => {
          const a = elapsed * 10;
          holder.position.set(Math.cos(a) * 1.35, 2.2 + Math.sin(p * Math.PI) * 0.6, Math.sin(a) * 1.35);
          holder.rotation.set(0.35, -a, elapsed * 6);
          r1.scale.setScalar(0.3 + p * 0.85);
          r2.scale.setScalar(0.25 + p * 0.95);
          r1.material.opacity = r2.material.opacity = (1 - p) * 0.9;
          if (p > 0.74) holder.scale.setScalar(7.5 * Math.max(0.01, 1 - (p - 0.74) / 0.26));
        });
      }
      break;
    }

    case 'fizz': {
      const idx = opts.beatIndex ?? 0;
      const g = new THREE.Group();
      g.name = 'ult-model-fizz';
      const size = idx === 2 ? 12 : 8.5;
      const { holder, model } = wrappedTopper('fizz', size);
      holder.rotation.x = Math.PI / 2;
      const ring = torusRing(2, 0.14, idx === 2 ? '#ffd24d' : color, 0.92);
      ring.position.set(0, 0.2, 2 + idx * 2);
      g.add(holder, ring);
      g.position.copy(origin);
      g.rotation.y = facing;
      spawnUltModel(g, 0.62, (p, elapsed) => {
        const thrust = Math.sin(Math.min(1, p * 1.6) * Math.PI * 0.5);
        holder.position.set(0, 1.3, 0.8 + (idx * 1.7 + 2.2) * thrust);
        for (let bar = 0; bar < 5; bar++) {
          const b = model.getObjectByName('level' + bar);
          if (b) b.scale.y = 0.7 + Math.abs(Math.sin(elapsed * 24 + bar));
        }
        ring.scale.setScalar(0.35 + p * 0.9);
        ring.material.opacity = (1 - p) * 0.92;
        if (p > 0.7) holder.scale.setScalar(size * Math.max(0.01, 1 - (p - 0.7) / 0.3));
      });
      break;
    }

    case 'postcoon': {
      const blaster = new THREE.Group();
      blaster.name = 'ult-model-postcoon-gun';
      const { holder } = wrappedTopper('postcoon', 8.5);
      holder.position.set(0, 1.8, 0.5);
      blaster.add(holder);
      blaster.position.copy(origin);
      blaster.rotation.y = facing - Math.PI / 2;
      spawnUltModel(blaster, 0.85, (p, elapsed) => {
        holder.position.x = -Math.sin(Math.min(1, p * 2.5) * Math.PI) * 0.55;
        holder.rotation.z = Math.sin(elapsed * 16) * 0.14;
        if (p > 0.72) holder.scale.setScalar(8.5 * Math.max(0.01, 1 - (p - 0.72) / 0.28));
      });

      for (const body of marked ?? []) {
        const pg = new THREE.Group();
        pg.name = 'ult-model-postcoon';
        const parcel = parcelBoxMesh();
        const lock = torusRing(1.15, 0.1, color, 0.9);
        const burst = torusRing(1.5, 0.16, '#ff4355', 0);
        lock.position.y = burst.position.y = 0.15;
        pg.add(parcel, lock, burst);
        pg.position.copy(body.pos);
        spawnUltModel(pg, 2.38, (_, elapsed) => {
          if (body.pos && !body.fallen) { pg.position.x = body.pos.x; pg.position.z = body.pos.z; }
          const baseY = body.pos?.y ?? 0;
          if (elapsed < 1.85) {
            parcel.position.y = baseY + 2.5 + Math.sin(elapsed * 5) * 0.2;
            parcel.rotation.y = elapsed * 2.2;
            lock.position.y = baseY + 0.16;
            lock.material.opacity = 0.55 + 0.35 * Math.sin(elapsed * 14);
          } else if (elapsed < 2.0) {
            const dropK = (elapsed - 1.85) / 0.15;
            parcel.position.y = baseY + 2.5 * (1 - dropK * dropK) + 0.42;
          } else {
            const popK = Math.min(1, (elapsed - 2.0) / 0.38);
            parcel.position.y = baseY + 0.35;
            parcel.scale.set(1 + popK * 0.45, Math.max(0.15, 1 - popK * 0.78), 1 + popK * 0.45);
            lock.visible = false;
            burst.position.y = baseY + 0.18;
            burst.scale.setScalar(0.5 + popK * 1.35);
            burst.material.opacity = (1 - popK) * 0.95;
          }
        });
      }
      break;
    }

    case 'melon': {
      const g = new THREE.Group();
      g.name = 'ult-model-melon';
      const fruit = watermelonSphere(1.1);
      fruit.position.y = 1.1;
      const wedges = Array.from({ length: 6 }, () => {
        const w = melonWedge();
        w.visible = false;
        g.add(w);
        return w;
      });
      const ring = torusRing(3, 0.15, color, 0);
      ring.position.y = 0.2;
      g.add(fruit, ring);
      g.position.copy(origin);
      spawnUltModel(g, 1.12, (p, elapsed) => {
        const roll = Math.min(1, elapsed / 0.54);
        const endPos = origin.clone().addScaledVector(dir, 1.5 + roll * 5.4);
        if (elapsed < 0.54) {
          fruit.position.set(endPos.x - origin.x, 1.1, endPos.z - origin.z);
          fruit.rotation.x += 0.22;
          fruit.rotation.y = facing;
        } else {
          fruit.visible = false;
          const splat = (elapsed - 0.54) / 0.58;
          const cx = dir.x * 6.9, cz = dir.z * 6.9;
          for (const [i, w] of wedges.entries()) {
            w.visible = true;
            const a = (i / wedges.length) * TAU + facing;
            w.position.set(cx + Math.cos(a) * splat * 3.1, 0.5 + Math.sin(splat * Math.PI) * 1.5, cz + Math.sin(a) * splat * 3.1);
            w.rotation.set(elapsed * 8 + i, a, elapsed * 5);
            w.scale.setScalar(1.1 * (1 - splat * 0.65));
          }
          ring.position.set(cx, 0.2, cz);
          ring.scale.setScalar(0.35 + splat * 0.9);
          ring.material.opacity = (1 - splat) * 0.9;
        }
      });
      break;
    }

    case 'berry': {
      const idx = opts.beatIndex ?? 0;
      const point = opts.point ?? target;
      const g = new THREE.Group();
      g.name = 'ult-model-berry';
      const { holder, model } = wrappedTopper('berry', 5.8);
      const cake = model.getObjectByName('shortcake');
      if (cake) cake.scale.setScalar(1.45);
      holder.position.y = 9;
      const ring = torusRing(2, 0.12, color, 0.85);
      ring.position.y = 0.14;
      g.add(holder, ring);
      g.position.copy(point);
      spawnUltModel(g, 0.72, (p, elapsed) => {
        const fall = Math.min(1, p / 0.42);
        holder.position.y = 9 * (1 - fall * fall) + 1.4;
        holder.rotation.y = idx * 1.4 + elapsed * 3;
        const splat = p > 0.42 ? (p - 0.42) / 0.58 : 0;
        const squash = Math.sin(Math.min(1, splat * 2) * Math.PI);
        holder.scale.set(5.8 * (1 + squash * 0.35), 5.8 * (1 - squash * 0.42), 5.8 * (1 + squash * 0.35));
        if (p > 0.7) holder.scale.multiplyScalar(Math.max(0.01, 1 - (p - 0.7) / 0.3));
        ring.scale.setScalar(0.2 + splat * 0.95);
        ring.material.opacity = (1 - splat) * 0.85;
      });
      break;
    }

    case 'chili': {
      const g = new THREE.Group();
      g.name = 'ult-model-chili';
      const { holder } = wrappedTopper('chili', 10);
      holder.position.y = 4.6;
      const chunks = Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * TAU * 2.1, r = 0.7 + (i % 5) * 0.65;
        let mesh;
        if (i % 3 === 0) mesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.42), std('#fff9e4', { roughness: 0.3 }));
        else if (i % 3 === 1) mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.36, 4, 8), std('#e3271e', { roughness: 0.35 }));
        else mesh = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 6, 12).rotateX(Math.PI / 2), std('#5ab63c'));
        mesh.userData = { x: Math.cos(a) * r, z: Math.sin(a) * r, ph: i * 0.85 };
        mesh.position.set(mesh.userData.x, 0.22, mesh.userData.z);
        mesh.rotation.set(i, i * 1.3, 0);
        g.add(mesh);
        return mesh;
      });
      g.add(holder);
      g.position.copy(target);
      const zone = opts.zone;
      spawnUltModel(g, 4.0, (p, elapsed) => {
        if (zone?.dead) return true;
        if (elapsed < 0.9) {
          const tip = Math.sin((elapsed / 0.9) * Math.PI);
          holder.visible = true;
          holder.rotation.set(0.55 * tip, elapsed * 2.5, -0.75 * tip);
          holder.position.y = 4.4 - tip * 0.8;
          holder.scale.setScalar(10 * (elapsed > 0.7 ? Math.max(0.01, 1 - (elapsed - 0.7) / 0.2) : 1));
        } else {
          holder.visible = false;
        }
        const fade = p > 0.85 ? 1 - (p - 0.85) / 0.15 : 1;
        for (const c of chunks) {
          c.position.y = 0.2 + Math.abs(Math.sin(elapsed * 5 + c.userData.ph)) * 0.42;
          c.rotation.y += 0.06;
          c.scale.setScalar(fade);
        }
      });
      break;
    }

    case 'leopard': {
      const g = new THREE.Group();
      g.name = 'ult-model-leopard';
      const { holder, model } = wrappedTopper('leopard', 11.5);
      const jaw = model.getObjectByName('cubJaw');
      if (jaw) jaw.scale.y = 0.95;
      holder.position.set(0, 1.5, 1.2);
      const spears = Array.from({ length: 9 }, (_, i) => {
        const s = new THREE.Mesh(
          new THREE.ConeGeometry(0.2, 1.55, 6).rotateX(Math.PI / 2),
          glow('#9aefff', { opacity: 0.9 })
        );
        s.userData.angle = ((i - 4) / 4) * 0.85;
        g.add(s);
        return s;
      });
      const ring = torusRing(3.5, 0.14, color, 0.85);
      ring.position.set(0, 0.2, 3.2);
      g.add(holder, ring);
      g.position.copy(origin);
      g.rotation.y = facing;
      spawnUltModel(g, 0.88, (p, elapsed) => {
        const dash = Math.min(1, p / 0.55);
        holder.position.set(0, 1.5 + Math.sin(dash * Math.PI) * 0.5, 1.4 + dash * 3.8);
        if (jaw) jaw.scale.y = 0.55 + Math.abs(Math.sin(elapsed * 14)) * 0.65;
        for (const s of spears) {
          const a = s.userData.angle;
          const dist = 1.6 + p * 6.2;
          s.position.set(Math.sin(a) * dist, 1.0, Math.cos(a) * dist);
          s.rotation.y = a;
          s.material.opacity = Math.max(0, 1 - p);
        }
        ring.scale.setScalar(0.35 + p * 0.85);
        ring.material.opacity = (1 - p) * 0.85;
        if (p > 0.7) holder.scale.setScalar(11.5 * Math.max(0.01, 1 - (p - 0.7) / 0.3));
      });
      break;
    }

    case 'digger': {
      const g = new THREE.Group();
      g.name = 'ult-model-digger';
      const { holder, model } = wrappedTopper('digger', 10.5);
      const boom = model.getObjectByName('boom');
      const stick = model.getObjectByName('stick');
      const scoop = model.getObjectByName('scoop');
      const ring = torusRing(2.8, 0.16, '#ffb82e', 0.92);
      const clods = Array.from({ length: 10 }, () => {
        const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), std('#7c5738', { roughness: 0.9 }));
        c.visible = false;
        g.add(c);
        return c;
      });
      g.add(holder, ring);
      g.position.copy(origin).addScaledVector(dir, 2.5);
      g.rotation.y = facing - Math.PI / 2;
      spawnUltModel(g, 0.95, (p, elapsed) => {
        if (elapsed < 0.45) {
          const pull = elapsed / 0.45;
          holder.position.set(-1.6, 1.7, 0);
          if (boom) boom.rotation.z = 0.25 - pull * 0.45;
          if (stick) stick.rotation.z = -0.35 + pull * 0.45;
          if (scoop) scoop.rotation.z = pull * 0.6;
          ring.scale.setScalar(1.75 - pull * 0.75);
        } else {
          const slam = (elapsed - 0.45) / 0.5;
          holder.position.set(-1.4, 1.45 - Math.sin(Math.min(1, slam * 3) * Math.PI) * 0.35, 0);
          if (boom) boom.rotation.z = -0.65;
          if (stick) stick.rotation.z = 0.45;
          if (scoop) scoop.rotation.z = 0.85;
          for (const [i, c] of clods.entries()) {
            c.visible = true;
            const a = (i / clods.length) * TAU;
            c.position.set(Math.cos(a) * slam * 2.8, 0.3 + Math.sin(slam * Math.PI) * 2.1, Math.sin(a) * slam * 2.8);
            c.rotation.set(elapsed * 9 + i, elapsed * 6, i);
            c.scale.setScalar(1 - slam * 0.75);
          }
          ring.scale.setScalar(0.9 + slam * 0.6);
          ring.material.opacity = (1 - slam) * 0.92;
        }
        if (p > 0.76) holder.scale.setScalar(10.5 * Math.max(0.01, 1 - (p - 0.76) / 0.24));
      });
      break;
    }

    case 'gugugaga': {
      const idx = opts.beatIndex ?? 0;
      if (idx === 0) {
        const hornG = new THREE.Group();
        hornG.name = 'ult-model-gugugaga-horn';
        const { holder, model } = wrappedTopper('gugugaga', 9.5);
        const fc = model.getObjectByName('fishCall');
        if (fc) fc.scale.setScalar(1.1);
        holder.position.y = 2.4;
        hornG.add(holder);
        hornG.position.copy(origin);
        hornG.rotation.y = facing;
        spawnUltModel(hornG, 1.15, (p, elapsed) => {
          holder.rotation.y = Math.sin(elapsed * 11) * 0.55;
          holder.scale.setScalar(9.5 * (1 + Math.abs(Math.sin(elapsed * 14)) * 0.14) * (p > 0.78 ? Math.max(0.01, 1 - (p - 0.78) / 0.22) : 1));
        });
      }
      const wg = new THREE.Group();
      wg.name = 'ult-model-gugugaga';
      const r = radius;
      const t1 = torusRing(r, 0.15, color, 0.92);
      const t2 = torusRing(r * 0.7, 0.1, '#ffd44c', 0.85);
      t1.position.y = 0.2;
      t2.position.y = 0.7;
      wg.add(t1, t2);
      wg.position.copy(origin);
      spawnUltModel(wg, 0.65, (p) => {
        t1.scale.setScalar(0.2 + p * 0.9);
        t2.scale.setScalar(0.15 + p * 0.95);
        t1.material.opacity = t2.material.opacity = (1 - p) * 0.9;
      });
      break;
    }
  }
}

export function castClassicUltVisual(id, origin) {
  const g = new THREE.Group();
  g.name = `ult-model-${id}`;
  if (id === 'ahdai') {
    const crown = torusRing(3.4, 0.18, '#53dbff', 0.92);
    const pillars = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * TAU;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, 2.2, 8), glow('#7ce8ff', { opacity: 0.86 }));
      m.position.set(Math.cos(a) * 2.2, 1.1, Math.sin(a) * 2.2);
      m.rotation.z = -Math.cos(a) * 0.25;
      m.rotation.x = Math.sin(a) * 0.25;
      g.add(m);
      return m;
    });
    g.add(crown);
    g.position.copy(origin);
    spawnUltModel(g, 0.85, (p, elapsed) => {
      crown.scale.setScalar(0.3 + p * 1.45);
      crown.material.opacity = (1 - p) * 0.92;
      for (const [i, m] of pillars.entries()) {
        const a = (i / pillars.length) * TAU + elapsed * 1.8;
        m.position.set(Math.cos(a) * (1.5 + p * 3.8), Math.sin(p * Math.PI) * 1.8, Math.sin(a) * (1.5 + p * 3.8));
        m.material.opacity = (1 - p) * 0.86;
      }
    });
  } else if (id === 'ayan') {
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.8, 8), glow('#ff6a2a', { opacity: 0.92 }));
    spire.position.y = 1.9;
    const orbs = Array.from({ length: 6 }, (_, i) => {
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), glow('#ffa834', { opacity: 0.92 }));
      o.userData.angle = (i / 6) * TAU;
      g.add(o);
      return o;
    });
    const ring = torusRing(5, 0.18, '#ff4c24', 0.9);
    g.add(spire, ring);
    g.position.copy(origin);
    spawnUltModel(g, 0.85, (p, elapsed) => {
      const s = Math.sin(Math.min(1, p * 2.2) * Math.PI * 0.5);
      spire.scale.setScalar(s * (p > 0.6 ? Math.max(0.01, 1 - (p - 0.6) / 0.4) : 1));
      spire.rotation.y = elapsed * 4;
      for (const o of orbs) {
        const a = o.userData.angle + elapsed * 3;
        o.position.set(Math.cos(a) * 4.6 * Math.min(1, p * 2.5), 0.7 + Math.sin(p * Math.PI) * 1.4, Math.sin(a) * 4.6 * Math.min(1, p * 2.5));
        o.material.opacity = 1 - p;
      }
      ring.scale.setScalar(0.3 + p * 1.1);
      ring.material.opacity = (1 - p) * 0.9;
    });
  } else if (id === 'ayuan') {
    const totem = new THREE.Mesh(new THREE.OctahedronGeometry(0.95), glow('#ffe854', { opacity: 0.95 }));
    totem.position.y = 3.2;
    const halo = torusRing(2.2, 0.14, '#fff27a', 0.92);
    halo.position.y = 3.2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, 3.2, 6), glow('#ffffff', { opacity: 0.92 }));
    bolt.position.y = 1.6;
    g.add(totem, halo, bolt);
    g.position.copy(origin);
    spawnUltModel(g, 0.85, (p, elapsed) => {
      totem.rotation.y = elapsed * 8;
      halo.rotation.set(elapsed * 5, elapsed * 3, 0);
      const fade = 1 - p;
      totem.scale.setScalar(Math.max(0.01, fade));
      bolt.material.opacity = halo.material.opacity = fade * 0.92;
    });
  }
}
