// 哥布林 / 正面挡火球与抛石、怕电的铁盾兵 / 刨地预警后直线冲锋的野猪 / 0.55 秒引信油桶史莱姆
import * as THREE from 'three';
import { Enemy } from './enemy.js';
import { goblinModel, shieldModel, boarModel, slimeModel } from './enemyModels.js';
import { swingBaton } from './goblinModels.js';
import { enemyFloor } from './enemyDetails.js';
import { spellCtx as ctx, hit } from '../spells.js';
import { explode, chest } from '../spells/core.js';
import { warningRing } from '../spells/models.js';
import { PHYSICS } from '../config.js';
import { createAura, updateIntro, endIntro, hover } from './champion.js';
import { octagonExtent, APOTHEM } from '../physics.js';

const tmp = new THREE.Vector3();
const rnd = (a, b) => a + (b - a) * Math.random();

export class Goblin extends Enemy {
  constructor(env, x, z) { super('goblin', env, x, z, goblinModel(enemyFloor(env))); }
  animate(dt, sp) { swingBaton(this, sp); }
}

export class ShieldSoldier extends Enemy {
  constructor(env, x, z, model=shieldModel(enemyFloor(env))) { super('shield', env, x, z, model); this.shieldOn = true; this.lostShield = null; }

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
      ctx.say(b, '格挡！', '#cfd6e6'); ctx.sfx('guard', b.pos);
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
    if (this.shieldOn && !this.blocksHit(h) && dmg > 0) ctx.sfx('rear', b.pos, { gap: 300 });
    return this.blocksHit(h) ? 0 : dmg;
  }

  dropShield() {
    if (!this.shieldOn) return;
    this.shieldOn = false;
    const s = this.m.shield;
    this.env.scene.attach(s); // 保留掉落瞬间的世界位置、朝向和缩放
    this.lostShield = { obj: s, vel: new THREE.Vector3(rnd(-3, 3), 6, rnd(-3, 3)), t: 0 };
    ctx.say(this.body, '盾…盾掉了！', '#cfd6e6'); ctx.sfx('shieldBreak', this.body.pos);
  }

  animate(dt) {
    const L = this.lostShield;
    if (!L) return;
    L.t += dt; L.vel.y -= 22 * dt;
    L.obj.position.addScaledVector(L.vel, dt); L.obj.rotation.x += dt * 9;
    if (L.obj.position.y < 0.1 && L.vel.y < 0) { L.obj.position.y = 0.1; L.vel.multiplyScalar(0.3); L.vel.y = Math.abs(L.vel.y); }
    if (L.t > 1.6) this.clearLostShield();
  }

  clearLostShield() {
    if (!this.lostShield) return;
    this.lostShield.obj.removeFromParent();
    this.lostShield.obj.geometry.dispose();
    this.lostShield = null;
  }

  remove() { this.clearLostShield(); super.remove(); }
}

export class Boar extends Enemy {
  constructor(env, x, z) { super('boar', env, x, z, boarModel(enemyFloor(env))); this.mode = 'roam'; this.modeT = 0; this.cdir = new THREE.Vector3(); this.rammed = new Set(); }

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
      if(this.monster&&[2,3].includes(this.monster.floor)&&!Number.isFinite(this.env.physics.groundAt(b.pos.x+this.cdir.x*1.35,b.pos.z+this.cdir.z*1.35))){
        b.drive.set(0,0,0);b.vel.multiplyScalar(.12);this.mode='dizzy';this.modeT=0;return;
      }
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
      this.playMonsterCue();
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
    m.yaw.rotation.x = 0;
    m.head.rotation.x = this.mode === 'charge' ? .35 : this.windT > 0 ? -.35 : 0;
    m.head.rotation.z = this.mode === 'dizzy' ? Math.sin(this.t * 10) * 0.3 : 0;
  }
}

