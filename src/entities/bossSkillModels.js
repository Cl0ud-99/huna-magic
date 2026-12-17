import * as THREE from 'three';
import { glowMaterial, haloSprite } from '../util.js';
import { ctx } from '../spells/core.js';
import { runEffect } from '../spells.js';
import { effectProp } from '../studio/entities/toppers.js';

const TAU = Math.PI * 2;
const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, ...extra });
const glow = (color, extra = {}) => glowMaterial(color, { transparent: true, depthWrite: false, ...extra });

export function disposeFxTree(object) {
  if (!object) return;
  object.removeFromParent();
  const geos = new Set();
  const mats = new Set();
  object.traverse((node) => {
    if (node.geometry && !node.isSprite) geos.add(node.geometry);
    if (node.material) {
      if (Array.isArray(node.material)) node.material.forEach((m) => m && mats.add(m));
      else mats.add(node.material);
    }
  });
  for (const g of geos) g.dispose();
  for (const m of mats) m.dispose();
}

function trackBossFx(boss, fx) {
  boss._skillFxs ??= new Set();
  boss._skillFxs.add(fx);
  return fx;
}

export function clearBossSkillFx(boss) {
  if (!boss?._skillFxs) return;
  for (const fx of [...boss._skillFxs]) fx.dispose();
  boss._skillFxs.clear();
}

function spawnBossFx(boss, object, duration, advance) {
  let elapsed = 0;
  const scene = boss?.env?.scene ?? ctx.scene;
  if (advance(0,0,0)===true) {
    disposeFxTree(object);
    return;
  }
  scene?.add(object);
  const effect = runEffect({
    done: false,
    update(dt) {
      elapsed += dt;
      const p = Math.min(1, elapsed / duration);
      if (boss?.dead || advance(p, elapsed, dt) === true || elapsed >= duration) this.dispose();
    },
    dispose() {
      if (this.done) return;
      this.done = true;
      boss?._skillFxs?.delete(effect);
      disposeFxTree(object);
    },
  });
  return boss ? trackBossFx(boss, effect) : effect;
}

function torusRing(radius, tube, color, opacity = 0.88) {
  return new THREE.Mesh(
    new THREE.TorusGeometry(radius, tube, 8, 44).rotateX(Math.PI / 2),
    glow(color, { opacity })
  );
}

// 1. Meteor models (Headmaster / armor / archmage dario_xmas)
export function buildBossMeteor(boss) {
  const group = new THREE.Group();
  const look = boss?.mapBoss?.look;
  if (look === 'armor') {
    group.name = 'boss-meteor-armor';
    const { holder } = effectProp('armor', 4.6);
    holder.rotation.x = Math.PI;
    const halo = torusRing(1.35, 0.12, '#ffae38', 0.9);
    group.add(holder, halo, haloSprite('#ff963a', 2.9, 0.85));
    group.userData.spin = (dt) => { holder.rotation.y += dt * 4.5; halo.rotation.z += dt * 3; };
  } else if (look === 'dario_xmas' || boss?.profileId === 'archmage') {
    group.name = 'boss-meteor-dario_xmas';
    const { holder, model } = effectProp('dario_xmas', 5.0, false);
    const field = model.getObjectByName('lockField');
    if (field) field.scale.setScalar(1.35);
    const halo = torusRing(1.45, 0.12, '#ff5c78', 0.9);
    group.add(holder, halo, haloSprite('#ff7e6e', 3.0, 0.85));
    group.userData.spin = (dt) => {
      holder.rotation.y += dt * 3.8;
      if (field) field.rotation.y += dt * 5;
      halo.rotation.z -= dt * 3.2;
    };
  } else {
    group.name = 'boss-meteor-arcane';
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 1), glow('#ff7a2a', { opacity: 0.95 }));
    const runeRing = torusRing(1.25, 0.11, '#a970ff', 0.88);
    const fins = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), glow('#ffe26a', { opacity: 0.92 }));
    fins.position.y = 0.7;
    group.add(core, runeRing, fins, haloSprite('#ff8a3a', 2.8, 0.88));
    group.userData.spin = (dt) => {
      core.rotation.x += dt * 7;
      core.rotation.y += dt * 5;
      runeRing.rotation.z += dt * 4;
    };
  }
  return group;
}

