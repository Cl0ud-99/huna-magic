import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { campaignBossHarness } from './helpers/campaignBossHarness.js';
import { Hero, Player } from '../src/entities.js';
import { ElementSlots } from '../src/input.js';
import { RELEASED, ROLE_ORDER, studioRole } from '../src/roles.js';
import { studentProfiles, healPickup } from '../src/studentProfiles.js';
import { comboCooldown } from '../src/studentTalents.js';
import { initUltimates, tryUlt } from '../src/ultimates.js';
import { hit, spellCtx, updateSpells } from '../src/spells.js';
import { resolveZones } from '../src/physics/zones.js';
import { ULT } from '../src/config.js';

function setup(task) {
  const {env,hero}=campaignBossHarness(task);
  const rules=Hero.rules;
  Hero.rules='combat';
  task.after(()=>{Hero.rules=rules;});
  const player=new Player({...env,slots:new ElementSlots()});
  function pick(look) {
    player.applyRole(studioRole('master',look));
    player.reset();
    player.placeAt(0,0,0);
    player.body.grounded=true;
    player.moveDir.set(0,0,1);
    player.aimPoint.set(0,0,3);
    return player;
  }
  function foe(east=0,south=2) {
    const actor=hero(east,south);
    actor.team='enemy';
    return actor;
  }
  return {env,player,pick,foe};
}

test('16 人换到四个座位时保留属性和天赋，实际移速与档案相同',task=>{
  const {pick}=setup(task);
  assert.deepEqual(new Set(Object.keys(studentProfiles)),new Set(RELEASED));
  assert.equal(new Set(RELEASED.map(look=>studentProfiles[look].trait)).size,16);
  for (const look of RELEASED) {
    const profile=studentProfiles[look];
    for (const id of ROLE_ORDER) {
      const role=studioRole(id,look);
      assert.equal(role.hp,profile.hp);
      assert.deepEqual(role.perks,profile.perks);
      assert.equal(role.trait,profile.trait);
      assert.equal(role.card.rates.length,4);
    }
    const player=pick(look);
    player.control(.05);
    assert.equal(player.body.drive.z,profile.speed,look);
    assert.equal(player.maxHp,profile.hp);
  }
});

test('塔菲第三拍命中两敌才刷新冲刺，换人清空临时加速',task=>{
  const {player,pick,foe}=setup(task);
  pick('taffy');
  const first=foe(0,3);
  function play() {
    player.dashT=.9;
    player.energy=ULT.max;
    assert.ok(tryUlt(player));
    for (let step=0;step<15;step++) updateSpells(.05);
  }
  play();
  assert.equal(first.hp,17);
  assert.equal(player.dashT,.9);
  foe(1,3);
  play();
  assert.equal(player.dashT,0);
  assert.equal(player.talentState.haste,2);
  pick('spring');
  assert.equal(player.talentState.haste,0);
});

test('爱音换招叠节奏，豆包同招加速，七奈只有含火的双元素加速',task=>{
  const {player,pick}=setup(task);
  const factor=(key,now,backfire=false)=>comboCooldown(player,key,now,backfire);
  pick('anon_school');
  assert.equal(factor('fire+water',0),1);
  assert.equal(factor('water+rock',1),.95);
  assert.equal(factor('rock+rock',2),.9);
  assert.equal(factor('rock+rock',3),1);
  assert.equal(factor('water+lightning',4,true),1);
  assert.equal(factor('fire+rock',5),1);
  pick('doubao');
  assert.equal(factor('fire+rock',5),1);
  assert.equal(factor('fire+rock',7),.75);
  assert.equal(factor('fire+rock',13),1);
  pick('chili');
  assert.equal(factor('fire',0),1);
  assert.equal(factor('water+rock',1),1);
  assert.equal(factor('fire+fire',2),.8);
});

