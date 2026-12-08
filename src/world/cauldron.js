// 角落里的炼金大锅（荧光绿/紫泡泡 + 绿色点光源）与两面随风轻摆的魔法学院小旗
import * as THREE from 'three';
import { PALETTE } from '../config.js';
import { clay, glowMaterial, canvasTexture, haloSprite, shadows, mergeStatic } from '../util.js';

export const CAULDRON_POS = { x: -5.4, z: -12.45 }; // 原 (-3.6, -8.3) × 1.5

export function createCauldron(scene, physics, particles) {
  const g = new THREE.Group();
  g.position.set(CAULDRON_POS.x, 0, CAULDRON_POS.z);
  scene.add(g);

  const iron = clay(PALETTE.cauldron, { roughness: 0.5, metalness: 0.45, side: THREE.DoubleSide });
  const profile = [[0, 0.25], [0.45, 0.26], [0.78, 0.42], [0.98, 0.75], [0.96, 1.05], [0.82, 1.22], [0.88, 1.3], [0.8, 1.33], [0.74, 1.22]];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 32), iron);
  g.add(pot);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.4, 6), iron);
    leg.position.set(Math.sin(a) * 0.55, 0.18, Math.cos(a) * 0.55);
    leg.rotation.set(Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25);
    g.add(leg);
  }
  const woodMat = clay(PALETTE.wood, { roughness: 0.9 });
  for (const rot of [0.5, -0.6]) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.25, 7), woodMat);
    log.rotation.set(0, rot, Math.PI / 2);
    log.position.y = 0.09;
    g.add(log);
  }
  const flames = [];
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.17 - i * 0.03, 0.5 - i * 0.1, 6), glowMaterial(['#ff6a1f', '#ffa22a', '#ffe27a'][i]));
    f.position.set((i - 1) * 0.12, 0.3, (i % 2) * 0.08);
    g.add(f);
    flames.push(f);
  }

  const potionMat = new THREE.MeshStandardMaterial({ color: PALETTE.potion, emissive: PALETTE.potion, emissiveIntensity: 1.5, roughness: 0.25 });
  const potion = new THREE.Mesh(new THREE.CircleGeometry(0.8, 32).rotateX(-Math.PI / 2), potionMat);
  potion.position.y = 1.16;
  g.add(potion);
  const halo = haloSprite(PALETTE.potion, 3.0, 0.32);
  halo.position.y = 1.45;
  g.add(halo);
  const light = new THREE.PointLight('#73ff7c', 14, 8, 1.6);
  light.position.y = 1.9;
  g.add(light);

  // 液面上会鼓起、破裂的泡泡
  const bubbleGeo = new THREE.SphereGeometry(1, 12, 8);
  const bubbles = Array.from({ length: 6 }, (_, i) => {
    const purple = i % 3 === 0;
    const m = new THREE.Mesh(bubbleGeo, new THREE.MeshStandardMaterial({
      color: purple ? PALETTE.potionPurple : PALETTE.potion,
      emissive: purple ? PALETTE.potionPurple : PALETTE.potion,
      emissiveIntensity: 1.2, roughness: 0.2, transparent: true, opacity: 0.85,
    }));
    g.add(m);
    return { m, t: Math.random(), life: 0.8 + Math.random() * 0.8, purple };
  });
  shadows(g, true, true);
  potion.castShadow = false;
  flames.forEach((f) => (f.castShadow = false));
  bubbles.forEach((b) => (b.m.castShadow = false));

  // 学院小旗
  const flags = [makeFlag(PALETTE.flagA, PALETTE.flagB, -1.6, 0.6, 0.4), makeFlag(PALETTE.flagB, PALETTE.flagA, 1.6, -0.5, -0.3)];
  flags.forEach((f) => g.add(f.group));
  for (const o of [potion, ...flames, ...bubbles.map((b) => b.m), ...flags.map((f) => f.cloth)]) o.userData.keep = true;
  mergeStatic(g);

  physics.addCircle({ x: CAULDRON_POS.x, z: CAULDRON_POS.z, radius: 1.02, y0: -1, height: 2.4, restitution: 0.4 });
  for (const f of flags) physics.addCircle({ x: CAULDRON_POS.x + f.group.position.x, z: CAULDRON_POS.z + f.group.position.z, radius: 0.2, y0: -1, height: 4 });

  const tmp = new THREE.Vector3();
  let emitAcc = 0;
  function update(dt, t) {
    flames.forEach((f, i) => f.scale.set(1, 0.8 + Math.sin(t * (13 + i * 4) + i) * 0.2 + Math.random() * 0.1, 1));
    light.intensity = 13 + Math.sin(t * 3.1) * 1.5 + Math.sin(t * 11.7) * 0.8;
    potionMat.emissiveIntensity = 1.4 + Math.sin(t * 2.3) * 0.25;
    for (const b of bubbles) {
      b.t += dt / b.life;
      if (b.t >= 1) {
        tmp.copy(b.m.position).add(g.position);
        particles.emit('pop', tmp, { color: b.purple ? PALETTE.potionPurple : PALETTE.potion });
        const a = Math.random() * Math.PI * 2;
        const rr = Math.random() * 0.55;
        b.m.position.set(Math.cos(a) * rr, 1.17, Math.sin(a) * rr);
        b.t = 0;
      }
      b.m.scale.setScalar(0.02 + Math.pow(b.t, 0.7) * 0.15);
    }
    emitAcc += dt;
    while (emitAcc > 0.09) {
      emitAcc -= 0.09;
      const a = Math.random() * Math.PI * 2;
      tmp.set(g.position.x + Math.cos(a) * 0.5 * Math.random(), 1.25, g.position.z + Math.sin(a) * 0.5 * Math.random());
      particles.emit('bubble', tmp, { color: Math.random() < 0.35 ? PALETTE.potionPurple : PALETTE.potion });
    }
    for (const f of flags) f.wave(t);
  }
  return { update, light };
}

