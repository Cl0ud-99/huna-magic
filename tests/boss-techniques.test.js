import assert from 'node:assert/strict';
import test from 'node:test';
import { Battle } from '../src/battle.js';
import { STATION_BOSSES } from '../src/cast.js';
import { stationWaves } from '../src/campaign/route.js';
import { bossTechniques, insideTechnique, techniqueZones } from '../src/campaign/bossTechniques.js';
import { campaignBossHarness } from './helpers/campaignBossHarness.js';
import { endIntro } from '../src/entities/champion.js';
import { spellCtx } from '../src/spells.js';

function setup(task,station) {
  const {env,hero,events} = campaignBossHarness(task);
  env.world={arena:{floor:1,start(){},stop(){},busy:false},props:{refill(){}}};
  const battle=new Battle({world:env.world,scene:env.scene,physics:env.physics,particles:env.particles,waves:stationWaves(1,station)});
  battle.startWave(6);
  const boss=battle.boss, target=hero(0,6);
  endIntro(boss);
  env.physics.teleport(boss.body,0,0,0);
  task.after(()=>battle.clear());
  function advance(seconds) {
    for (let step=0;step<Math.round(seconds*20);step++) {
      env.physics.time+=.05;
      boss.control(.05,[target]);
      boss.update(.05,env.physics.time);
    }
  }
  return {battle,boss,target,advance,events,env,hero};
}

for (const [index,profile] of STATION_BOSSES.entries()) {
  test(profile.name+' 两招按顺序出手，预警后锁点，狂怒增伤，受控和清场取消',task=>{
    const {battle,boss,target,advance,events,env}=setup(task,index+1);
    const moves=bossTechniques[profile.look];
    const sounds=[];
    spellCtx.sfx=name=>sounds.push(name);
    assert.equal(moves.length,2);
    const marks=()=>env.scene.children.filter(mesh=>mesh.name.startsWith('boss-telegraph-'));
    for (const [turn,skill] of moves.entries()) {
      const hp=target.hp;
      if (turn) {
        boss.hp=boss.maxHp*.48;
        boss.enrage?.();
      }
      boss.techniques.cooldown=0;
      boss.summonT=100;
      boss.castT=10;
      boss.attackT=10;
      sounds.length=0;
      advance(.05);
      assert.equal(boss.techniques.active?.skill,skill);
      assert.ok(marks().length);
      advance(.72);
      assert.deepEqual(sounds.filter(name=>name===skill.cue || name===skill.impact),[skill.cue]);
      assert.equal(target.hp,hp);
      advance(1.1);
      const count=skill.pattern==='trail'?3:1;
      assert.deepEqual(sounds.filter(name=>name===skill.impact),Array(count).fill(skill.impact),skill.name);
      assert.equal(target.hp,hp-1-turn,skill.name);
      assert.equal(marks().length,0);
      assert.equal(events.filter(event=>event.type==='bossCast'&&event.spell===skill.name).length,1);
    }
    sounds.length=0;
    boss.techniques.cooldown=0;
    advance(.05);
    assert.ok(marks().length);
    boss.body.statuses.shock=.5;
    advance(.05);
    assert.equal(marks().length,0);
    assert.ok(sounds.includes(moves[0].cue));
    assert.ok(!sounds.includes(moves[0].impact));
    boss.body.statuses.shock=0;
    boss.techniques.cooldown=0;
    advance(.05);
    assert.ok(marks().length);
    env.physics.teleport(target.body,12,0,-6);
    advance(1.8);
    assert.equal(target.hp,17);
    env.physics.teleport(target.body,0,0,6);
    boss.interrupt?.();
    boss.techniques.cooldown=0;
    advance(.05);
    assert.ok(marks().length);
    battle.clear();
    assert.equal(marks().length,0);
  });
}

test('连续受控后首领只短暂稳住，撞菇破绽仍完整生效',task=>{
  const {boss,advance}=setup(task,2);
  boss.body.statuses.shock=1;
  advance(.4);
  assert.equal(boss.techniques.active,null);
  advance(.3);
  assert.ok(boss.techniques.active);
  assert.ok(boss.techniques.recovery>0);
  boss.expose(4);
  advance(.5);
  assert.equal(boss.techniques.active,null);
  assert.equal(boss.techniques.recovery,0);
  assert.equal(boss.body.stun,4);
});

test('十二招的红区覆盖瞄准点，射线与十字线可横移躲开，环形中心安全',()=>{
  const origin={x:0,z:0};
  for(const skill of Object.values(bossTechniques).flat()){
    for(const angle of [0,.72,2.1,-1.42]){
      const target={x:7*Math.sin(angle),z:7*Math.cos(angle)};
      const zones=techniqueZones(skill,origin,target);
      assert.ok(zones.some(zone=>insideTechnique(zone,target)),skill.name);
      let safe=0;
      for(let step=0;step<24;step++){
        const yaw=step*Math.PI/12;
        const escape={x:target.x+3.25*Math.sin(yaw),z:target.z+3.25*Math.cos(yaw)};
        if(zones.every(zone=>!insideTechnique(zone,escape)))safe++;
      }
      assert.ok(safe>0,skill.name);
      if(skill.pattern==='ring')assert.ok(!insideTechnique(zones[0],zones[0]));
    }
  }
});

test('首领血量按出战人数结算，倒地、重试及换队不会反复叠加',task=>{
  const {battle,env,hero}=setup(task,1);
  const party=[hero(),hero(),hero()];
  for (const ally of party) ally.body.type='apprentice';
  party[0].state='downed';
  for(const size of [4,4,1]){
    battle.clear();
    if(size===1) for(const ally of party) env.physics.remove(ally.body);
    battle.startWave(6);
    assert.equal(battle.boss.maxHp,size===4?71:52);
    assert.equal(battle.boss.hp,battle.boss.maxHp);
    assert.equal(battle.waves[5].bossHp,52);
  }
});