export class Slime extends Enemy {
  constructor(env, x, z) { super('slime', env, x, z, slimeModel(enemyFloor(env))); this.fuse = 0; }
  modifyDamage(h, dmg) { if (h.fire || h.shock || h.laser || h.blast) this.ignite(); return dmg; }
  ignite() {
    if (this.fuse > 0 || this.dead) return;
    this.fuse = 0.55;
    ctx.say(this.body, '滋滋滋…', '#ff8a2a');
    this.playMonsterCue();
    ctx.sfx('fuse', this.body.pos);
  }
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
    this.m.blob.position.y = this.m.blob.scale.y - .01;
    this.m.yaw.rotation.x = this.windT > 0 ? -.16 : 0;
    const width = .42 * (1 + k * .4);
    this.m.barrel.scale.set(width, .42, width);
    if (k > 0 && Math.sin(k * k * 70) > 0) {
      this.m.barrelMat.emissive.set('#ff2a1a');
      this.m.barrelMat.emissiveIntensity = .9;
    }
    if (k > 0 && Math.random() < 0.7) this.env.particles.emit('spark', tmp.set(this.body.pos.x, this.body.pos.y + 1.0, this.body.pos.z), { count: 2 });
  }
}

// 哥布林头目：猛砸 + 跳砸 + 分段喊人 + 半血狂暴连砸；脚下金色光环，击退减半，抬手 / 跳砸时霸体，被推出岛外会浮空飘回（champion.js）
export class EliteGoblin extends Enemy {
  constructor(env, x, z) {
    super('elite', env, x, z, goblinModel(enemyFloor(env), 'elite'));
    this.cfg = { ...this.cfg }; // 狂暴会改移速 / 攻击间隔：复制一份，不动全局配置
    this.elite = true;
    this.body.knock = this.cfg.knock ?? 1;
    this.body.tenacity = this.cfg.tenacity ?? 0; // 韧性：控制时长减半
    this.rallyIdx = 0;
    this.rallyNow = false;
    this.frenzy = false;
    this.goFrenzy = false;
    this.combo = false;
    this.heroes = [];
    this.leap = null;
    this.leapCd = this.cfg.leap?.first ?? 2.5;
    this.intro = null;
    this.hovering = null;
    this.ring = warningRing(1);
    this.ring.visible = false;
    this.leapRing = warningRing(1);
    this.leapRing.visible = false;
    env.scene.add(this.ring, this.leapRing);
    this.aura = createAura(env.scene, [{ tex: 'outer', size: 3.4, color: '#ffc23a', rage: '#ff4a2a', spin: 0.5, opacity: 0.8 }]);
  }

  onHit(h) {
    super.onHit(h);
    if (this.dead || this.hp <= 0) return;
    // 在物理回调里只记一笔，下次 think 再刷怪 / 进狂暴（不在遍历刚体时改敌人列表）
    const at = this.cfg.rallyAt ?? [0.5];
    while (this.rallyIdx < at.length && this.hp <= this.maxHp * at[this.rallyIdx]) { this.rallyIdx++; this.rallyNow = true; }
    if (!this.frenzy && this.hp <= this.maxHp * (this.cfg.frenzyAt ?? 0)) this.goFrenzy = true;
  }

  control(dt, heroes) {
    if (this.dead) return;
    this.heroes = heroes ?? [];
    const b = this.body, step = Number.isFinite(dt) ? Math.min(0.1, Math.max(0, dt)) : 0;
    if (this.intro) { this.t += step; if (updateIntro(this, step, heroes)) return; }
    // 霸体：抬手 / 跳砸时推不动；变羊时随便推
    b.knock = b.statuses.sheep > 0 ? 1 : this.windT > 0 || this.leap ? 0 : this.cfg.knock ?? 1;
    // 工坊跳砸的正常弧线会经过无支撑区域，低于桥面才按坠落返场。
    const crossing = this.env.physics.landing && this.leap?.phase === 'air' && b.pos.y >= 0;
    if (!crossing && !this.pendingDeath && !b.fallen && hover(this, step)) { this.interrupt(); return; }
    // 跳砸在空中：落地前不吃硬直（落到人旁边撞一下也照样砸下去）
    if (this.leap?.phase === 'air' && !this.pendingDeath && !b.fallen && b.pos.y > -6) { this.t += step; b.stun = 0; this.updateLeap(step); return; }
    super.control(dt, heroes);
  }

