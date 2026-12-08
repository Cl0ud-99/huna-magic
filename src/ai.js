// AI 队友：学徒阿呆（爱浇水、爱救人）与师姐阿焰（只会放火、贴脸莽冲）。每帧追踪、减速靠近；
// 施法单独冷却；优先救最近的倒地队友（师父或彼此），偶尔手滑过载
import * as THREE from 'three';
import { ELEMENTS, COMBAT, ISLAND } from './config.js';
import { ElementSlots } from './input.js';
import { Hero } from './entities/hero.js';
import { edgeSafe } from './entities/enemy.js';
import { spellCtx as ctx } from './spells.js';

const E = ELEMENTS;
const rand = (a, b) => a + (b - a) * Math.random();
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const ORANGE = { robe: '#ef762e', robeTrim: '#ffe27a', hat: '#a84922', face: '#302333', glove: '#e8bd71', staff: '#794524' };
const CRIMSON = { robe: '#d8344a', robeTrim: '#ffd08a', hat: '#7a1f3a', face: '#302333', glove: '#f0c27a', staff: '#5a2a1c' };
const S = ISLAND.scale;

// 性格表：名字、外观、站位距离和台词；行为差异放在各自的 makeDecision 里
export const AHDAI = {
  name: '学徒阿呆', shortName: '阿呆', voice: 'ahdai', statsId: 'ahdai',
  visual: { palette: ORANGE, hatScale: 1.55, hatTilt: 0.48, aimRing: false },
  spawn: { x: -2.1 * S, z: 1.6 * S }, follow: 3.6, engage: 3.2, extinguish: true,
  lines: {
    friendly: ['师父你瞄哪呢！', '这算工伤吗？'], fell: '啊啊啊鞋掉了——', squashed: '救命！我变成纸片了！',
    hurt: ['这算工伤吗？', '救命！我变成纸片了！'],
  },
};
export const AYAN = {
  name: '师姐阿焰', shortName: '阿焰', voice: 'ayan', statsId: 'ayan',
  visual: { palette: CRIMSON, hatScale: 1.15, hatTilt: -0.32, aimRing: false },
  spawn: { x: 2.4 * S, z: -2.2 * S }, follow: 3.0, engage: 1.9, extinguish: false,
  lines: {
    friendly: ['火力支援，误伤免责！', '师父你站错位置了！'], fell: '我的帽子着火了——不对，是我掉下去了！',
    squashed: '谁把铁砧扔我头上的！', hurt: ['痛！但是很燃！', '再来！'],
  },
};

export class Ahdai extends Hero {
  constructor({ scene, physics, particles, ui, persona = AHDAI, spawn = persona.spawn }) {
    const slots = new ElementSlots();
    super({ scene, physics, particles, slots, name: persona.name, voice: persona.voice, team: 'player', kind: 'apprentice', visual: persona.visual, spawn });
    this.persona = persona;
    this.shortName = persona.shortName;
    this.statsId = persona.statsId;
    this.allies = []; // 其他英雄（师父 + 另一位 AI），由 main 在开局时填好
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
    ctx.events.on('hit', (h) => {
      if (h.body === this.player?.body && h.by === this.body && Math.random() < 0.65) this.speak(pick(persona.lines.friendly));
    });
    ctx.events.on('heroFell', (e) => { if (e.hero === this) this.speak(persona.lines.fell); });
    ctx.events.on('anvilSquash', (e) => { if (e.body === this.body) this.speak(persona.lines.squashed); });
  }

  speak(text, style = 'normal') {
    if (this.speech > 0) return;
    this.speech = 1.4;
    this.bubbleText = text;
    this.ui?.bubble(this.body, text, { style, life: 2 });
    ctx.sfx('gibberish', this.body.pos, { voice: this.voice, n: 3 + Math.floor(Math.random() * 3) });
  }

  control(dt, t = 0) {
    dt = Number.isFinite(dt) ? THREE.MathUtils.clamp(dt, 0, 0.1) : 0;
    this.speech = Math.max(0, this.speech - dt);
    this.cool = Math.max(0, this.cool - dt);
    this.moveDir.set(0, 0, 0);
    const p = this.player, b = this.body;
    const rescue = this.downedAlly();
    const helping = this.persona.extinguish && p?.state === 'alive' && p.body.statuses.burn > 0;
    this.target = rescue ?? (helping ? p : this.closestEnemy());
    const goal = this.target ?? (p?.state === 'alive' ? p : null);
    if (this.state === 'alive' && goal) {
      this.aimPoint.copy(goal.body.pos);
      const stop = rescue ? COMBAT.reviveRadius * 0.8 : goal === p ? this.persona.follow : this.persona.engage;
      this.approach(goal.body.pos, stop);
    }
    super.control(dt, t);
    // canAct 也涵盖压扁和过载；击飞中不能隔空推进救援进度。
    if (!this.canAct() || b.stun > 0 || b.fallen || b.offIsland) return;
    if (rescue) {
      const r = rescue.body.pos;
      const d = Math.hypot(r.x - b.pos.x, r.z - b.pos.z);
      if (d <= COMBAT.reviveRadius && Math.abs(r.y - b.pos.y) <= 1.2) rescue.reviveTick(this, dt);
      return;
    }
    if (this.cool <= 0) this.makeDecision();
  }

