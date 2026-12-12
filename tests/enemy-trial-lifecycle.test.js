import assert from 'node:assert/strict';
import test from 'node:test';
import { Scene } from 'three';
import { PhysicsWorld, createBody } from '../src/physics.js';
import { Battle } from '../src/battle.js';
import { WAVES, ENEMY_TRIAL_WAVES } from '../src/config.js';
import { ctx } from '../src/spells/core.js';
import { projectiles } from '../src/spells/projectile.js';

function setup(t, trial = true) {
  const physics=new PhysicsWorld(),scene=new Scene(),particles={emit(){}};
  const previous={...ctx};Object.assign(ctx,{physics,scene,particles,say(){},sfx(){}});
  const world={groundAt:(x,z)=>physics.groundAt(x,z)};
  const battle=new Battle({physics,scene,particles,world,trial,waves:trial?ENEMY_TRIAL_WAVES:WAVES});
  const hero={team:'player',hp:5,state:'alive',onHit(h){this.hp-=h.dmg;}};
  hero.body=physics.add(createBody({x:8,z:5,radius:.42,height:1.35,userData:{actor:hero}}));
  t.after(()=>{battle.clear();for(const p of [...projectiles])p.dispose();Object.assign(ctx,previous);});
  return {battle,hero,physics,scene,step(time){for(let i=0;i<time*120;i++){physics.time+=1/120;battle.update(1/120,physics.time,[hero]);for(const p of [...projectiles])p.update(1/120);}}};
}

test('exam and trial factories both use lunging goblins',t=>{
  const a=setup(t,false),e=a.battle.spawnEnemy('goblin',0,5);
  assert.equal(a.battle.waves,WAVES);assert.equal(a.battle.waves.length,6);
  assert.equal(e.constructor.name,'TrainingGoblin');
  assert.equal(e.lungeReadyAt,a.physics.time+.8);
});

test('the short trial still keeps its three original rosters',()=>{
  assert.deepEqual(ENEMY_TRIAL_WAVES.map(w=>w.list),[
    [['goblin',4]],[['goblin',3],['thrower',1]],[['goblin',4],['thrower',2],['priest',1]],
  ]);
});

test('exam introduces throwers in wave two and priests in wave three without adding bodies',()=>{
  assert.deepEqual(WAVES.map(w=>w.list),[
    [['goblin',8],['boar',1]],
    [['goblin',8],['thrower',2],['boar',2],['shield',2]],
    [['elite',1],['goblin',6],['thrower',1],['priest',1],['slime',4]],
    [['goblin',5],['thrower',2],['priest',1],['shield',6],['slime',6],['boar',1]],
    [['goblin',6],['thrower',3],['priest',1],['shield',6],['slime',6],['boar',3]],
    [['shield',4]],
  ]);
  assert.equal(WAVES[4].hpUp,1);assert.equal(WAVES[5].boss,true);
  assert.deepEqual(WAVES.map(w=>w.list.reduce((n,[,count])=>n+count,0)+(w.boss?1:0)),[9,14,13,21,25,5]);
});

test('exam factory creates throwers and priests with their real behavior',t=>{
  const a=setup(t,false),p=a.battle.spawnEnemy('priest',0,5),e=a.battle.spawnEnemy('thrower',0,8);
  assert.equal(p.constructor.name,'WarDrumPriest');assert.equal(p.hp,3);
  assert.equal(e.constructor.name,'GoblinThrower');assert.equal(e.hp,3);
});

test('clearing a battle with active drum buffs removes every marker and subscription',t=>{
  const a=setup(t),baseline=a.scene.children.length;
  const p=a.battle.spawnEnemy('priest',0,5);assert.ok(p,'缺少祭司工厂');
  a.battle.spawnEnemy('goblin',2,5);a.battle.spawnEnemy('goblin',3,5);
  for(const e of a.battle.enemies){e.body.pos.y=0;e.body.grounded=true;}
  a.step(1.05);assert.equal(p.boosts.size,2);
  a.battle.clear();assert.equal(p.boosts.size,0);assert.equal(a.scene.children.length,baseline);
  assert.equal(a.physics.listeners.get('beforeContacts').length,0);
});

for(const trial of [true,false])test(`the final thrown pot resolves before ${trial?'trial':'exam'} can clear`,t=>{
  const a=setup(t,trial),e=a.battle.spawnEnemy('thrower',0,5);
  e.body.pos.y=0;e.attackT=0;a.battle.wave=3;
  let clears=0;a.battle.onWaveClear=()=>clears++;
  a.step(.63);assert.equal(projectiles.size,1);
  e.remove();a.step(.05);assert.equal(clears,0);
  a.step(.8);assert.equal(clears,1);assert.equal(projectiles.size,0);
  a.step(.3);assert.equal(clears,1);
});

test('exiting while a pot is flying disposes its marker and all attack reservations',t=>{
  const a=setup(t),baseline=a.scene.children.length,e=a.battle.spawnEnemy('thrower',0,5);
  e.body.pos.y=0;e.attackT=0;a.step(.63);
  assert.equal(projectiles.size,1);assert.ok(a.battle.enemyAttacks.tokens.size>0);
  a.battle.clear();
  assert.equal(projectiles.size,0);assert.equal(a.battle.enemyAttacks.tokens.size,0);
  assert.equal(a.scene.children.length,baseline);assert.equal(a.battle.enemies.length,0);
});