  interrupt() {
    super.interrupt();
    this.combo = false;
    if (this.leap) { this.leap = null; this.leapRing.visible = false; }
  }

  think(dt, heroes) {
    const b = this.body, L = this.cfg.leap;
    if (this.goFrenzy) this.enterFrenzy();
    if (this.rallyNow) { this.rallyNow = false; this.rally(); }
    this.leapCd -= dt;
    if (this.leap) { this.updateLeap(dt); return; }
    // 离目标远：跳过去砸，不让人一直风筝
    const t = this.windT > 0 ? null : this.pickTarget(heroes);
    if (L && t && this.leapCd <= 0 && b.grounded) {
      const d = Math.hypot(t.body.pos.x - b.pos.x, t.body.pos.z - b.pos.z);
      if (d >= L.min && d <= L.max) { this.startLeap(t); return; }
    }
    super.think(dt, heroes);
  }

  startLeap(t) {
    const b = this.body, lim = APOTHEM - 2;
    const dx0 = t.body.pos.x - b.pos.x, dz0 = t.body.pos.z - b.pos.z, d0 = Math.hypot(dx0, dz0) || 1;
    let x = t.body.pos.x - (dx0 / d0) * 1.1, z = t.body.pos.z - (dz0 / d0) * 1.1; // 落在目标身前，不砸到头顶上
    const ext = octagonExtent(x, z);
    if (!this.env.physics.landing && ext > lim) { x *= lim / ext; z *= lim / ext; }
    if (this.env.physics.landing) ({x,z}=this.env.physics.landing({x,z},1.5));
    this.leap = { phase: 'crouch', t: 0, x, z };
    this.windT = 0;
    this.leapCd = this.cfg.leap.cd;
    b.drive.set(0, 0, 0);
    ctx.say(b, '看我跳砸！', '#ffb347');
    this.playMonsterCue('warn');
  }

  updateLeap(dt) {
    const L = this.cfg.leap, b = this.body, p = this.leap;
    p.t += dt;
    b.drive.set(0, 0, 0);
    if (p.phase === 'crouch') {
      this.yaw = Math.atan2(p.x - b.pos.x, p.z - b.pos.z);
      if (p.t < L.warn) return;
      // 起跳：按 air 秒落到落点算初速度（空中阻力会吃掉一点，水平速度略微放大）
      const T = L.air, dx = p.x - b.pos.x, dz = p.z - b.pos.z;
      b.vel.set((dx / T) * 1.06, -0.5 * PHYSICS.gravity * T, (dz / T) * 1.06);
      b.grounded = false;
      p.phase = 'air';
      p.t = 0;
      ctx.sfx('eliteJump', b.pos);
      return;
    }
    if ((b.grounded && p.t > 0.15) || p.t > 2) {
      this.leap = null;
      this.leapRing.visible = false;
      ctx.sfx('eliteFall', b.pos);
      this.slam(L.radius, L.dmg, 9);
      this.attackT = Math.max(this.attackT, 0.6);
    }
  }

  enterFrenzy() {
    this.goFrenzy = false;
    this.frenzy = true;
    const f = this.cfg.frenzy ?? {}, b = this.body;
    this.cfg.speed *= f.speed ?? 1;
    this.cfg.attackCd *= f.attackCd ?? 1;
    ctx.say(b, `${this.name}暴怒了！`, '#ff5a3a');
    this.env.particles.emit('burst', tmp.set(b.pos.x, b.pos.y + 1, b.pos.z), { color: '#ff5a3a', count: 30, size: 0.15 });
    ctx.sfx('eliteRage', b.pos);
    ctx.shake(0.3);
  }

