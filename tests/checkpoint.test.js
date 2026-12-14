import assert from 'node:assert/strict';
import test from 'node:test';
import { CampaignRun } from '../src/campaign/run.js';
import { createGameStats } from '../src/stats.js';
import { ROLES } from '../src/roles.js';

import { createCheckpoints } from '../src/campaign/checkpoint.js';

function fixture() {
  assert.equal(typeof createCheckpoints, 'function');
  const storage = {
    value: null,
    getItem() { return this.value; },
    setItem(key, value) { this.value = value; },
    removeItem() { this.value = null; },
  };
  const store = createCheckpoints(() => storage);
  const heroes = ['ayan', 'master', 'ahdai', 'ayuan'].map((id, i) => ({
    role: ROLES[id], hp: i + 1, energy: i + .5, state:'alive', shield:1,
  }));
  const stats = createGameStats();
  stats.elapsed = 125.5;
  stats.ayan.friendlyDamage = 2.5;
  stats.ayuan.revives = stats.reviveCount = 2;
  return { storage, store, stats, heroes };
}

test('重试与刷新独立还原四人入场值和累计统计，忽略局内临时状态', () => {
  const { storage, store, stats, heroes } = fixture();
  heroes[1].hp = 7;
  heroes[2].hp = 0;
  heroes[2].state = 'downed';
  const run = reach(7);
  store.save(run, heroes, stats);
  run.build.length = 0;
  stats.ayan.friendlyDamage = 100;
  heroes[0].hp = 0;
  const refresh = createCheckpoints(() => storage);
  for (const point of [store.retry(), refresh.resume(), refresh.retry()]) {
    assert.equal(point.playerRole, 'ayan');
    assert.equal(point.run.index, 6);
    assert.deepEqual(point.run.build, ['vitality','fire']);
    assert.deepEqual(point.heroes.ayan, {hp:1,energy:.5});
    assert.equal(point.heroes.master.hp, 7);
    assert.equal(point.heroes.ahdai.hp, 1);
    assert.equal(point.heroes.ayuan.energy, 3.5);
    assert.equal(point.stats.elapsed, 125.5);
    assert.equal(point.stats.ayan.friendlyDamage, 2.5);
    assert.equal(point.stats.reviveCount, 2);
    point.stats.ayuan.revives = 99;
  }
  assert.equal(refresh.retry().stats.ayuan.revives, 2);
});

test('演练、清场、待选和已选未推进均不改写检查点', () => {
  const { storage, store, stats, heroes } = fixture();
  const run = reach(3);
  store.save(run, heroes, stats);
  const before = storage.value;
  run.clearWave(3);
  store.save(run, heroes, stats);
  run.choose('haste');
  store.save(run, heroes, stats);
  store.save(new CampaignRun({floor:3,practice:true}), heroes, stats);
  assert.equal(storage.value, before);
  assert.equal(store.retry().run.index, 2);
});

test('损坏存档不显示继续，统计不能注入 reset、原型或全局角色属性', () => {
  const { storage, store, stats, heroes } = fixture();
  store.save(reach(7), heroes, stats);
  const good = storage.value;
  for (const mutate of [d=>d.version++, d=>d.playerRole='constructor', d=>d.run.wave++,
    d=>d.run.build.reverse(), d=>delete d.heroes.master, d=>d.heroes.ayan.hp=6,
    d=>d.heroes.ahdai.energy=9, d=>d.heroes.ayan.hp=0, d=>d.stats.elapsed=-1,
    d=>d.stats.ayuan.revives='2', d=>delete d.stats.master]) {
    const data = JSON.parse(good);
    mutate(data);
    storage.value = JSON.stringify(data);
    assert.equal(store.peek(), null);
    assert.equal(store.resume(), null);
  }
  storage.value = '{';
  assert.equal(store.resume(), null);
  const data = JSON.parse(good);
  data.stats.reset = 'bad';
  data.stats.ayan.extra = 'bad';
  data.heroes.master.perks = {fireBonus:999};
  Object.defineProperty(data.stats,'__proto__',{value:{bad:true},enumerable:true});
  storage.value = JSON.stringify(data);
  const loaded = store.resume();
  assert.equal(loaded.stats.reset, undefined);
  assert.equal(loaded.stats.ayan.extra, undefined);
  assert.equal(Object.hasOwn(loaded.stats,'__proto__'), false);
  assert.equal(loaded.heroes.master.perks, undefined);
});

