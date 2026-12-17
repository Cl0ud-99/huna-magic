import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { campaignBossHarness, fixedRandom } from './helpers/campaignBossHarness.js';
import { signatures } from '../src/studio/signatures.js';
import { guestUltimate } from '../src/studio/skills.js';
import { castClassicUltVisual } from '../src/studio/ultModels.js';
import { MAP_BOSSES } from '../src/cast.js';
import { ELEMENTS } from '../src/config.js';
import { clearSpells, updateSpells } from '../src/spells.js';
import { Headmaster } from '../src/entities/boss.js';
import { createCampaignBoss } from '../src/entities/campaignBoss.js';
import { RouteEnemy } from '../src/entities/routeEnemies.js';
import { clockHandAngles } from '../src/classroom/room.js';

function collectNames(root) {
  const names = [];
  root.traverse((n) => { if (n.name) names.push(n.name); });
  return names;
}

test('全部 26 个角色大招与 3 个兜底大招都会生成并在结束后清理 3D 模型', (t) => {
  const { env, hero } = campaignBossHarness(t);
  const enemy = hero(0, 4);
  enemy.team = 'enemy';
  const caster = hero(0, 0);
  caster.maxHp = 20;
  caster.aimDir = new THREE.Vector3(0, 0, 1);
  caster.aimPoint = new THREE.Vector3(0, 0, 4);
  caster.computeAimDir = () => {};

  const expectedPrefix = {
    nailong: 'guest-drop-nailong',
    laoda: 'guest-drop-laoda',
    dario: 'guest-drop-dario',
    dario_xmas: 'guest-drop-dario_xmas',
  };

  for (const look of Object.keys(signatures)) {
    clearSpells();
    env.physics.zones.length = 0;
    caster.hp = 20;
    caster.body.statuses.squashed = 0;
    const baseChildren = new Set(env.scene.children);
    caster.role = { look };
    const u = guestUltimate(look);
    assert.ok(u, look);
    u.cast(caster);
    // 确保 multi-beat 的大招至少推进到一个节拍模型
    for (let f = 0; f < 30; f++) {
      env.physics.time += 1 / 60;
      updateSpells(1 / 60);
    }
    const added = env.scene.children.filter((c) => !baseChildren.has(c));
    const names = added.flatMap(collectNames);
    const want = expectedPrefix[look] ?? `ult-model-${look}`;
    assert.ok(names.some((n) => n === want || n.startsWith(want)), `${look}: expected 3D model matching ${want}, got [${names.join(', ')}]`);

    // 推进完最长持续时间（chili/postcoon <= 4s, strawberry <= 8s）或 clearSpells 后不残留大招模型
    clearSpells();
    const leftovers = env.scene.children
      .filter((c) => !baseChildren.has(c) && c.name !== 'cream-strawberry')
      .flatMap(collectNames);
    assert.equal(leftovers.length, 0, `${look}: leftover models [${leftovers.join(', ')}]`);
  }

  for (const classicId of ['ahdai', 'ayan', 'ayuan']) {
    clearSpells();
    const baseChildren = new Set(env.scene.children);
    castClassicUltVisual(classicId, new THREE.Vector3(0, 0, 0));
    const added = env.scene.children.filter((c) => !baseChildren.has(c));
    assert.ok(added.some((n) => n.name === `ult-model-${classicId}`), classicId);
    clearSpells();
    assert.equal(env.scene.children.filter((c) => !baseChildren.has(c)).length, 0, classicId);
  }
});

