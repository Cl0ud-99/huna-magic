// 老院长：边走边打，和最近的英雄保持 4.5 米左右并绕着走；每 2.6 秒施放 RR / QR / 慢转 QE / FF；有人贴脸就跺脚震开；
// 开场 3 秒后召第一波勤杂工，之后每 9 秒一次（哥布林 / 史莱姆，狂怒后换野猪）；半血狂怒，各项更快；手滑变巨羊 3 秒
import * as THREE from 'three';
import { ENEMIES, COMBAT, ELEMENTS } from '../config.js';
import { createBody, octagonExtent, APOTHEM } from '../physics.js';
import { WizardVisual } from './wizard.js';
import { sheepDrive } from './sheep.js';
import { spellCtx as ctx, castSpell, hit } from '../spells.js';
import { edgeSafe } from './enemy.js';
import { groundTarget } from '../spells/aim.js';
import { warningRing } from '../spells/models.js';

const V = () => new THREE.Vector3();
const BOSS_PALETTE = { robe: '#56329a', robeTrim: '#e6bd57', hat: '#38216a', face: '#d8c5ab', glove: '#c9b1e8', staff: '#7a4ca8' };
const SPELLS = [
  { el: [ELEMENTS.rock, ELEMENTS.rock], name: '天降巨型铁砧', radius: 1.3, range: 12 },
  { el: [ELEMENTS.fire, ELEMENTS.rock], name: '弹跳保龄火球' },
  { el: [ELEMENTS.fire, ELEMENTS.lightning], name: '慢速高压激光', channel: 1.6 },
  { el: [ELEMENTS.water, ELEMENTS.water], name: '零摩擦滑冰场', radius: 3.8, range: 10 },
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const W = new THREE.Vector3(), PUSH = new THREE.Vector3();

export class Headmaster {
  constructor(env, x = 0, z = -5) {
    Object.assign(this, { env, name: '老院长', kind: 'boss', team: 'enemy', voice: 'dean' });
    this.cfg = ENEMIES.boss;
    this.hp = this.maxHp = this.cfg.hp;
    this.dead = false;
    this.sheepScale = this.cfg.sheepScale;
    this.canSheep = true;
    this.body = createBody({ type: 'boss', x, y: 0.2, z, radius: this.cfg.radius, height: this.cfg.height, mass: this.cfg.mass, restitution: 0.15, userData: { actor: this } });
    env.physics.add(this.body);
    this.visual = new WizardVisual(env.scene, env.particles, { palette: BOSS_PALETTE, hatScale: 1.35, hatTilt: -0.12, beard: true, stars: true, aimRing: false });
    this.visualRoot = this.visual.m.root;
    this.ownFx = true;
    this.visualRoot.scale.setScalar(1.45);
    this.aimPoint = new THREE.Vector3(0, 0, 2);
    this.aimDir = new THREE.Vector3(0, 0, 1);
    this.renderPos = new THREE.Vector3(x, 0, z);
    this.moveDir = new THREE.Vector3();
    this.cooldowns = {};
    this.telegraph = THREE.MathUtils.clamp(this.cfg.telegraph, 0.1, this.cfg.castEvery);
    this.castT = this.cfg.castEvery - this.telegraph;
    this.summonT = this.cfg.firstSummon ?? this.cfg.summonEvery;
    this.stomp = null;
    this.stompCd = 1.5;
    this.enraged = false;
    this.strafe = 1;
    this.strafeT = 0;
    this.wind = null;
    this.channelT = 0;
    this.t = this.burnT = 0;
    this.lastBy = null;
    this.pendingDeath = false;
    this.warning = warningRing(1);
    this.warningLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(), V()]), new THREE.LineBasicMaterial({ color: '#ff6352', transparent: true, opacity: 0.8, depthWrite: false }));
    this.warning.visible = this.warningLine.visible = false;
    env.scene.add(this.warning, this.warningLine);
    this.stompRing = warningRing(1);
    this.stompRing.visible = false;
    env.scene.add(this.stompRing);
    ctx.events.emit('bossSpawn', { boss: this });
  }

  get downed() { return this.dead || this.hp <= 0; }

  bubble(text) {
    this.env.ui?.bubble(this.body, text, { style: 'dean', life: 2.2 });
    ctx.say(this.body, text, '#e8d4ff');
    ctx.sfx('gibberish', this.body.pos, { voice: 'dean', n: 4 });
  }

  onHit(h) {
    if (this.dead || this.hp <= 0) return;
    const by = h.by?.userData?.actor;
    if (by && by !== this) this.lastBy = by;
    let dmg = Number.isFinite(h.dmg) ? Math.max(0, h.dmg) : 0;
    if (this.body.statuses.sheep > 0) dmg *= 2;
    if (dmg <= 0) return;
    this.hp = Math.max(0, this.hp - dmg);
    this.visual.kick(h.heavy || h.blast ? 'boom' : 'recoil');
    ctx.events.emit('damage', { victim: this, by: h.by ?? null, dmg, spell: h.spell });
    // 区域回调内不改 physics.bodies；下次 control 再结算死亡。
    if (this.hp <= 0) { this.pendingDeath = true; this.cancelWind(); this.body.drive.set(0, 0, 0); }
  }

  syncSheep() {
    this.body.mass = this.body.statuses.sheep > 0 ? THREE.MathUtils.clamp(this.cfg.mass * 0.25, 0.5, 1.5) : this.cfg.mass;
  }

  cancelWind() {
    if (this.wind) this.visual.setSlots([]);
    this.wind = null;
    this.warning.visible = this.warningLine.visible = false;
  }

  control(dt, heroes) {
    if (this.dead) return;
    dt = Number.isFinite(dt) ? THREE.MathUtils.clamp(dt, 0, 0.1) : 0;
    const b = this.body, s = b.statuses;
    this.t += dt;
    b.drive.set(0, 0, 0);
    if (this.pendingDeath || b.fallen || b.offIsland || b.pos.y < -6) { this.die(this.lastBy); return; }
    if (s.burn > 0) {
      this.burnT += dt;
      if (this.burnT >= 1) { this.burnT -= 1; this.onHit({ by: this.lastBy?.body ?? null, dmg: 1, spell: 'burn' }); }
    } else this.burnT = 0;
    if (this.pendingDeath) { this.die(this.lastBy); return; }
    this.syncSheep();
    if (!this.enraged && this.hp <= this.maxHp * (this.cfg.enrageAt ?? 0)) this.enrage();
    if (s.shock > 0 || s.squashed > 0 || s.sheep > 0 || b.stun > 0) {
      this.cancelWind(); this.cancelStomp(); this.channelT = 0;
      this.castT = Math.max(this.castT, this.telegraph);
      if (s.sheep > 0 && s.shock <= 0 && s.squashed <= 0 && b.stun <= 0) sheepDrive(b, dt, 3.2);
      return;
    }
    this.summonT -= dt;
    if (this.summonT <= 0) { this.summon(); this.summonT += this.cfg.summonEvery * this.mul('summon'); }
    this.stompCd -= dt;
    // 跺脚蓄力中：站定，到点后震开身边的人
    if (this.stomp) {
      this.stomp.t -= dt;
      if (this.stomp.t <= 1e-6) this.doStomp(heroes);
      return;
    }
    if (this.channelT > 0) { this.channelT = Math.max(0, this.channelT - dt); this.aim(heroes, dt * 0.55); }
    // 蓄力也计入施法周期，不能在每次预警后再额外等待一整轮。
    this.castT -= dt;
    if (this.wind) {
      this.wind.t -= dt;
      if (this.wind.t <= 1e-6) this.cast(this.wind.spell);
      return;
    }
    const near = this.nearest(heroes);
    if (near && near.d < this.cfg.stompRadius * 0.85 && this.stompCd <= 0 && this.channelT <= 0) { this.startStomp(); return; }
    if (this.channelT <= 0) this.walk(near, dt, heroes);
    if (this.castT > 1e-6 || !this.aim(heroes)) return;
    this.castT += this.cfg.castEvery * this.mul('cast');
    if (Math.random() < this.cfg.backfire) {
      s.sheep = Math.max(s.sheep, this.cfg.sheepTime);
      this.syncSheep();
      this.bubble('哎呀老花眼搓错了！咩！');
      ctx.events.emit('bossSheep', { boss: this }); ctx.shake(0.2);
      return;
    }
    const spell = pick(SPELLS);
    this.wind = { spell, t: this.telegraph };
    this.visual.setSlots(spell.el);
    this.bubble(`看招：${spell.name}！`);
  }

  summon() {
    const cap = THREE.MathUtils.clamp(Math.floor(COMBAT.maxMinions), 0, 8);
    const alive = this.env.enemies.filter((e) => !e.dead && e.hp > 0 && e.kind !== 'boss').length;
    const n = Math.min(this.cfg.summonCount, Math.max(0, cap - alive));
    const kinds = this.enraged ? ['goblin', 'boar', 'slime'] : ['goblin', 'goblin', 'slime'];
    const face = Math.atan2(this.aimDir.x, this.aimDir.z), limit = APOTHEM - 1.2;
    for (let i = 0; i < n; i++) {
      // 在身前排成一个扇面，朝着英雄冲过去
      const a = face + (i - (n - 1) / 2) * 1.0;
      let x = this.body.pos.x + Math.sin(a) * 2.2, z = this.body.pos.z + Math.cos(a) * 2.2;
      const extent = octagonExtent(x, z);
      if (extent > limit) { x *= limit / extent; z *= limit / extent; }
      this.env.spawnEnemy(kinds[i % kinds.length], x, z);
      this.env.particles.emit('burst', V().set(x, 0.6, z), { color: '#a55bff', count: 18, size: 0.14 });
    }
    if (n > 0) {
      this.bubble(this.enraged ? '全院勤杂工，给我上！' : '院长召唤了勤杂工！');
      ctx.sfx('portal', this.body.pos);
      this.visual.kick('nova');
    }
  }

  // 狂怒后的倍率：cast / summon / stomp 乘在间隔上（< 1 更勤），speed 乘在移速上
  mul(key) { return this.enraged ? (this.cfg.enrage?.[key] ?? 1) : 1; }

  nearest(heroes) {
    let h = null, d = Infinity;
    for (const x of heroes) {
      if (x?.state !== 'alive' || x.body.fallen || x.body.offIsland) continue;
      const dd = Math.hypot(x.body.pos.x - this.body.pos.x, x.body.pos.z - this.body.pos.z);
      if (dd < d) { h = x; d = dd; }
    }
    return h ? { h, d } : null;
  }

  // 走位：远了靠近、近了后撤，中间绕着目标横移（每 2～4 秒换个方向）；不走下悬崖
  walk(near, dt, heroes) {
    if (!near) return;
    const b = this.body, c = this.cfg, d = near.d || 1;
    const ux = (near.h.body.pos.x - b.pos.x) / d, uz = (near.h.body.pos.z - b.pos.z) / d;
    const radial = d > c.keep + 1 ? 1 : d < c.keep - 1.2 ? -0.8 : 0;
    if (this.t > this.strafeT) { this.strafeT = this.t + 2 + Math.random() * 2; this.strafe = Math.random() < 0.5 ? -1 : 1; }
    W.set(ux * radial - uz * this.strafe * 0.6, 0, uz * radial + ux * this.strafe * 0.6);
    if (W.lengthSq() < 1e-4) return;
    W.normalize();
    edgeSafe(b.pos, W, 1.6);
    const sp = c.speed * this.mul('speed');
    b.drive.set(W.x * sp, 0, W.z * sp);
    this.aim(heroes, dt * 3);
  }

  startStomp() {
    this.stomp = { t: this.cfg.stompWindup };
    ctx.say(this.body, '跺脚！', '#ff6352');
    this.visual.kick('recoil');
  }

  cancelStomp() {
    this.stomp = null;
    if (this.stompRing) this.stompRing.visible = false;
  }

  doStomp(heroes) {
    this.cancelStomp();
    this.stompCd = this.cfg.stompCd * this.mul('stomp');
    const b = this.body, R = this.cfg.stompRadius;
    for (const h of heroes) {
      if (h?.state !== 'alive' || h.body.fallen) continue;
      const dx = h.body.pos.x - b.pos.x, dz = h.body.pos.z - b.pos.z, d = Math.hypot(dx, dz);
      if (d > R + h.body.radius || Math.abs(h.body.pos.y - b.pos.y) > 1.5) continue;
      const k = 1 / (d || 1);
      hit(h.body, { by: b, dmg: 1, heavy: true, impulse: PUSH.set(dx * k * 11, 6, dz * k * 11), stun: 0.6, spell: 'boss-stomp' });
    }
    this.env.particles.emit('dust', b.pos);
    this.env.particles.emit('burst', V().set(b.pos.x, b.pos.y + 0.2, b.pos.z), { color: '#c9a36a', count: 30, size: 0.16 });
    this.visual.kick('land', 6);
    ctx.shake(0.5);
    ctx.sfx('bonk', b.pos);
  }

  enrage() {
    this.enraged = true;
    this.bubble('老夫要动真格了！');
    this.visual.kick('nova');
    ctx.shake(0.4);
    this.env.particles.emit('burst', V().set(this.body.pos.x, this.body.pos.y + 1.2, this.body.pos.z), { color: '#ff5a4a', count: 40, size: 0.18 });
    this.summonT = Math.min(this.summonT, 0.8); // 一进狂怒马上再召一波
  }

  aim(heroes, turn = Infinity) {
    let target = null, distance = Infinity;
    for (const h of heroes) {
      if (h?.state !== 'alive' || h.body.fallen || h.body.offIsland) continue;
      const d = Math.hypot(h.body.pos.x - this.body.pos.x, h.body.pos.z - this.body.pos.z);
      if (d < distance) { target = h; distance = d; }
    }
    if (!target) return false;
    this.aimPoint.copy(target.body.pos);
    const desired = Math.atan2(this.aimPoint.x - this.body.pos.x, this.aimPoint.z - this.body.pos.z);
    const angle = Math.atan2(this.aimDir.x, this.aimDir.z);
    const diff = Math.atan2(Math.sin(desired - angle), Math.cos(desired - angle));
    const yaw = angle + THREE.MathUtils.clamp(diff, -turn, turn);
    this.aimDir.set(Math.sin(yaw), 0, Math.cos(yaw));
    if (Number.isFinite(turn)) this.aimPoint.copy(this.body.pos).addScaledVector(this.aimDir, Math.max(1, distance));
    return true;
  }

  cast(spell) {
    this.cancelWind();
    const s = this.body.statuses;
    if (this.downed || this.body.fallen || this.body.offIsland || s.sheep > 0 || s.shock > 0 || s.squashed > 0) return false;
    const result = castSpell(this, spell.el, 'bolt', this.aimDir);
    if (result) { this.channelT = spell.channel ?? 0; this.visual.kick('recoil'); }
    ctx.sfx('gibberish', this.body.pos, { voice: 'dean', n: 4 });
    ctx.events.emit('bossCast', { boss: this, spell: spell.name, result });
    return result;
  }

  remove() {
    this.dead = true; this.pendingDeath = false; this.channelT = 0;
    this.cancelWind(); this.body.drive.set(0, 0, 0);
    this.env.physics.remove(this.body);
    this.visualRoot.removeFromParent(); this.visual.aim.group.removeFromParent();
    this.warning.removeFromParent(); this.warningLine.removeFromParent(); this.stompRing.removeFromParent();
    if (this.disposed) return;
    this.disposed = true;
    const mats = new Set();
    for (const g of [this.warning, this.stompRing]) g.traverse((o) => { o.geometry?.dispose(); if (o.material) mats.add(o.material); });
    for (const m of mats) m.dispose();
    this.warningLine.geometry.dispose(); this.warningLine.material.dispose();
  }

  die(by = null) {
    if (this.dead) return;
    this.remove();
    this.env.particles.emit('burst', V().set(this.body.pos.x, this.body.pos.y + 1, this.body.pos.z), { color: '#d9a8ff', count: 64, size: 0.22 });
    this.env.particles.emit('burst', this.body.pos, { color: '#ffd24a', count: 36, size: 0.15 });
    ctx.shake(0.9); ctx.hitStop(0.06); ctx.sfx('victory', this.body.pos);
    ctx.events.emit('bossKilled', { boss: this, by });
  }

  update(dt, time) {
    if (this.dead) return;
    this.env.physics.interpolate(this.body, this.renderPos);
    this.visual.update(dt, time, { pos: this.renderPos, vel: this.body.vel, grounded: this.body.grounded, aimPoint: this.aimPoint, aimY: 0, statuses: this.body.statuses, falling: false, inWater: this.body.inWater, downed: false });
    this.stompRing.visible = !!this.stomp;
    if (this.stomp) {
      const g = this.env.physics.groundAt(this.renderPos.x, this.renderPos.z);
      this.stompRing.position.set(this.renderPos.x, Number.isFinite(g) ? g + 0.06 : 0.06, this.renderPos.z);
      this.stompRing.scale.setScalar(this.cfg.stompRadius);
      this.stompRing.userData.mat.opacity = 0.6 + Math.sin(this.t * 28) * 0.3;
    }
    const spell = this.wind?.spell;
    this.warning.visible = !!spell?.radius;
    this.warningLine.visible = !!spell && !spell.radius;
    if (!spell) return;
    const pulse = 0.65 + Math.sin(this.t * 25) * 0.25;
    this.visual.m.crystalLight.color.set('#ff392a');
    this.visual.m.crystalLight.intensity = 2 + Math.sin(this.t * 30);
    if (spell.radius) {
      const p = groundTarget(this, spell.range, V()), g = this.env.physics.groundAt(p.x, p.z);
      this.warning.position.set(p.x, Number.isFinite(g) ? g + 0.06 : 0.06, p.z);
      this.warning.scale.setScalar(spell.radius); this.warning.userData.mat.opacity = pulse;
    } else {
      const a = this.warningLine.geometry.attributes.position, b = this.body;
      a.setXYZ(0, b.pos.x, b.pos.y + 0.12, b.pos.z);
      a.setXYZ(1, b.pos.x + this.aimDir.x * 14, b.pos.y + 0.12, b.pos.z + this.aimDir.z * 14);
      a.needsUpdate = true; this.warningLine.geometry.computeBoundingSphere(); this.warningLine.material.opacity = pulse;
    }
  }
}