test('雪王冰面制动与水系减速、雪豹湿身追击冷却、牢大火伤',task=>{
  const {env,player,pick,foe}=setup(task);
  const enemy=foe();
  const attack=params=>hit(enemy.body,{by:player.body,...params});
  pick('xuewang_ball');
  env.physics.addZone({type:'ice',x:0,z:0,radius:4});
  attack({water:true});
  resolveZones(env.physics,.02);
  assert.equal(player.body.onIce,false);
  assert.equal(enemy.body.onIce,true);
  assert.equal(enemy.body.slow,.75);
  env.physics.time+=1.51;
  resolveZones(env.physics,.02);
  assert.equal(enemy.body.slow,1);
  pick('leopard');
  attack({dmg:1});
  attack({dmg:1});
  assert.equal(enemy.hp,17);
  env.physics.time+=2;
  attack({dmg:1});
  assert.equal(enemy.hp,15);
  pick('laoda');
  attack({dmg:1,fire:true});
  assert.equal(enemy.hp,13);
});

test('残血补给、近身哈气、受伤提速、奶龙抗性和猪猪侠救援',task=>{
  const {player,pick,foe}=setup(task);
  const enemy=foe();
  pick('gugugaga');
  player.hp=2;
  player.control(.05);
  assert.equal(player.body.drive.z,player.role.speed*1.18);
  healPickup(player,1);
  assert.equal(player.hp,4);
  pick('maodie');
  player.onHit({by:enemy.body,dmg:1});
  assert.ok(enemy.body.vel.z>0);
  enemy.body.vel.setScalar(0);
  player.invuln=0;
  player.onHit({by:enemy.body,dmg:1});
  assert.equal(enemy.body.vel.z,0);
  pick('lubi');
  player.onHit({by:enemy.body,dmg:1});
  player.control(.05);
  assert.equal(player.body.drive.z,player.role.speed*1.25);
  pick('nailong');
  assert.equal(player.body.knock,.7);
  hit(player.body,{by:enemy.body,shock:true});
  assert.ok(Math.abs(player.body.statuses.shock-.45)<1e-6);
  pick('zhuzhuxia');
  assert.equal(player.body.knock,1);
  assert.equal(player.body.tenacity,0);
  const rescuer=studioRole('ahdai','zhuzhuxia');
  assert.equal(rescuer.perks.reviveMul,1.4);
  player.goDown();
  player.revive(rescuer);
  assert.equal(player.hp,4);
});

test('雪铃连续奔跑可撞飞敌人，每次冲刺对同一敌人只伤一次',task=>{
  const {player,pick,foe}=setup(task);
  pick('snowbell');
  const enemy=foe(0,1);
  player.body.vel.z=5;
  for (let frame=0;frame<32;frame++)player.control(.05);
  assert.equal(player.body.drive.z,player.role.speed*1.18);
  assert.ok(player.dash(new Vector3(0,0,1)));
  for (let frame=0;frame<5;frame++)player.control(.05);
  assert.equal(enemy.hp,19);
  assert.ok(enemy.body.vel.z>0);
  assert.equal(player.talentState.sprint,null);
});

test('浣彩霞远程回能、灭建国冷却和嘉然第五次击倒掉落可拾取草莓',task=>{
  const {env,player,pick,foe}=setup(task);
  initUltimates();
  pick('postcoon');
  const victim=foe(0,8);
  for(let index=0;index<2;index++)spellCtx.events.emit('damage',{by:player.body,victim,dmg:1});
  assert.equal(player.energy,3);
  pick('spring');
  const kill=()=>spellCtx.events.emit('enemyKilled',{by:player,enemy:victim});
  player.snapCooldown=38;
  player.ultLock=1;
  kill();
  assert.equal(player.snapCooldown,38);
  player.ultLock=0;
  kill();
  assert.equal(player.snapCooldown,37);
  pick('berry');
  player.hp=3;
  for (let index=0;index<4;index++)kill();
  assert.ok(!env.scene.getObjectByName('cream-strawberry'));
  kill();
  assert.ok(env.scene.getObjectByName('cream-strawberry'));
  updateSpells(.05);
  assert.equal(player.hp,4);
  assert.ok(!env.scene.getObjectByName('cream-strawberry'));
});
