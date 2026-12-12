import assert from 'node:assert/strict';
import test from 'node:test';
import {Scene} from 'three';
import {PhysicsWorld} from '../src/physics.js';
import {Enemy} from '../src/entities/enemy.js';
import {goblinModel} from '../src/entities/enemyModels.js';

// 若构造时丢失cfgOverride，新种类没有基础配置，刚体和真实伤害便无法工作。
test('派生敌人构造前注入配置，生命与刚体使用自己的数值',()=>{
  const env={physics:new PhysicsWorld(),scene:new Scene(),particles:{emit(){}}};
  const cfg={name:'测试新兵',hp:7,radius:.6,height:1.8,mass:3,speed:2,dmg:1,reach:1.5,attackCd:2,windup:.5};
  const enemy=new Enemy('goblin',env,2,3,goblinModel(),cfg);
  try {assert.equal(enemy.hp,7);assert.equal(enemy.body.radius,.6);assert.equal(enemy.name,'测试新兵');}
  finally {enemy.remove();}
});