test('存储拒绝访问时本页仍能重试，通关后本页不再继续', () => {
  const { stats, heroes } = fixture();
  const store = createCheckpoints(() => {throw Error('denied');});
  assert.equal(store.peek(), null);
  assert.equal(store.save(reach(8), heroes, stats), false);
  assert.equal(store.retry().run.index, 7);
  assert.equal(store.peek().localOnly, true);
  assert.equal(store.resume().playerRole, 'ayan');
  store.clear();
  assert.equal(store.peek(), null);
  assert.equal(store.retry(), null);
});

test('写满后用最新入场重试，通关只清本局最后成功写入的档', () => {
  const { storage, store, stats, heroes } = fixture();
  store.save(reach(17), heroes, stats);
  storage.setItem = () => { throw Error('quota'); };
  store.save(reach(18), heroes, stats);
  assert.equal(store.retry().run.index, 17);
  store.clear();
  assert.equal(storage.value, null);
});

test('旧页面重试和通关不能覆盖或删除另一局的新档', () => {
  const { storage, store, stats, heroes } = fixture();
  store.save(reach(17), heroes, stats);
  const other = createCheckpoints(() => storage);
  other.save(reach(1), heroes, stats);
  store.save(reach(18), heroes, stats);
  assert.equal(store.retry().run.index, 17);
  store.clear();
  assert.equal(other.resume().run.index, 0);
});

function reach(wave) {
  const run = new CampaignRun();
  const choices = ['vitality', 'fire', 'vitality', 'rescue', 'haste'];
  for (let i = 1; i < wave; i++) {
    if (run.clearWave(i).type === 'reward') assert.ok(run.choose(choices.shift()));
    assert.ok(run.advance());
  }
  return run;
}

test('十八个入场点均能恢复，不能再次领取前关奖励或直接推进', () => {
  assert.equal(typeof CampaignRun.fromSnapshot, 'function');
  for (let wave = 1; wave <= 18; wave++) {
    const data = reach(wave).snapshot();
    const run = CampaignRun.fromSnapshot(data);
    assert.deepEqual(run.snapshot(), data);
    data.build.push('supply');
    assert.equal(run.build.length, Math.floor((wave - 1) / 3));
    assert.equal(run.clearWave(wave - 1), null);
    assert.equal(run.choose('vitality'), false);
    assert.equal(run.advance(), false);
    const result = run.clearWave(wave);
    assert.equal(result.type, wave % 3 ? 'break' : 'reward');
  }
});

test('恢复拒绝演练、越界、错关、待选、已结束和违背当次三选一的成长', () => {
  assert.equal(typeof CampaignRun.fromSnapshot, 'function');
  const data = reach(7).snapshot();
  for (const bad of [null, new CampaignRun({practice:true}).snapshot(),
    ...[{wave:0}, {wave:8}, {wave:19}, {wave:'7'}, {floor:3}, {localWave:6}, {total:6},
      {practice:true}, {pendingReward:[]}, {finished:true}, {build:['vitality']},
      {build:['vitality','fire','haste']}, {build:['fire','vitality']}, {build:['vitality','__proto__']}]
      .map(patch => ({...data, ...patch})),
    {...reach(16).snapshot(), build:['vitality','fire','vitality','rescue','vitality']},
  ]) assert.equal(CampaignRun.fromSnapshot(bad), null);
});
