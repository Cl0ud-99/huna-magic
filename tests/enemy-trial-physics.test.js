import assert from 'node:assert/strict';
import test from 'node:test';
import { Scene } from 'three';
import { PhysicsWorld, createBody } from '../src/physics.js';
import { ctx } from '../src/spells/core.js';
import { projectiles } from '../src/spells/projectile.js';
import { TrainingGoblin } from '../src/entities/trainingEnemies.js';

function setup(t) {
  const physics=new PhysicsWorld(),scene=new Scene(),particles={emit(){}};
  const previous={...ctx}; Object.assign(ctx,{physics,scene,particles,say(){},sfx(){}});
  const env={physics,scene,particles,enemies:[]};
  const h={state:'alive',team:'player',hp:5,onHit(hit){this.hp-=hit.dmg;}};
  h.body=physics.add(createBody({x:2.2,z:5,radius:.42,height:1.35,mass:1,userData:{actor:h}}));
  const e=new TrainingGoblin(env,0,5);e.body.pos.y=0;e.body.grounded=true;e.attackT=0;e.lungeReadyAt=0;env.enemies.push(e);
  t.after(()=>{for(const p of [...projectiles])p.dispose();e.remove();Object.assign(ctx,previous);});
  return {e,h,physics,step(time,move=()=>{}){for(let i=0;i<time*120;i++){move(i/120);physics.fixedStep(1/120);e.control(1/120,[h]);}}};
}

test('lunge damages a stationary hero through real body collision and recovers',t=>{
  const a=setup(t);a.step(1.1);
  assert.equal(a.h.hp,4);
  assert.equal(a.e.mode,'recover');
});

test('lunge can catch a hero retreating at base speed while a locked turn can evade it',t=>{
  const a=setup(t);a.step(.85,()=>a.h.body.drive.set(5.6,0,0));
  assert.equal(a.h.hp,4,`直线后退不应永远躲过近距离扑打：mode=${a.e.mode}, enemy=${a.e.body.pos.x.toFixed(2)}, hero=${a.h.body.pos.x.toFixed(2)}, stun=${a.e.body.stun}`);
});

test('a lunge crossing body contact in a 30 FPS frame still deals its hit',t=>{
  const a=setup(t);
  for(let i=0;i<60&&a.e.mode!=='lunge';i++)a.step(1/120);
  assert.equal(a.e.mode,'lunge');assert.equal(a.h.hp,5);
  a.e.body.pos.set(0,0,5);a.e.pathFrom.copy(a.e.body.pos);
  a.e.body.vel.set(11,0,0);a.e.body.drive.set(11,0,0);
  a.h.body.pos.set(1.1,0,5);a.h.body.vel.set(0,0,0);
  a.physics.step(1/30);a.e.control(1/30,[a.h]);
  assert.equal(a.h.hp,4);
  assert.equal(a.e.mode,'recover');
});

for(const status of ['shock','squashed','sheep','stun']) {
  test(`${status} still interrupts an active lunge before physical contact`,t=>{
    const a=setup(t);
    for(let i=0;i<60&&a.e.mode!=='lunge';i++)a.step(1/120);
    assert.equal(a.e.mode,'lunge');assert.equal(a.h.hp,5);
    a.e.body.pos.set(0,0,5);a.e.pathFrom.copy(a.e.body.pos);
    a.e.body.vel.set(11,0,0);a.e.body.drive.set(11,0,0);
    a.h.body.pos.set(1.1,0,5);a.h.body.vel.set(0,0,0);
    if(status==='stun')a.e.body.stun=.2;else a.e.body.statuses[status]=.2;
    a.physics.step(1/30);a.e.control(1/30,[a.h]);
    assert.equal(a.h.hp,5);assert.equal(a.e.mode,'recover');
  });
}

test('removing a trial goblin releases its physical step listener',t=>{
  const a=setup(t),listeners=()=>[...a.physics.listeners.values()].reduce((n,list)=>n+list.length,0);
  assert.equal(listeners(),1);
  a.e.remove();assert.equal(listeners(),0);
  a.e.remove();assert.equal(listeners(),0);
});

test('locked lunge misses when the hero moves across the marked line',t=>{
  const a=setup(t);a.step(.22);a.step(.75,()=>a.h.body.drive.set(0,0,5.6));
  assert.equal(a.h.hp,5);
});
