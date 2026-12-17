import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { CAMERA, COMBAT, WAVES, ENEMY_TRIAL_WAVES } from '../src/config.js';
import { ROLES, ROLE_ORDER, studioRole } from '../src/roles.js';
import { Battle } from '../src/battle.js';
import { Hero } from '../src/entities/hero.js';
import { Player } from '../src/entities.js';
import { ElementSlots } from '../src/input.js';
import { Teammate } from '../src/ai.js';
import { PhysicsWorld } from '../src/physics.js';
import { createGameStats } from '../src/stats.js';
import { spellCtx, clearSpells } from '../src/spells.js';
import { CampaignRun } from '../src/campaign/run.js';
import { createCheckpoints, createProgress } from '../src/campaign/checkpoint.js';
import { CAMPAIGN_ORDER } from '../src/campaign/route.js';
import { applyBuild, resetBuild, settleWave } from '../src/campaign/effects.js';
import { canVoice } from '../src/characterVoice.js';
import { installCanvas } from './helpers/canvas.js';

// 同 campaign-flow，跳过 WebGL 启动。运行真实开局、清场、波间推进、结算和 UI 回调。
const source = readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const block = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));
function setup(t) {
  installCanvas(t);
  const scene = new THREE.Scene(), physics = new PhysicsWorld();
  const particles = {emit(){},clear(){}}, world = {reset(){},props:{refill(){}},groundAt:()=>0};
  const previous = {...spellCtx}, rules = Hero.rules;
  Object.assign(spellCtx,{scene,physics,particles,world,arcs:{clear(){}},say(){},sfx(){},shake(){}});
  let value = null;
  const storage = {getItem:()=>value, setItem(k,v){ value=v; }, removeItem(){ value=null; }};
  const game = vm.createContext({THREE, CAMERA, COMBAT, WAVES, ENEMY_TRIAL_WAVES, ROLES, ROLE_ORDER,
    Battle, Hero, Teammate, CampaignRun, applyBuild, resetBuild, settleWave, clearSpells, spellCtx, canVoice,
    createCheckpoints:()=>createCheckpoints(()=>storage), CAMPAIGN_ORDER, campaignProgress:createProgress(), scene, physics, particles, world,
    createGameStats, window:{}, renderer:{domElement:{focus(){}}}, audio:{play(){}}, speech:{play(){},stop(){}}, banter:{stop(){}}, camYaw:0,
    player:new Player({scene,physics,particles,slots:new ElementSlots()}),
    ui:null, startFx(){}, input:{enabled:false,setEnabled(on){this.enabled=on;}},
    chooseMap(renderer,visited,select){game.selectMap=select;},
    createUI(callbacks){return {...callbacks,setState(){},role:'ayan',campaign:{showReward(opts,choose){game.choose=choose;}},
      banner(title){game.title=title;},clearFloaters(){},showAwards(){}};},
  });
  vm.runInContext([
    block('let shakeAmt', 'const shake ='),block('const inGame =', 'ui.mute(audio.muted)'),
    block('function speak(', 'bindCharacterVoice('),
    block('function prepareCampaignWave(', '// 点「开始考核」'),block('function finishMatch(', 'const camTarget ='),
    `function advance(){const h = 4; ${block("if (state === 'WAVE_CLEAR') {", 'stats.elapsed += h;')} }`,
    'stats = createGameStats();',
    'globalThis.read = () => ({battle, state, campaign, stats, battleHeroes});',
  ].join('\n'), game);
  t.after(()=>{ game.resetSandbox(); Hero.rules=rules; Object.assign(spellCtx,previous); });
  return {game, storage, read:game.read, clear(){const {battle}=game.read(); battle.clear();
    battle.wave=game.read().campaign.index+1; battle.onWaveClear(battle.wave);}};
}