export function spawnMeteorImpact(boss, x, gy, z, R = 1.7) {
  const look = boss?.mapBoss?.look;
  const tint = look === 'armor' ? '#ffd34f' : look === 'dario_xmas' ? '#ff637c' : '#ff8a3a';
  const g = new THREE.Group();
  g.name = 'boss-meteor-impact';
  const ring = torusRing(R, 0.14, tint, 0.92);
  ring.position.y = 0.14;
  const shards = Array.from({ length: 5 }, (_, i) => {
    const m = new THREE.Mesh(
      look === 'armor' ? new THREE.BoxGeometry(0.32, 0.32, 0.32) : new THREE.OctahedronGeometry(0.28),
      glow(i % 2 ? tint : '#ffffff', { opacity: 0.92 })
    );
    g.add(m);
    return m;
  });
  g.add(ring);
  g.position.set(x, gy, z);
  spawnBossFx(boss, g, 0.45, (p, elapsed) => {
    ring.scale.setScalar(0.3 + p * 0.95);
    ring.material.opacity = (1 - p) * 0.92;
    for (const [i, s] of shards.entries()) {
      const a = (i / shards.length) * TAU;
      s.position.set(Math.cos(a) * p * R * 0.9, .34 + Math.sin(p * Math.PI) * 1.4, Math.sin(a) * p * R * 0.9);
      s.rotation.set(elapsed * 7, i, elapsed * 5);
      s.material.opacity = 1 - p;
    }
  });
}

// 2. Boss Stomp 3D Models
export function spawnBossStompModel(boss) {
  const look = boss?.mapBoss?.look;
  const g = new THREE.Group();
  g.name = `boss-stomp-${look ?? boss?.profileId ?? 'headmaster'}`;
  const radius = boss?.cfg?.stompRadius ?? 4.2;
  const color = look === 'armor' ? '#ffd24c' : look === 'xuewang' ? '#70e2ff' : look === 'dario_xmas' ? '#ff597a' : '#b47cff';
  const ring = torusRing(radius, 0.18, color, 0.92);
  ring.position.y = 0.18;
  g.add(ring);

  let heroProp = null;
  if (look === 'armor') {
    const { holder } = effectProp('armor', 6.5);
    holder.rotation.x = Math.PI;
    holder.position.y = 4.6;
    g.add(holder);
    heroProp = holder;
  }

  const spikes = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU;
    const m = new THREE.Mesh(
      look === 'xuewang' ? new THREE.ConeGeometry(0.3, 1.85, 5) : look === 'dario_xmas' ? new THREE.OctahedronGeometry(0.38) : new THREE.CylinderGeometry(0.18, 0.36, 1.65, 6),
      glow(i % 2 ? color : '#fff4b8', { opacity: 0.92 })
    );
    m.position.set(Math.cos(a) * radius * 0.65, 0.7, Math.sin(a) * radius * 0.65);
    g.add(m);
    return m;
  });

  g.position.copy(boss.body.pos);
  spawnBossFx(boss, g, 0.72, (p, elapsed) => {
    if (heroProp) {
      const slam = Math.min(1, p / 0.25);
      heroProp.position.y = 3.7 * (1 - slam * slam) + 3.42;
      heroProp.position.x = boss.aimDir.x * 2.08;
      heroProp.position.z = boss.aimDir.z * 2.08;
      heroProp.scale.setScalar(6.5 * (p > 0.65 ? Math.max(0.01, 1 - (p - 0.65) / 0.35) : 1));
    }
    ring.scale.setScalar(0.25 + p * 0.9);
    ring.material.opacity = (1 - p) * 0.92;
    for (const [i, s] of spikes.entries()) {
      const a = (i / spikes.length) * TAU;
      s.position.set(Math.cos(a) * (0.9 + p * radius * 0.85), .94 + Math.sin(p * Math.PI) * 1.4, Math.sin(a) * (0.9 + p * radius * 0.85));
      s.rotation.y = elapsed * 4;
      s.scale.setScalar(Math.max(0.05, 1 - p * 0.65));
      s.material.opacity = (1 - p) * 0.92;
    }
  });
}

