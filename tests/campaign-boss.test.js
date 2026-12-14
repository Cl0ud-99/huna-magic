import assert from 'node:assert/strict';
import test from 'node:test';
import { Headmaster } from '../src/entities/boss.js';
import { ELEMENTS, ENEMIES } from '../src/config.js';
import { campaignBossHarness, fixedRandom } from './helpers/campaignBossHarness.js';
import { BOSS_PROFILES } from '../src/campaign/bossProfiles.js';
import { spellCtx, updateSpells, hit } from '../src/spells.js';
import { mulberry32 } from '../src/util.js';

async function campaignFactory() {
  const mod = await import('../src/entities/campaignBoss.js').catch((error) => {
    if (error.code === 'ERR_MODULE_NOT_FOUND') return {};
    throw error;
  });
  assert.equal(typeof mod.createCampaignBoss, 'function', '需要真实战役首领 factory');
  assert.equal(mod.BOSS_PROFILES, BOSS_PROFILES, 'content 和战斗必须复用同一份数据');
  return mod.createCampaignBoss;
}

// 换血发生在 super 后、kind 被换成新敌种、未知 id 默默生成老院长均会破坏集成协议。
test('秘法总监 20% 血量过载，加快施法但保留预警',async t=>{
  const create=await campaignFactory(),h=campaignBossHarness(t);
  const boss=h.track(create(h.env,3,-4,'archmage'));
  boss.enrage();boss.hp=boss.maxHp/5+1;
  assert.equal(boss.overloaded,false);assert.equal(boss.mul('cast'),1);
  boss.hp=boss.maxHp/5;assert.equal(boss.overloaded,true);assert.equal(boss.mul('cast'),.85);
  assert.equal(boss.telegraph,.85);
});

test('campaign factory 构造两个可识别 boss，未知 id 不生成实体', async (t) => {
  const create = await campaignFactory(), h = campaignBossHarness(t);
  for (const [id, hp, castT, summonT] of [['alchemist', 84, 1.9, 7], ['archmage', 110, 1.75, 6]]) {
    const boss = h.track(create(h.env, 3, -4, id));
    assert.equal(boss.hp, hp);
    assert.equal(boss.maxHp, hp);
    assert.equal(boss.profileId, id);
    assert.equal(boss.kind, 'boss');
    assert.ok(boss instanceof Headmaster);
    assert.ok(Math.abs(boss.castT - castT) < 1e-9);
    assert.equal(boss.summonT, summonT);
    assert.equal(boss.visual.m.mats.robe.color.getHexString(), id === 'alchemist' ? '287864' : '233b75');
    assert.equal(h.events.find((e) => e.type === 'bossSpawn' && e.boss === boss).boss.hp, hp);
  }
  const before = h.env.physics.bodies.length;
  assert.throws(() => create(h.env, 0, 0, 'not-a-boss'), /unknown|未知/i);
  assert.equal(h.env.physics.bodies.length, before);
});

// cfg 上限与两阶段池必须作用于真正 summon()，而不是只存在于 profile 数据中。
for (const [id, cap, normal, rage] of [
  ['alchemist', 5, ['goblin', 'alchemist'], ['hooker', 'goblin']],
  ['archmage', 6, ['goblin', 'warden'], ['hooker', 'warden']],
]) {
  test(`${id} 每批最多两只、护卫不占召唤 cap，狂怒换池且不突发增援`, async (t) => {
    const create = await campaignFactory(), h = campaignBossHarness(t);
    const boss = h.track(create(h.env, 0, -5, id));
    h.env.enemies.push({kind: 'warden', guard: true, hp: 20});
    boss.summon();
    assert.deepEqual(h.env.enemies.filter((e) => !e.guard && e.kind !== 'boss').map((e) => e.kind), normal);
    for (let i = 0; i < 10; i++) boss.summon();
    assert.equal(h.env.enemies.filter((e) => !e.guard && e.kind !== 'boss').length, cap);
    h.env.enemies = [boss, {kind: 'warden', guard: true, hp: 20}];
    boss.summonT = 9;
    boss.hp = boss.maxHp / 2 - 1;
    boss.enrage();
    assert.equal(boss.summonT, 9, '半血不绕过召唤冷却');
    boss.summon();
    assert.deepEqual(h.env.enemies.filter((e) => !e.guard && e.kind !== 'boss').map((e) => e.kind), rage);
    assert.equal(boss.hp, boss.maxHp / 2 - 1);
  });
}

