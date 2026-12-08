// 哥布林 / 正面挡火球与抛石、怕电的铁盾兵 / 刨地预警后直线冲锋的野猪 / 0.55 秒引信油桶史莱姆
import * as THREE from 'three';
import { Enemy } from './enemy.js';
import { goblinModel, shieldModel, boarModel, slimeModel } from './enemyModels.js';
import { spellCtx as ctx, hit } from '../spells.js';
import { explode, chest } from '../spells/core.js';
import { warningRing } from '../spells/models.js';
import { octagonExtent, APOTHEM } from '../physics.js';

const tmp = new THREE.Vector3();
const rnd = (a, b) => a + (b - a) * Math.random();

export class Goblin extends Enemy {
  constructor(env, x, z) { super('goblin', env, x, z, goblinModel()); }
  animate(dt, sp) {
    this.m.arm.rotation.x = this.windT > 0 ? -2.2 : Math.sin(this.t * 12) * 0.4 * Math.min(1, sp / 2);
    this.m.head.rotation.z = Math.sin(this.t * 7) * 0.12;
  }
}

export class ShieldSoldier extends Enemy {
  constructor(env, x, z) { super('shield', env, x, z, shieldModel()); this.shieldOn = true; this.lostShield = null; }

  // core.hit 必须在状态和冲量之前调用；返回 true 表示整次命中被盾吸收。
  blocksHit(h) {
    const b = this.body, s = b.statuses;
    if (this.dead || !this.shieldOn || s.sheep > 0 || s.squashed > 0 || s.shock > 0 || h.shock || h.laser || h.squash) return false;
    if (h.spell === 'rock+rock' || h.spell === 'overload-anvil') return false;
    if (!(h.fire || h.spell === 'rock') || (h.blast && h.spell !== 'fire+fire')) return false;
    let dx, dz;
    if (h.origin) { dx = h.origin.x - b.pos.x; dz = h.origin.z - b.pos.z; }
    else if (h.impulse && Math.hypot(h.impulse.x, h.impulse.z) > 1e-5) { dx = -h.impulse.x; dz = -h.impulse.z; }
    else if (h.by) { dx = h.by.pos.x - b.pos.x; dz = h.by.pos.z - b.pos.z; }
    else return false;
    const d = Math.hypot(dx, dz);
    if (d < 1e-5 || (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / d <= 0.25) return false;
    if (this.now() - (this.blockedAt ?? -Infinity) >= 0.12) {
      this.blockedAt = this.now();
      this.env.particles.emit('spark', tmp.set(b.pos.x + Math.sin(this.yaw) * 0.5, b.pos.y + 0.6, b.pos.z + Math.cos(this.yaw) * 0.5), { count: 14, color: '#ffffff' });
      ctx.say(b, '格挡！', '#cfd6e6'); ctx.sfx('clang', b.pos);
    }
    return true;
  }

  modifyDamage(h, dmg) {
    const b = this.body;
    if (h.shock) {
      if (this.shieldOn) this.dropShield();
      if (h.spell !== 'armor') {
        for (const o of [...this.env.physics.bodies]) {
          const actor = o.userData.actor;
          if (o === b || actor?.team !== 'enemy' || actor.dead || actor.hp <= 0 || o.fallen) continue;
          if (Math.hypot(o.pos.x - b.pos.x, o.pos.z - b.pos.z) > 2.6 || Math.abs(o.pos.y - b.pos.y) > 1.5) continue;
          ctx.arcs.zap(chest(b, tmp), chest(o, new THREE.Vector3()), { width: 0.05, life: 0.18 });
          hit(o, { by: h.by, dmg: 1, shock: true, spell: 'armor' });
        }
      }
      return dmg * 2;
    }
    return this.blocksHit(h) ? 0 : dmg;
  }

  dropShield() {
    if (!this.shieldOn) return;
    this.shieldOn = false;
    const s = this.m.shield;
    this.env.scene.attach(s); // 保留掉落瞬间的世界位置、朝向和缩放
    this.lostShield = { obj: s, vel: new THREE.Vector3(rnd(-3, 3), 6, rnd(-3, 3)), t: 0 };
    ctx.say(this.body, '盾…盾掉了！', '#cfd6e6'); ctx.sfx('clang', this.body.pos);
  }

  animate(dt) {
    const L = this.lostShield;
    if (!L) return;
    L.t += dt; L.vel.y -= 22 * dt;
    L.obj.position.addScaledVector(L.vel, dt); L.obj.rotation.x += dt * 9;
    if (L.obj.position.y < 0.1 && L.vel.y < 0) { L.obj.position.y = 0.1; L.vel.multiplyScalar(0.3); L.vel.y = Math.abs(L.vel.y); }
    if (L.t > 1.6) { L.obj.removeFromParent(); this.lostShield = null; }
  }

  remove() { this.lostShield?.obj.removeFromParent(); this.lostShield = null; super.remove(); }
}

export class Boar extends Enemy {
  constructor(env, x, z) { super('boar', env, x, z, boarModel()); this.mode = 'roam'; this.modeT = 0; this.cdir = new THREE.Vector3(); this.rammed = new Set(); }