// 3. Boss Spell Cast 3D Models (iceRink / shockPuddle / laser)
export function spawnBossSpellModel(boss, spell, targetPos) {
  if (!spell || spell.meteor || spell.id === 'anvil') return;
  const look = boss?.mapBoss?.look;
  const isChannel = !!spell.channel || spell.id === 'laser';
  const elIds = (spell.el ?? []).map((e) => e?.id ?? e);
  const isIce = spell.id === 'iceRink' || (elIds[0] === 'water' && elIds[1] === 'water');
  const isShock = spell.id === 'shockPuddle' || (elIds.includes('water') && elIds.includes('lightning'));

  if (isChannel) {
    const g = new THREE.Group();
    g.name = `boss-laser-prop-${look ?? boss?.profileId ?? 'headmaster'}`;
    let prop;
    if (look === 'armor') {
      prop = effectProp('armor', 5.8).holder;
      prop.rotation.x = Math.PI / 2;
    } else if (look === 'dario_xmas' || boss?.profileId === 'archmage') {
      const { holder, model } = effectProp('dario_xmas', 5.2, false);
      const f = model.getObjectByName('lockField');
      if (f) f.scale.setScalar(1.3);
      prop = holder;
    } else {
      prop = new THREE.Group();
      prop.add(torusRing(1.15, 0.12, '#ff8e38', 0.92), new THREE.Mesh(new THREE.OctahedronGeometry(0.55), glow('#ffe26a', { opacity: 0.95 })));
    }
    const muzzle = torusRing(.94, .078, '#ffd84b', .9);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.z = .7;
    g.add(prop, muzzle);
    const dur = spell.channel ?? 1.6;
    spawnBossFx(boss, g, dur, (p, elapsed) => {
      if (boss.channelT<=0) return true;
      const b = boss.body.pos;
      const d = boss.beamDir ?? boss.aimDir;
      g.position.set(b.x+d.x*2.5,b.y+boss.body.height*.7,b.z+d.z*2.5);
      g.rotation.y = Math.atan2(d.x, d.z);
      prop.rotation.z = Math.sin(elapsed*6)*.18;
      muzzle.rotation.y = elapsed*4;
      muzzle.scale.setScalar(0.85 + Math.sin(elapsed * 20) * 0.2);
      if (p > 0.85) g.scale.setScalar(Math.max(0.01, 1 - (p - 0.85) / 0.15));
    });
    return;
  }

  if (isIce || isShock) {
    const pos = targetPos ?? boss.aimPoint ?? boss.body.pos;
    const g = new THREE.Group();
    g.name = `boss-zone-prop-${look ?? (isIce ? 'ice' : 'shock')}`;
    let prop;
    let ringColor = isIce ? '#8ceeff' : '#ffe04b';
    if (look === 'xuewang') {
      prop = effectProp(isIce ? 'xuewang' : 'xuewang_ball', 6.8).holder;
      ringColor = isIce ? '#88efff' : '#4be6ff';
    } else if (look === 'dario_xmas' || boss?.profileId === 'archmage') {
      const { holder, model } = effectProp('dario_xmas', 6.2, false);
      const f = model.getObjectByName('lockField');
      if (f) f.scale.setScalar(1.3);
      prop = holder;
      ringColor = '#5fe0ff';
    } else {
      prop = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.15),
        new THREE.MeshStandardMaterial({ color: isIce ? '#9beeff' : '#ffdf42', roughness: 0.2, transparent: true, opacity: 0.9 })
      );
    }
    const r = spell.radius ?? 3.4;
    const ring = torusRing(r, 0.15, ringColor, 0.9);
    ring.position.y = 0.16;
    const shards = Array.from({ length: 6 }, () => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.42, 0.42),
        new THREE.MeshStandardMaterial({ color: isIce ? '#bdf4ff' : '#ffe65b', roughness: 0.15, transparent: true, opacity: 0.86 })
      );
      g.add(m);
      return m;
    });
    g.add(prop, ring);
    g.position.copy(pos);
    const originalScale = prop.scale.clone();
    spawnBossFx(boss, g, 0.95, (p, elapsed) => {
      const fall = Math.min(1, p / 0.35);
      prop.position.y = 7 * (1 - fall * fall) + (isIce ? 1.88 : 1.3);
      prop.rotation.y = elapsed * 3.5;
      const splat = p > 0.35 ? (p - 0.35) / 0.65 : 0;
      const squash = Math.sin(Math.min(1, splat * 2.2) * Math.PI);
      prop.scale.copy(originalScale);
      prop.scale.y *= 1-squash*.45;
      for (const [i, s] of shards.entries()) {
        s.visible = splat > 0;
        const a = (i / shards.length) * TAU;
        s.position.set(Math.cos(a) * splat * r * 0.85, 0.35 + Math.sin(splat * Math.PI) * 1.6, Math.sin(a) * splat * r * 0.85);
        s.rotation.set(elapsed * 6 + i, elapsed * 4, i);
        s.scale.setScalar(1 - splat * 0.7);
      }
      ring.scale.setScalar(0.25 + splat * 0.85);
      ring.material.opacity = (1 - splat) * 0.9;
      if (p > 0.72) prop.scale.multiplyScalar(Math.max(0.01, 1 - (p - 0.72) / 0.28));
    });
  }
}

