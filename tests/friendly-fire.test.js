import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { Hero } from '../src/entities/hero.js';
import { PhysicsWorld, createBody } from '../src/physics.js';
import { ctx, hit } from '../src/spells/core.js';

// 使用真实英雄结算与物理；仅替换模型、声音、粒子等展示输出。
// 恢复向下取整、取消独立友伤计时或遗漏 reset 清理都会使对应断言失败。
function setup(t) {
  const previous={...ctx},rules=Hero.rules,physics=new PhysicsWorld();
  Hero.rules='combat';
  Object.assign(ctx,{physics,particles:{emit(){}},say(){},sfx(){}});
  t.after(()=>{Hero.rules=rules;Object.assign(ctx,previous);});
  const hero=()=>{
    const h=Object.create(Hero.prototype);
    Object.assign(h,{physics,team:'player',state:'alive',hp:10,maxHp:10,invuln:0,friendlyInvuln:0,shield:0,
      spawn:{x:0,z:5},moveDir:new Vector3(),aimPoint:new Vector3(0,0,8),aimDir:new Vector3(),
      speedMul:1,dashT:0,ultLock:0,overloadT:0,
      slots:{clear(){}},visual:{kick(){}},visualRoot:{visible:true},renderPos:new Vector3(),
      pillar:{group:{visible:false}},downFx:{hide(){}}});
    h.body=physics.add(createBody({x:0,z:5,userData:{actor:h}}));
    return h;
  };
  const from=team=>physics.add(createBody({x:5,z:5,userData:{actor:{team}}}));
  return {hero,from,physics};
}

for(const [raw,expected] of [[1,1],[2,1],[3,2],[0,0]]) {
  test(`friendly damage ${raw} rounds up to ${expected}`,t=>{
    const a=setup(t),h=a.hero();hit(h.body,{by:a.from('player'),dmg:raw});
    assert.equal(h.hp,10-expected);
  });
}

test('one victim shares a two-second friendly guard across attackers without extending it',t=>{
  const a=setup(t),h=a.hero(),first=a.from('player'),second=a.from('player');
  hit(h.body,{by:first,dmg:2});assert.equal(h.hp,9);
  h.control(1.5);hit(h.body,{by:second,dmg:2});assert.equal(h.hp,9);
  h.control(.5);hit(h.body,{by:second,dmg:2});assert.equal(h.hp,8);
});

test('friendly guards are independent for each victim',t=>{
  const a=setup(t),one=a.hero(),two=a.hero(),by=a.from('player');
  hit(one.body,{by,dmg:2});hit(two.body,{by,dmg:2});
  assert.equal(one.hp,9);assert.equal(two.hp,9);
});

test('enemy and self damage retain their original amount and normal invulnerability',t=>{
  const a=setup(t),h=a.hero(),ally=a.from('player'),enemy=a.from('enemy');
  hit(h.body,{by:ally,dmg:2});assert.equal(h.hp,9);
  h.control(1);hit(h.body,{by:enemy,dmg:2});assert.equal(h.hp,7);
  hit(h.body,{by:enemy,dmg:2});assert.equal(h.hp,7);
  h.control(1);hit(h.body,{by:h.body,dmg:3});assert.equal(h.hp,4);
});

test('a friendly hit absorbed by stone armor also starts the two-second guard',t=>{
  const a=setup(t),h=a.hero(),by=a.from('player');h.shield=1;
  hit(h.body,{by,dmg:2});assert.equal(h.shield,0);assert.equal(h.hp,10);
  h.control(1);hit(h.body,{by,dmg:2});assert.equal(h.hp,10);
  h.control(1);hit(h.body,{by,dmg:2});assert.equal(h.hp,9);
});

test('normal invulnerability blocks a friendly hit without consuming its next opportunity',t=>{
  const a=setup(t),h=a.hero(),by=a.from('player');h.invuln=.7;
  hit(h.body,{by,dmg:2});assert.equal(h.hp,10);
  h.control(1);hit(h.body,{by,dmg:2});assert.equal(h.hp,9);
});

test('friendly protection keeps knockback and element effects',t=>{
  const a=setup(t),h=a.hero(),by=a.from('player');
  hit(h.body,{by,dmg:2});h.control(1);
  hit(h.body,{by,dmg:2,shock:true,impulse:new Vector3(4,2,0)});
  assert.equal(h.hp,9);assert.ok(h.body.vel.x>0);assert.ok(h.body.statuses.shock>0);
});

test('starting again clears the previous friendly guard',t=>{
  const a=setup(t),h=a.hero(),by=a.from('player');
  hit(h.body,{by,dmg:2});h.reset();
  hit(h.body,{by,dmg:2});assert.equal(h.hp,9);
});
