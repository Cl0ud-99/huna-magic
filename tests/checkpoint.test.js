import assert from 'node:assert/strict';
import test from 'node:test';
import { CampaignRun } from '../src/campaign/run.js';
import { createGameStats } from '../src/stats.js';
import { ROLES, ROLE_ORDER, studioRole } from '../src/roles.js';

import { createCheckpoints, createProgress } from '../src/campaign/checkpoint.js';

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

test('新档按被保存的人物校验生命，旧档按座位读取并限制新上限',()=>{
  const {storage,stats}=fixture();
  const create=()=>createCheckpoints(()=>storage,'story.solo');
  const run=new CampaignRun({linear:true});
  const role=studioRole('master','nailong');
  assert.ok(create().save(run,[{role,hp:7,energy:0}],stats));
  const read=create().peek();
  assert.equal(read.heroes.master.hp,7);
  assert.ok(!('boost' in read));
  const old=JSON.parse(storage.value);
  assert.ok(!('boost' in old));
  old.boost=true;
  old.heroes.master.hp=8;
  storage.value=JSON.stringify(old);
  assert.equal(create().peek().heroes.master.hp,7);
  old.heroes.master.hp=3;
  storage.value=JSON.stringify(old);
  assert.equal(create().peek().heroes.master.hp,3);
  delete old.studentStats;
  old.looks=['maodie','taffy','anon_school','xuewang_ball'];
  old.heroes.master.hp=7;
  storage.value=JSON.stringify(old);
  assert.equal(create().peek().heroes.master.hp,4);
  old.heroes.master.hp=8;
  storage.value=JSON.stringify(old);
  assert.equal(create().peek(),null);
});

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

test('旧存档里的守关造型恢复为对应同学，双奶龙保留经典款原位及进度', () => {
  const { storage, store, stats, heroes } = fixture();
  store.save(reach(7), heroes, stats);
  const data = JSON.parse(storage.value);
  data.looks = ['taffy_cat','nailong_baby','nailong','xuewang'];
  storage.value = JSON.stringify(data);
  const point = createCheckpoints(() => storage).resume();
  assert.deepEqual(point.looks,['taffy','maodie','nailong','xuewang_ball']);
  assert.equal(point.run.index,6);
});

