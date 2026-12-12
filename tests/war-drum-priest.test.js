import assert from 'node:assert/strict';
import test from 'node:test';
import { Scene } from 'three';
import { PhysicsWorld, createBody } from '../src/physics.js';
import { ctx, hit } from '../src/spells/core.js';
import * as trial from '../src/entities/trainingEnemies.js';
import { ShieldSoldier } from '../src/entities/enemies.js';
import { Enemy } from '../src/entities/enemy.js';
import { goblinModel } from '../src/entities/enemyModels.js';

// 野猪贴图需要 Canvas；只替换外观，保留真实 Enemy 配置和队伍判定。
class PlainBoar extends Enemy {
  constructor(env,x,z) { super('boar',env,x,z,goblinModel()); }
}

// 去掉举槌前摇、来源校验、速度限制或清理，会使对应行为断言失败。
function arena(t) {
  const physics = new PhysicsWorld(), scene = new Scene(), particles = { emit() {} };
  const previous = { ...ctx };
  Object.assign(ctx, { physics, scene, particles, say() {}, sfx() {}, events: { emit() {} } });
  const env = { physics, scene, particles, enemies: [] }, heroes = [];
  const a = {
    env, physics, scene, heroes,
    enemy(Type, x = 0, z = 5) {
      assert.equal(typeof Type, 'function', '缺少战鼓祭司实现');
      const e = new Type(env, x, z); e.body.pos.y = 0; e.body.grounded = true; env.enemies.push(e); return e;
    },
    hero(x = 9, z = 5) {
      const h = { state: 'alive', team: 'player', hp: 5, onHit(h) { this.hp -= h.dmg; } };
      h.body = physics.add(createBody({ x, z, y: 0, radius: .42, height: 1.35, userData: { actor: h } }));
      heroes.push(h); return h;
    },
    step(seconds, physical = false) {
      for (let elapsed = 0; elapsed < seconds - 1e-7; elapsed += 1 / 120) {
        const dt = Math.min(1 / 120, seconds - elapsed);
        for (const e of env.enemies) e.control(dt, heroes);
        if (physical) physics.fixedStep(dt); else physics.time += dt;
      }
    },
    start() { const p = a.enemy(trial.WarDrumPriest); a.hero(); return p; },
    allies(count = 2) { return Array.from({ length: count }, (_, i) => a.enemy(trial.TrainingGoblin, 2 + i * .7)); },
  };
  t.after(() => { for (const e of env.enemies) e.remove(); Object.assign(ctx, previous); });
  return a;
}
const speed = e => { e.body.drive.set(0, 0, 0); e.melee(e.env.testTarget, 20); return e.body.drive.length(); };
function boosted(t, count = 2) {
  const a = arena(t), p = a.start(), allies = a.allies(count);
  a.env.testTarget = a.heroes[0];
  a.step(.02); assert.equal(p.mode, 'drumWind');
  a.step(1.01); assert.equal(p.boosts.size, Math.min(3, count));
  return { a, p, allies };
}

test('priest waits one second and buffs at most three eligible allies', t => {
  const a = arena(t), p = a.start(), allies = a.allies(4), shield = a.enemy(ShieldSoldier, 4.8), boar = a.enemy(PlainBoar, 1);
  const thrower = a.enemy(trial.GoblinThrower, 1.5); a.env.testTarget = a.heroes[0];
  a.step(.02); assert.equal(p.mode, 'drumWind'); assert.equal(p.boosts.size, 0); assert.equal(p.warning.visible, true);
  a.step(.95); assert.equal(p.boosts.size, 0);
  a.step(.08); assert.equal(p.boosts.size, 3);
  assert.ok([...p.boosts.keys()].every(e => ['goblin', 'shield'].includes(e.kind)));
  assert.equal(speed(allies[0]), 4.5); assert.equal(speed(thrower), 3);
  assert.equal(boar.cfg.speed, 3); assert.equal(shield.cfg.speed, 2.4);
});

test('drum changes normal movement but preserves lunge speed and combat stats', t => {
  const { a, allies } = boosted(t), g = allies[0], h = a.heroes[0];
  assert.equal(speed(g), 4.5); assert.equal(g.cfg.speed, 3.6); assert.equal(g.hp, 2);
  assert.equal(g.cfg.dmg, 1); assert.equal(g.cfg.attackCd, 1.3);
  h.body.pos.x = g.body.pos.x + 2; g.lungeReadyAt = 0; g.mode = 'approach';
  a.step(.02); assert.equal(g.mode, 'lungeWind');
  a.step(.02); assert.ok(Math.abs(g.body.drive.length() - 3.6) < 1e-8, '扑打举棒前移也保持原速');
  a.step(.39);
  assert.equal(g.mode, 'lunge'); assert.ok(Math.abs(g.body.drive.length() - 11) < 1e-8);
});

