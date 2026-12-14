import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Scene } from 'three';
import { Battle } from '../src/battle.js';
import { CAMPAIGN_WAVES, FLOORS } from '../src/campaign/content.js';
import { updateSheep } from '../src/entities/sheep.js';
import { PhysicsWorld } from '../src/physics.js';
import { ctx } from '../src/spells/core.js';
import { projectiles } from '../src/spells/projectile.js';
import { ENEMIES } from '../src/config.js';
import { CAMPAIGN_ENEMIES } from '../src/campaign/enemyProfiles.js';
import { installCanvas } from './helpers/canvas.js';

function setup(context, waves = CAMPAIGN_WAVES) {
  installCanvas(context);
  const physics = new PhysicsWorld(), scene = new Scene(), particles = { emit() {} };
  const world = { groundAt: (east, north) => physics.groundAt(east, north), props: { refill() {} } };
  const previous = { ...ctx };
  Object.assign(ctx, { physics, scene, particles, world, say() {}, sfx() {}, shake() {} });
  const battle = new Battle({ physics, scene, particles, world, waves });
  context.after(() => { battle.clear(); Object.assign(ctx, previous); });
  return battle;
}

const units = Object.entries({ ...ENEMIES, ...CAMPAIGN_ENEMIES }).filter(([, unit]) => unit.floorNames);

test('十八关开场、增援、头目与召唤的名字和造型对应楼层，三层不重名', context => {
  const battle = setup(context);
  const roster = new Set();
  const names = new Map();
  for (const [kind, unit] of units) {
    for (const [floor, name] of Object.entries(unit.floorNames)) {
      assert.ok(name?.trim() && name !== unit.name, `${floor}/${kind}`);
      names.set(`${floor}/${kind}`, name);
    }
  }
  assert.equal(names.size, 26);
  assert.equal(new Set(names.values()).size, 26);
  for (const [index, wave] of CAMPAIGN_WAVES.entries()) {
    battle.startWave(index + 1);
    for (const group of wave.reinforcements ?? []) {
      battle.waveTime = group.at;
      battle.update(.016, group.at, []);
    }
    assert.equal(battle.pendingCount, 0);
    for (const actor of battle.enemies) if (actor.kind !== 'boss') roster.add(`${wave.floor}/${actor.kind}`);
    const champion = battle.champion;
    if (champion) {
      const before = battle.enemies.length;
      if (champion.elite) champion.rally();
      else champion.summon();
      assert.ok(battle.enemies.length > before);
      if (wave.boss) {
        assert.deepEqual(battle.enemies.slice(before).map(actor => actor.kind), champion.summons.slice(0, champion.cfg.summonCount));
        champion.enraged = true;
        const count = battle.enemies.length;
        champion.summon();
        assert.ok(battle.enemies.length > count);
        assert.deepEqual(battle.enemies.slice(count).map(actor => actor.kind), champion.rageSummons.slice(0, champion.cfg.summonCount));
      }
    }
    const actors = battle.enemies.filter(actor => actor.kind !== 'boss');
    for (const actor of actors) {
      assert.equal(actor.m.floor, wave.floor, `${wave.title} ${actor.kind}`);
      assert.equal(actor.name, names.get(`${wave.floor}/${actor.kind}`), `${wave.title} ${actor.kind}`);
    }
    battle.clear();
    assert.ok(actors.every(actor => !actor.visualRoot.parent));
  }
  assert.deepEqual(FLOORS.map(({ id }) => [...roster].filter(key => key.startsWith(`${id}/`)).length), [7, 9, 10]);
  assert.deepEqual(new Set(names.keys()), roster);
});

const skills = { goblin: 'lungeWind', boar: 'paw', thrower: 'throwWind', priest: 'drumWind',
  alchemist: 'waterWind', hooker: 'hookWind', warden: 'runeWind', slime: 'fuse', elite: 'leap' };