// 4. Route Bosses (taffy_cat / maodie_maid / anon)
function buildSewnPalm(tint = '#ff74b8') {
  const g = new THREE.Group();
  const pinkMat = std(tint, { roughness: 0.45 });
  const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), pinkMat);
  palm.scale.set(1.2, 0.48, 1.35);
  g.add(palm);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.72, 4, 10), pinkMat);
    f.rotation.x = Math.PI / 2;
    f.position.set((i - 1.5) * 0.48, 0.04, 1.38 - Math.abs(i - 1.5) * 0.14);
    f.rotation.y = (1.5 - i) * 0.08;
    g.add(f);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.65, 4, 10), pinkMat);
  thumb.rotation.set(Math.PI / 2, 0.55, 0);
  thumb.position.set(-1.18, 0, 0.42);
  g.add(thumb);
  const patch = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 16), std('#fff4d8'));
  patch.position.y = 0.44;
  const stitchMat = std('#e63973');
  const stA = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.11), stitchMat);
  stA.position.y = 0.53;
  stA.rotation.y = Math.PI / 4;
  const stB = stA.clone();
  stB.rotation.y = -Math.PI / 4;
  const { holder } = effectProp('anon', 4.6);
  holder.position.set(0, 2.55, -0.4);
  g.add(patch, stA, stB, holder);
  return g;
}

const COPY_TINTS = { fire: '#ff682b', water: '#3cc9ff', lightning: '#ffe033', rock: '#b98c56' };
function copyColor(copy) {
  for (const [k, v] of Object.entries(COPY_TINTS)) if (copy?.includes?.(k)) return v;
  return '#a85bff';
}