  interrupt() {
    super.interrupt();
    if (this.mode === 'paw' || this.mode === 'charge') { this.mode = 'dizzy'; this.modeT = 0; }
  }

  think(dt, heroes) {
    const b = this.body, c = this.cfg;
    this.modeT += dt;
    if (this.mode === 'paw') {
      b.drive.set(0, 0, 0);
      if (this.target?.state === 'alive') this.cdir.set(this.target.body.pos.x - b.pos.x, 0, this.target.body.pos.z - b.pos.z).normalize();
      if (Math.random() < dt * 14) this.env.particles.emit('dust', b.pos);
      if (this.modeT >= c.paw) { this.mode = 'charge'; this.modeT = 0; this.rammed.clear(); ctx.sfx('charge', b.pos); }
      return;
    }
    if (this.mode === 'charge') {
      // 直线冲锋不避崖；冰面的收敛速率仍由统一物理处理。
      b.drive.set(this.cdir.x * c.chargeSpeed, 0, this.cdir.z * c.chargeSpeed);
      if (Math.random() < dt * 20) this.env.particles.emit('dust', b.pos);
      for (const o of [...this.env.physics.bodies]) {
        if (o === b || this.rammed.has(o) || o.fallen || o.userData.actor?.dead) continue;
        if (Math.hypot(o.pos.x - b.pos.x, o.pos.z - b.pos.z) > b.radius + o.radius + 0.25 || Math.abs(o.pos.y - b.pos.y) > 1.2) continue;
        this.rammed.add(o);
        hit(o, { by: b, dmg: o.userData.actor?.team === 'enemy' ? 0 : c.dmg, heavy: true, impulse: tmp.set(this.cdir.x * 14 * Math.max(1, o.mass * 0.7), 6, this.cdir.z * 14 * Math.max(1, o.mass * 0.7)), stun: 0.8, spell: 'boar' });
        ctx.shake(0.2); ctx.sfx('bonk', o.pos);
      }
      if (this.modeT >= c.chargeTime || this.env.physics.staticHit(tmp.set(b.pos.x + this.cdir.x * 0.7, b.pos.y + 0.5, b.pos.z + this.cdir.z * 0.7), 0.3)) {
        this.mode = 'dizzy'; this.modeT = 0; b.drive.set(0, 0, 0);
      }
      return;
    }
    if (this.mode === 'dizzy') { b.drive.set(0, 0, 0); if (this.modeT > 1.1) { this.mode = 'roam'; this.modeT = 0; } return; }
    const target = this.pickTarget(heroes);
    if (!target) { b.drive.set(0, 0, 0); return; }
    const d = Math.hypot(target.body.pos.x - b.pos.x, target.body.pos.z - b.pos.z);
    if (d < c.chargeRange && this.modeT > 1.2) {
      this.mode = 'paw'; this.modeT = 0;
      this.cdir.set(target.body.pos.x - b.pos.x, 0, target.body.pos.z - b.pos.z).normalize();
      ctx.say(b, '哼哧！', '#ff6a5a'); return;
    }
    super.think(dt, heroes);
  }

