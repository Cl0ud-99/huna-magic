import assert from 'node:assert/strict';
import { Scene } from 'three';
import { PhysicsWorld, createBody } from '../../src/physics.js';
import { initSpells, clearSpells, spellCtx } from '../../src/spells.js';

// 只替代浏览器的 Canvas 绘图输出；Three 几何模型、刚体和法术调度全部真实运行。
// 不提供任意属性兜底：若生产绘图增加了依赖，测试应明确报出缺少的方法。
function installCanvas() {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  globalThis.document = {
    createElement(tag) {
      assert.equal(tag, 'canvas', 'Node 构造只允许最小 Canvas 输出替身');
      const drawing = {
        translate() {}, rotate() {}, save() {}, restore() {}, beginPath() {},
        moveTo() {}, lineTo() {}, arc() {}, stroke() {}, fillRect() {}, fillText() {},
        createRadialGradient() { return {addColorStop() {}}; },
      };
      return {width: 0, height: 0, getContext(kind) { assert.equal(kind, '2d'); return drawing; }};
    },
  };
  return () => {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else delete globalThis.document;
  };
}

export function campaignBossHarness(t) {
  const restoreCanvas = installCanvas();
  const previous = {...spellCtx}, eventMap = spellCtx.events.map;
  spellCtx.events.map = new Map();
  const physics = new PhysicsWorld(), scene = new Scene();
  const particles = {emit() {}, spawn() {}};
  const world = {groundAt: (x, z) => physics.groundAt(x, z), stones: {stones: []}};
  const env = {physics, scene, particles, enemies: [], spawnEnemy(kind, x, z) {
    const enemy = {kind, hp: 3, dead: false, x, z};
    env.enemies.push(enemy);
    return enemy;
  }};
  const events = [];
  initSpells({scene, physics, particles, world});
  for (const type of ['bossSpawn', 'bossCast', 'bossKilled', 'cast', 'explode']) {
    spellCtx.events.on(type, (data) => events.push({type, ...data}));
  }
  const bosses = [];
  t.after(() => {
    for (const boss of bosses) boss.remove();
    clearSpells();
    scene.clear();
    Object.assign(spellCtx, previous);
    spellCtx.events.map = eventMap;
    restoreCanvas();
  });
  return {
    env, events,
    track(boss) { bosses.push(boss); env.enemies.push(boss); return boss; },
    hero(x = 0, z = 4) {
      const hero = {state: 'alive', team: 'player', hp: 20, onHit(h) { this.hp -= h.dmg ?? 0; }};
      hero.body = physics.add(createBody({x, z, userData: {actor: hero}}));
      return hero;
    },
    advance(boss, heroes, seconds) {
      for (let remaining = seconds; remaining > 1e-8; remaining -= .05) {
        const dt = Math.min(.05, remaining);
        physics.time += dt;
        boss.control(dt, heroes);
      }
    },
  };
}

export function fixedRandom(value, fn) {
  const previous = Math.random;
  Math.random = () => value;
  try { return fn(); }
  finally { Math.random = previous; }
}