test('buff ends after two seconds and drum starts are at least eight seconds apart', t => {
  const { a, p, allies } = boosted(t);
  const firstReady = p.drumReadyAt;
  a.step(2.05); assert.equal(p.boosts.size, 0); assert.equal(speed(allies[0]), 3.6);
  a.step(4.8); assert.notEqual(p.mode, 'drumWind');
  a.step(.2); assert.equal(p.mode, 'drumWind'); assert.ok(p.drumReadyAt >= firstReady + 8);
});

for (const status of ['shock', 'squashed', 'sheep', 'stun']) {
  test(`${status} interrupts windup without a delayed buff`, t => {
    const a = arena(t), p = a.start(); a.allies(); a.step(.1);
    if (status === 'stun') p.body.stun = 2; else p.body.statuses[status] = 2;
    a.step(1.2); assert.equal(p.boosts.size, 0); assert.notEqual(p.mode, 'drumWind'); assert.equal(p.warning.visible, false);
  });
  test(`${status} removes an already active buff`, t => {
    const { a, p, allies } = boosted(t);
    if (status === 'stun') p.body.stun = 2; else p.body.statuses[status] = 2;
    // 即使受益者先于祭司行动，也不能残留这一帧的加速。
    assert.equal(speed(allies[0]), 3.6); a.step(.02); assert.equal(p.boosts.size, 0);
  });
}

test('leaving the radius removes that ally permanently without replacement', t => {
  const { a, p, allies } = boosted(t, 4), [g] = allies;
  g.body.pos.x = 7; assert.equal(speed(g), 3.6); a.step(.02);
  assert.equal(p.boosts.size, 2); g.body.pos.x = 2; a.step(.02);
  assert.equal(speed(g), 3.6); assert.equal(p.boosts.size, 2); assert.equal(speed(allies[3]), 3.6);
});

test('lethal damage cancels buffs before deferred death resolves', t => {
  const { p, allies } = boosted(t);
  hit(p.body, { dmg: 3, spell: 'rock' });
  assert.ok(p.pendingDeath); assert.equal(p.boosts.size, 0); assert.equal(speed(allies[0]), 3.6);
});

test('removal clears warning, recipient marks and the physics subscription', t => {
  const { a, p, allies } = boosted(t), marks = [...p.boosts.values()];
  p.remove(); assert.equal(p.boosts.size, 0); assert.equal(p.warning.parent, null);
  for (const mark of marks) assert.equal(mark.parent, null);
  assert.equal(speed(allies[0]), 3.6); assert.equal(a.physics.listeners.get('beforeContacts').length, 2);
});

test('two priests do not stack movement boosts', t => {
  const a = arena(t), p = a.start(), second = a.enemy(trial.WarDrumPriest, -.8), allies = a.allies();
  a.env.testTarget = a.heroes[0]; a.step(1.05);
  assert.equal(p.boosts.size, 2); assert.equal(second.boosts.size, 2); assert.equal(speed(allies[0]), 4.5);
  p.remove(); assert.equal(speed(allies[0]), 4.5); second.remove(); assert.equal(speed(allies[0]), 3.6);
});

test('shield allies receive normal speed 3 without changing their configuration', t => {
  const a = arena(t); a.start(); const shield = a.enemy(ShieldSoldier, 2); a.allies(1); a.step(1.05);
  assert.ok(Math.abs(shield.body.drive.length() - 3) < 1e-8); assert.equal(shield.cfg.speed, 2.4);
});

test('a lone priest closes in and uses its slow melee instead of retreating forever', t => {
  const a = arena(t), p = a.start(), h = a.heroes[0]; a.step(.1);
  assert.equal(p.mode, 'approach'); assert.ok(p.body.drive.x > 0);
  h.body.pos.x = .8; p.attackT = 0; a.step(.02); assert.equal(p.mode, 'meleeWind');
  a.step(.55); assert.equal(h.hp, 5); a.step(.08); assert.equal(h.hp, 4); assert.equal(p.attackT > 1.8, true);
});

test('a priest beyond support range approaches its melee companions', t => {
  const a = arena(t), p = a.start(); a.allies().forEach(e => e.body.pos.x += 7);
  a.step(.1); assert.ok(p.body.drive.x > 0); assert.notEqual(p.mode, 'drumWind');
});
