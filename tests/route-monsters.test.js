import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Box3, Scene } from 'three';
import { Battle } from '../src/battle.js';
import { encountered, recordEnemies } from '../src/ui/encounters.js';
import { monsters } from '../src/campaign/monsters.js';
import { stationWaves } from '../src/campaign/route.js';
import { CampaignRun } from '../src/campaign/run.js';
import { createBody, PhysicsWorld } from '../src/physics.js';
import { ctx, hit } from '../src/spells/core.js';
import { projectiles } from '../src/spells/projectile.js';
import { installCanvas } from './helpers/canvas.js';

test('六图名单与设计册一致，逐站逐关核对 A/B 编队和每一批援军',()=>{
  const design=readFileSync(new URL('../public/monster-design.html',import.meta.url),'utf8');
  const names=Array.from(design.matchAll(/^([\u4e00-\u9fff]+)\|/gm),match=>match[1]);
  assert.equal(names.length,84);
  assert.deepEqual(monsters.flat().map(unit=>unit.name),names);
  const plans=Array.from(design.matchAll(/'([a-n/]+)'/g),match=>match[1]).filter(code=>code.length>=3&&code.includes('a'));
  assert.equal(plans.length,30);
  for(const floor of [1,2,3,4,5,6])for(const team of [0,1])for(let station=1;station<=6;station++){
    const waves=stationWaves(floor,station,team);
    assert.deepEqual(waves[5].list,[]);
    const groups=waves.flatMap(wave=>[wave,...wave.reinforcements]);
    const slots=groups.flatMap(group=>group.list.flatMap(([,count,slot])=>Array(count).fill(slot)));
    assert.equal(slots.length,[32,37,42,47,52,59][station-1]);
    assert.deepEqual(new Set(slots),new Set(monsters[floor-1].map(unit=>unit.slot)));
    assert.deepEqual(waves.filter(wave=>wave.eliteHp).map(wave=>wave.stage),[3,5]);
    for(const [index,wave] of waves.slice(0,5).entries()){
      const actual=[wave,...wave.reinforcements].map(group=>group.list.map(([kind,count,slot])=>{
        assert.equal(monsters[floor-1][slot].kind,kind);
        return String.fromCharCode(97+(slot^team)).repeat(count);
      }).join(''));
      assert.equal(actual.join('/'),plans[(station-1)*5+index]);
      assert.ok(actual[0].length<=6&&actual.slice(1).every(batch=>batch.length<=4));
    }
  }
});

test('六图实战入场即点亮图鉴，两套编队各自覆盖 84 种，援军名额不被召唤占用',task=>{
  const {battle,hero}=setup(task);
  battle.world.props={refill(){}};
  const found=new Set();
  battle.ui={onEncounter(enemy,boss){
    recordEnemies([enemy],boss);
    assert.ok(encountered(enemy.monster));
    found.add(enemy.monster);
  }};
  for(const team of [0,1]){
    found.clear();
    for(const [index,floor] of [1,4,6,2,5,3].entries()){
      battle.world.arena.floor=floor;
      battle.waves=stationWaves(floor,index+1,team);
      for(let stage=1;stage<=5;stage++){
        battle.startWave(stage);
        for(const group of [...battle.pendingReinforcements]){
          for(const enemy of battle.enemies)enemy.remove();
          battle.update(.1,0,[hero]);
          const count=group.markers.length;
          for(let extra=0;extra<6-count;extra++)assert.ok(battle.spawnEnemy('goblin',extra,0));
          assert.equal(battle.spawnEnemy('goblin',1,2),null);
          battle.update(1.21,0,[hero]);
          assert.equal(battle.enemies.length,6);
        }
        assert.equal(battle.pendingCount,0);
        battle.clear();
      }
    }
    assert.equal(found.size,84);
  }
});

test('同站保持阵容，旧档默认 A，新档恢复原抽取结果',()=>{
  const run=new CampaignRun({firstMap:5,monsterSeed:1});
  for(let index=1;index<=6;index++){
    const event=run.clearWave(index);
    if(event.options)run.choose(event.options[0].id);
    run.advance(index===6?1:undefined);
  }
  assert.deepEqual(run.waves.map(wave=>wave.monsterTeam),[1,1,1,1,1,1,0,0,0,0,0,0]);
  const data=run.snapshot();
  assert.deepEqual(CampaignRun.fromSnapshot(data).waves,run.waves);
  assert.equal(CampaignRun.fromSnapshot({...data,monsterSeed:64}),null);
  delete data.monsterSeed;
  assert.equal(CampaignRun.fromSnapshot(data).waves[0].monsterTeam,0);
});

