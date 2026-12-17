// 英雄基类（玩家师父 / 学徒阿呆共用）：圆柱刚体 + 法师模型 + 状态干扰移动 + 施法 / 过载 + 血量 / 倒地 / 坠崖 / 被拉起
import * as THREE from 'three';
import { PLAYER, ISLAND, COMBAT } from '../config.js';
import { createBody } from '../physics.js';
import { WizardVisual } from './wizard.js';
import { fitBattleModel } from './battleSize.js';
import { LightPillar } from './pillar.js';
import { DownedFx } from './downedFx.js';
import { sheepDrive } from './sheep.js';
import { castSpell, spellReady, overload, spellCtx as ctx } from '../spells.js';
import { resetTalents, reactToDamage, talentSpeed } from '../studentTalents.js';

const tmp = new THREE.Vector3();
const tmp2 = new THREE.Vector3();

export class Hero {
  static rules = 'sandbox'; // sandbox：坠崖原地光柱重生；combat：坠崖后在中央倒地等队友拉

  constructor({ scene, physics, particles, slots, name, voice, team = 'player', kind = 'player', visual = {}, visualKey = null, spawn = ISLAND.spawn }) {
    Object.assign(this, { scene, physics, particles, slots, name, voice, team, spawn, perks: {}, role: null });
    this.body = createBody({ type: kind, x: spawn.x, y: 0, z: spawn.z, radius: PLAYER.radius, height: PLAYER.height, mass: PLAYER.mass, restitution: 0, userData: { actor: this } });
    physics.add(this.body);
    this.setVisual(visualKey, visual);
    this.ownFx = true;
    this.pillar = new LightPillar(scene);
    this.downFx = new DownedFx(scene);
    this.hp = this.maxHp = COMBAT.heroHp;
    this.invuln = 0;
    this.friendlyInvuln = 0;
    this.state = 'alive'; // alive | falling | respawning | downed
    this.fallTimer = 0;
    this.respawnT = 0;
    this.overloadT = 0;
    this.reviveProgress = 0;
    this.reviveHeld = false;
    this.reviveBy = null; // 正在拉自己的队友，HUD 用来显示“谁在救你”
    this.moveDir = new THREE.Vector3();
    this.aimPoint = new THREE.Vector3(spawn.x, 0, spawn.z + 3);
    this.aimDir = new THREE.Vector3(0, 0, 1);
    this.aimY = 0;
    this.speedMul = 1;
    this.dashT = 0; // 冲刺冷却剩余
    this.energy = 0; // 大招能量（ultimates.js）
    this.ultLock = 0; // 放完大招后不回能的剩余秒数
    this.renderPos = new THREE.Vector3().copy(this.body.pos);
    this.wobble = Math.random() * 10;
    slots.on('change', (list) => this.visual.setSlots(list));
    slots.on('overload', () => this.startOverload());
    this.subscriptions = [
      physics.on('cliff', ({ body }) => { if (body === this.body && this.state !== 'falling') this.fall(); }),
      physics.on('land', ({ body, impact }) => { if (body === this.body) this.visual.kick('land', impact); }),
      physics.on('bounce', ({ body }) => { if (body === this.body) this.visual.kick('land', 6); }),
    ];
  }

  detach() {
    for (const unsubscribe of this.subscriptions.splice(0)) unsubscribe();
    this.visual.aim.group.removeFromParent();
  }

  get downed() { return this.state === 'downed'; }
  get active() { return this.state === 'alive'; }

  // 套用角色表（roles.js）：名字、声音、统计编号、特长、出生点；外观不同时换一套法师模型（AI 队友不显示瞄准圈）
  applyRole(role, { aimRing = true } = {}) {
    this.role = role;
    resetTalents(this);
    this.body.knock = role.perks?.knock ?? 1;
    this.body.tenacity = role.perks?.tenacity ?? 0;
    Object.assign(this, { name: role.name, shortName: role.shortName, voice: role.voice, statsId: role.statsId, perks: role.perks ?? {} });
    this.hp = this.maxHp = role.hp ?? COMBAT.heroHp; // 每个角色生命上限不同（roles.js 的 hp）
    if (role.spawn) this.spawn = role.spawn;
    const key = role.look ?? role.id;
    if (this.visualKey !== key) this.setVisual(key, { ...role.visual, aimRing });
  }

  setVisual(key, opts = {}) {
    this.visual?.dispose();
    this.visualKey = key;
    this.visual = new WizardVisual(this.scene, this.particles, opts);
    this.visualRoot = this.visual.m.root;
    this.labelAnchor = fitBattleModel(this.visual.m);
    this.visual.setSlots(this.slots.list);
  }