export function createRouteBossWarnFx(boss) {
  const g = new THREE.Group();
  const skill = boss.skill;
  g.name = `route-boss-warn-${skill}`;
  let disposed = false;

  if (skill === 'charge') {
    const { holder } = effectProp('taffy_cat', 6.4);
    holder.position.set(0, 3.6, 0);
    const lane = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.08, 1), glow('#ff574a', { opacity: 0.48 }));
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.4, 4).rotateX(Math.PI / 2).scale(1,.08,1), glow('#ffe26a', { opacity: 0.9 }));
    arrow.position.y = 0.14;
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 1.0, 20).rotateX(Math.PI / 2), std('#fff8e6', { roughness: 0.42 }));
    cushion.visible = false;
    boss.env.physics.clipGround?.(lane.material);
    g.add(lane, arrow, cushion, holder);
    const chargePos = new THREE.Vector3();
    let rolling = 0;

    return {
      group: g,
      updateWarn(dt, p) {
        if (disposed) return;
        const from = boss.body.pos, to = boss.aimPoint;
        const dx = to.x - from.x, dz = to.z - from.z;
        const dist = boss.away ? Math.hypot(dx,dz)+3 : 19*1.9;
        const yaw = Math.atan2(dx, dz);
        lane.position.set(from.x + Math.sin(yaw)*dist*.5, .14, from.z + Math.cos(yaw)*dist*.5);
        lane.rotation.y = yaw;
        lane.scale.z = dist;
        lane.material.opacity = 0.35 + 0.3 * Math.sin(p * 18);
        const slide = Math.min(p,.97);
        arrow.position.set(from.x + dx * slide, 0.2, from.z + dz * slide);
        arrow.rotation.y = yaw;
        holder.position.set(from.x, 3.8 + Math.sin(p * Math.PI) * 0.5, from.z);
        holder.rotation.set(-0.7 - p * 0.45, yaw, Math.sin(p * 24) * 0.15);
      },
      startCharge() {
        if (disposed) return;
        lane.visible = arrow.visible = false;
        cushion.visible = true;
        this.updateCharge(0);
      },
      updateCharge(dt) {
        if (disposed) return;
        const b = boss.body;
        const yaw = b.drive.lengthSq() ? Math.atan2(b.drive.x,b.drive.z) : Math.atan2(boss.aimPoint.x-b.pos.x,boss.aimPoint.z-b.pos.z);
        rolling += dt;
        chargePos.set(b.pos.x+Math.sin(yaw)*1.52,b.pos.y+1.46,b.pos.z+Math.cos(yaw)*1.52);
        cushion.position.copy(chargePos);
        cushion.rotation.y = yaw;
        cushion.rotation.z = rolling * 10;
        holder.position.set(b.pos.x, b.pos.y + 3.2, b.pos.z);
        holder.rotation.set(0.75, yaw, Math.sin(rolling * 20) * 0.3);
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        disposeFxTree(g);
      },
    };
  }

  if (skill === 'suction') {
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 1.0, 3.6, 24, 1, true), glow('#2ad8db', { opacity: 0.28, side: THREE.DoubleSide }));
    funnel.position.y = 1.9;
    const dusters = [0, 1, 2].map(() => effectProp('maodie_maid', 5.4).holder);
    for (const d of dusters) g.add(d);
    const bubbles = Array.from({ length: 8 }, (_, i) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), glow(i % 2 ? '#c996ff' : '#a8f9ff', { opacity: 0.85 }));
      g.add(s);
      return s;
    });
    g.add(funnel);
    let clock = 0;
    return {
      group: g,
      updateWarn(dt) {
        if (disposed) return;
        clock += dt;
        g.position.copy(boss.body.pos);
        funnel.rotation.y = clock * 4.5;
        for (const [i, d] of dusters.entries()) {
          const a = clock * 5 + (i * TAU) / 3;
          d.position.set(Math.cos(a) * 3.1, 2.34 + Math.sin(clock * 6 + i) * 0.24, Math.sin(a) * 3.1);
          d.rotation.set(0.45, -a, Math.sin(clock * 15) * 0.3);
        }
        for (const [i, b] of bubbles.entries()) {
          const ph = (clock * 0.9 + i / bubbles.length) % 1;
          const a = clock * 4 + i * 1.4;
          const r = 6.2 * (1 - ph);
          b.position.set(Math.cos(a) * r, 0.8 + ph * 1.6, Math.sin(a) * r);
          b.scale.setScalar(1 - ph * 0.6);
        }
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        disposeFxTree(g);
      },
    };
  }

  // skill === 'copy' (anon: 缝线掌印 / 元素缝衣针)
  const copy = boss.copy;
  const tint = copy ? copyColor(copy) : '#f874b8';
  let actorProp;
  if (copy) {
    actorProp = new THREE.Group();
    const needle = new THREE.Mesh(new THREE.ConeGeometry(0.32, 3.8, 12), std('#eaf2fc', { metalness: 0.72, roughness: 0.2 }));
    needle.rotation.x = Math.PI;
    const threadGlow = torusRing(1.5, 0.14, tint, 0.92);
    threadGlow.position.y = 1.4;
    const { holder } = effectProp('anon', 5.2);
    holder.position.y = 2.3;
    actorProp.add(needle, threadGlow, holder);
  } else {
    actorProp = buildSewnPalm(tint);
  }
  const ring = torusRing(boss.radius ?? 2.8, 0.14, tint, 0.9);
  ring.position.y = 0.12;
  g.add(actorProp, ring);
  g.position.set(boss.aimPoint.x, 0.1, boss.aimPoint.z);

  return {
    group: g,
    updateWarn(dt, p) {
      if (disposed) return;
      g.position.set(boss.aimPoint.x, 0.1, boss.aimPoint.z);
      actorProp.position.y = 4.6 - p * 2.5;
      actorProp.rotation.y += dt * (copy ? 4.2 : 1.5);
      ring.scale.setScalar(0.85 + Math.sin(p * 16) * 0.1);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      disposeFxTree(g);
    },
  };
}