test('主流程按入场存档，失败重试重建 2-2 阵容与增援，统计回滚，跨模式不串档', t => {
  const {game:g, read, storage, clear} = setup(t);
  const original = structuredClone(ROLES.ayan.perks);
  g.startMatch('campaign');
  assert.ok(storage.getItem());
  for (let i=1; i<=7; i++) {
    const entry = storage.getItem();
    clear();
    if (i===3 || i===6) {
      assert.equal(read().state, 'CAMP_REWARD');
      g.choose(i===3?'vitality':'fire');
      g.choose('haste');
    }
    assert.equal(storage.getItem(),entry);
    if (i===7) {
      g.player.hp=2; g.player.energy=4; read().stats.elapsed=65;
      spellCtx.events.emit('revive',{by:g.player});
    }
    g.advance();
    assert.equal(read().battle.wave,i+1);
    assert.notEqual(storage.getItem(),entry);
  }
  const {battle:old,stats} = read();
  old.waveTime=6; stats.elapsed=90; stats.ayan.revives++;
  g.player.hp=0; g.player.energy=0; g.player.state='downed';
  g.player.cooldowns.fire=15; g.player.body.statuses.burn=5; g.player.shield=1;
  g.physics.addZone({type:'ice',x:0,z:0,radius:3,life:10});
  g.finishMatch('DEFEAT');
  g.ui.role='master';
  g.ui.onRetry();
  const a=read();
  assert.notEqual(old,a.battle); assert.equal(old.enemies.length,0);
  assert.equal(a.battle.wave,8); assert.equal(a.battle.pendingCount,4);
  assert.equal(a.battle.waveTime,0); assert.equal(a.battle.enemies.length,10);
  old.onWaveClear(8);
  assert.equal(read().state,'PLAYING'); assert.equal(a.campaign.cleared,false);
  assert.equal(a.stats,stats); assert.equal(stats.elapsed,65); assert.equal(stats.ayan.revives,1);
  assert.equal(stats.wave,8); assert.equal(stats.floor,2); assert.equal(stats.localWave,2);
  assert.equal(stats.playerRole,'ayan'); assert.match(g.title,/2-2/);
  assert.deepEqual(a.battleHeroes.map(h=>h.role.id).join(','),'ayan,master,ahdai,ayuan');
  assert.deepEqual(a.campaign.build,['vitality','fire']);
  assert.equal(g.player.hp,2); assert.equal(g.player.energy,4); assert.equal(g.player.maxHp,5);
  assert.equal(g.player.state,'alive'); assert.equal(g.player.perks.fireBonus,3);
  assert.equal(g.player.shield,0); assert.equal(g.player.body.statuses.burn,0);
  assert.deepEqual(g.player.cooldowns,{}); assert.equal(g.physics.zones.length,0);
  assert.deepEqual(ROLES.ayan.perks,original);
  spellCtx.events.emit('revive',{by:g.player}); assert.equal(stats.ayan.revives,2);
  const saved = storage.getItem();
  g.resetSandbox();
  for (const mode of ['trial','exam','campaign']) {
    g.startMatch(mode,{practice:true,floor:3});
    g.finishMatch('VICTORY'); g.resetSandbox();
    assert.equal(storage.getItem(),saved);
  }
  assert.equal(g.ui.role,'master');
  g.ui.onResume();
  assert.equal(read().battle.wave,8); assert.equal(read().stats.ayan.revives,1);
  assert.equal(g.player.role.id,'ayan');
  g.finishMatch('DEFEAT'); g.ui.onRestart();
  assert.equal(read().state,'PLAYING');assert.ok(read().campaign.linear);
  assert.equal(read().battle.wave,1); assert.equal(read().campaign.build.length,0);
  assert.equal(read().stats.ayan.revives,0); assert.equal(read().stats.elapsed,0);
});

test('完整战役六次成长，最终胜利才删除存档，失效的继续操作不重开', t => {
  const {game:g, read, storage, clear} = setup(t);
  g.startMatch('campaign');
  const choices=['vitality','fire','haste','rescue','mobility','haste'];
  for (let i=1; i<=18; i++) {
    assert.ok(storage.getItem());
    clear();
    if(i===18){assert.equal(read().state,'CAMP_REWARD');assert.ok(storage.getItem());}
    if (read().state==='CAMP_REWARD') g.choose(choices.shift());
    if (i<18) g.advance();
  }
  assert.equal(read().state,'VICTORY'); assert.equal(choices.length,0);
  assert.equal(storage.getItem(),null);
  g.resetSandbox(); g.ui.onResume();
  assert.equal(read().state,'MENU'); assert.equal(read().campaign,null);
});

test('经典菜单开局锁定露台，原队伍自动带成长卡进入乐园', task=>{
  const {game,read,clear,storage}=setup(task);
  game.ui.onCampaign({});
  assert.equal(read().state,'PLAYING');
  assert.equal(read().campaign.current.floor,1);
  const {battle,battleHeroes}=read();
  for(let wave=1;wave<=6;wave++){
    clear();
    if(wave===3)game.choose('vitality');
    if(wave===6)game.choose('fire');
    else game.advance();
  }
  assert.equal(read().state,'PLAYING');assert.equal(read().battle,battle);
  assert.equal(read().battleHeroes,battleHeroes);
  assert.equal(battle.wave,7);assert.equal(read().campaign.current.floor,4);
  const snapshot=JSON.parse(storage.getItem()).run;
  assert.deepEqual(snapshot.route,[1,4]);assert.deepEqual(snapshot.build,['vitality','fire']);
  assert.equal(game.campaignProgress.read(),1);
  game.resetSandbox();game.ui.onCampaign({floor:2,practice:true});
  assert.equal(read().state,'MENU');
});