// 仅在 profile 写间隔却仍沿用院长加速，会把有限召唤变成持续高压。
for (const [id, first, every] of [['alchemist', 7, 15], ['archmage', 6, 13]]) {
  test(`${id} 首波与后续召唤按 ${first}/${every} 秒计时，半血不加速`, async (t) => {
    const create = await campaignFactory(), h = campaignBossHarness(t);
    const boss = h.track(create(h.env, 0, -5, id));
    h.advance(boss, [], first - .1);
    assert.equal(h.env.enemies.length, 1);
    h.advance(boss, [], .2);
    assert.equal(h.env.enemies.length, 3);
    assert.deepEqual(h.env.enemies.slice(1).map(enemy => enemy.kind), BOSS_PROFILES[id].summons);
    boss.hp = boss.maxHp / 2;
    h.advance(boss, [], every - .2);
    assert.equal(h.env.enemies.length, 3);
    h.advance(boss, [], .2);
    assert.equal(h.env.enemies.length, 5);
    assert.deepEqual(h.env.enemies.slice(3).map(enemy => enemy.kind), BOSS_PROFILES[id].rageSummons);
  });
}

test('总监 .03 手滑阈值真正生效，而不是沿用院长 .05', async (t) => {
  const create = await campaignFactory(), h = campaignBossHarness(t), hero = h.hero();
  const boss = h.track(create(h.env, 0, -5, 'archmage'));
  boss.castT = 0;
  fixedRandom(.04, () => boss.control(.01, [hero]));
  assert.equal(boss.body.statuses.sheep, 0);
  assert.ok(boss.wind);
  boss.cancelWind();
  boss.castT = 0;
  fixedRandom(.02, () => boss.control(.01, [hero]));
  assert.ok(boss.body.statuses.sheep > 0);
  assert.equal(boss.wind, null);
});

test('炼金双剂第二圈重新瞄准，第一圈仍落在原处',async t=>{
  const create=await campaignFactory(), h=campaignBossHarness(t), hero=h.hero(0,4);
  const boss=h.track(create(h.env,0,-5,'alchemist'));
  boss.enrage();boss.heroes=[hero];boss.aim([hero]);
  const first=boss.chooseSpell();boss.startWind(first,.9);
  hero.body.pos.set(5,0,2);boss.cast(first);
  assert.equal(h.env.physics.zones[0].x,0);
  assert.deepEqual([boss.wind.target.x,boss.wind.target.z],[5,2]);
});
// 若预警/实际落点仍追人，离圈移动便无法真正躲开。
test('炼金锁点试剂预警 .9 秒，落点不追英雄且区域有限期', async (t) => {
  const create = await campaignFactory(), h = campaignBossHarness(t), hero = h.hero(0, 4);
  const boss = h.track(create(h.env, 0, -5, 'alchemist'));
  boss.castT = 0;
  fixedRandom(.1, () => boss.control(.01, [hero]));
  assert.equal(boss.wind?.spell.id, 'shockPuddle');
  boss.update(.01, 0);
  const locked = boss.warning.position.clone();
  assert.deepEqual([locked.x, locked.z], [0, 4]);
  assert.equal(h.env.physics.zones.length, 0);
  hero.body.pos.set(8, 0, 4);
  boss.aim([hero]); // 即使后续瞄准刷新，警示和结算仍须同点。
  h.advance(boss, [hero], .8);
  boss.update(.01, 1);
  assert.equal(h.env.physics.zones.length, 0);
  assert.equal(boss.warning.position.distanceTo(locked), 0);
  h.advance(boss, [hero], .1);
  const [zone] = h.env.physics.zones;
  assert.equal(zone.type, 'shock');
  assert.deepEqual([zone.x, zone.z, zone.life], [0, 4, 6]);
  assert.equal(h.env.physics.zonesAt(hero.body.pos.x, hero.body.pos.z, 'shock').length, 0);
  assert.equal(boss.warning.visible, false);
});

