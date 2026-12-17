import test from 'node:test';
import assert from 'node:assert/strict';
import { campaignBossHarness } from './helpers/campaignBossHarness.js';
import { Player, Hero } from '../src/entities.js';
import { RELEASED, studioRole } from '../src/roles.js';
import { ElementSlots } from '../src/input.js';
import { ELEMENTS, SPELL_BOOK, ULT } from '../src/config.js';
import { clearSpells, updateSpells } from '../src/spells.js';
import { projectiles } from '../src/spells/projectile.js';
import { tryUlt } from '../src/ultimates.js';
import { resolveZones } from '../src/physics/zones.js';

function classroom(context) {
  const {env, events, hero} = campaignBossHarness(context);
  const previous = Hero.rules;
  Hero.rules = 'combat';
  context.after(()=>{ Hero.rules = previous; });
  const player = new Player({...env,slots:new ElementSlots()});
  function prepare(look) {
    clearSpells();
    env.physics.zones.length = 0;
    if (look) player.applyRole(studioRole('master',look));
    player.reset();
    player.placeAt(0,0,0);
    player.aimPoint.set(0,0,8);
    player.update(1/30,env.physics.time);
  }
  function cast(key,mode) {
    for (const element of key.split('+')) player.slots.push(ELEMENTS[element]);
    assert.equal(player.tryCast(mode),true,`${key} ${mode}`);
    const event = events.findLast(entry=>entry.type==='cast');
    assert.equal(event.key,key);
    assert.equal(event.mode,mode);
    assert.equal(player.slots.list.length,0);
    return event;
  }
  function tick(frames) {
    for (let frame=0;frame<frames;frame++) {
      env.physics.time+=1/60;
      updateSpells(1/60);
    }
  }
  function ultimate(look) {
    prepare(look);
    player.energy=ULT.max;
    assert.equal(tryUlt(player),true,look);
  }
  return {player,prepare,cast,tick,hero,env,ultimate};
}

test('全员平射 QQ 飞出至少十米，右键原地火箭跳',context=>{
  const {player,prepare,cast,tick} = classroom(context);
  for (const look of RELEASED) {
    prepare(look);
    cast('fire+fire','bolt');
    const [ball] = projectiles;
    const start = ball.pos.clone();
    assert.ok(player.body.vel.z<0,look);
    tick(41);
    assert.ok(!ball.done && ball.pos.z-start.z>10,look);
    assert.equal(player.hp,player.maxHp,look);
    prepare();
    cast('fire+fire','nova');
    assert.equal(projectiles.size,0,look);
    assert.ok(player.body.vel.y>10,look);
    assert.equal(player.hp,player.maxHp-1,look);
  }
});

test('全法术左右键派发、低位法杖弹道、冷却、反噬和过载独立判定',context=>{
  const {player,prepare,cast,tick,env} = classroom(context);
  prepare('anon_school');
  player.castOrigin = out=>out.set(.1,player.body.pos.y+.15,.35);
  const shots = {water:1,rock:1,'fire+fire':1,'lightning+lightning':1,'fire+rock':1,'water+rock':1};
  const self = {'lightning+lightning':2,'water+rock':1};
  for (const [key,spell] of Object.entries(SPELL_BOOK)) {
    for (const mode of ['bolt','nova']) {
      prepare();
      const event = cast(key,mode);
      assert.equal(event.backfire,undefined);
      assert.equal(player.cooldowns[key],env.physics.time+spell.cd*.8);
      const count = (mode==='bolt' ? shots : self)[key] ?? 0;
      assert.equal(projectiles.size,count,`${key} ${mode}`);
      const area = env.physics.zones[0];
      if (['water+water','water+lightning'].includes(key)) {
        assert.equal(area.type,key==='water+water' ? 'ice' : 'shock');
        assert.equal(area.z,mode==='bolt' ? 8 : 0);
      }
      tick(6);
      if (count) assert.equal(projectiles.size,count,`${key} ${mode}`);
      tick(106);
    }
  }
  prepare();
  player.body.statuses.wet=2;
  assert.ok(cast('lightning+lightning','bolt').backfire);
  assert.equal(projectiles.size,0);
  assert.equal(player.hp,player.maxHp-1);
  assert.ok(player.body.statuses.shock>0);
  prepare();
  player.slots.push(ELEMENTS.fire);
  player.slots.push(ELEMENTS.fire);
  assert.equal(player.slots.push(ELEMENTS.fire),'overload');
  assert.equal(player.tryCast('bolt'),false);
});

test('全班大招可命中敌人、扣除能量并阻止连放',context=>{
  const {player,prepare,tick,hero} = classroom(context);
  const enemy = hero(0,2.4);
  enemy.team='enemy';
  for (const look of RELEASED) {
    prepare(look);
    enemy.hp=100;
    enemy.body.vel.set(0,0,0);
    player.aimPoint.copy(enemy.body.pos);
    player.energy=ULT.max;
    assert.equal(tryUlt(player),true,look);
    assert.equal(player.energy,0,look);
    assert.equal(tryUlt(player),false,look);
    tick(250);
    assert.ok(enemy.hp<100,look);
  }
});

