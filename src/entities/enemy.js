// 怪物基类：统一走 physics.js 圆柱刚体；追击最近的英雄 → 抬手蓄力 → 近战敲一下；受击闪白 + 飘伤害数字
// 状态干扰：电击 / 压扁定身、变羊乱跑、燃烧每秒掉 1 血；掉下悬崖即死（记给最后打它的人：悬崖地形杀）
import * as THREE from 'three';
import { ENEMIES } from '../config.js';
import { createBody, octagonExtent, OCT_NORMALS, APOTHEM } from '../physics.js';
import { spellCtx as ctx, hit } from '../spells.js';
import { sheepDrive } from './sheep.js';
import { normalEnemySpeed } from './drumBoosts.js';
import { modifyRuneDamage } from './runeProtection.js';
import { disposeModel } from './trainingModels.js';

const tmp = new THREE.Vector3();
const WHITE = new THREE.Color('#ffffff');
const YELLOW = new THREE.Color('#ffe135');
const rnd = (a, b) => a + (b - a) * Math.random();

// 走向 dir 时若前方要出岛：去掉朝外的分量（小怪自己不会傻傻走下悬崖，被打飞 / 冲锋另说）
export function edgeSafe(pos, dir, margin = 0.9) {
  if (!Number.isFinite(dir.x + dir.z)) return dir.set(0, 0, 0);
  if (octagonExtent(pos.x + dir.x * 1.3, pos.z + dir.z * 1.3) < APOTHEM - margin) return dir;
  // 角落可能同时越过两条边；逐边消除朝外分量，不把减速输入重新放大为全速。
  for (const n of OCT_NORMALS) {
    if ((pos.x + dir.x * 1.3) * n.x + (pos.z + dir.z * 1.3) * n.z < APOTHEM - margin) continue;
    const out = dir.x * n.x + dir.z * n.z;
    if (out > 0) { dir.x -= n.x * out * 1.1; dir.z -= n.z * out * 1.1; }
  }
  return dir;
}

export class Enemy {
  constructor(kind, env, x, z, model, cfgOverride) {
    const cfg = cfgOverride ?? ENEMIES[kind];
    const name = cfg.floorNames?.[model.floor] ?? cfg.name;
    Object.assign(this, { kind, cfg, env, m: model, team: 'enemy', name });
    this.hp = this.maxHp = cfg.hp;
    this.body = createBody({ type: 'enemy', x, y: 0.3, z, radius: cfg.radius, height: cfg.height, mass: cfg.mass, restitution: 0.1, userData: { actor: this } });
    env.physics.add(this.body);
    env.scene.add(model.root);
    this.visualRoot = model.root;
    this.renderPos = new THREE.Vector3(x, 0, z);
    this.dir = new THREE.Vector3();
    this.yaw = Math.atan2(-x, -z);
    this.attackT = rnd(0.6, 1.2);
    this.windT = 0;
    this.flash = 0;
    this.burnT = 0;
    this.t = Math.random() * 5;
    this.spawnAnim = 0;
    this.dead = false;
    this.lastBy = null;
    this.lastByT = -99;
    this.target = null;
    this.baseColors = model.mats.map((mm) => mm.emissive.clone());
    this.baseIntensity = model.mats.map((mm) => mm.emissiveIntensity);
  }

  now() { return this.env.physics.time; }

  playMonsterCue(fallback) {
    if (this.monster) ctx.sfx(`mob.${this.monster.floor}.${this.monster.slot}`, this.body.pos, { gap: 700 });
    else if (fallback) ctx.sfx(fallback, this.body.pos);
  }

  credit() { return this.now() - this.lastByT < 6 ? this.lastBy : null; }

