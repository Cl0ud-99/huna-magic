import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPAIGN_ORDER, stationWaves } from '../src/campaign/route.js';
import { Goblin } from '../src/entities/enemies.js';
import { RouteEnemy } from '../src/entities/routeEnemies.js';
import { castSpell, spellCtx, updateSpells } from '../src/spells.js';
import { campaignBossHarness } from './helpers/campaignBossHarness.js';

function rollMud(context, rate, spawn, groundAt) {
  const { env, hero, track } = campaignBossHarness(context);
  const { physics } = env;
  physics.setGround(groundAt);
  const caster = hero(0, 0);
  const target = track(spawn(env));
  const step = 1 / rate;
  let death, depth = 0;
  spellCtx.events.on('enemyKilled', event => { death = event.cause; });
  for (let frame = 0; frame < rate * 4 && !target.dead; frame++) {
    if (frame === rate / 2) assert.ok(castSpell(caster, ['water', 'rock'], 'bolt'));
    physics.step(step);
    target.control(step, []);
    updateSpells(step);
    const { pos } = target.body;
    depth = Math.max(depth, groundAt(pos.x, pos.z) - pos.y);
  }
  return { target, death, depth };
}

for (const station of [1, 2, 3]) {
  const floor = CAMPAIGN_ORDER[station - 1];
  const { mapBoss } = stationWaves(floor, station)[5];
  for (const rate of [30, 60]) {
    test(`${mapBoss.name} 在 ${rate} 帧平地被泥球击中只受一次伤害，不被卷走`, context => {
      const { target, death, depth } = rollMud(context, rate,
        env => new RouteEnemy('boss', env, 0, 5, floor, mapBoss), () => 0);
      assert.equal(death, undefined);
      assert.equal(target.body.tenacity, target.cfg.tenacity);
      assert.equal(target.hp, target.maxHp - 1);
      assert.equal(depth, 0);
      assert.ok(target.body.pos.z > 5 && target.body.pos.z < 7);
      assert.ok(target.body.grounded);
    });
  }
}

test('泥球带高个目标滚上台阶，滚动和弹开都不穿地', context => {
  const { target, death, depth } = rollMud(context, 30, env => {
    const goblin = new Goblin(env, 0, 5);
    goblin.body.height = 3;
    return goblin;
  }, (east, south) => south > 7 ? 0.35 : 0);
  assert.equal(death, undefined);
  assert.equal(depth, 0);
  assert.equal(target.hp, target.maxHp - 1);
  assert.ok(target.body.pos.z > 8);
  assert.equal(target.body.pos.y, 0.35);
});

test('泥球滚出真实悬崖仍能带走普通小怪', context => {
  const { target, death } = rollMud(context, 60, env => new Goblin(env, 0, 5),
    (east, south) => south < 8 ? 0 : -Infinity);
  assert.equal(death, 'cliff');
  assert.ok(target.body.pos.z >= 8);
  assert.equal(target.hp, target.maxHp - 1);
});
