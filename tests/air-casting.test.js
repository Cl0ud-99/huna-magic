import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { PLAYER, SPELL_BOOK, ULT } from '../src/config.js';
import { Player } from '../src/entities.js';
import { Input } from '../src/input.js';
import { createBody, APOTHEM } from '../src/physics.js';
import { castSpell, clearSpells, spellCtx, updateSpells } from '../src/spells.js';
import { freeTarget, groundTarget, sweep } from '../src/spells/aim.js';
import { conduct } from '../src/spells/core.js';
import { projectiles } from '../src/spells/projectile.js';
import { tryUlt } from '../src/ultimates.js';
import { groundAt } from '../src/world.js';
import { discGround, TIP } from '../src/world/starDisc.js';
import { clipToWorkshop, landing, workshopGround } from '../src/world/workshop.js';
import { campaignBossHarness, fixedRandom } from './helpers/campaignBossHarness.js';

function setup(context) {
  const game = campaignBossHarness(context);
  const { physics, scene } = game.env;
  physics.setGround(workshopGround);
  physics.landing = landing;
  physics.clipGround = clipToWorkshop;
  const caster = game.hero(10, 0);
  caster.body.height = PLAYER.height;
  caster.body.type = 'player';
  caster.aimPoint = new Vector3();
  caster.aimDir = new Vector3();
  caster.moveDir = new Vector3();
  function aim(point) {
    const air = !Number.isFinite(physics.groundAt(point.x, point.z));
    Player.prototype.setInput.call(caster, new Vector3(), point, point.y, air);
    Player.prototype.computeAimDir.call(caster);
  }
  aim(new Vector3(2, 1.2, 0));
  return { caster, aim, physics, scene, hero: game.hero };
}

test('鼠标射线投向桥缝时不吸回岸边，移回桥面后恢复平射', context => {
  const { caster, aim } = setup(context);
  const camera = new PerspectiveCamera(34, 1.5, .5, 700);
  camera.position.set(24, 24, 0);
  camera.lookAt(4, 0, 0);
  camera.updateMatrixWorld();
  const previous = globalThis.window;
  globalThis.window = { addEventListener() {} };
  context.after(() => { if (previous === undefined) delete globalThis.window; else globalThis.window = previous; });
  const input = new Input({ setAttribute() {}, addEventListener() {} }, camera);
  for (const point of [new Vector3(2, 0, 0), new Vector3(4.99, 0, 0), new Vector3(2, 0, 8)]) {
    const cursor = point.clone().project(camera);
    input.ndc.copy(cursor);
    input.update(caster.body.pos, 0, workshopGround);
    aim(input.aimPoint);
    assert.equal(input.airAim, point.z === 0);
    assert.equal(caster.airAim, input.airAim);
    assert.ok(input.raycaster.ray.distanceToPoint(input.aimPoint) < 1e-6);
    if (point.x === 2 && !point.z) assert.ok(caster.aimDir.y > 0);
    if (point.z) assert.equal(caster.aimDir.y, 0);
  }
});

test('三层悬空目标保留坐标与高度，射程按水平距离限制，首领仍瞄准地面', context => {
  const { caster, aim, physics } = setup(context);
  assert.deepEqual(freeTarget(caster, 10).toArray(), [2, 1.2, 0]);
  const safe = groundTarget(caster, 10);
  assert.ok(Math.abs(safe.x - 5.3) < 1e-6);
  assert.deepEqual(freeTarget({ ...caster, team: 'enemy' }, 10), safe);
  assert.deepEqual(freeTarget(caster, 3).toArray(), [7, 0, 0]);
  for (const [edge, ground] of [[APOTHEM, groundAt], [TIP, discGround]]) {
    physics.setGround(ground);
    caster.body.pos.set(edge - 6, 0, 0);
    aim(new Vector3(edge + 9, 1.2, 0));
    assert.deepEqual(freeTarget(caster, 10).toArray(), [edge + 4, 1.2, 0]);
    assert.deepEqual(freeTarget(caster, 12).toArray(), [edge + 6, 1.2, 0]);
  }
});

test('14 种左键法术均可朝空隙释放，弹道和持续技能保持正确方向', context => {
  const { caster, physics } = setup(context);
  for (const key of Object.keys(SPELL_BOOK)) {
    caster.body.vel.set(0, 0, 0);
    assert.equal(castSpell(caster, key.split('+'), 'bolt'), true, key);
    fixedRandom(.5, () => updateSpells(1 / 60));
    for (const shot of projectiles) {
      assert.ok(shot.vel.x < 0 && shot.vel.y > 0, key);
      assert.ok(Number.isFinite(shot.pos.length()), key);
    }
    if (key === 'fire+lightning') assert.ok(spellCtx.arcs.segs.some(segment => segment.b.y > segment.a.y));
    if (key === 'fire+water') assert.equal(physics.zones[0].type, 'fog');
    clearSpells();
  }
});