  animate(dt, sp) {
    const m = this.m;
    m.alert.visible = this.mode === 'paw';
    if (m.alert.visible) { m.alert.scale.setScalar(1 + Math.sin(this.t * 30) * 0.15); m.alert.quaternion.copy(ctx.camera?.quaternion ?? m.alert.quaternion); }
    const run = this.mode === 'charge' ? 2.2 : this.mode === 'paw' ? 1.5 : Math.min(1, sp / 2);
    m.legs.forEach((l, i) => (l.rotation.x = Math.sin(this.t * (this.mode === 'charge' ? 26 : 14) + (i % 2) * Math.PI) * 0.6 * run));
    if (this.mode === 'paw') m.legs[0].rotation.x = Math.sin(this.t * 30) * 0.9;
    m.head.rotation.x = this.mode === 'charge' ? 0.35 : 0;
    m.head.rotation.z = this.mode === 'dizzy' ? Math.sin(this.t * 10) * 0.3 : 0;
  }
}

export class Slime extends Enemy {
  constructor(env, x, z) { super('slime', env, x, z, slimeModel()); this.fuse = 0; }
  modifyDamage(h, dmg) { if (h.fire || h.shock || h.laser || h.blast) this.ignite(); return dmg; }
  ignite() { if (this.fuse <= 0 && !this.dead) { this.fuse = 0.55; ctx.say(this.body, '滋滋滋…', '#ff8a2a'); ctx.sfx('fuse', this.body.pos); } }
  die(cause, by) {
    if (this.dead) return;
    if (cause === 'cliff' || this.boomed) return super.die(cause, by);
    this.ignite(); this.dyingBy = by;
  }

  control(dt, heroes) {
    if (this.dead) return;
    dt = Number.isFinite(dt) ? THREE.MathUtils.clamp(dt, 0, 0.1) : 0;
    if (this.body.fallen || this.body.pos.y < -6) { super.die('cliff'); return; }
    this.resolveDeath();
    if (this.body.statuses.burn > 0) this.ignite();
    if (this.fuse > 0) {
      this.t += dt; this.fuse -= dt; this.body.drive.set(0, 0, 0);
      if (this.fuse <= 0) {
        const p = new THREE.Vector3(this.body.pos.x, this.body.pos.y + 0.5, this.body.pos.z);
        const by = this.dyingBy ?? this.credit();
        this.boomed = true;
        super.die('damage', by);
        explode(p, { by: by?.body ?? null, radius: 3.2, power: 13, lift: 11, dmg: 2, spell: 'barrel', shake: 0.6 });
        ctx.sfx('boom', p);
      }
      return;
    }
    super.control(dt, heroes);
  }

  animate() {
    const k = this.fuse > 0 ? 1 - this.fuse / 0.55 : 0;
    this.m.blob.scale.set(0.46 * (1 + Math.sin(this.t * 6) * 0.05 + k * 0.3), 0.38 * (1 - Math.sin(this.t * 6) * 0.05 + k * 0.2), 0.46 * (1 + k * 0.3));
    this.m.barrel.scale.setScalar(0.42 * (1 + k * 0.4));
    this.m.barrelMat.emissive.set(k > 0 && Math.sin(k * k * 70) > 0 ? '#ff2a1a' : '#000000');
    this.m.barrelMat.emissiveIntensity = k > 0 ? 0.9 : 0;
    if (k > 0 && Math.random() < 0.7) this.env.particles.emit('spark', tmp.set(this.body.pos.x, this.body.pos.y + 1.0, this.body.pos.z), { count: 2 });
  }
}

// 精英「哥布林头目」：大一号、戴金冠；抬手（脚下红圈预警）后原地猛砸，圈内英雄全挨 2 点并被震开；第一次掉到半血时喊来两只哥布林
function eliteModel() {
  const m = goblinModel();
  m.yaw.scale.setScalar(1.55);
  const gold = m.mat('#f2c14e', { emissive: '#7a5a10', emissiveIntensity: 0.25 });
  m.add(m.head, new THREE.CylinderGeometry(0.2, 0.23, 0.1, 10), gold, 0, 0.23, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    m.add(m.head, new THREE.ConeGeometry(0.045, 0.14, 4), gold, Math.sin(a) * 0.19, 0.34, Math.cos(a) * 0.19);
  }
  return m;
}

export class EliteGoblin extends Enemy {
  constructor(env, x, z) {
    super('elite', env, x, z, eliteModel());
    this.elite = true;
    this.rallied = false;
    this.rallyNow = false;
    this.heroes = [];
    this.ring = warningRing(1);
    this.ring.visible = false;
    env.scene.add(this.ring);
  }