  canAct() {
    const s = this.body.statuses;
    return this.state === 'alive' && !this.slots.locked && s.squashed <= 0 && s.shock <= 0 && s.sheep <= 0;
  }

  computeAimDir() {
    this.aimDir.subVectors(this.aimPoint, this.body.pos);
    this.aimDir.y = this.airAim ? Math.max(0, this.aimDir.y - this.body.height * 0.7) : 0;
    if (this.aimDir.lengthSq() < 1e-4) this.aimDir.set(0, 0, 1);
    return this.aimDir.normalize();
  }

  castOrigin(out) {
    const { crystal, yaw } = this.visual.m;
    crystal.getWorldPosition(out);
    yaw.worldToLocal(out);
    return out.divide(yaw.scale).applyMatrix4(yaw.matrixWorld);
  }

  tryCast(mode) {
    if (!this.canAct()) return false;
    if (!spellReady(this, this.slots.list)) { ctx.say(this.body, '冷却中…', '#cccccc'); return false; }
    this.computeAimDir();
    const ok = castSpell(this, this.slots.take(), mode, this.aimDir);
    this.visual.kick(mode === 'nova' ? 'nova' : 'recoil');
    if (ok) ctx.sfx('gibberish', this.body.pos, { voice: this.voice, n: 2 + Math.floor(Math.random() * 3) });
    return ok;
  }

  startOverload() {
    if (this.state !== 'alive') { this.slots.clear(); return; }
    this.overloadT = PLAYER.overloadTime;
    this.visual.kick('overload');
  }

  // 过载炸膛："噗"地一团黑烟震退一步，随后随机触发一种过载惩罚
  finishOverload() {
    const b = this.body;
    tmp.set(b.pos.x, b.pos.y + 0.6, b.pos.z);
    this.particles.emit('smoke', tmp, { count: 30, size: 0.42, speed: 1.6 });
    this.particles.emit('burst', tmp, { color: '#ffb35a', count: 14, size: 0.16 });
    this.particles.emit('spark', tmp, { count: 16 });
    this.computeAimDir();
    this.physics.applyImpulse(b, tmp2.set(-this.aimDir.x * 3, 2.5, -this.aimDir.z * 3), 0.35);
    this.visual.kick('boom');
    this.slots.clear();
    overload(this);
  }

  onHit(h) {
    if (this.state === 'falling') return;
    if (h.blast || h.heavy) this.visual.kick('boom');
    let dmg = h.dmg ?? 0;
    // 同阵营其他角色的误伤减半后向上取整；每位受击者共用两秒友伤保护，击退和状态已由 hit 结算。
    const from = h.by?.userData?.actor;
    const friendly = from && from !== this && from.team === this.team;
    if (dmg > 0 && friendly) dmg = Math.ceil(dmg * (COMBAT.friendlyFireScale ?? 1));
    if (dmg <= 0 || Hero.rules !== 'combat' || this.state === 'downed' || this.invuln > 0 || (friendly && this.friendlyInvuln > 0)) return;
    if (friendly) this.friendlyInvuln = COMBAT.friendlyFireInvuln;
    const protection = this.campaignPerks?.hitProtection ?? COMBAT.invuln;
    // 石甲护盾先扣（spells/single.js 的 stoneShield）；挡下后照样给无敌时间，一击不会同时打掉护盾又扣心
    if ((this.shield ?? 0) > 0) {
      const soak = Math.min(this.shield, dmg);
      this.shield -= soak;
      dmg -= soak;
      this.invuln = protection;
      ctx.sfx(this.shield <= 0 ? 'shieldBreak' : 'block', this.body.pos);
      ctx.events.emit('shieldHit', { victim: this, by: h.by ?? null, soaked: soak, broken: this.shield <= 0 });
      if (this.shield <= 0) ctx.say(this.body, '石甲碎了！', '#d9ccb4');
      if (dmg <= 0) return;
    }
    const dealt = Math.min(this.hp, dmg);
    if (this.role?.look) this.visual.kick('hurt');
    this.hp = Math.max(0, this.hp - dmg);
    reactToDamage(this, from);
    this.invuln = protection;
    ctx.events.emit('damage', { victim: this, by: h.by ?? null, dmg: dealt, spell: h.spell });
    ctx.sfx('gibberish', this.body.pos, { voice: this.voice, n: 2, hurt: true });
    if (this.hp <= 0) this.goDown(from);
  }

