import assert from 'node:assert/strict';
import test from 'node:test';
import { Scene, Vector3 } from 'three';
import { PhysicsWorld, createBody } from '../src/physics.js';
import { ctx } from '../src/spells/core.js';
import { projectiles } from '../src/spells/projectile.js';
import { AttackDirector } from '../src/entities/enemyTactics.js';
import { TrainingGoblin, GoblinThrower } from '../src/entities/trainingEnemies.js';

// 去掉出手机会占用、方向锁定或连续路径碰撞，会使对应测试失败。
function arena(t) {
  const physics = new PhysicsWorld(), scene = new Scene();
  const previous = { ...ctx };
  const particles = { emit() {} };
  Object.assign(ctx, { physics, scene, particles, world: { groundAt: (x,z) => physics.groundAt(x,z) }, say() {}, sfx() {}, shake() {} });
  const env = { physics, scene, particles, enemyAttacks: new AttackDirector(), enemies: [] };
  const heroes = [];
  t.after(() => { for (const shot of [...projectiles]) shot.dispose(); for (const e of env.enemies) e.remove(); Object.assign(ctx, previous); });
  return {
    env, physics, heroes,
    hero(x, z = 5) {
      const h = { state: 'alive', team: 'player', hp: 5, damage: 0 };
      h.body = physics.add(createBody({ x, z, y: 0, radius: .42, height: 1.35, mass: 1, userData: { actor: h } }));
      h.body.grounded = true;
      h.onHit = hit => { h.hp -= hit.dmg; h.damage += hit.dmg; };
      heroes.push(h); return h;
    },
    enemy(Type, x = 0, z = 5) {
      const e = new Type(env, x, z); e.body.pos.y = 0; e.body.grounded = true; env.enemies.push(e); return e;
    },
    step(seconds, physical = false) {
      for (let elapsed = 0; elapsed < seconds - 1e-7; elapsed += 1/120) {
        const dt = Math.min(1/120, seconds-elapsed);
        for (const e of env.enemies) e.control(dt, heroes);
        if (physical) physics.fixedStep(dt); else physics.time += dt;
        for (const p of [...projectiles]) p.update(dt);
      }
    },
  };
}

test('attacks on one hero have separate slots and staggered starts', () => {
  const d = new AttackDirector(), target = {}, a = {}, b = {}, c = {};
  const first = d.request(a, target, 'rush', 0);
  assert.ok(first);
  assert.equal(d.request(b, target, 'ranged', .59), null);
  const second = d.request(b, target, 'ranged', .6);
  assert.ok(second);
  assert.equal(d.request(c, target, 'rush', 2), null);
  assert.equal(d.request(c, target, 'ranged', 2), null);
  d.release(first);
  assert.ok(d.request(c, target, 'rush', 2));
});

test('an attacker cannot reserve another target while its first attack is unresolved', () => {
  const d = new AttackDirector(), owner = {}, firstTarget = {}, secondTarget = {};
  const token = d.request(owner, firstTarget, 'ranged', 0);
  assert.ok(token);
  assert.equal(d.request(owner, secondTarget, 'rush', 2), null);
  assert.ok(d.request({}, secondTarget, 'rush', 2), '其他英雄仍有自己的出手机会');
  d.release(token);
  assert.ok(d.request(owner, firstTarget, 'ranged', 2));
});

test('a live projectile reservation survives its caster dying or changing target', () => {
  const d = new AttackDirector(), target = {}, owner = {}, other = {};
  const token = d.request(owner, target, 'ranged', 0);
  owner.dead = true; owner.target = other;
  assert.equal(d.request({}, target, 'ranged', 10), null);
  d.release(token); d.release(token);
  assert.ok(d.request({}, target, 'ranged', 10));
  assert.ok(d.request({}, other, 'rush', 10));
});

test('a goblin keeps its target through small distance changes, but drops a downed target', t => {
  const a = arena(t), h1 = a.hero(2), h2 = a.hero(2.1), e = a.enemy(TrainingGoblin);
  a.step(.05); assert.equal(e.target, h1);
  h2.body.pos.x = 1.9; a.step(.3); assert.equal(e.target, h1);
  h1.state = 'downed'; a.step(.05); assert.equal(e.target, h2);
});

