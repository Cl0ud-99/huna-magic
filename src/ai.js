// AI 队友：玩家没选的三位角色交给 AI。追踪、减速靠近、救倒地队友、跟随玩家这些逻辑共用；
// 救人不是无条件第一优先：倒地的人离得近才直接去拉；离得远而身边有怪就先打怪，没怪了（或对方已倒地太久）再去救。
// 出招风格按角色分在 BRAINS 里：师父爱用石头推人下崖；阿呆爱浇水、爱救人；阿焰只会放火、贴脸莽冲；阿圆手速快，先打湿再通电。
// 每位都偶尔手滑塞满三颗元素过载。
import * as THREE from 'three';
import { ELEMENTS, COMBAT } from './config.js';
import { ElementSlots } from './input.js';
import { Hero } from './entities/hero.js';
import { edgeSafe } from './entities/enemy.js';
import { spellCtx as ctx } from './spells.js';
import { ultReady, aiUltAim, tryUlt } from './ultimates.js';

const E = ELEMENTS;
const rand = (a, b) => a + (b - a) * Math.random();
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const RESCUE_NEAR = 5; // 倒地队友在这个距离内：直接去救（角色表里的 rescueNear 可以覆盖）
const THREAT_RADIUS = 7; // 自己身边这个范围内有怪：先打怪，再去救远处的人
const RESCUE_WAIT = 8; // 队友倒地超过这么多秒：不管有没有怪都去救，避免被缠住拖到全灭

// 出招习惯：this 是 Teammate，target 是最近的敌人，d 是水平距离（已确认在射程内）
const BRAINS = {
  master(target, d) {
    if (Math.random() < 0.08) {
      this.overstuff([E.rock, E.rock, E.fire], target);
      this.speak('为师示范一下——咦？');
      this.cool = 2.4;
      return;
    }
    if (d < 3.2 && Math.random() < 0.35) {
      this.cast([E.rock], 'nova', target.body.pos);
      this.speak(pick(['都给为师退下！', '石头开路！']));
      this.cool = 1.9;
      return;
    }
    const combos = d < 5
      ? [[E.rock, E.rock], [E.fire, E.rock], [E.rock]]
      : [[E.fire, E.lightning], [E.water, E.lightning], [E.rock], [E.fire, E.rock]];
    this.cast(pick(combos), 'bolt', target.body.pos);
    this.cool = rand(1.1, 1.7);
  },

  ahdai(target, d) {
    if (d < 4.8 && Math.random() < 0.35) {
      this.cast(pick([[E.fire, E.fire], [E.fire, E.rock], [E.rock, E.rock]]), 'bolt', target.body.pos);
      this.cool = 2.1;
      return;
    }
    if (Math.random() < 0.16) {
      this.overstuff([E.fire, E.rock, E.lightning], target);
      this.cool = 2.3;
      return;
    }
    const combos = [[E.lightning], [E.rock], [E.fire, E.lightning], [E.water, E.lightning]];
    if (d < 4.6) combos.push([E.fire]);
    this.cast(pick(combos), 'bolt', target.body.pos);
    this.cool = rand(1.1, 1.8);
  },

  ayan(target, d) {
    if (Math.random() < 0.12) {
      this.overstuff([E.fire, E.fire, E.fire], target);
      this.speak('火力全开——咦？');
      this.cool = 2.4;
      return;
    }
    if (d < 3 && Math.random() < 0.4) {
      this.cast([E.fire], 'nova', target.body.pos);
      this.speak(pick(['都给我退后！', '烤串时间！']));
      this.cool = 1.8;
      return;
    }
    const combos = d < 5
      ? [[E.fire], [E.fire], [E.fire, E.rock], [E.fire, E.fire]]
      : [[E.fire, E.fire], [E.fire, E.lightning], [E.fire, E.rock], [E.fire]];
    this.cast(pick(combos), 'bolt', target.body.pos);
    if (Math.random() < 0.2) this.speak(pick(['烧起来才叫魔法！', '阿呆让开！', '火！更多的火！']));
    this.cool = rand(1.0, 1.6);
  },

  ayuan(target) {
    if (Math.random() < 0.1) {
      this.overstuff([E.lightning, E.lightning, E.lightning], target);
      this.speak('静电过载——啊！');
      this.cool = 2.2;
      return;
    }
    const wet = target.body.statuses?.wet > 0;
    const combos = wet
      ? [[E.lightning], [E.lightning, E.lightning], [E.water, E.lightning]]
      : [[E.water], [E.water, E.lightning], [E.lightning], [E.water, E.rock]];
    this.cast(pick(combos), 'bolt', target.body.pos);
    if (Math.random() < 0.18) this.speak(pick(['先打湿，再通电！', '手速就是正义！', '滋滋——']));
    this.cool = rand(0.8, 1.3);
  },
};