  goDown(by) {
    this.state = 'downed';
    this.hp = 0;
    this.shield = 0;
    this.overloadT = 0;
    this.slots.clear();
    this.reviveProgress = 0;
    ctx.say(this.body, '呃啊……', '#ffd0d0');
    this.downedAt = ctx.physics?.time ?? 0; // AI 队友据此判断倒地多久了，久了就不再先打怪
    ctx.events.emit('downed', { hero: this, by });
  }

  fall() {
    this.state = 'falling';
    this.fallTimer = 0;
    ctx.sfx(ctx.world?.arena?.floor === 5 ? 'hole' : 'whistle', this.body.pos);
    ctx.events.emit('heroFell', { hero: this });
  }

  // HUD 与救援推进共用判定，保留完整 3D 距离和原有行动限制。
  canRevive(by) {
    return this.downed && !!by?.canAct?.() && this.body.pos.distanceTo(by.body.pos) <= COMBAT.reviveRadius;
  }

  // 能行动的队友站在 2.6 米内即自动拉人：每帧推进，满 1.4 秒复活（救人者有 reviveMul 特长时按倍率加速）；走开或被控当帧中断
  reviveTick(by, dt) {
    if (!this.canRevive(by)) return false;
    const prevProgress = this.reviveProgress;
    this.reviveHeld = true;
    this.reviveBy = by;
    const duration = by.campaignPerks?.reviveTime ?? COMBAT.reviveTime;
    this.reviveProgress = Math.min(1, this.reviveProgress + (dt * (by.perks?.reviveMul ?? 1)) / duration);
    if (prevProgress === 0 && this.reviveProgress > 0) ctx.sfx('rescueStart', this.body.pos);
    ctx.sfx('harp', this.body.pos, { progress: this.reviveProgress });
    if (this.reviveProgress >= 1) this.revive(by);
    return true;
  }

  revive(by) {
    const b = this.body;
    this.state = 'alive';
    this.hp = Math.min(this.maxHp, COMBAT.reviveHp + (by?.perks?.reviveHeart ?? 0));
    this.invuln = 1.5;
    this.reviveProgress = 0;
    for (const k of ['burn', 'shock', 'squashed', 'sheep']) b.statuses[k] = 0;
    for (const o of this.physics.bodies) {
      if (o.userData.actor?.team !== 'enemy') continue;
      const dx = o.pos.x - b.pos.x, dz = o.pos.z - b.pos.z, d = Math.max(0.5, Math.hypot(dx, dz));
      if (d < 3.4) this.physics.applyImpulse(o, tmp.set((dx / d) * 9 * o.mass, 5 * o.mass, (dz / d) * 9 * o.mass), 0.6);
    }
    this.particles.emit('ring', b.pos, { color: '#ffd24a' });
    this.particles.emit('burst', tmp.set(b.pos.x, b.pos.y + 0.8, b.pos.z), { color: '#ffe27a', count: 30, size: 0.14 });
    this.visual.kick('nova');
    ctx.say(b, `复活！（${this.hp} 颗心）`, '#ffd24a');
    ctx.sfx('ding', b.pos);
    ctx.events.emit('revive', { hero: this, by });
  }

  placeAt(x, y, z) {
    const b = this.body;
    this.physics.teleport(b, x, y, z);
    b.stun = 0;
    for (const k in b.statuses) b.statuses[k] = 0;
    this.overloadT = 0;
    this.slots.clear();
    this.visual.kick('respawn');
  }

  respawn() {
    const { x, z } = ctx.world?.arena?.spawn?.(this) ?? this.spawn;
    this.placeAt(x, ISLAND.spawnHeight, z);
    this.body.restitution = PLAYER.respawnRestitution;
    this.state = 'respawning';
    this.respawnT = 0;
    ctx.sfx('return', this.body.pos);
    this.pillar.play(x, z);
  }

  reset() {
    resetTalents(this);
    this.placeAt(this.spawn.x, 0, this.spawn.z);
    this.body.restitution = 0;
    this.state = 'alive';
    this.hp = this.maxHp;
    this.invuln = 0;
    this.friendlyInvuln = 0;
    this.shield = 0;
    this.shieldT = 0;
    this.reviveProgress = 0;
    this.cooldowns = {};
    this.dashT = 0;
    this.energy = 0;
    this.ultLock = 0;
    this.snapCooldown = 0;
    this.moveDir.set(0, 0, 0);
    this.body.drive.set(0, 0, 0);
    this.body.userData.lastBy = null;
    this.body.userData.burnBy = null;
    this.body.inWater = false;
    this.body.padCooldown = 0;
    this.renderPos.copy(this.body.pos);
    this.reviveHeld = false;
    this.reviveBy = null;
    this.burnT = 0;
    this.pillar.group.visible = false;
    this.downFx.hide();
    this.visualRoot.visible = true;
  }