// RNG 偏向同一招也不能打破炼金半血交替；一轮双连后必须留出恢复窗口。
test('炼金半血取消旧蓄力，水电/冰面交替且每轮最多双连', async (t) => {
  const create = await campaignFactory(), h = campaignBossHarness(t), hero = h.hero();
  const boss = h.track(create(h.env, 0, -5, 'alchemist'));
  boss.castT = 0;
  fixedRandom(.1, () => boss.control(.01, [hero]));
  boss.hp = boss.maxHp / 2;
  boss.control(.01, [hero]);
  assert.equal(boss.wind, null, '阶段切换不能执行上一阶段蓄力');
  assert.equal(boss.hp, 42);
  assert.ok(boss.castT >= .85);
  fixedRandom(.1, () => h.advance(boss, [hero], 9));
  const casts = h.events.filter((e) => e.type === 'bossCast');
  assert.ok(casts.length >= 4);
  assert.deepEqual(h.env.physics.zones.slice(0, 4).map((z) => z.type), ['shock', 'ice', 'shock', 'ice']);
  assert.equal(h.env.physics.zones.filter((z) => !Number.isFinite(z.life)).length, 0);
  assert.equal(boss.cfg.corrupt, false);
});

test('战役双连之间留足 .9/.85 秒，第二招后不立刻开启第三招', async (t) => {
  const create = await campaignFactory(), h = campaignBossHarness(t), hero = h.hero();
  const boss = h.track(create(h.env, 0, -5, 'alchemist'));
  boss.hp = boss.maxHp / 2;
  boss.control(.01, [hero]);
  boss.castT = 0;
  const times = [];
  spellCtx.events.on('bossCast', ({boss: by}) => { if (by === boss) times.push(h.env.physics.time); });
  fixedRandom(.1, () => h.advance(boss, [hero], 12));
  assert.ok(times.length >= 4);
  for (let i = 1; i < times.length; i++) {
    assert.ok(times[i] - times[i - 1] >= (i % 2 ? .9 : 2.7) - 1e-6);
  }
});

// 改换阶段但漏改普通选招或 chain，会把旧铁砧/激光混入第二阶段。
test('总监半血从铁砧/激光切到流星/水电，双连可读且不少于 .85 秒', async (t) => {
  const create = await campaignFactory(), h = campaignBossHarness(t), hero = h.hero();
  const boss = h.track(create(h.env, 0, -5, 'archmage'));
  assert.equal(fixedRandom(.01, () => boss.chooseSpell()).id, 'anvil');
  assert.equal(fixedRandom(.99, () => boss.chooseSpell()).id, 'laser');
  boss.hp = boss.maxHp / 2;
  const before = boss.visual.m.mats.trim.color.getHexString();
  boss.enrage();
  assert.equal(boss.hp, 55);
  assert.notEqual(boss.visual.m.mats.trim.color.getHexString(), before);
  assert.equal(fixedRandom(.01, () => boss.chooseSpell()).id, 'meteor');
  assert.equal(fixedRandom(.99, () => boss.chooseSpell()).id, 'shockPuddle');
  boss.heroes = [hero];
  boss.aim([hero]);
  const shock = boss.rageSpells.find((s) => s.id === 'shockPuddle');
  fixedRandom(.1, () => boss.cast(shock));
  assert.equal(boss.wind?.spell.id, 'meteor');
  assert.ok(boss.wind.t >= .85);
  assert.equal(boss.wind.chain, true);
  const next = boss.wind.spell;
  const previous = Math.random;
  Math.random = mulberry32(42);
  try { boss.cast(next); } finally { Math.random = previous; }
  assert.equal(boss.wind, null);
  assert.ok(boss.meteors.length > 0);
});

// 流星不能同步瞬发或数量无限；落点固定后既能躲开也能承受基础 1 伤。
test('总监流星四个固定落点、至少 1.1 秒预警、分批命中且基础伤害 1', async (t) => {
  const create = await campaignFactory(), h = campaignBossHarness(t), hero = h.hero(2, 4);
  const boss = h.track(create(h.env, 0, -5, 'archmage'));
  boss.heroes = [hero];
  const previous = Math.random;
  Math.random = mulberry32(27);
  try { assert.equal(boss.meteorRain(), true); } finally { Math.random = previous; }
  assert.equal(boss.meteors.length, 4);
  const points = boss.meteors.map((m) => [m.x, m.z]);
  assert.deepEqual(boss.meteors.map((m) => Number(m.at.toFixed(2))), [1.1, 1.42, 1.74, 2.06]);
  const struck = h.hero(points[0][0], points[0][1]);
  hero.body.pos.set(-10, 0, 0);
  boss.updateMeteors(1.09);
  assert.equal(struck.hp, 20);
  assert.deepEqual(boss.meteors.map((m) => [m.x, m.z]), points);
  boss.updateMeteors(.02);
  assert.equal(struck.hp, 19);
  assert.equal(hero.hp, 20);
  assert.equal(boss.meteors.length, 3);
  boss.updateMeteors(1);
  assert.equal(boss.meteors.length, 0);
});