  rally() {
    const n = this.cfg.rallyCount ?? 2, limit = APOTHEM - 1.2;
    for (let i = 0; i < n; i++) {
      const a = this.yaw + Math.PI + (i - (n - 1) / 2) * 1.0;
      let x = this.body.pos.x + Math.sin(a) * 1.8, z = this.body.pos.z + Math.cos(a) * 1.8;
      const ext = octagonExtent(x, z);
      if (ext > limit) { x *= limit / ext; z *= limit / ext; }
      this.env.spawnEnemy?.('goblin', x, z);
      this.env.particles.emit('burst', tmp.set(x, 0.6, z), { color: '#a55bff', count: 16, size: 0.12 });
    }
    ctx.say(this.body, '小的们，上！', '#ffb347');
    ctx.sfx('portal', this.body.pos);
  }

  // 猛砸：不只打目标，圈内所有英雄都挨
  slam(R = this.cfg.slamRadius, dmg = this.cfg.dmg, push = 8) {
    const b = this.body;
    for (const t of this.heroes ?? []) {
      if (t?.state !== 'alive' || t.body.fallen) continue;
      const dx = t.body.pos.x - b.pos.x, dz = t.body.pos.z - b.pos.z, d = Math.hypot(dx, dz);
      if (d > R + t.body.radius || Math.abs(t.body.pos.y - b.pos.y) > 1.4) continue;
      const k = 1 / (d || 1);
      hit(t.body, { by: b, dmg, heavy: true, impulse: tmp.set(dx * k * push, 5, dz * k * push), stun: 0.55, spell: 'elite-slam' });
    }
    this.env.particles.emit('dust', b.pos);
    this.env.particles.emit('burst', tmp.set(b.pos.x, b.pos.y + 0.2, b.pos.z), { color: '#c9a36a', count: 22, size: 0.14 });
    this.env.particles.emit('ring', tmp.set(b.pos.x, b.pos.y + 0.05, b.pos.z), { color: '#ffc94a' });
    ctx.shake(0.3);
    ctx.sfx('bonk', b.pos);
  }

  strike() {
    this.slam();
    // 狂暴：紧接着再砸一下
    if (this.frenzy && !this.combo) { this.combo = true; this.windT = 0.32; }
    else this.combo = false;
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
    const p = this.leap;
    this.leapRing.visible = !!p;
    if (p) {
      const g = this.env.physics.groundAt(p.x, p.z);
      this.leapRing.position.set(p.x, (Number.isFinite(g) ? g : 0) + 0.06, p.z);
      this.leapRing.scale.setScalar(this.cfg.leap.radius);
      this.leapRing.userData.mat.opacity = 0.55 + Math.sin(this.t * 25) * 0.3;
    }
    const g = this.env.physics.groundAt(this.renderPos.x, this.renderPos.z);
    this.aura.group.visible = Number.isFinite(g);
    if (this.aura.group.visible) this.aura.update(dt, this.renderPos.x, this.renderPos.z, g, this.frenzy);
  }

  animate(dt, sp) { swingBaton(this, sp); }

  remove() {
    super.remove();
    endIntro(this);
    this.ring.removeFromParent();
    this.leapRing.removeFromParent();
    this.aura.group.removeFromParent();
    if (this.ringDisposed) return;
    this.ringDisposed = true;
    this.aura.dispose();
    const mats = new Set();
    for (const r of [this.ring, this.leapRing]) r.traverse((o) => { o.geometry?.dispose(); if (o.material) mats.add(o.material); });
    for (const m of mats) m.dispose();
  }
}

export const ENEMY_CLASSES = { goblin: Goblin, shield: ShieldSoldier, boar: Boar, slime: Slime, elite: EliteGoblin };
