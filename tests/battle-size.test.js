import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { Battle } from '../src/battle.js';
import { BOSS_SCALE, STATION_BOSSES } from '../src/cast.js';
import { stationWaves } from '../src/campaign/route.js';
import { PLAYER } from '../src/config.js';
import { Player } from '../src/entities.js';
import { overheadHeight } from '../src/entities/battleSize.js';
import { ElementSlots } from '../src/input.js';
import { RELEASED, studioRole } from '../src/roles.js';
import { campaignBossHarness } from './helpers/campaignBossHarness.js';

test('战斗换装保留刚体和施法起点，血条跟随头部并兼容变形', context => {
  const { env } = campaignBossHarness(context);
  const hero = new Player({ ...env, slots: new ElementSlots() });
  const { body } = hero;
  const camera = new PerspectiveCamera();
  camera.position.set(12, 18, 12);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  for (const look of RELEASED) {
    hero.applyRole(studioRole('master', look));
    const { yaw, crystal, root, rig } = hero.visual.m;
    const scale = yaw.scale.clone();
    assert.ok(scale.x > 1 && scale.y > 1 && scale.z > 1, look);
    assert.equal(body.radius, PLAYER.radius);
    assert.equal(body.height, PLAYER.height);
    root.position.set(-3, .5, 4);
    yaw.rotation.y = 1.2;
    const origin = hero.castOrigin(new Vector3());
    yaw.scale.setScalar(1);
    assert.ok(origin.distanceTo(crystal.getWorldPosition(new Vector3())) < 1e-10, look);
    yaw.scale.copy(scale);
    const rest = overheadHeight(body, camera);
    assert.ok(rest > body.height, look);
    rig.head.position.y += .3;
    assert.ok(overheadHeight(body, camera) > rest, look);
    for (const status of ['sheep', 'squashed']) {
      body.statuses[status] = 1;
      assert.equal(overheadHeight(body, camera), body.height);
      body.statuses[status] = 0;
    }
    hero.state = 'downed';
    assert.equal(overheadHeight(body, camera), body.height);
    hero.state = 'alive';
  }
  hero.detach();
  hero.visual.dispose();
});

test('六站首领使用各自的战斗比例，保留首领整体倍率', context => {
  const { env: { scene, physics, particles }, track } = campaignBossHarness(context);
  const battle = new Battle({ scene, physics, particles });
  battle.wave = 6;
  for (const [index, profile] of STATION_BOSSES.entries()) {
    battle.waves = stationWaves(1, index + 1);
    const { bossId, bossConfig } = battle.waves[5];
    const boss = track(battle.spawnEnemy('boss', 0, 0, bossId, bossConfig));
    const model = boss.visual?.m ?? boss.m.studio;
    assert.equal(model.face.look, profile.look);
    assert.equal(model.root.scale.y, BOSS_SCALE);
    assert.ok(model.yaw.scale.toArray().every(value => value > 1), profile.look);
    assert.ok(overheadHeight(boss.body) > boss.body.height, profile.look);
  }
});