// 实际命中/湿身反噬而非只断言 cfg：所有战役首领保留玩家控场反制。
for (const id of ['alchemist', 'archmage']) {
  for (const status of ['shock', 'sheep', 'squashed', 'stun']) {
    test(`${id} ${status} 打断蓄力、跺脚及引导，不产生残余连招`, async (t) => {
      const create = await campaignFactory(), h = campaignBossHarness(t), hero = h.hero();
      const boss = h.track(create(h.env, 0, -5, id));
      boss.castT = 0;
      fixedRandom(.1, () => boss.control(.01, [hero]));
      assert.ok(boss.wind);
      boss.stomp = {t: .4};
      boss.stompRing.visible = true;
      boss.channelT = 1;
      if (status === 'shock') hit(boss.body, {dmg: 0, shock: true, by: hero.body});
      else if (status === 'stun') boss.body.stun = 1;
      else boss.body.statuses[status] = 1;
      boss.control(.05, [hero]);
      assert.equal(boss.wind, null);
      assert.equal(boss.stomp, null);
      assert.equal(boss.channelT, 0);
      assert.equal(boss.warning.visible, false);
      assert.equal(boss.stompRing.visible, false);
      assert.ok(boss.castT >= boss.telegraph);
      assert.equal(h.events.filter((e) => e.type === 'bossCast').length, 0);
    });
  }
  test(`${id} 湿身搓雷真实反噬掉血、受电且不排连招`, async (t) => {
    const create = await campaignFactory(), h = campaignBossHarness(t), hero = h.hero();
    const boss = h.track(create(h.env, 0, -5, id));
    boss.enrage();
    boss.heroes = [hero];
    boss.aim([hero]);
    boss.body.statuses.wet = 2;
    boss.cast(boss.rageSpells.find((s) => s.id === 'shockPuddle'));
    assert.equal(boss.hp, boss.maxHp - 1);
    assert.ok(boss.body.statuses.shock > 0);
    assert.equal(h.env.physics.zones.length, 0);
    assert.equal(boss.wind, null);
    assert.equal(h.events.find((e) => e.type === 'cast').backfire, true);
  });
}

// 只清 channelT 并不能停止 spells.active 里的真实激光；换阶段必须使旧引导失效。
test('总监半血切阶段取消真实激光，不让旧激光与第二阶段叠压', async (t) => {
  const create = await campaignFactory(), h = campaignBossHarness(t), hero = h.hero(0, 1);
  const boss = h.track(create(h.env, 0, -5, 'archmage'));
  boss.aim([hero]);
  boss.cast(boss.spells.find((s) => s.id === 'laser'));
  assert.ok(boss.channelT > 0);
  boss.hp = boss.maxHp / 2;
  boss.enrage();
  const hp = hero.hp;
  fixedRandom(.5, () => updateSpells(.1));
  assert.equal(hero.hp, hp, '已结束的第一阶段激光不能再伤人');
});

// 生产真实法术状态取消，而非仅把 boss.channelT 手动设为零。
for (const status of ['shock', 'sheep', 'squashed', 'stun']) {
  test(`总监真实激光被 ${status} 控制取消`, async (t) => {
    const create = await campaignFactory(), h = campaignBossHarness(t), hero = h.hero(0, 1);
    const boss = h.track(create(h.env, 0, -5, 'archmage'));
    boss.aim([hero]);
    boss.cast(boss.spells.find((s) => s.id === 'laser'));
    fixedRandom(.5, () => updateSpells(.01));
    assert.ok(hero.hp < 20, '无控制时激光真正命中');
    if (status === 'stun') boss.body.stun = 1;
    else boss.body.statuses[status] = 1;
    boss.control(.05, [hero]);
    h.env.physics.time += 1;
    const hp = hero.hp;
    fixedRandom(.5, () => updateSpells(.1));
    assert.equal(hero.hp, hp);
    assert.equal(boss.channelT, 0);
  });
}