test('学院转场前保存下一站，失败重试立即恢复，继续中途关卡在落地前保持暂停',task=>{
  const {game,read,clear,storage}=setup(task);
  const store=createCheckpoints(()=>storage,'story');
  const roles=[{...ROLES.master,hp:ROLES.master.hp+1}];
  const arrivals=[];
  const trip={run:new CampaignRun({linear:true}),roles,store,onExit(){},chooseStation(run){
    arrivals.push(run.current.station);
    assert.equal(read().state,'ARRIVING');
    assert.equal(store.peek().run.index,run.index);
  }};
  game.startMatch('campaign',{trip});
  assert.equal(read().state,'ARRIVING');
  game.setGameState('PLAYING');
  for (let wave=1;wave<=6;wave++) {
    clear();
    if (wave===3) game.choose('vitality');
    if (wave===6) game.choose('fire');
    else game.advance();
  }
  assert.deepEqual(arrivals,[2]);
  assert.equal(store.peek().boost,true);
  game.setGameState('PLAYING');
  game.finishMatch('DEFEAT');
  game.ui.onRetry();
  assert.equal(read().state,'PLAYING');
  assert.equal(read().battleHeroes.length,1);
  assert.equal(game.player.hp,ROLES.master.hp+2);
  assert.equal(read().campaign.current.floor,4);
  clear();game.advance();
  game.resetSandbox();
  game.startMatch('campaign',{trip},store.resume());
  assert.equal(read().state,'ARRIVING');
  assert.equal(read().campaign.current.stage,2);
  assert.equal(read().battle.wave,8);
  assert.deepEqual(arrivals,[2]);
});

test('单人旅程推进站数只计入单人进度，不影响四人解锁站数',task=>{
  const map=new Map();
  const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  const {game,clear}=setup(task);
  const soloProgress=createProgress(()=>storage,'solo');
  const squadProgress=createProgress(()=>storage,'squad');
  const store=createCheckpoints(()=>storage,'story.solo');
  const trip={run:new CampaignRun({linear:true}),roles:[ROLES.master],store,progress:soloProgress,onExit(){},chooseStation(){}};
  game.startMatch('campaign',{trip});
  game.setGameState('PLAYING');
  for (let wave=1;wave<=6;wave++) {
    clear();
    if (wave===3) game.choose('vitality');
    if (wave===6) game.choose('fire');
    else game.advance();
  }
  assert.equal(soloProgress.read(),1);
  assert.equal(squadProgress.read(),0);
});

test('中途换角色或切换加强后继续存档：保留进度、限制上限血量、重设响应冷却并写回新阵容', task => {
  const map = new Map();
  const storage = { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: k => map.delete(k) };
  const { game, read, clear } = setup(task);
  const store = createCheckpoints(() => storage, 'story.solo');
  const firstRole = { ...studioRole('master', 'taffy'), hp: ROLES.master.hp + 1 };
  const firstTrip = { run: new CampaignRun({ linear: true }), roles: [firstRole], store, onExit() {}, chooseStation() {} };
  game.startMatch('campaign', { trip: firstTrip });
  game.setGameState('PLAYING');
  clear();
  game.advance();
  game.player.hp = ROLES.master.hp + 1;
  game.player.energy = 6;
  game.player.snapCooldown = 28;
  store.save(read().campaign, read().battleHeroes, read().stats);
  assert.equal(store.peek().looks[0], 'taffy');
  assert.equal(store.peek().boost, true);

  // 用新点名角色与普通属性续打同一个检查点：切角色后写回新阵容、钳制血量并清零响指冷却
  const nextRole = studioRole('master', 'maodie');
  const nextTrip = { run: store.peek().run, roles: [nextRole], store, onExit() {}, chooseStation() {} };
  game.resetSandbox();
  game.startMatch('campaign', { trip: nextTrip }, store.resume());
  assert.equal(game.player.role.look, 'maodie');
  assert.equal(game.player.hp, ROLES.master.hp);
  assert.equal(game.player.maxHp, ROLES.master.hp);
  assert.equal(game.player.energy, 6);
  assert.equal(game.player.snapCooldown, 0);
  const updated = store.peek();
  assert.equal(updated.looks[0], 'maodie');
  assert.equal(updated.boost, false);
  assert.equal(updated.heroes.master.hp, ROLES.master.hp);
});
