import assert from 'node:assert/strict';
import test from 'node:test';
import {Scene} from 'three';
import {PhysicsWorld} from '../src/physics.js';
import {Battle} from '../src/battle.js';
import {WAVES} from '../src/config.js';
import {ctx} from '../src/spells/core.js';
import {CAMPAIGN_WAVES,waveSummary} from '../src/campaign/content.js';
import {installCanvas} from './helpers/canvas.js';
function setup(t,waves){
 installCanvas(t);
 const physics=new PhysicsWorld(),scene=new Scene(),particles={emit(){}};
 const previous={...ctx};Object.assign(ctx,{physics,scene,particles,say(){},sfx(){},shake(){},hitStop(){}});
 const world={groundAt:(x,z)=>physics.groundAt(x,z),props:{refill(){}}};
 const battle=new Battle({physics,scene,particles,world,waves});
 t.after(()=>{battle.clear();Object.assign(ctx,previous);});
 return {battle,physics,scene,step(time){for(let i=0;i<Math.ceil(time*20);i++){physics.time+=.05;battle.update(.05,physics.time,[]);}}};
}
test('真实战役工厂创建三种新敌人与两种首领，不退回默认院长',t=>{
 const a=setup(t,[]);
 for(const [kind,hp] of [['alchemist',4],['hooker',4],['warden',5]]){
  const e=a.battle.spawnEnemy(kind,0,5);assert.ok(e,kind);assert.equal(e.maxHp,hp);
 }
 for(const [id,hp] of [['alchemist',84],['archmage',110]]){
  const e=a.battle.spawnEnemy('boss',0,5,id);assert.equal(e.maxHp,hp);assert.equal(e.kind,'boss');assert.equal(e.profileId,id);
 }
});
test('战役院长放缓召唤，独立考核继续使用原参数',context=>{
 const {battle}=setup(context,[CAMPAIGN_WAVES[5],WAVES[5]]);
 for(const [index,expected] of [[1,[5,2,5,.8]],[2,[3,3,8,.65]]]){
  battle.startWave(index);
  const {summonT,cfg,telegraph}=battle.boss;
  assert.deepEqual([summonT,cfg.summonCount,cfg.summonCap,telegraph],expected);
  battle.clear();
 }
});
test('十八关真实开场和增援数量与固定总血量完整一致',t=>{
 const a=setup(t,CAMPAIGN_WAVES);
 for(let i=0;i<18;i++){
  a.battle.clear();a.battle.startWave(i+1);
  // 这里只验证固定阵容，召唤行为由专门首领测试覆盖；不把临时援军算入固定总量。
  const fixed=new Set(a.battle.enemies);
  a.battle.onReinforcement=()=>{for(const e of a.battle.enemies)fixed.add(e);};
  if(a.battle.boss)a.battle.boss.summonT=Infinity;
  a.step(11);
  const s=waveSummary(CAMPAIGN_WAVES[i]);
  assert.equal(fixed.size,s.count,`${i+1} count`);
  assert.equal([...fixed].reduce((n,e)=>n+e.maxHp,0),s.hp,`${i+1} hp`);
 }
});
// 若忽略待入场队列，最后一只死亡后会错误清场；若未消费队列则反复刷怪。
test('增援阻止提前清场，到时只生成一次',t=>{
 const a=setup(t,[{list:[['goblin',1]],reinforcements:[{at:1,list:[['shield',2]]}]}]);
 let cleared=0;a.battle.onWaveClear=()=>cleared++;
 a.battle.startWave(1);assert.equal(a.battle.enemies.length,1);assert.equal(a.battle.pendingCount,2);
 a.battle.enemies[0].remove();a.step(.5);assert.equal(cleared,0);
 a.step(.55);assert.equal(a.battle.enemies.length,2);assert.equal(a.battle.pendingCount,0);
 a.step(1);assert.equal(a.battle.enemies.length,2);
 for(const e of a.battle.enemies)e.remove();a.step(.05);assert.equal(cleared,1);
});
test('增援到场前一秒显示真实落点，落地后收起标记',t=>{
 const a=setup(t,[{list:[],reinforcements:[{at:3,list:[['shield',2]]}]}]);
 const marks=()=>a.scene.children.filter(o=>o.name==='reinforcement-preview');
 a.battle.startWave(1);a.step(1);assert.equal(marks().length,0);
 a.step(1.15);const positions=marks().map(m=>[m.position.x,m.position.z]);assert.equal(positions.length,2);
 a.step(.9);assert.equal(marks().length,0);
 assert.deepEqual(a.battle.enemies.map(e=>[e.body.pos.x,e.body.pos.z]),positions);
});
test('退出取消增援，重开不带入前一波时钟',t=>{
 const a=setup(t,[{list:[],reinforcements:[{at:1,list:[['goblin',2]]}]}]);
 a.battle.startWave(1);a.step(.5);a.battle.clear();a.step(2);
 assert.equal(a.battle.enemies.length,0);assert.equal(a.battle.pendingCount,0);
 a.battle.startWave(1);a.step(.5);assert.equal(a.battle.enemies.length,0);
 a.step(.55);assert.equal(a.battle.enemies.length,2);
});
test('波次加厚应用于增援，普通召唤不额外加厚',t=>{
 const a=setup(t,[{list:[],hpUp:1,reinforcements:[{at:1,list:[['goblin',2]]}]}]);
 a.battle.startWave(1);a.step(1.05);assert.equal(a.battle.enemies.length,2);
 assert.ok(a.battle.enemies.every(e=>e.maxHp===3));
 assert.equal(a.battle.spawnEnemy('goblin',0,0).maxHp,2);
});