test('悬空冰场和水电只命中同高度的实体，不产生支撑，导电不传到下方', context => {
  const { caster, physics, scene, hero } = setup(context);
  const nearby = hero(2, 0), high = hero(3, 0), below = hero(1, 0);
  nearby.body.pos.y = .7;
  high.body.pos.y = 4;
  below.body.pos.y = -1.5;
  for (const elements of [['water', 'water'], ['water', 'lightning']]) {
    assert.ok(castSpell(caster, elements, 'bolt'));
    const zone = physics.zones.at(-1);
    assert.equal(zone.air, true);
    assert.deepEqual(scene.children.at(-1).position.toArray(), [2, 1.2, 0]);
    assert.equal(zone.y, caster.aimPoint.y);
  }
  physics.step(1 / 60);
  for (const zone of physics.zones) assert.deepEqual([...zone.inside], [nearby.body.id]);
  assert.equal(nearby.body.onIce, true);
  assert.equal(nearby.body.supported, false);
  assert.equal(nearby.body.slow, .3);
  assert.equal(conduct(high.body.pos, caster.body), false);
  assert.equal(conduct(caster.aimPoint, caster.body), true);
  assert.deepEqual([nearby.hp, high.hp, below.hp], [18, 20, 20]);
  assert.equal(physics.groundAt(2, 0), -Infinity);
});

test('雷击命中悬空水洼，电弧跟随高度，地面水池的提示坐标有效', context => {
  const { caster, physics, hero } = setup(context);
  const target = hero(2, 2);
  castSpell(caster, ['water', 'lightning'], 'bolt');
  spellCtx.arcs.clear();
  fixedRandom(.4, () => updateSpells(.01));
  assert.ok(spellCtx.arcs.segs.length > 0 && spellCtx.arcs.segs.every(segment => segment.a.y > 1));
  castSpell(caster, ['lightning'], 'bolt');
  assert.equal(target.hp, 19);
  const pool = { x: 12, z: 2, radius: 2, surfaceY: .04 };
  physics.addWater(pool);
  let message;
  spellCtx.say = pos => { message = pos.clone(); };
  assert.ok(conduct(new Vector3(12, 0, 2), caster.body));
  assert.ok(Number.isFinite(message.y));
});

test('铁砧与铁砧雨预警保留空中高度，普通铁砧砸完后继续下落', context => {
  const { caster, scene } = setup(context);
  const rings = () => scene.children.filter(child => child.userData.cross);
  castSpell(caster, ['rock', 'rock'], 'bolt');
  assert.deepEqual(rings()[0].position.toArray(), [2, 1.26, 0]);
  const anvil = scene.children.at(-1);
  for (let frame = 0; frame < 100; frame++) updateSpells(1 / 60);
  assert.equal(rings().length, 0);
  assert.ok(anvil.position.y < 0);
  Object.assign(caster, { energy: ULT.max, canAct: () => true, role: { id: 'master' } });
  assert.ok(tryUlt(caster));
  caster.aimPoint.set(12, 0, 0);
  updateSpells(.01);
  assert.deepEqual(rings()[0].position.toArray(), [2, 1.26, 0]);
});

for (const rate of [30, 60, 120]) {
  test(`悬空磁力将岸边角色拉进沟里并触发坠落，远处施法者安全（${rate} FPS）`, context => {
    const { caster, physics, hero } = setup(context);
    const target = hero(6, 0);
    const falls = [];
    physics.on('cliff', ({ body }) => falls.push(body));
    assert.ok(castSpell(caster, ['lightning', 'rock'], 'bolt'));
    caster.aimPoint.set(9, 0, 0);
    for (let frame = 0; frame < rate * 2; frame++) {
      physics.step(1 / rate);
      updateSpells(1 / rate);
    }
    assert.deepEqual(falls, [target.body]);
    assert.equal(target.hp, 19);
    assert.ok(target.body.pos.y < -6);
    assert.equal(caster.body.offIsland, false);
  });
}

test('地面磁力照常炸开，右键仍在脚下施放，倾斜射线判定高度正确', context => {
  const { caster, aim, physics, hero } = setup(context);
  aim(new Vector3(7, 0, 0));
  const target = hero(7.5, 0);
  castSpell(caster, ['lightning', 'rock'], 'bolt');
  for (let frame = 0; frame < 73; frame++) updateSpells(1 / 60);
  assert.ok(target.body.vel.y > 0 && target.hp === 19);
  aim(new Vector3(2, 1.2, 0));
  castSpell(caster, ['water', 'water'], 'nova');
  const [ice] = physics.zones;
  assert.deepEqual([ice.x, ice.y, ice.z, ice.air], [10, 0, 0, false]);
  const flying = physics.add(createBody({ x: 5, y: 4.5 }));
  const ray = sweep(new Vector3(), new Vector3(1, 1, 0).normalize(), 10, .3);
  assert.deepEqual(ray.hits.map(hit => hit.body), [flying]);
});