  // 物理步进前：根据状态写入期望速度（电击定身 / 燃烧慌乱加速乱扭 / 变羊乱跑 / 压扁慢爬）
  control(dt, t = 0) {
    const b = this.body;
    const s = b.statuses;
    this.invuln = Math.max(0, this.invuln - dt);
    this.friendlyInvuln = Math.max(0, this.friendlyInvuln - dt);
    this.dashT = Math.max(0, this.dashT - dt);
    this.ultLock = Math.max(0, (this.ultLock ?? 0) - dt);
    if (this.snapCooldown > 0) this.snapCooldown = Math.max(0,this.snapCooldown-dt);
    if (s.burn > 0 && this.state === 'alive') {
      this.burnT = (this.burnT ?? 0) + dt;
      if (this.burnT >= 1) { this.burnT = 0; this.onHit({ by: b.userData.burnBy ?? null, dmg: 1, spell: 'burn' }); ctx.sfx('burn', b.pos); }
    } else this.burnT = 0;
    this.computeAimDir();
    const movementBonus = talentSpeed(this, dt);
    if (this.state === 'alive' && s.sheep > 0) sheepDrive(b, dt, 4.4);
    else if (this.state !== 'alive' || s.shock > 0) b.drive.set(0, 0, 0);
    else {
      let speed = (s.squashed > 0 ? PLAYER.squashedSpeed : (this.role?.speed ?? PLAYER.speed) * movementBonus) * this.speedMul;
      tmp.copy(this.moveDir);
      if (s.burn > 0) {
        speed *= 1.25;
        this.wobble += dt * 11;
        tmp.applyAxisAngle(THREE.Object3D.DEFAULT_UP, Math.sin(this.wobble) * 0.55);
      }
      b.drive.set(tmp.x * speed, 0, tmp.z * speed);
    }
    if (this.overloadT > 0) {
      this.overloadT -= dt;
      if (this.overloadT <= 0) this.finishOverload();
    }
    if (this.state === 'falling') {
      this.fallTimer += dt;
      if (this.fallTimer >= COMBAT.respawnDelay) this.respawn();
    } else if (this.state === 'respawning') {
      this.respawnT += dt;
      if ((b.grounded && this.respawnT > 0.3) || this.respawnT > 3.5) {
        b.restitution = 0;
        if (Hero.rules === 'combat') this.goDown();
        else this.state = 'alive';
      }
    }
  }

  finishReviveFrame(dt) {
    if (!this.reviveHeld) {
      if (this.reviveProgress > 0.02) ctx.sfx('rescueStop', this.body.pos);
      this.reviveProgress = 0; this.reviveBy = null;
    }
    this.reviveHeld = false;
  }

  // 物理步进后：同步视觉
  update(dt, t) {
    const b = this.body;
    this.pillar.update(dt, this.particles);
    this.physics.interpolate(b, this.renderPos);
    this.visual.update(dt, t, {
      pos: this.renderPos, vel: b.vel, grounded: b.grounded, aimPoint: this.aimPoint, aimY: this.aimY,
      statuses: b.statuses, falling: this.state === 'falling', inWater: b.inWater, downed: this.state === 'downed',
    });
    const stars = this.state === 'downed' || b.statuses.squashed > 0;
    const scale = this.visual.m.yaw.scale;
    const headY = this.downed ? 0.55 * scale.z : 0.35 * scale.y;
    this.downFx.update(dt, this.renderPos, stars, headY, this.state === 'downed' ? this.reviveProgress : 0);
    if (this.invuln > 0 && this.state === 'alive') this.visualRoot.visible = b.statuses.sheep > 0 ? false : Math.sin(t * 40) > -0.3;
    else if (b.statuses.sheep <= 0) this.visualRoot.visible = true;
    if (this.wasSquashed && b.statuses.squashed <= 0) ctx.sfx('boing', b.pos);
    if ((this.wasSquashed && b.statuses.squashed <= 0) || (this.wasSheep && b.statuses.sheep <= 0)) ctx.sfx('unflat', b.pos);
    this.wasSquashed = b.statuses.squashed > 0;
    this.wasSheep = b.statuses.sheep > 0;
  }
}