test('六站首领与老院长的技能均生成并正确释放 3D 模型', (t) => {
  const { env, hero, track } = campaignBossHarness(t);
  const h = hero(0, 4);

  // 1. 灭建国·金甲天穹 (home 1, look armor) + 默认老院长
  for (const mapBoss of [MAP_BOSSES[1], null]) {
    const boss = track(new Headmaster(env, 0, -5, { mapBoss }));
    boss.heroes = [h];
    boss.aim([h]);
    boss.startStomp();
    boss.doStomp([h]);
    const stompName = `boss-stomp-${mapBoss?.look ?? 'headmaster'}`;
    assert.ok(env.scene.children.some((c) => c.name === stompName), stompName);

    fixedRandom(0.25, () => assert.equal(boss.meteorRain(), true));
    const meteorName = mapBoss?.look === 'armor' ? 'boss-meteor-armor' : 'boss-meteor-arcane';
    assert.ok(boss.meteors.some((m) => m.rock.name === meteorName), meteorName);

    boss.cast({ el: [ELEMENTS.fire, ELEMENTS.lightning], name: '激光', channel: 1.6 });
    const laserName = `boss-laser-prop-${mapBoss?.look ?? 'headmaster'}`;
    assert.ok(env.scene.children.some((c) => c.name === laserName), laserName);

    boss.remove();
    assert.equal(env.scene.children.some((c) => c.name === stompName || c.name === laserName), false);
  }

  // 2. 雪王·冰冠君临 (home 2, alchemist, look xuewang)
  const xuewang = track(createCampaignBoss(env, 0, -5, 'alchemist', MAP_BOSSES[2]));
  xuewang.heroes = [h];
  xuewang.aim([h]);
  xuewang.startStomp();
  xuewang.doStomp([h]);
  assert.ok(env.scene.children.some((c) => c.name === 'boss-stomp-xuewang'));
  xuewang.cast({ id: 'iceRink', el: [ELEMENTS.water, ELEMENTS.water], name: '冷凝', radius: 3.8, range: 10, lockTarget: true });
  assert.ok(env.scene.children.some((c) => c.name === 'boss-zone-prop-xuewang'));
  xuewang.remove();
  assert.equal(env.scene.children.some((c) => c.name === 'boss-stomp-xuewang' || c.name === 'boss-zone-prop-xuewang'), false);

  // 3. 达里奥·冬季终审官 (home 3, archmage, look dario_xmas)
  const darioBoss = track(createCampaignBoss(env, 0, -5, 'archmage', MAP_BOSSES[3]));
  darioBoss.heroes = [h];
  darioBoss.aim([h]);
  fixedRandom(0.25, () => assert.equal(darioBoss.meteorRain(), true));
  assert.ok(darioBoss.meteors.some((m) => m.rock.name === 'boss-meteor-dario_xmas'));
  darioBoss.cast({ id: 'shockPuddle', el: [ELEMENTS.water, ELEMENTS.lightning], name: '漏电', radius: 3.2, range: 10 });
  assert.ok(env.scene.children.some((c) => c.name === 'boss-zone-prop-dario_xmas'));
  darioBoss.remove();
  assert.equal(env.scene.children.some((c) => c.name === 'boss-zone-prop-dario_xmas'), false);

  // 4/5/6. RouteEnemy 首领：年糕魔王(4/charge)、耄耋女仆长(5/suction)、千早爱音(6/copy)
  for (const [floor, copyMode] of [[4, null], [5, null], [6, null], [6, 'fire+fire']]) {
    const mapBoss = MAP_BOSSES[floor];
    const rb = track(new RouteEnemy('boss', env, 0, -4, floor, mapBoss));
    rb.copy = copyMode;
    rb.warn(h.body.pos, 1.0, 3.0, '#ff4435');
    assert.ok(env.scene.children.some((c) => c.name === `route-boss-warn-${mapBoss.skill}`), mapBoss.skill);
    rb.impact([h], h.body.pos, 3.0, 6, copyMode);
    assert.ok(env.scene.children.some((c) => c.name === `route-boss-impact-${mapBoss.skill}`), mapBoss.skill);
    rb.remove();
    assert.equal(env.scene.children.some((c) => c.name.startsWith('route-boss-')), false);
  }
});

test('教室挂钟秒针、分针与时针随时间顺时针转动', () => {
  const t0 = new Date(2026, 0, 1, 3, 15, 0, 500);
  const t1 = new Date(2026, 0, 1, 3, 15, 1, 500);
  const a0 = clockHandAngles(t0);
  const a1 = clockHandAngles(t1);
  // 顺时针绕 +Z 为负角度递增，1 秒应前进约 -TAU/60
  const deltaSec = a1.second - a0.second;
  assert.ok(Math.abs(deltaSec + (Math.PI * 2) / 60) < 0.02, `expected ~ -TAU/60, got ${deltaSec}`);
  assert.ok(a1.minute < a0.minute, 'minute hand advances clockwise');
  assert.ok(a0.hour < 0 && a0.minute < 0, 'hands point clockwise from 12 oclock');
});

test('角色大招逐帧检查落地高度，结算后清除悬空道具',task=>{
  const {hero,env}=campaignBossHarness(task);
  const target=hero(0,6);
  target.team='enemy';
  const owner=hero(0,0);
  owner.aimDir=new THREE.Vector3(0,0,1);
  owner.aimPoint=target.body.pos.clone();
  const point=new THREE.Vector3();
  for(const look of Object.keys(signatures)){
    owner.role={look};
    target.hp=100;
    guestUltimate(look).cast(owner);
    for(let frame=0;frame<46;frame++){
      updateSpells(.045);
      for(const root of env.scene.children){
        if(!/^(ult-model-|guest-drop-)/.test(root.name))continue;
        root.updateMatrixWorld(true);
        root.traverseVisible(mesh=>{
          if(!mesh.isMesh || mesh.material.opacity<.1)return;
          const geometry=mesh.geometry;
          if(!geometry.boundingSphere)geometry.computeBoundingSphere();
          const bounds=geometry.boundingSphere;
          const low=point.copy(bounds.center).applyMatrix4(mesh.matrixWorld).y-bounds.radius*mesh.matrixWorld.getMaxScaleOnAxis();
          if(low>=-.04)return;
          const positions=geometry.attributes.position;
          let minHeight=Infinity;
          for(let index=0;index<positions.count;index++){
            minHeight=Math.min(minHeight,point.fromBufferAttribute(positions,index).applyMatrix4(mesh.matrixWorld).y);
          }
          assert.ok(minHeight>=-.04,`${look} frame=${frame}, y=${minHeight}, ${geometry.type}`);
        });
      }
    }
    clearSpells();
    assert.equal(env.scene.children.some(item=>item.name.startsWith('ult-model-')),false,look);
  }
});