  onHit(h) {
    if (this.dead) return;
    const by = h.by?.userData?.actor;
    if (by && by !== this) { this.lastBy = by; this.lastByT = this.now(); }
    if (this.pendingDeath || this.hp <= 0) return;
    const raw = Number.isFinite(h.dmg) ? Math.max(0, h.dmg) : 0;
    const dmg = modifyRuneDamage(this, h, this.modifyDamage(h, raw));
    if (!Number.isFinite(dmg) || dmg <= 0) return;
    this.hp = Math.max(0, this.hp - dmg);
    this.flash = 0.14;
    ctx.say(this.body, `-${dmg}`, '#ff6a5a');
    ctx.events.emit('damage', { victim: this, by: h.by ?? null, dmg, spell: h.spell });
    // hit 也可能来自 physics 的区域回调；留到 control 再移除，避免 splice 跳过下一个刚体。
    if (this.hp <= 0) {
      this.pendingDeath = { cause: h.spell === 'barrel' ? 'barrel' : 'damage', by: by ?? this.credit() };
      this.interrupt();
      this.body.drive.set(0, 0, 0);
    }
  }

  modifyDamage(h, dmg) { return dmg; }

  die(cause, by = this.credit()) {
    if (this.dead) return;
    const p = new THREE.Vector3(this.body.pos.x, this.body.pos.y + 0.5, this.body.pos.z);
    this.remove();
    if (cause !== 'cliff') {
      this.env.particles.emit('smoke', p, { count: 14, size: 0.3, colors: ['#ffffff', '#efe6ff', '#d9ccf2'] });
      this.env.particles.emit('burst', p, { color: '#ffd24a', count: 12, size: 0.1 });
      ctx.sfx('poof', p);
    }
    ctx.events.emit('enemyKilled', { enemy: this, by, cause });
  }

  pickTarget(heroes) {
    let best = null, bd = Infinity;
    for (const h of heroes) {
      if (h?.state !== 'alive' || h.body.fallen || h.body.offIsland) continue;
      const d = Math.hypot(h.body.pos.x - this.body.pos.x, h.body.pos.z - this.body.pos.z) + (h.state === 'alive' ? 0 : 6);
      if (d < bd) { bd = d; best = h; }
    }
    this.target = best;
    return best;
  }

  interrupt() { this.windT = 0; this.target = null; }

  resolveDeath() {
    if (!this.pendingDeath) return;
    const { cause, by } = this.pendingDeath;
    this.pendingDeath = null;
    this.die(cause, by);
  }

  // control 在物理步进外处理死亡；状态始终优先于 AI 和蓄力。
  control(dt, heroes) {
    if (this.dead) return;
    dt = Number.isFinite(dt) ? THREE.MathUtils.clamp(dt, 0, 0.1) : 0;
    const b = this.body, s = b.statuses;
    this.t += dt;
    if (b.fallen || b.pos.y < -6) { this.die('cliff'); return; }
    this.resolveDeath();
    if (this.dead || this.fuse > 0) { b.drive.set(0, 0, 0); return; }
    if (s.burn > 0) {
      this.burnT += dt;
      if (this.burnT >= 1) { this.burnT -= 1; this.onHit({ by: this.credit()?.body ?? null, dmg: 1, spell: 'burn' }); }
    } else this.burnT = 0;
    this.resolveDeath();
    if (this.dead || this.fuse > 0) { b.drive.set(0, 0, 0); return; }
    if (s.shock > 0 || s.squashed > 0 || b.stun > 0) { b.drive.set(0, 0, 0); this.interrupt(); return; }
    if (s.sheep > 0) { this.interrupt(); sheepDrive(b, dt, 3.2); return; }
    this.think(dt, heroes);
  }