test('旧队伍同时有守关和教室造型时只补空位，原本重复或未知的造型仍无效', () => {
  const { storage, store, stats, heroes } = fixture();
  store.save(reach(7), heroes, stats);
  const data = JSON.parse(storage.value);
  const resume = looks => {
    storage.value = JSON.stringify({...data,looks});
    return createCheckpoints(() => storage).resume();
  };
  const point = resume(['taffy_cat','taffy','xuewang','xuewang_ball']);
  assert.deepEqual(point.looks,['maodie','taffy','anon_school','xuewang_ball']);
  assert.deepEqual(resume(['fizz','doubao','melon','dario']).looks,['taffy','doubao','xuewang_ball','maodie']);
  assert.equal(point.run.index,6);
  assert.equal(resume(['taffy_cat','taffy_cat','taffy','nailong']),null);
  assert.equal(resume(['taffy_cat','taffy','unknown','nailong']),null);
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

test('学院进度只在主线首领领奖后增加，重开、演练、自由挑战和清档均保留解锁',()=>{
  const values=new Map();
  const getStorage=()=>({getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)});
  const progress=createProgress(getStorage);
  const story=createCheckpoints(getStorage,'story');
  const free=createCheckpoints(getStorage,'free');
  const {stats}=fixture();
  const team=ROLE_ORDER.map(id=>({role:ROLES[id],hp:ROLES[id].hp,energy:2}));
  const run=new CampaignRun({linear:true,monsterSeed:42});
  const practice=new CampaignRun({linear:true,firstMap:3,practice:true});
  const challenge=new CampaignRun({firstMap:5});
  for (const other of [practice,challenge]) {
    for (let wave=1;wave<=6;wave++) {
      const result=other.clearWave(wave);
      if (result.options) other.choose(result.options[0].id);
      if (wave<6) other.advance();
    }
    progress.record(other);
    assert.equal(progress.read(),0);
  }
  challenge.advance(3);
  assert.ok(free.save(challenge,team,stats));
  for (let wave=1;wave<=36;wave++) {
    assert.ok(story.save(run,team,stats));
    assert.equal(story.save(practice,team,stats),false);
    assert.equal(story.save(challenge,team,stats),false);
    const point=createCheckpoints(getStorage,'story').resume();
    assert.deepEqual(point.run.snapshot(),run.snapshot());
    assert.deepEqual(point.looks,team.map(hero=>hero.role.look));
    assert.equal(point.solo,false);
    const result=run.clearWave(wave);
    progress.record(run);
    assert.equal(progress.read(),Math.floor((wave-1)/6));
    if (result.options) run.choose(result.options[0].id);
    progress.record(run);
    assert.equal(createProgress(getStorage).read(),Math.floor(wave/6));
    if (wave<36) run.advance();
  }
  story.clear();
  assert.equal(story.peek(),null);
  assert.deepEqual(free.resume().run.route,[5,3]);
  story.save(new CampaignRun({linear:true}),team,stats);
  assert.equal(createProgress(getStorage).read(),6);
  assert.equal(story.peek().run.build.length,0);
});

test('主线拒绝改道和无标志的自由存档，单人存档保留成长卡，存储不可用时可在本页继续',()=>{
  const {storage,stats}=fixture();
  const story=createCheckpoints(()=>storage,'story');
  const run=new CampaignRun({linear:true});
  const solo=[{role:ROLES.master,hp:ROLES.master.hp,energy:2}];
  const denied=()=>{throw new Error('denied');};
  const local=createCheckpoints(denied,'story'), progress=createProgress(denied);
  for (let wave=1;wave<=6;wave++) {
    const result=run.clearWave(wave);
    if (result.options) run.choose(result.options[0].id);
    progress.record(run);
    assert.ok(run.advance());
  }
  assert.equal(progress.read(),1);
  assert.equal(local.save(run,solo,stats),false);
  assert.ok(local.peek().localOnly);
  assert.equal(local.resume().run.current.floor,4);
  assert.ok(story.save(run,solo,stats));
  assert.ok(story.retry().solo && !('boost' in story.retry()));
  const saved=storage.value;
  for (const change of [data=>{data.run.route=[1,6];data.run.floor=6;},data=>delete data.run.linear,
    data=>data.heroes.master.hp=9,data=>data.playerRole='ayan',data=>delete data.looks]) {
    const data=JSON.parse(saved);
    change(data);
    storage.value=JSON.stringify(data);
    assert.equal(createCheckpoints(()=>storage,'story').peek(),null);
  }
});

test('单人与四人进度和检查点分键存储，旧单人存档只迁移到单人不污染四人组队',()=>{
  const map=new Map();
  const getStorage=()=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)});
  const soloProgress=createProgress(getStorage,'solo');
  const squadProgress=createProgress(getStorage,'squad');
  const storySolo=createCheckpoints(getStorage,'story.solo');
  const storySquad=createCheckpoints(getStorage,'story.squad');
  const {stats}=fixture();
  const soloTeam=[{role:ROLES.master,hp:ROLES.master.hp,energy:1}];
  const squadTeam=ROLE_ORDER.map(id=>({role:ROLES[id],hp:ROLES[id].hp,energy:2}));
  const soloRun=new CampaignRun({linear:true});
  for (let w=1;w<=6;w++){ const r=soloRun.clearWave(w); if(r.options) soloRun.choose(r.options[0].id); soloProgress.record(soloRun); soloRun.advance(); }
  assert.equal(soloProgress.read(),1);
  assert.equal(squadProgress.read(),0);
  assert.equal(storySquad.save(soloRun,soloTeam,stats),false);
  assert.equal(storySolo.save(soloRun,squadTeam,stats),false);
  assert.ok(storySolo.save(soloRun,soloTeam,stats));
  assert.equal(storySquad.peek(),null);
  assert.ok(storySquad.save(new CampaignRun({linear:true}),squadTeam,stats));
  assert.equal(storySolo.peek().solo,true);
  assert.equal(storySquad.peek().solo,false);

  // 旧版单人存档 huna-magic.campaign.story：四人读取忽略，单人自动迁移并在通关清除后不复活
  const legacySolo=map.get('huna-magic.campaign.story.solo');
  map.clear();
  map.set('huna-magic.campaign.story',legacySolo);
  const freshSquad=createCheckpoints(getStorage,'story.squad');
  assert.equal(freshSquad.peek(),null);
  assert.equal(map.get('huna-magic.campaign.story'),legacySolo);
  const freshSolo=createCheckpoints(getStorage,'story.solo');
  assert.equal(freshSolo.resume().solo,true);
  assert.equal(map.has('huna-magic.campaign.story'),false);
  freshSolo.clear();
  assert.equal(freshSolo.peek(),null);
});