export class Teammate extends Hero {
  constructor({ scene, physics, particles, ui, role }) {
    const slots = new ElementSlots();
    super({ scene, physics, particles, slots, name: role.name, voice: role.voice, team: 'player', kind: 'apprentice',
      visual: { ...role.visual, aimRing: false }, visualKey: role.look ?? role.id, spawn: role.spawn });
    this.applyRole(role, { aimRing: false });
    this.allies = []; // 其他三位英雄（含玩家），由 main 在开局时填好
    this.ui = ui;
    this.cool = 0.3;
    this.speech = 0;
    this.bubbleText = '';
    this.player = null;
    this.enemies = [];
    this.target = null;
    this.decisions = 0;
    this.sheepScale = 1;
    this.canSheep = true;
    this.flip = () => { this.visual.m.tilt.rotation.z = Math.PI * 0.65; this.visual.kick('boom'); };
    this.subscriptions.push(
      ctx.events.on('hit', (h) => {
        if (h.body === this.player?.body && h.by === this.body && Math.random() < 0.65) this.speak(pick(this.role.lines.friendly));
      }),
      ctx.events.on('heroFell', (e) => { if (e.hero === this) this.speak(this.role.lines.fell); }),
      ctx.events.on('anvilSquash', (e) => { if (e.body === this.body) this.speak(this.role.lines.squashed); }),
    );
  }

  get persona() { return this.role; } // 旧调试 / 测试代码里的别名

  speak(text, style = 'normal') {
    if (this.speech > 0 || this.ui?.chatting) return;
    text = text.replaceAll('{p}', this.player?.shortName ?? '队友');
    this.speech = 1.4;
    this.bubbleText = text;
    this.ui?.bubble(this.body, text, { style, life: 2 });
    ctx.sfx('gibberish', this.body.pos, { voice: this.voice, n: 3 + Math.floor(Math.random() * 3) });
  }

  control(dt, t = 0) {
    dt = Number.isFinite(dt) ? THREE.MathUtils.clamp(dt, 0, 0.1) : 0;
    this.speech = Math.max(0, this.speech - dt);
    this.cool = Math.max(0, this.cool - dt);
    this.ultHeld = ultReady(this) ? (this.ultHeld ?? 0) + dt : 0; // 能量满了多久（aiUltAim 等太久会放宽条件）
    this.moveDir.set(0, 0, 0);
    const b = this.body;
    const lead = this.player?.state === 'alive' ? this.player : null;
    const rescue = this.rescueTarget();
    const burning = this.role.extinguish ? this.burningAlly() : null;
    this.target = rescue ?? burning ?? this.closestEnemy();
    const goal = this.target ?? lead;
    if (this.state === 'alive' && goal) {
      this.aimPoint.copy(goal.body.pos);
      const stop = goal === rescue ? COMBAT.reviveRadius * 0.8 : goal.team === 'player' ? this.role.follow : this.role.engage;
      this.approach(goal.body.pos, stop);
    }
    if (this.state === 'alive') ctx.world?.arena?.steer(this, rescue || burning, goal?.body.pos);
    super.control(dt, t);
    // canAct 也涵盖压扁和过载；击飞中不能隔空推进救援进度。
    if (!this.canAct() || b.stun > 0 || b.fallen || b.offIsland) return;
    if (ultReady(this) && this.tryAiUlt()) return; // 能量满了且时机合适：先放大招（阿呆的大招本身就能救人）
    if (rescue) {
      const r = rescue.body.pos;
      if (flat(r, b.pos) <= COMBAT.reviveRadius && Math.abs(r.y - b.pos.y) <= 1.2) rescue.reviveTick(this, dt);
      return;
    }
    if (this.cool <= 0) this.makeDecision(burning);
  }

  tryAiUlt() {
    const aim = aiUltAim(this);
    if (!aim) return false;
    this.aimPoint.copy(aim);
    if (!tryUlt(this)) return false;
    if (this.role.ult?.cry) this.speak(this.role.ult.cry);
    this.cool = Math.max(this.cool, 0.8);
    return true;
  }