test('各层演练使用独立轮廓，待机与蓄力均避开地面和血条并满足绘制预算', context => {
  const battle = setup(context);
  for (const [kind, unit] of units) {
    const looks = Object.entries(unit.floorNames);
    const shapes = new Set();
    for (const [floorId, name] of looks) {
      const floor = Number(floorId);
      battle.waves = CAMPAIGN_WAVES.filter(wave => wave.floor === floor);
      battle.wave = 1;
      const actor = battle.spawnEnemy(kind, 0, -4);
      assert.equal(actor.m.floor, floor);
      assert.equal(actor.name, name);
      const parts = [];
      actor.m.yaw.traverseVisible(mesh => {
        if (mesh.isMesh) parts.push(mesh.geometry.index.count / 3);
      });
      assert.ok(parts.length <= 7 && parts.reduce((total, faces) => total + faces, 0) <= 3000, `${floor}/${kind}`);
      shapes.add(parts.join(','));
      for (const mode of ['approach', 'meleeWind', skills[kind]].filter(Boolean)) {
        actor.mode = mode;
        actor.windT = mode === 'meleeWind' ? .15 : 0;
        if (mode === 'leap') actor.leap = { x: 0, z: 0 };
        for (const time of [.01, .125, .32, .6, .97]) {
          actor.t = time * 3;
          actor.modeT = time;
          if (mode === 'fuse') actor.fuse = time * .55;
          actor.update(0);
          actor.visualRoot.updateMatrixWorld(true);
          const box = new Box3().setFromObject(actor.m.yaw, true).translate(actor.renderPos.clone().negate());
          assert.ok(box.min.y >= -.03 && box.max.y < actor.body.height + .3, `${floor}/${kind} ${mode} ${box.min.y}..${box.max.y}`);
        }
      }
      battle.clear();
    }
    assert.equal(shapes.size, looks.length, kind);
  }
});

test('芽叶、阀门、星轨随动作变化，变羊和闪白只影响当前角色', context => {
  const battle = setup(context, []);
  for (const [index, name] of ['sprout', 'valve', 'orbit'].entries()) {
    battle.world.arena = { floor: index + 1, stop() {} };
    const actor = battle.spawnEnemy('goblin', 0, -4), other = battle.spawnEnemy('goblin', 1, -4);
    const ornament = actor.visualRoot.getObjectByName(name);
    actor.t = 0;
    actor.update(0);
    const rest = ornament.quaternion.clone();
    actor.flash = .1;
    actor.t = .45;
    actor.update(.01);
    assert.ok(rest.angleTo(ornament.quaternion) > .01);
    assert.equal(ornament.material.emissiveIntensity, .7);
    assert.notEqual(other.m.head.material.emissiveIntensity, .7);
    actor.body.statuses.sheep = 1;
    updateSheep(.016);
    assert.equal(actor.visualRoot.visible, false);
    actor.body.statuses.sheep = 0;
    updateSheep(.016);
    assert.equal(actor.visualRoot.visible, true);
    battle.clear();
  }
});

test('盾牌脱落后与本体分别回收，投出的罐子保留该层外形且不随投手消失', context => {
  const battle = setup(context);
  for (const { id } of FLOORS) {
    battle.wave = battle.waves.findIndex(wave => wave.floor === id) + 1;
    const shield = battle.spawnEnemy('shield', 0, 0);
    let geometries = 0, materials = 0;
    shield.m.shield.geometry.addEventListener('dispose', () => geometries++);
    shield.m.shield.material.addEventListener('dispose', () => materials++);
    shield.dropShield();
    if (id === 2) shield.animate(1.7);
    assert.equal(materials, 0);
    shield.remove();
    shield.remove();
    assert.equal(shield.m.shield.parent, null);
    assert.deepEqual([geometries, materials], [1, 1]);
    const thrower = battle.spawnEnemy('thrower', 0, 4);
    thrower.throwPot();
    const shot = [...projectiles].find(item => item.o.caster === thrower.body);
    assert.deepEqual(shot.object.geometry.attributes.color.array, thrower.m.pot.geometry.attributes.color.array);
    thrower.remove();
    assert.equal(shot.object.parent, battle.scene);
    battle.clear();
    assert.equal(shot.object.parent, null);
  }
});