  onHit(h) {
    super.onHit(h);
    // 在物理回调里只记一笔，下次 think 再刷怪（不在遍历刚体时改敌人列表）
    if (!this.rallied && !this.dead && this.hp > 0 && this.hp <= this.maxHp / 2) { this.rallied = true; this.rallyNow = true; }
  }

  think(dt, heroes) {
    this.heroes = heroes;
    if (this.rallyNow) {
      this.rallyNow = false;
      const n = this.cfg.rallyCount ?? 2, limit = APOTHEM - 1.2;
      for (let i = 0; i < n; i++) {
        const a = this.yaw + Math.PI + (i - (n - 1) / 2) * 1.2;
        let x = this.body.pos.x + Math.sin(a) * 1.8, z = this.body.pos.z + Math.cos(a) * 1.8;
        const ext = octagonExtent(x, z);
        if (ext > limit) { x *= limit / ext; z *= limit / ext; }
        this.env.spawnEnemy?.('goblin', x, z);
        this.env.particles.emit('burst', tmp.set(x, 0.6, z), { color: '#a55bff', count: 16, size: 0.12 });
      }
      ctx.say(this.body, '小的们，上！', '#ffb347');
      ctx.sfx('portal', this.body.pos);
    }
    super.think(dt, heroes);
  }

  // 猛砸：不只打目标，圈内所有英雄都挨
  strike() {
    const b = this.body, c = this.cfg;
    for (const t of this.heroes ?? []) {
      if (t?.state !== 'alive' || t.body.fallen) continue;
      const dx = t.body.pos.x - b.pos.x, dz = t.body.pos.z - b.pos.z, d = Math.hypot(dx, dz);
      if (d > c.slamRadius + t.body.radius || Math.abs(t.body.pos.y - b.pos.y) > 1.4) continue;
      const k = 1 / (d || 1);
      hit(t.body, { by: b, dmg: c.dmg, heavy: true, impulse: tmp.set(dx * k * 8, 5, dz * k * 8), stun: 0.55, spell: 'elite-slam' });
    }
    this.env.particles.emit('dust', b.pos);
    this.env.particles.emit('burst', tmp.set(b.pos.x, b.pos.y + 0.2, b.pos.z), { color: '#c9a36a', count: 22, size: 0.14 });
    ctx.shake(0.3);
    ctx.sfx('bonk', b.pos);
  }

  update(dt) {
    super.update(dt);
    if (this.dead) return;
    const on = this.windT > 0;
    this.ring.visible = on;
    if (on) {
      this.ring.position.set(this.renderPos.x, this.renderPos.y + 0.06, this.renderPos.z);
      this.ring.scale.setScalar(this.cfg.slamRadius);
      this.ring.userData.mat.opacity = 0.55 + Math.sin(this.t * 25) * 0.25;
    }
  }

  animate(dt, sp) {
    this.m.arm.rotation.x = this.windT > 0 ? -2.6 : Math.sin(this.t * 10) * 0.4 * Math.min(1, sp / 2);
    this.m.head.rotation.z = Math.sin(this.t * 5) * 0.1;
  }

  remove() {
    super.remove();
    this.ring.removeFromParent();
    if (this.ringDisposed) return;
    this.ringDisposed = true;
    const mats = new Set();
    this.ring.traverse((o) => { o.geometry?.dispose(); if (o.material) mats.add(o.material); });
    for (const m of mats) m.dispose();
  }
}

export const ENEMY_CLASSES = { goblin: Goblin, shield: ShieldSoldier, boar: Boar, slime: Slime, elite: EliteGoblin };