test('Boss 死亡延迟到 control 结算且仅发一次 bossKilled，移除后不能召怪施法', async (t) => {
  const create = await campaignFactory(), h = campaignBossHarness(t), hero = h.hero();
  const boss = h.track(create(h.env, 0, -5, 'alchemist'));
  boss.onHit({by: hero.body, dmg: 999, spell: 'fixture'});
  assert.equal(boss.hp, 0);
  assert.equal(boss.pendingDeath, true);
  assert.equal(boss.dead, false);
  assert.ok(h.env.physics.bodies.includes(boss.body));
  boss.control(.01, [hero]);
  boss.control(.01, [hero]);
  assert.equal(boss.dead, true);
  const killed = h.events.filter((e) => e.type === 'bossKilled');
  assert.equal(killed.length, 1);
  assert.equal(killed[0].by, hero);
  const count = h.env.enemies.length;
  boss.summon();
  assert.equal(h.env.enemies.length, count, '已移除 Boss 不得重新召怪');
  assert.equal(boss.cast(boss.spells[0]), false);
});

// 限时场必须由真实物理衰减，不只是 cfg 写了一个有限数。
test('炼金水电/冰面按真实物理到期消失，玩家场不被首领 remove 清除', async (t) => {
  const create = await campaignFactory(), h = campaignBossHarness(t), hero = h.hero();
  const boss = h.track(create(h.env, 0, -5, 'alchemist'));
  boss.heroes = [hero];
  boss.aim([hero]);
  boss.cast(boss.spells.find((s) => s.id === 'shockPuddle'));
  boss.cast(boss.spells.find((s) => s.id === 'iceRink'));
  for (let i = 0; i < 9 * 120; i++) h.env.physics.step(1 / 120);
  assert.equal(h.env.physics.zones.filter((z) => z.by === boss.body).length, 0);
  const playerZone = h.env.physics.addZone({type: 'ice', x: 10, z: 10, by: hero.body, life: 8});
  boss.cast(boss.spells.find((s) => s.id === 'iceRink'));
  boss.remove();
  assert.equal(playerZone.dead, false);
  assert.ok(h.env.physics.zones.filter((z) => z.by === boss.body).every((z) => z.dead));
});

// remove 重复调用应无残留预警/流星/场景物体，也不可继续 action 或重复死亡事件。
test('campaign remove 幂等清理所有首领预警、流星和自己留下的区域', async (t) => {
  const create = await campaignFactory(), h = campaignBossHarness(t), hero = h.hero();
  const boss = h.track(create(h.env, 0, -5, 'archmage'));
  boss.heroes = [hero];
  boss.aim([hero]);
  boss.cast(boss.rageSpells.find((s) => s.id === 'shockPuddle'));
  boss.meteorRain();
  boss.stomp = {t: .3};
  boss.castT = 0;
  fixedRandom(.1, () => boss.control(.01, [hero]));
  const owned = [boss.visualRoot, boss.warning, boss.warningLine, boss.stompRing, boss.aura.group,
    ...boss.meteors.flatMap((m) => [m.ring, m.rock])];
  boss.remove();
  boss.remove();
  boss.control(1, [hero]);
  boss.update(1, 1);
  updateSpells(.01);
  assert.equal(boss.stomp, null);
  assert.equal(boss.wind, null);
  assert.equal(boss.channelT, 0);
  assert.equal(boss.meteors.length, 0);
  assert.equal(h.env.physics.bodies.includes(boss.body), false);
  assert.ok(owned.every((g) => g.parent === null));
  assert.equal(h.env.physics.zones.filter((z) => !z.dead && z.by === boss.body).length, 0);
});

