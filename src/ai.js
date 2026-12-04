// 学徒阿呆：每帧追踪、减速靠近；施法单独冷却；优先灭火和救倒地师父，偶尔手滑过载
import * as THREE from 'three';
import { ELEMENTS, COMBAT } from './config.js';
import { ElementSlots } from './input.js';
import { Hero } from './entities/hero.js';
import { edgeSafe } from './entities/enemy.js';
import { spellCtx as ctx } from './spells.js';

const E = ELEMENTS;
const rand = (a, b) => a + (b - a) * Math.random();
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const ORANGE = { robe: '#ef762e', robeTrim: '#ffe27a', hat: '#a84922', face: '#302333', glove: '#e8bd71', staff: '#794524' };

export class Ahdai extends Hero {
  constructor({ scene, physics, particles, ui, spawn = { x: -2.1, z: 1.6 } }) {
    const slots = new ElementSlots();
    super({ scene, physics, particles, slots, name: '学徒阿呆', voice: 'ahdai', team: 'player', kind: 'apprentice', visual: { palette: ORANGE, hatScale: 1.55, hatTilt: 0.48, aimRing: false }, spawn });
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
      if (h.body === this.player?.body && h.by === this.body && Math.random() < 0.65) this.speak(pick(['师父你瞄哪呢！', '这算工伤吗？']));
    });
    ctx.events.on('heroFell', (e) => { if (e.hero === this) this.speak('啊啊啊鞋掉了——'); });
    ctx.events.on('anvilSquash', (e) => { if (e.body === this.body) this.speak('救命！我变成纸片了！'); });
  }

  speak(text, style = 'normal') {
    if (this.speech > 0) return;
    this.speech = 1.4;
    this.bubbleText = text;
    this.ui?.bubble(this.body, text, { style, life: 2 });
    ctx.sfx('gibberish', this.body.pos, { voice: 'ahdai', n: 3 + Math.floor(Math.random() * 3) });
  }

  control(dt, t = 0) {
    dt = Number.isFinite(dt) ? THREE.MathUtils.clamp(dt, 0, 0.1) : 0;
    this.speech = Math.max(0, this.speech - dt);
    this.cool = Math.max(0, this.cool - dt);
    this.moveDir.set(0, 0, 0);
    const p = this.player, b = this.body;
    const rescue = p?.state === 'downed';
    const helping = p?.state === 'alive' && p.body.statuses.burn > 0;
    this.target = rescue || helping ? p : this.closestEnemy();
    const goal = this.target ?? (p?.state === 'alive' ? p : null);
    if (this.state === 'alive' && goal) {
      this.aimPoint.copy(goal.body.pos);
      const stop = rescue ? COMBAT.reviveRadius * 0.8 : goal === p ? 2.7 : 3.2;
      this.approach(goal.body.pos, stop);
    }
    super.control(dt, t);
    // canAct 也涵盖压扁和过载；击飞中不能隔空推进救援进度。
    if (!this.canAct() || b.stun > 0 || b.fallen || b.offIsland) return;
    if (rescue) {
      const d = Math.hypot(p.body.pos.x - b.pos.x, p.body.pos.z - b.pos.z);
      if (d <= COMBAT.reviveRadius && Math.abs(p.body.pos.y - b.pos.y) <= 1.2) p.reviveTick(this, dt);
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
    if (h.dmg > 0 && Math.random() < 0.2) this.speak(pick(['这算工伤吗？', '救命！我变成纸片了！']));
  }
}