function makeFlag(main, accent, x, z, yaw) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;
  const wood = clay(PALETTE.wood, { roughness: 0.85 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.18, 8), clay(PALETTE.stoneDark));
  base.position.y = 0.09;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 2.8, 8), wood);
  pole.position.y = 1.4;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), clay(PALETTE.robeTrim, { metalness: 0.4, roughness: 0.35 }));
  knob.position.y = 2.85;
  const tex = canvasTexture(256, 176, (c, w, h) => {
    c.fillStyle = main;
    c.beginPath();
    c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w * 0.8, h / 2); c.lineTo(w, h); c.lineTo(0, h);
    c.closePath();
    c.fill();
    c.fillStyle = accent;
    c.fillRect(0, 0, 22, h);
    c.fillRect(0, 10, w * 0.9, 9);
    c.fillRect(0, h - 19, w * 0.9, 9);
    c.translate(w * 0.42, h / 2);
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 18 : 42;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
  });
  const geo = new THREE.PlaneGeometry(1.15, 0.78, 14, 6).translate(0.6, 0, 0);
  const rest = Float32Array.from(geo.attributes.position.array);
  const cloth = new THREE.Mesh(geo, clay('#ffffff', { map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 }));
  cloth.position.y = 2.32;
  group.add(base, pole, knob, cloth);
  shadows(group);
  const ph = x * 1.7;
  const wave = (t) => {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x0 = rest[i * 3];
      const y0 = rest[i * 3 + 1];
      const k = x0 / 1.2;
      pos.setY(i, y0 - k * k * 0.06);
      pos.setZ(i, (Math.sin(x0 * 3.2 - t * 4.2 + ph) * 0.13 + Math.sin(y0 * 4 + t * 2.7 + ph) * 0.03) * k);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return { group, wave, cloth };
}