  approach(pos, stop) {
    this.moveDir.set(pos.x - this.body.pos.x, 0, pos.z - this.body.pos.z);
    const d = this.moveDir.length();
    if (d <= stop) { this.moveDir.set(0, 0, 0); return; }
    this.moveDir.divideScalar(d);
    if (!this.physics.landing) edgeSafe(this.body.pos, this.moveDir);
    this.moveDir.multiplyScalar(Math.min(1, (d - stop) / 1.4));
  }

  // 最近的倒地队友；没有就返回 null
  downedAlly() {
    const list = this.allies.length ? this.allies : [this.player];
    let best = null, bd = Infinity;
    for (const h of list) {
      if (!h || h === this || h.state !== 'downed') continue;
      const d = flat(h.body.pos, this.body.pos);
      if (d < bd) { bd = d; best = h; }
    }
    return best;
  }

  // 这一帧要不要去救人：返回要救的队友，或 null（先打怪）。决定去救后坚持到拉起来，免得半路折返让进度清零
  rescueTarget() {
    const ally = this.downedAlly();
    if (!ally) { this.rescuing = null; return null; }
    if (this.rescuing === ally) return ally;
    const d = flat(ally.body.pos, this.body.pos);
    const now = ctx.physics?.time ?? 0;
    const waited = now - (ally.downedAt ?? now);
    const foe = this.closestEnemy();
    const foeD = foe ? flat(foe.body.pos, this.body.pos) : Infinity;
    if (d <= (this.role.rescueNear ?? RESCUE_NEAR) || foeD > THREAT_RADIUS || waited >= RESCUE_WAIT) {
      this.rescuing = ally;
      return ally;
    }
    this.rescuing = null;
    return null;
  }

  // 12 米内最近的着火队友（只有爱浇水的角色会用）
  burningAlly() {
    const list = this.allies.length ? this.allies : [this.player];
    let best = null, bd = 12;
    for (const h of list) {
      if (!h || h === this || h.state !== 'alive' || !(h.body.statuses.burn > 0)) continue;
      const d = flat(h.body.pos, this.body.pos);
      if (d <= bd) { bd = d; best = h; }
    }
    return best;
  }

  makeDecision(burning = this.role.extinguish ? this.burningAlly() : null) {
    this.decisions++;
    if (burning && Math.random() < 0.9) {
      this.speak(`${burning.shortName ?? '队友'}别动，我来浇水！`);
      this.cast([E.water], 'bolt', burning.body.pos);
      this.cool = 1.5;
      return;
    }
    const target = this.closestEnemy();
    if (!target) { this.cool = 0.25; return; }
    const d = flat(target.body.pos, this.body.pos);
    if (d > (this.role.range ?? 11)) { this.cool = 0.25; return; }
    (BRAINS[this.role.id] ?? BRAINS.ahdai).call(this, target, d);
    this.cool *= this.perks?.cdMul ?? 1; // 冷却缩减（阿圆）同样缩短 AI 的出手间隔
  }

  cast(elements, mode, target) {
    if (!this.canAct()) return false;
    // 桥上没有护栏。落点周围有自己人时，不用双火、熔岩弹或铁砧把整队掀下去。
    if (ctx.world?.arena?.floor === 2 && mode === 'bolt' && target && elements.length === 2 &&
        elements.every(e => e === E.fire || e === E.rock)) {
      const d = flat(this.body.pos, target);
      if (d < 4 || this.allies.some(h => h.state === 'alive' && flat(h.body.pos, target) < 4)) {
        elements = [d < 4 && elements.includes(E.fire) ? E.fire : E.rock];
      }
    }
    this.slots.clear();
    elements.forEach((e) => this.slots.push(e));
    if (target) this.aimPoint.copy(target);
    return this.tryCast(mode);
  }

  // 手滑：塞满三颗元素，触发过载
  overstuff(elements, target) {
    this.aimPoint.copy(target.body.pos);
    this.slots.clear();
    elements.forEach((e) => this.slots.push(e));
  }

  closestEnemy() {
    let best = null, bd = Infinity;
    for (const e of this.enemies) {
      if (e.dead || e.hp <= 0 || !e.body || e.body.fallen || e.body.offIsland || e.body.pos.y < -2) continue;
      const d = flat(e.body.pos, this.body.pos);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  reset() {
    super.reset();
    this.cool = 0.3; this.speech = 0; this.target = null; this.rescuing = null; this.ultHeld = 0;
    this.moveDir.set(0, 0, 0);
  }

  onHit(h) {
    super.onHit(h);
    if (h.dmg > 0 && Math.random() < 0.2) this.speak(pick(this.role.lines.hurt));
  }
}