  approach(pos, stop) {
    this.moveDir.set(pos.x - this.body.pos.x, 0, pos.z - this.body.pos.z);
    const d = this.moveDir.length();
    if (d <= stop) { this.moveDir.set(0, 0, 0); return; }
    this.moveDir.divideScalar(d);
    edgeSafe(this.body.pos, this.moveDir);
    this.moveDir.multiplyScalar(Math.min(1, (d - stop) / 1.4));
  }

  // 最近的倒地队友（师父或另一位 AI）；没有就返回 null
  downedAlly() {
    const list = this.allies.length ? this.allies : [this.player];
    let best = null, bd = Infinity;
    for (const h of list) {
      if (!h || h === this || h.state !== 'downed') continue;
      const d = Math.hypot(h.body.pos.x - this.body.pos.x, h.body.pos.z - this.body.pos.z);
      if (d < bd) { bd = d; best = h; }
    }
    return best;
  }

  makeDecision() {
    const p = this.player;
    if (!p || p.state !== 'alive') return;
    this.decisions++;
    const b = this.body;
    const playerDistance = Math.hypot(p.body.pos.x - b.pos.x, p.body.pos.z - b.pos.z);
    if (p.body.statuses.burn > 0 && playerDistance <= 12 && Math.random() < 0.9) {
      this.speak('师父别动我来浇水！');
      this.cast([E.water], 'bolt', p.body.pos);
      this.cool = 1.5;
      return;
    }
    const target = this.closestEnemy();
    if (!target) { this.cool = 0.25; return; }
    const distance = Math.hypot(target.body.pos.x - b.pos.x, target.body.pos.z - b.pos.z);
    if (distance > 11.5) { this.cool = 0.25; return; }
    if (distance < 4.8 && Math.random() < 0.35) {
      this.cast(pick([[E.fire, E.fire], [E.fire, E.rock], [E.rock, E.rock]]), 'bolt', target.body.pos);
      this.cool = 2.1;
      return;
    }
    if (Math.random() < 0.16) {
      this.aimPoint.copy(target.body.pos);
      this.slots.clear();
      this.slots.push(E.fire); this.slots.push(E.rock); this.slots.push(E.lightning);
      this.cool = 2.3;
      return;
    }
    const combos = [[E.lightning], [E.rock], [E.fire, E.lightning], [E.water, E.lightning]];
    if (distance < 4.6) combos.push([E.fire]);
    this.cast(pick(combos), 'bolt', target.body.pos);
    this.cool = rand(1.1, 1.8);
  }

  cast(elements, mode, target) {
    if (!this.canAct()) return false;
    this.slots.clear();
    elements.forEach((e) => this.slots.push(e));
    if (target) this.aimPoint.copy(target);
    return this.tryCast(mode);
  }

  closestEnemy() {
    let best = null, bd = Infinity;
    for (const e of this.enemies) {
      if (e.dead || e.hp <= 0 || !e.body || e.body.fallen || e.body.offIsland || e.body.pos.y < -2) continue;
      const d = Math.hypot(e.body.pos.x - this.body.pos.x, e.body.pos.z - this.body.pos.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  reset() {
    super.reset();
    this.cool = 0.3; this.speech = 0; this.target = null;
    this.moveDir.set(0, 0, 0);
  }

  onHit(h) {
    super.onHit(h);
    if (h.dmg > 0 && Math.random() < 0.2) this.speak(pick(this.persona.lines.hurt));
  }
}

// 师姐阿焰：只会放火、贴脸莽冲；不帮人灭火（她觉得着火挺好）；偶尔火力全开直接炸膛。
// 救人逻辑与阿呆共用：师父或阿呆倒地时会跑过去拉。
export class Ayan extends Ahdai {
  constructor(env) { super({ ...env, persona: AYAN }); }

  makeDecision() {
    const p = this.player;
    if (!p || p.state !== 'alive') return;
    this.decisions++;
    const target = this.closestEnemy();
    if (!target) { this.cool = 0.3; return; }
    const b = this.body;
    const distance = Math.hypot(target.body.pos.x - b.pos.x, target.body.pos.z - b.pos.z);
    if (distance > 10) { this.cool = 0.25; return; }
    if (Math.random() < 0.12) {
      this.aimPoint.copy(target.body.pos);
      this.slots.clear();
      this.slots.push(E.fire); this.slots.push(E.fire); this.slots.push(E.fire);
      this.speak('火力全开——咦？');
      this.cool = 2.4;
      return;
    }
    if (distance < 3 && Math.random() < 0.4) {
      this.cast([E.fire], 'nova', target.body.pos);
      this.speak(pick(['都给我退后！', '烤串时间！']));
      this.cool = 1.8;
      return;
    }
    const combos = distance < 5
      ? [[E.fire], [E.fire], [E.fire, E.rock], [E.fire, E.fire]]
      : [[E.fire, E.fire], [E.fire, E.lightning], [E.fire, E.rock], [E.fire]];
    this.cast(pick(combos), 'bolt', target.body.pos);
    if (Math.random() < 0.2) this.speak(pick(['烧起来才叫魔法！', '阿呆让开！', '火！更多的火！']));
    this.cool = rand(1.0, 1.6);
  }
}