function setup(task){
  installCanvas(task);
  const old={...ctx};
  const scene=new Scene(),physics=new PhysicsWorld(),particles={emit(){}};
  const world={arena:{floor:1,start(){},stop(){},walk(){},step(){}}};
  Object.assign(ctx,{scene,physics,particles,world,sfx(){},say(){}});
  const battle=new Battle({world,scene,physics,particles});
  const hero={team:'player',hp:10,state:'alive'};
  hero.body=physics.add(createBody({x:0,z:4,userData:{actor:hero}}));
  task.after(()=>{battle.clear();Object.assign(ctx,old);});
  function spawn(slot,east=0){
    return battle.spawnEnemy(monsters[world.arena.floor-1][slot].kind,east,0,undefined,undefined,slot);
  }
  function start(floor,station=6){
    battle.clear();world.arena.floor=floor;battle.waves=stationWaves(floor,station);battle.wave=1;
  }
  function tick(frames){
    for(let index=0;index<frames;index++){
      physics.step(.05);battle.update(.05,physics.time,[hero]);
      for(const shot of projectiles)shot.update(.05);
    }
  }
  return {battle,physics,scene,hero,start,spawn,tick};
}

test('84 个怪物可生成、更新并回收模型，首领召唤沿用地图和站次限制',task=>{
  const {battle,scene,physics,start,spawn,tick}=setup(task);
  const heads=new Map();
  for(const unit of monsters.flat()){
    start(unit.floor);
    const actor=spawn(unit.slot);
    assert.equal(actor.name,unit.name);
    const part=actor.m.head ?? actor.m.shell ?? actor.m.blob;
    const shape=createHash('sha256').update(part.geometry.attributes.position.array);
    if(part.geometry.attributes.color)shape.update(part.geometry.attributes.color.array);
    else shape.update(part.material.color.getHexString());
    const fingerprint=shape.digest('hex');
    assert.ok(!heads.has(fingerprint),unit.name+' 与 '+heads.get(fingerprint)+' 头部建模重复');
    heads.set(fingerprint,unit.name);
    tick(2);
    const box=new Box3().setFromObject(actor.visualRoot);
    assert.ok(!box.isEmpty()&&Number.isFinite(box.max.y),unit.name);
    battle.clear();
    assert.equal(scene.children.length,0,unit.name);
    assert.equal(physics.bodies.length,1,unit.name);
  }
  start(3,1);
  assert.equal(battle.spawnEnemy('hooker',1,1).name,'星眸小鬼');
  for(let index=1;index<6;index++)spawn(0);
  assert.equal(battle.spawnEnemy('goblin',1,1),null);
});

test('六图 84 种敌人的实际起手各发出一次自己的预警，硬直时不发声',task=>{
  const {hero,start,spawn}=setup(task);
  const sounds=[];
  ctx.sfx=(name,pos)=>sounds.push({name,pos});
  for (const unit of monsters.flat()) {
    start(unit.floor);
    const actor=spawn(unit.slot);
    actor.body.grounded=true;
    if (actor.skill==='suction') actor.windExit={x:0,z:0};
    if (actor.assist || [8,11].includes(unit.slot)) {
      for (const east of [-1,1]) {
        const ally=spawn(0,east);
        ally.body.grounded=true;
        ally.hp=1;
      }
    }
    hero.body.pos.z=unit.kind==='alchemist' || unit.slot===12 ? 7 :
      [2,7].includes(unit.slot) ? 1 : unit.slot<2 ? 2 : 4;
    sounds.length=0;
    actor.body.stun=.2;
    actor.control(.05,[hero]);
    assert.equal(sounds.length,0,unit.name);
    actor.body.stun=0;
    actor.attackT=0;
    actor.lungeReadyAt=actor.leapCd=actor.drumReadyAt=0;
    actor.modeT=2;
    if (unit.slot===7 && unit.floor<=3) actor.body.statuses.burn=1;
    actor.control(.05,[hero]);
    actor.control(.05,[hero]);
    const cues=sounds.filter(sound=>sound.name.startsWith('mob.'));
    assert.deepEqual(cues.map(sound=>sound.name),[`mob.${unit.floor}.${unit.slot}`],unit.name);
    assert.equal(cues[0].pos,actor.body.pos);
  }
});

test('支援实际治疗，护卫挡一次，投射物和减速区随战斗清除',task=>{
  const {battle,physics,hero,start,spawn,tick}=setup(task);
  start(1);
  const nurse=spawn(9),ally=spawn(0,1);
  ally.hp=1;ally.body.stun=4;nurse.attackT=0;
  tick(24);assert.equal(ally.hp,2);
  start(3);
  const guard=spawn(3),friend=spawn(0,1);
  guard.attackT=0;friend.body.stun=4;tick(24);
  const rock={by:hero.body,dmg:1,spell:'rock'};
  hit(friend.body,rock);assert.equal(friend.hp,2);
  hit(friend.body,rock);assert.equal(friend.hp,1);
  start(1);spawn(5).attackT=0;tick(22);
  assert.equal(projectiles.size,2);
  start(5);assert.equal(projectiles.size,0);
  spawn(11).attackT=0;tick(24);
  assert.equal(physics.zones.length,1);assert.equal(hero.body.slow,.55);
  battle.clear();assert.equal(physics.zones.length,0);
});