// 若只在 super() 后换 cfg，hp、刚体与首次计时仍然会落回老院长。
test('Headmaster 在构造刚体/HP/计时前注入 cfg，且不污染默认配置', (t) => {
  const h = campaignBossHarness(t), before = JSON.stringify(ENEMIES.boss);
  const custom = h.track(new Headmaster(h.env, 2, -3, {
    id: 'fixture', name: '测试监考官',
    cfg: {hp: 96, radius: .9, height: 2.8, mass: 8, knock: .4, tenacity: .3,
      castEvery: 2.8, telegraph: .9, firstSummon: 5, blink: {first: 7}},
  }));
  assert.equal(custom.hp, 96);
  assert.equal(custom.maxHp, 96);
  assert.deepEqual([custom.body.radius, custom.body.height, custom.body.mass, custom.body.knock, custom.body.tenacity], [.9, 2.8, 8, .4, .3]);
  assert.ok(Math.abs(custom.castT - 1.9) < 1e-9);
  assert.equal(custom.summonT, 5);
  assert.equal(custom.blinkCd, 7);
  assert.equal(custom.name, '测试监考官');
  assert.equal(custom.kind, 'boss');
  assert.equal(custom.profileId, 'fixture');
  custom.cfg.blink.first = 1;
  assert.equal(JSON.stringify(ENEMIES.boss), before);
  const original = h.track(new Headmaster(h.env));
  assert.deepEqual([original.hp, original.body.mass, original.telegraph, original.summonT, original.blinkCd], [70, 6, .65, 3, 3]);
  assert.ok(Math.abs(original.castT - 1.35) < 1e-9);
  assert.equal(original.name, '老院长');
  original.summon();
  assert.deepEqual(h.env.enemies.filter((e) => e.kind !== 'boss').map((e) => e.kind), ['goblin', 'goblin', 'slime']);
  h.env.enemies = [original];
  original.enraged = true;
  original.summon();
  assert.deepEqual(h.env.enemies.filter((e) => e.kind !== 'boss').map((e) => e.kind), ['goblin', 'boar', 'slime']);
});

// 普通选招与连招必须都消费实例池；单招池不可挑出 undefined。
test('Headmaster 普通与狂怒连招均使用注入池，单招池仍可施放', (t) => {
  const h = campaignBossHarness(t), hero = h.hero();
  const ice = {el: [ELEMENTS.water, ELEMENTS.water], name: '测试冰面', radius: 3.8, range: 10};
  const shock = {el: [ELEMENTS.water, ELEMENTS.lightning], name: '测试水电', radius: 3.2, range: 10};
  const boss = h.track(new Headmaster(h.env, 0, -5, {spells: [ice], rageSpells: [shock], cfg: {backfire: 0}}));
  boss.castT = 0;
  fixedRandom(.6, () => boss.control(.01, [hero]));
  assert.equal(boss.wind?.spell.name, '测试冰面');
  boss.enraged = true;
  boss.cast(boss.wind.spell);
  assert.equal(boss.wind?.spell.name, '测试水电');
  assert.equal(boss.wind.chain, true);
  boss.cast(boss.wind.spell);
  assert.equal(boss.wind, null, '每轮最多两招，不递归连招');
  assert.deepEqual(h.env.physics.zones.map((z) => z.type), ['ice', 'shock']);
});

// 缺失或带运行时依赖的 profile 会阻塞 content 在无 DOM 的 Node 中计算波次总血量。
test('campaign profiles 在无 DOM 时提供可序列化的首领血量与限制参数', async () => {
  const mod = await import('../src/campaign/bossProfiles.js').catch((error) => {
    if (error.code === 'ERR_MODULE_NOT_FOUND') return {};
    throw error;
  });
  assert.ok(mod.BOSS_PROFILES, '需要独立纯数据 BOSS_PROFILES');
  const profiles = JSON.parse(JSON.stringify(mod.BOSS_PROFILES));
  for(const profile of Object.values(profiles)) assert.equal(profile.hp,profile.cfg.hp);
  assert.deepEqual(
    ['alchemist', 'archmage'].map((id) => {
      const p = profiles[id];
      return [p.hp, p.cfg.speed, p.cfg.castEvery, p.cfg.telegraph, p.cfg.summonEvery, p.cfg.summonCap, p.cfg.summonCount];
    }),
    [[84, 2.5, 2.8, .9, 15, 5, 2], [110, 2.7, 2.6, .85, 13, 6, 2]],
  );
  assert.deepEqual(profiles.alchemist.summons, ['goblin', 'alchemist']);
  assert.deepEqual(profiles.archmage.rageSummons, ['hooker', 'warden']);
  assert.ok(profiles.archmage.cfg.chainDelay >= .85);
  assert.deepEqual(profiles.archmage.cfg.meteor, {count: 4, dmg: 1, warn: 1.1, gap: .32, radius: 1.7});
});