test('goblin lunge locks direction and leaves recovery after missing', t => {
  const a = arena(t), h = a.hero(2.2), e = a.enemy(TrainingGoblin);
  e.attackT = 0; e.lungeReadyAt = 0;
  a.step(.25);
  assert.equal(e.mode, 'lungeWind');
  h.body.pos.set(0, 0, 8);
  a.step(.18);
  assert.equal(e.mode, 'lunge');
  assert.ok(e.body.drive.x > 10);
  assert.ok(Math.abs(e.body.drive.z) < .01);
  a.step(.5);
  assert.equal(e.mode, 'recover'); assert.equal(h.damage, 0);
});

for (const status of ['shock', 'squashed', 'sheep', 'stun']) {
  test(`${status} cancels a goblin windup without immediate restart`, t => {
    const a = arena(t); a.hero(2.2); const e = a.enemy(TrainingGoblin);
    e.attackT = 0; e.lungeReadyAt = 0; a.step(.1);
    if (status === 'stun') e.body.stun = .2; else e.body.statuses[status] = .2;
    a.step(.05);
    assert.notEqual(e.mode, 'lungeWind'); assert.equal(e.warning.visible, false);
    e.body.stun = 0; for (const key in e.body.statuses) e.body.statuses[key] = 0;
    a.step(.5); assert.equal(e.mode, 'recover');
  });
}

test('lunge path hits a crossed hero once and does not hit through a railing', t => {
  const a = arena(t), h = a.hero(2.2), e = a.enemy(TrainingGoblin);
  e.attackT = 0; e.lungeReadyAt = 0; a.step(.43);
  e.body.pos.x = 3.2; a.step(.01);
  assert.equal(h.damage, 1); a.step(.4); assert.equal(h.damage, 1);
  e.remove();
  const blocked = a.enemy(TrainingGoblin, 0, 10), behind = a.hero(2.2,10);
  blocked.attackT = 0; blocked.lungeReadyAt = 0; a.step(.43);
  a.physics.addSegment({ ax:1,az:9,bx:1,bz:11,height:2 });
  blocked.body.pos.x = 3.2; a.step(.01);
  assert.equal(behind.damage, 0);
  assert.ok(blocked.body.pos.x < 1);
});

test('thrower locks the marked landing point and the pot persists after caster death', t => {
  const a = arena(t), h = a.hero(8), e = a.enemy(GoblinThrower);
  e.attackT = 0; a.step(.43);
  const marked = e.aimPoint.clone(); h.body.pos.z += 4;
  a.step(.2); assert.equal(projectiles.size, 1);
  const shot = [...projectiles][0];
  assert.ok(e.aimPoint.distanceTo(marked) < 1e-6);
  e.remove();
  h.body.pos.copy(marked); h.body.pos.y = 0;
  a.step(.8); assert.equal(projectiles.size, 0); assert.equal(h.damage, 1);
});

test('a solid wall stops a pot before an actor behind it', t => {
  const a = arena(t), h = a.hero(8), e = a.enemy(GoblinThrower);
  e.attackT = 0; a.step(.61);
  assert.equal(projectiles.size, 1, '先确认投掷物已经发出');
  a.physics.addSegment({ ax:4,az:3,bx:4,bz:7,height:5 });
  a.step(.8);
  assert.equal(h.damage, 0); assert.equal(projectiles.size, 0);
});

test('interrupting a thrower cancels its marker, but cannot erase a thrown pot', t => {
  const a = arena(t); a.hero(8); const e = a.enemy(GoblinThrower);
  e.attackT = 0; a.step(.2); e.body.statuses.shock = .2; a.step(.01);
  assert.equal(e.warning.visible, false); assert.equal(projectiles.size, 0);
  e.body.statuses.shock = 0; a.step(1.1); e.attackT = 0; a.step(.62);
  assert.equal(projectiles.size, 1);
  e.body.statuses.sheep = 1; a.step(.01); assert.equal(projectiles.size, 1);
});

test('thrower melee cannot hit through a solid pillar', t => {
  const a=arena(t),h=a.hero(1.1,5.8),e=a.enemy(GoblinThrower,-1.1,5.8);
  a.physics.addCircle({x:0,z:5,radius:.92,y0:-.3,height:2});
  e.attackT=0;e.retreatReadyAt=99;
  a.step(.8);
  assert.equal(h.damage,0);
  assert.equal(e.mode,'recover');
});

test('a thrower retreats only briefly and still fights when it is the last enemy', t => {
  const a = arena(t); const h = a.hero(2), e = a.enemy(GoblinThrower);
  e.attackT = 0; a.step(.5); assert.ok(e.body.drive.x < 0);
  a.step(.65); assert.equal(e.body.drive.lengthSq(), 0);
  a.step(.8); assert.ok(h.damage > 0);
});
