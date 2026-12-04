import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { ISLAND, PHYSICS } from '../src/config.js';
import { APOTHEM, createBody, PhysicsWorld } from '../src/physics.js';
import { ctx } from '../src/spells/core.js';
import { Projectile } from '../src/spells/projectile.js';
import { groundAt } from '../src/world.js';

const closeTo = (actual, expected, eps = 1e-5) =>
  assert.ok(Math.abs(actual - expected) < eps, `Expected ${expected}, got ${actual}`);

test('descending out of the pool resolves a legal rim step locally', () => {
  const physics = new PhysicsWorld();
  physics.setGround(groundAt);
  const body = physics.add(createBody({ x: 2.59, y: -0.23, radius: 0.42, restitution: 0 }));
  body.vel.set(5, -10, 0);
  let lands = 0, cliffs = 0;
  physics.on('land', () => lands++);
  physics.on('cliff', () => cliffs++);
  physics.fixedStep(PHYSICS.fixedDt);
  assert.ok(body.pos.x > ISLAND.poolRadius && body.pos.x < ISLAND.rimOuter, `Teleported to x=${body.pos.x}`);
  assert.equal(body.pos.y, ISLAND.rimY);
  assert.equal(body.grounded, true);
  assert.equal(lands, 1);
  assert.equal(cliffs, 0);
});

test('a body attempting to re-enter the true cliff below the deck is still pushed out', () => {
  const physics = new PhysicsWorld();
  physics.setGround(groundAt);
  const body = physics.add(createBody({ x: APOTHEM + 0.01, y: -0.8 }));
  body.offIsland = true;
  body.vel.x = -5;
  physics.fixedStep(PHYSICS.fixedDt);
  assert.ok(body.pos.x > APOTHEM && body.pos.y < ISLAND.topY);
  closeTo(body.vel.x, 0);
  assert.equal(body.offIsland, true);
});

function arena(t) {
  const physics = new PhysicsWorld();
  const previousPhysics = ctx.physics;
  ctx.physics = physics;
  const events = [];
  const shots = [];
  t.after(() => { for (const shot of shots) shot.dispose(); ctx.physics = previousPhysics; });
  return {
    events,
    target(x, z = 0) { return physics.add(createBody({ x, z, radius: 0.36, height: 0.95 })); },
    rail(x) { physics.addSegment({ ax: x, az: -1, bx: x, bz: 1, thickness: 0.22, height: 1 }); },
    fire(o = {}) {
      const p = new Projectile({ pos: new Vector3(0, 0.75, 0), vel: new Vector3(24, 0, 0), radius: 0.36,
        onBody(body, p) { events.push({ hit: body, x: p.pos.x }); },
        onEnd(p, reason) { events.push({ reason, x: p.pos.x }); }, ...o });
      shots.push(p);
      return p;
    },
  };
}

for (const steps of [1, 6]) {
  test(`water-speed projectile hits the crossed actor in ${steps} frame(s)`, (t) => {
    const a = arena(t);
    const body = a.target(1.2);
    const p = a.fire({ gravity: -1.5 });
    for (let i = 0; i < steps && !p.done; i++) p.update(0.1 / steps);
    assert.equal(a.events[0]?.hit, body);
    assert.equal(a.events[1]?.reason, 'body');
    closeTo(a.events[0].x, 0.48);
  });
}

test('a thin railing stops a long step before it reaches an actor behind it', (t) => {
  const a = arena(t);
  a.rail(1.2); a.target(2);
  a.fire().update(0.1);
  assert.deepEqual(a.events.map(e => e.reason), ['wall']);
  closeTo(a.events[0].x, 0.62);
});

test('the sweep includes rounded railing ends but respects overflight height', (t) => {
  const a = arena(t);
  a.rail(1.2);
  a.fire({ pos: new Vector3(0, 0.75, 1.35) }).update(0.1);
  assert.equal(a.events[0]?.reason, 'wall');
  closeTo(a.events[0].x, 1.2 - Math.sqrt(0.58 ** 2 - 0.35 ** 2));
  const overhead = a.fire({ pos: new Vector3(0, 1.5, 0) });
  overhead.update(0.1);
  assert.equal(overhead.done, false);
  closeTo(overhead.pos.x, 2.4);
});

test('wall reflection uses the remaining travel and does not hit targets behind the wall', (t) => {
  const a = arena(t);
  a.rail(1.2); a.target(2);
  const returningTarget = a.target(-0.9);
  const p = a.fire({ wall: 'bounce', wallE: 1, onWall() { a.events.push({ reflected: true }); } });
  p.update(0.1);
  assert.equal(a.events[0]?.reflected, true);
  assert.equal(a.events[1]?.hit, returningTarget);
  assert.equal(a.events[2]?.reason, 'body');
  assert.equal(p.done, true);
});

test('piercing visits actors in path order only once and emits one trail per frame', (t) => {
  const a = arena(t);
  const farther = a.target(2.5), nearer = a.target(1);
  let steps = 0, trails = 0;
  const p = a.fire({ pierce: true, onStep() { steps++; }, trail() { trails++; } });
  p.update(0.1);
  p.update(1 / 60);
  assert.deepEqual(a.events.map(e => e.hit), [nearer, farther]);
  assert.equal(trails, 2);
  assert.equal(steps, 2);
});

test('piercing speed loss shortens the remaining path before another hit', (t) => {
  const a = arena(t);
  const near = a.target(0.92), far = a.target(2.87), seen = [];
  const p = a.fire({ pierce: true, onBody(body, shot) { seen.push(body); shot.vel.multiplyScalar(0.85); } });
  p.update(0.1);
  assert.deepEqual(seen, [near]);
  closeTo(p.pos.x, 2.07);
  p.update(1 / 60);
  assert.deepEqual(seen, [near, far]);
});

test('caster immunity is checked at the time of contact, not at the end of the frame', (t) => {
  const a = arena(t);
  const caster = a.target(0);
  const target = a.target(1.8);
  a.fire({ caster, immune: 0.08 }).update(0.1);
  assert.equal(a.events[0]?.hit, target);
});

test('a path meets the floor before a farther railing', (t) => {
  const a = arena(t);
  a.rail(2.9);
  a.fire({ pos: new Vector3(0, 1.03, 0), vel: new Vector3(24, -8, 0) }).update(0.1);
  assert.deepEqual(a.events.map(e => e.reason), ['ground']);
  closeTo(a.events[0].x, 2.01, 0.001);
});