test('签收只标记最近三人，成功后响指回能一次且不超过上限',context=>{
  const {hero,tick,ultimate} = classroom(context);
  const partner=hero(2,2);
  partner.role={look:'spring'};
  partner.energy=0;
  const targets=[4,3,2,1].map(distance=>hero(0,distance));
  for(const target of targets)target.team='enemy';
  ultimate('postcoon');
  tick(119);
  assert.equal(partner.energy,0);
  tick(2);
  assert.equal(partner.energy,5);
  assert.deepEqual(targets.map(target=>target.hp),[20,17,17,17]);
  ultimate('postcoon');
  tick(121);
  assert.equal(partner.energy,ULT.max);
  partner.energy=0;
  ultimate('postcoon');
  for(const target of targets)target.hp=0;
  tick(121);
  assert.equal(partner.energy,0);
});

test('蛋糕落点留下三颗草莓，受伤玩家拾取才回血，未拾取自动清理',context=>{
  const {hero,tick,prepare,player,env} = classroom(context);
  const friend=hero(1.6,8);
  friend.maxHp=20;
  prepare('berry');
  player.hp--;
  player.energy=ULT.max;
  assert.equal(tryUlt(player),true);
  const fruit=()=>env.scene.children.filter(node=>node.name==='cream-strawberry');
  tick(16);
  assert.equal(fruit().length,0);
  tick(6);
  assert.equal(fruit().length,1);
  tick(36);
  assert.equal(fruit().length,3);
  assert.equal(player.hp,player.maxHp-1);
  friend.hp=18;
  tick(3);
  assert.equal(friend.hp,19);
  assert.equal(fruit().length,2);
  tick(490);
  assert.equal(fruit().length,0);
  assert.equal(friend.hp,19);
});

test('麻婆连续四次伤害，只给圈内敌人减速，离开、结束和清场都恢复',context=>{
  const {hero,tick,env,ultimate} = classroom(context);
  const friend=hero(0,8), enemy=hero(1,8);
  enemy.team='enemy';
  ultimate('chili');
  const resolve=()=>resolveZones(env.physics,1/60);
  resolve();
  assert.equal(enemy.body.slow,.75);
  assert.equal(friend.body.slow,1);
  enemy.body.pos.x=6;
  resolve();
  assert.equal(enemy.body.slow,1);
  enemy.body.pos.x=0;
  for(let frame=0;frame<244;frame++){resolve();tick(1)}
  assert.equal(enemy.hp,16);
  assert.equal(enemy.body.statuses.burn,0);
  assert.equal(friend.hp,20);
  assert.equal(enemy.body.slow,1);
  assert.equal(env.physics.zones.length,0);
  ultimate('chili');
  clearSpells();
  resolve();
  assert.equal(env.physics.zones.length,0);
  assert.equal(enemy.body.slow,1);
});

test('雪豹咆哮只对冰面目标追加两点碎冰伤害',context=>{
  const {hero,prepare,env,player} = classroom(context);
  const icy=hero(0,3), dry=hero(0,6);
  icy.team=dry.team='enemy';
  prepare('leopard');
  env.physics.addZone({type:'ice',x:0,z:3,radius:1});
  resolveZones(env.physics,1/60);
  player.energy=ULT.max;
  assert.equal(tryUlt(player),true);
  assert.equal(icy.hp,15);
  assert.equal(dry.hp,17);
  assert.ok(icy.body.stun>0&&dry.body.stun>0);
});

test('曼波冲线沿途只命中一次，终点叠加击飞，队友与跑道外安全',context=>{
  const {hero,player,tick,env,ultimate} = classroom(context);
  const friend=hero(.3,7), lane=hero(-1,2.5), both=hero(0,7), end=hero(2,8);
  const side=hero(1.7,1), rear=hero(0,-1);
  for (const target of [lane,both,end,side,rear]) target.team='enemy';
  ultimate('snowbell');
  tick(24);
  assert.equal(lane.hp,18);
  assert.equal(both.hp,20);
  assert.ok(env.scene.getObjectByName('snowPony'));
  lane.body.pos.z=6;
  tick(60);
  assert.deepEqual([lane.hp,both.hp,end.hp],[15,15,17]);
  assert.ok(end.body.vel.x>0 && end.body.vel.y>0);
  assert.deepEqual([friend.hp,side.hp,rear.hp],[20,20,20]);
  assert.equal(friend.body.vel.length(),0);
  assert.equal(player.body.vel.length(),0);
  assert.equal(env.scene.getObjectByName('snowPony'),undefined);
});

test('冲线低帧率不漏判，提前清场取消后续命中和特效',context=>{
  const {hero,env,ultimate} = classroom(context);
  const enemy=hero(0,4);
  enemy.team='enemy';
  ultimate('snowbell');
  updateSpells(.9);
  assert.equal(enemy.hp,18);
  ultimate('snowbell');
  clearSpells();
  updateSpells(1);
  assert.equal(enemy.hp,18);
  assert.equal(env.scene.getObjectByName('ult-model-snowbell'),undefined);
});