export function spawnRouteBossImpactFx(boss, center, radius = 3.2, copy = null) {
  const skill = boss.skill;
  const g = new THREE.Group();
  g.name = `route-boss-impact-${skill}`;

  if (skill === 'charge') {
    const mound = new THREE.Mesh(new THREE.SphereGeometry(2.0, 20, 14, 0, TAU, 0, Math.PI * 0.5), std('#fff8e6'));
    mound.scale.set(1, 0.65, 1);
    const { holder } = effectProp('taffy_cat', 6.4);
    holder.position.y = 2.6;
    const ring = torusRing(2.4, 0.15, '#ff80a8', 0.9);
    ring.position.y = 0.16;
    g.add(mound, holder, ring);
    g.position.copy(center).setY(0);
    spawnBossFx(boss, g, 0.65, (p, elapsed) => {
      const sq = Math.sin(Math.min(1, p * 2.2) * Math.PI);
      mound.scale.set(1 + sq * 0.45, 0.65 * (1 - sq * 0.45), 1 + sq * 0.45);
      holder.position.y = 2.76 + Math.sin(p * Math.PI) * 1.1;
      holder.rotation.z = elapsed * 4;
      ring.scale.set(.3+p*.95,.8,.3+p*.95);
      ring.material.opacity = (1 - p) * 0.9;
      if (p > 0.72) g.scale.setScalar(Math.max(0.01, 1 - (p - 0.72) / 0.28));
    });
  } else if (skill === 'suction') {
    const { holder } = effectProp('maodie', 9.5);
    holder.rotation.x = Math.PI * 0.5;
    holder.position.y = 4.2;
    const r1 = torusRing(radius, 0.18, '#2ad8db', 0.92);
    const r2 = torusRing(radius * 0.7, 0.12, '#c895ff', 0.88);
    r1.position.y = r2.position.y = 0.18;
    g.add(holder, r1, r2);
    g.position.copy(center).setY(0);
    spawnBossFx(boss, g, 0.75, (p) => {
      const slam = Math.min(1, p / 0.25);
      holder.position.y = 3.5 * (1 - slam * slam) + 1.44;
      const sq = p > 0.25 ? Math.sin(Math.min(1, (p - 0.25) / 0.35) * Math.PI) : 0;
      holder.scale.set(9.5 * (1 + sq * 0.35), 9.5 * (1 - sq * 0.4), 9.5 * (1 + sq * 0.35));
      r1.scale.setScalar(0.25 + p * 0.95);
      r2.scale.setScalar(0.2 + p * 1.0);
      r1.material.opacity = r2.material.opacity = (1 - p) * 0.9;
      if (p > 0.75) holder.scale.multiplyScalar(Math.max(0.01, 1 - (p - 0.75) / 0.25));
    });
  } else if (skill === 'copy') {
    const tint = copy ? copyColor(copy) : '#f874b8';
    const prop = copy
      ? new THREE.Mesh(new THREE.ConeGeometry(0.4, 3.6, 12), std('#eaf2fc', { metalness: 0.72 }))
      : buildSewnPalm(tint);
    if (copy) prop.rotation.x = Math.PI;
    const stA = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.8, 0.14, 0.28), glow(tint, { opacity: 0.92 }));
    stA.position.y = 0.16;
    stA.rotation.y = Math.PI / 4;
    const stB = stA.clone();
    stB.rotation.y = -Math.PI / 4;
    const ring = torusRing(radius, 0.15, tint, 0.92);
    ring.position.y = 0.16;
    g.add(prop, stA, stB, ring);
    g.position.copy(center).setY(0);
    spawnBossFx(boss, g, 0.68, (p) => {
      const slam = Math.min(1, p / 0.22);
      prop.position.y = 2.6 * (1 - slam * slam) + (copy ? 1.83 : .6);
      const sq = p > 0.22 ? Math.sin(Math.min(1, (p - 0.22) / 0.35) * Math.PI) : 0;
      prop.scale.set(1 + sq * 0.35, 1 - sq * 0.55, 1 + sq * 0.35);
      stA.material.opacity = stB.material.opacity = ring.material.opacity = (1 - p) * 0.92;
      ring.scale.setScalar(0.3 + p * 0.9);
      if (p > 0.74) g.scale.setScalar(Math.max(0.01, 1 - (p - 0.74) / 0.26));
    });
  }
}