  // 默认近战：追击 → 进入攻击距离 → 抬手 windup 秒 → 敲一下
  think(dt, heroes) {
    const b = this.body;
    const t = this.pickTarget(heroes);
    if (!t) { b.drive.set(0, 0, 0); return; }
    this.dir.set(t.body.pos.x - b.pos.x, 0, t.body.pos.z - b.pos.z);
    const d = this.dir.length();
    this.dir.divideScalar(d || 1);
    this.attackT -= dt;
    if (this.windT > 0) {
      b.drive.set(0, 0, 0);
      this.windT -= dt;
      if (this.windT <= 0) this.strike(t, d);
      return;
    }
    if (d > this.cfg.reach) {
      if (!this.env.physics.landing) edgeSafe(b.pos, this.dir);
      const sp = normalEnemySpeed(this) * (t.state === 'alive' ? 1 : 0.5);
      b.drive.set(this.dir.x * sp, 0, this.dir.z * sp);
    } else {
      b.drive.set(0, 0, 0);
      if (this.attackT <= 0 && t.state === 'alive') {
        this.windT = this.cfg.windup;
        this.attackT = this.cfg.attackCd;
        this.playMonsterCue();
      }
    }
  }

  strike(t, d) {
    if (d > this.cfg.reach * 1.4 || t.state !== 'alive' || Math.abs(t.body.pos.y - this.body.pos.y) > 1.2) return;
    hit(t.body, { by: this.body, dmg: this.cfg.dmg, impulse: tmp.set(this.dir.x * 4, 2.5, this.dir.z * 4), stun: 0.35, spell: 'melee' });
    ctx.sfx('bonk', t.body.pos);
  }

  // 物理步进后：视觉同步（朝向、走路颠簸、压扁、电击抖动、受击闪白、蓄力后仰）
  update(dt) {
    if (this.dead) return;
    const b = this.body;
    const m = this.m;
    this.env.physics.interpolate(b, this.renderPos);
    m.root.position.copy(this.renderPos);
    const sp = Math.hypot(b.vel.x, b.vel.z);
    let want = this.yaw;
    if (this.target && (this.windT > 0 || sp < 0.5)) want = Math.atan2(this.target.body.pos.x - b.pos.x, this.target.body.pos.z - b.pos.z);
    else if (sp > 0.5) want = Math.atan2(b.vel.x, b.vel.z);
    this.yaw += Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)) * Math.min(1, dt * 10);
    m.yaw.rotation.y = this.yaw;
    const s = b.statuses;
    const bob = b.grounded ? Math.abs(Math.sin(this.t * 13)) * Math.min(1, sp / 3) : 0;
    const sq = s.squashed > 0 ? 0.15 : 1 - bob * 0.1;
    m.squash.scale.set(s.squashed > 0 ? 1.7 : 1 + bob * 0.05, sq, s.squashed > 0 ? 1.7 : 1 + bob * 0.05);
    m.squash.position.y = bob * 0.08;
    if (this.spawnAnim > 0) {
      this.spawnAnim = Math.max(0, this.spawnAnim - dt);
      const p = 1 - this.spawnAnim / 0.42;
      const pop = p < 0.7 ? (0.15 + (p / 0.7) * 0.97) : (1.12 - ((p - 0.7) / 0.3) * 0.12);
      m.squash.scale.multiplyScalar(pop);
      m.squash.position.y += (1 - p) * 0.45;
    }
    m.yaw.rotation.x = this.windT > 0 ? -0.35 : 0;
    if (s.shock > 0) { m.root.position.x += rnd(-0.06, 0.06); m.root.position.z += rnd(-0.06, 0.06); }
    this.flash = Math.max(0, this.flash - dt);
    const on = this.flash > 0 || (s.shock > 0 && Math.sin(this.t * 90) > 0);
    m.mats.forEach((mm, i) => {
      if (on) { mm.emissive.copy(s.shock > 0 && this.flash <= 0 ? YELLOW : WHITE); mm.emissiveIntensity = 0.7; }
      else { mm.emissive.copy(this.baseColors[i]); mm.emissiveIntensity = this.baseIntensity[i]; }
    });
    this.animate?.(dt, sp);
    m.animateCrest?.(this, sp);
  }

  remove() {
    if (this.dead) return;
    this.dead = true;
    this.pendingDeath = null;
    this.body.drive.set(0, 0, 0);
    this.env.physics.remove(this.body);
    disposeModel(this.env.scene, this.visualRoot);
  }
}
