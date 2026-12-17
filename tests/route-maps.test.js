import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Scene, Group } from 'three';
import { CampaignRun } from '../src/campaign/run.js';
import { MAPS, stationWaves } from '../src/campaign/route.js';
import { BOSS_SCALE, MAP_BOSSES, STATION_BOSSES } from '../src/cast.js';
import { miniature } from '../src/world/routes/models.js';
import { terrain, outlines } from '../src/world/routes/terrain.js';
import { Battle } from '../src/battle.js';
import { createArena } from '../src/world/arena.js';
import { createSky } from '../src/world/sky.js';
import { createBody, PhysicsWorld } from '../src/physics.js';
import { ctx } from '../src/spells/core.js';
import { installCanvas } from './helpers/canvas.js';
import { chooseMap } from '../src/ui/mapChoice.js';

test('六个独立选图按钮，已过关地图禁用，预览只绘制一遍',task=>{
  const previous={document:globalThis.document,requestAnimationFrame:globalThis.requestAnimationFrame};
  task.after(()=>{
    for(const [key,value] of Object.entries(previous)){
      if(value===undefined)delete globalThis[key];else globalThis[key]=value;
    }
  });
  class Element {
    dataset={};style={setProperty(){}};children=[];nodes=new Map();
    append(child){this.children.push(child);}
    setAttribute(){} remove(){} showModal(){this.open=true;} close(){this.open=false;}
    getContext(){return {drawImage(){}};}
    querySelector(selector){if(!this.nodes.has(selector))this.nodes.set(selector,new Element());return this.nodes.get(selector);}
  }
  globalThis.document={body:new Element(),createElement:()=>new Element()};
  globalThis.requestAnimationFrame=callback=>callback();
  let draws=0,selected;
  const renderer={domElement:{width:800,height:600},getPixelRatio:()=>1.5,getViewport(){},getScissor(){},getScissorTest(){},
    setViewport(){},setScissor(){},setScissorTest(){},render(scene,camera){assert.ok(camera.top>camera.bottom);draws++;}};
  for(let index=0;index<6;index++){
    chooseMap(renderer,MAPS.slice(0,index).map(map=>map.id),id=>{selected=id;});
    assert.ok(document.body.children.at(-1).innerHTML.includes(STATION_BOSSES[index].name));
    const buttons=document.body.children.at(-1).querySelector('section').children;
    assert.equal(buttons.length,6);assert.equal(buttons.filter(button=>button.disabled).length,index);
    buttons[index].onclick();assert.equal(selected,index+1);
  }
  assert.equal(draws,6);
});

test('六个起点共享难度曲线，逐站选图，36 关可恢复，12 次三选一',()=>{
  for(const map of MAPS){
    const run=new CampaignRun({firstMap:map.id});
    const order=[map.id,...MAPS.map(item=>item.id).filter(id=>id!==map.id).reverse()];
    assert.equal(run.current.difficulty,'简单');
    assert.equal(run.current.floor,map.id);
    for(let wave=1;wave<=36;wave++){
      const snapshot=run.snapshot();
      const restored=CampaignRun.fromSnapshot(snapshot);
      assert.deepEqual(restored.snapshot(),snapshot);
      if(wave>6)assert.equal(CampaignRun.fromSnapshot({...snapshot,route:[map.id,map.id]}),null);
      if(wave%6===0){
        const rank=wave/6-1;
        assert.equal(run.current.bossHp,52+15*rank);
        assert.equal(run.current.mapBoss,STATION_BOSSES[rank]);
        assert.equal(restored.current.mapBoss,run.current.mapBoss);
      }
      const event=run.clearWave(wave);
      if(wave%3===0){
        assert.equal(event.options.length,3);
        assert.ok(run.choose(event.options[map.id%3].id));
      }
      if(wave===36)break;
      if(wave%6===0){
        assert.equal(run.advance(),false);assert.equal(run.advance(map.id),false);
        assert.ok(run.advance(order[wave/6]));
      }else assert.ok(run.advance());
    }
    assert.equal(run.finished,true);assert.equal(run.build.length,12);
  }
});

test('六张鸟瞰模型都有有效边界，新地图出生点和落脚点位于地面',()=>{
  for(const map of MAPS){
    const bounds=new Box3().setFromObject(miniature(map.id));
    assert.ok(!bounds.isEmpty()&&Number.isFinite(bounds.max.x+bounds.min.y+bounds.max.z));
    if(map.id<4)continue;
    const polygon=outlines[map.id];
    const area=polygon.reduce((sum,[east,south],index)=>{
      const [nextEast,nextSouth]=polygon[(index+1)%polygon.length];
      return sum+(east*nextSouth-south*nextEast)/2;
    },0);
    assert.ok(Math.abs(area-map.area)<.01,`${map.id} ${area}`);
    const field=terrain(map.id);
    for(const point of [...field.heroes,...field.positions(6,new PhysicsWorld())])assert.equal(field.ground(point.x,point.z),0);
    for(let east=-30;east<31;east+=2)for(let south=-25;south<26;south+=2){
      const point=field.landing({x:east,z:south});
      assert.equal(field.ground(point.x,point.z),0);
    }
  }
});

function setup(task){
  installCanvas(task);
  const scene=new Scene(),physics=new PhysicsWorld(),particles={emit(){},spawn(){}};
  const old={...ctx};
  const arena=createArena({scene,physics,particles,sky:createSky(scene),base:new Group(),fountain:{statue:new Group()}});
  const world={arena,props:{refill(){}}};
  Object.assign(ctx,{physics,world,particles,scene,say(){},sfx(){},shake(){}});
  const battle=new Battle({scene,physics,particles,world});
  task.after(()=>{battle.clear();arena.reset();Object.assign(ctx,old);});
  const hero={state:'alive',hp:10,energy:0,team:'player',seat:1};
  hero.body=physics.add(createBody({x:0,z:0,userData:{actor:hero}}));
  return {battle,arena,physics,hero,scene};
}

test('书库火字逐行预警，只命中亮起的行，翻到冰页后隐藏',task=>{
  const {arena,physics,hero,scene}=setup(task);
  const hits=[];
  hero.onHit=event=>hits.push(event.spell);
  arena.start({floor:6,stage:4});
  const page=scene.getObjectByName('map-6');
  const line=page.children.find(mesh=>mesh.geometry?.parameters?.width===17);
  physics.teleport(hero.body,-11,0,-8);
  arena.step(.9,[hero],[]);
  assert.ok(line.visible&&line.material.opacity<.5);
  assert.equal(line.position.z,-8);assert.deepEqual(hits,[]);
  arena.step(.15,[hero],[]);
  assert.ok(line.material.opacity>.9);assert.deepEqual(hits,['fireLetters']);
  arena.step(2,[hero],[]);
  assert.equal(line.position.z,-1);assert.equal(hits.length,1);
  physics.teleport(hero.body,-11,0,6);
  arena.step(2,[hero],[]);
  assert.equal(line.position.z,6);assert.equal(hits.length,2);
  arena.step(9,[hero],[]);assert.equal(line.visible,false);
});

test('六站各自的首领和技能不随选图改变，演练保留原场地搭配',()=>{
  const looks=['maodie_maid','taffy_cat','anon','xuewang','dario_xmas','armor'];
  for(const map of MAPS){
    for(const [rank,look] of looks.entries()){
      const wave=stationWaves(map.id,rank+1)[5];
      assert.equal(wave.mapBoss.look,look);
      assert.equal(wave.mapBoss.skill??wave.bossId??'headmaster',['suction','charge','copy','alchemist','archmage','headmaster'][rank]);
      assert.equal(wave.bossConfig?.firstSummon,rank===5?5:undefined);
      assert.equal(wave.sub,map.id===wave.mapBoss.home?map.waves[5].sub:wave.mapBoss.hint);
    }
    if(map.id>=4){
      const practice=new CampaignRun({firstMap:map.id,practice:true});
      assert.equal(practice.waves[5].mapBoss,MAP_BOSSES[map.id]);
    }
  }
});

test('乱序选图按站次装配首领、模型和血量，狂怒施法后可清场',task=>{
  const {battle,hero}=setup(task);
  for(const [index,floor] of [4,5,1,6,2,3].entries()){
    const profile=STATION_BOSSES[index];
    battle.waves=stationWaves(floor,index+1);
    assert.ok(battle.waves.slice(0,5).every(wave=>!wave.mapBoss));
    assert.ok(battle.waves[5].title.endsWith(profile.name));
    battle.startWave(6);
    const boss=battle.champion;
    const model=boss.visual?.m??boss.m.studio;
    assert.equal(boss.name,profile.name);
    assert.equal(model.face.look,profile.look);
    assert.equal(boss.hp,52+15*index);
    boss.hp=boss.maxHp/2;
    if(index>=3){
      assert.equal(boss.profileId,['alchemist','archmage','headmaster'][index-3]);
      boss.enrage();
      boss.startWind(boss.spells[0],.8);
      boss.update(.05,.5);
    }else{
      assert.equal(boss.skill,profile.skill);
      boss.warn(hero.body.pos,1,3,'#ff4339');
      boss.update(.05);
      assert.equal(model.rig.state.action,'cast');
      boss.expose(4);
      assert.equal(boss.ring.visible,false);
    }
    assert.equal(boss.enraged,true);
    assert.equal(model.root.scale.x,BOSS_SCALE);
    assert.ok(Number.isFinite(new Box3().setFromObject(model.yaw).max.y));
    battle.clear();
    boss.remove();
    assert.equal(model.root.parent,null);
  }
});

test('客场吸气、连冲、复写能出招，躲开后有反击窗口，换图停止复写',task=>{
  const {battle,hero,physics}=setup(task);
  function spawn(station){
    battle.waves=stationWaves(1,station);
    battle.startWave(6);
    const boss=battle.boss;
    physics.teleport(boss.body,0,0,0);
    physics.teleport(hero.body,4,0,0);
    boss.attackT=0;
    boss.control(.05,[hero]);
    assert.equal(boss.mode,'warn');
    return boss;
  }
  const suction=spawn(1);
  suction.control(.05,[hero]);
  assert.ok(hero.body.vel.x<0);
  physics.teleport(hero.body,11,0,0);
  suction.windT=.01;suction.control(.05,[hero]);
  assert.equal(suction.body.stun,4);
  battle.clear();
  const charge=spawn(2);
  charge.hp=charge.maxHp/2;
  for(const side of [1,-1]){
    physics.teleport(hero.body,0,0,side*6);
    charge.windT=.01;charge.control(.05,[hero]);
    assert.equal(charge.mode,'charge');
    assert.ok(charge.body.drive.length()>0);
    charge.windT=.01;charge.control(.05,[hero]);
    if(side===1)assert.equal(charge.mode,'warn');
  }
  assert.equal(charge.body.stun,4);
  battle.clear();
  const copy=spawn(3);
  ctx.events.emit('cast',{caster:hero,key:'fire',mode:'bolt'});
  physics.teleport(hero.body,0,0,7);
  copy.windT=.01;copy.control(.05,[hero]);
  assert.equal(copy.body.stun,5);
  copy.hp=copy.maxHp/2;copy.body.stun=0;copy.attackT=0;
  copy.control(.05,[hero]);
  assert.equal(copy.copy,'fire');
  copy.windT=.01;copy.control(.05,[hero]);
  assert.ok(hero.body.statuses.burn>0);
  battle.clear();
  ctx.events.emit('cast',{caster:hero,key:'water',mode:'bolt'});
  assert.equal(copy.imprint,'fire');
});

test('弹球乐园只给年糕魔王开启双菇破绽，其他首领撞菇不触发',task=>{
  const {battle,physics,arena}=setup(task);
  for(const station of [2,6]){
    battle.waves=stationWaves(4,station);
    battle.startWave(6);
    const {boss}=battle;
    assert.equal(arena.status.includes('撞亮菇'),station===2);
    for(const index of [0,3]){
      physics.time+=.5;
      const bumper=physics.circles.find(circle=>circle.bumper===index);
      physics.teleport(boss.body,bumper.x+3,0,bumper.z);
      physics.emit('wallHit',{body:boss.body,src:bumper});
    }
    assert.equal(boss.body.stun===4,station===2);
    battle.clear();
  }
});

test('新图十八波可创建，首领与精英可行动，换图清除机关和碰撞',task=>{
  const {arena,physics,battle,hero}=setup(task);
  for(const floor of [4,5,6]){
    battle.waves=stationWaves(floor,1);
    for(let stage=1;stage<=6;stage++){
      battle.startWave(stage);
      const start=arena.spawn(hero);physics.teleport(hero.body,start.x,0,start.z);
      assert.ok(battle.enemies.length>0&&battle.enemies.length<=6);
      if(stage===3||stage===6){
        assert.ok(battle.champion);assert.equal(battle.champion.hp,stage===6?52:16);
        for(let frame=0;frame<45;frame++){
          physics.step(.05);battle.update(.05,frame*.05,[hero]);
        }
        assert.equal(battle.champion.intro,null);
      }else battle.update(.05,0,[hero]);
      battle.clear();
      assert.equal(physics.circles.length,0);assert.equal(physics.segments.length,0);
    }
  }
  arena.start({floor:2,stage:1});assert.equal(physics.groundAt(0,0),-Infinity);
  arena.start({floor:1,stage:1});assert.equal(physics.landing,undefined);
});

test('顺风铃连续穿越、复写笔冷却和离场清理',task=>{
  const {arena,physics,battle,hero}=setup(task);
  arena.start({floor:5,stage:1});hero.dashT=3;
  for(let lap=0;lap<3;lap++){
    physics.teleport(hero.body,-5,0,-12);arena.step(4.1,[hero],[]);
    physics.teleport(hero.body,5.3,0,-12);arena.step(.1,[hero],[]);
  }
  assert.equal(hero.dashT,0);assert.equal(hero.energy,1);
  battle.waves=stationWaves(6,1);battle.startWave(1);
  physics.teleport(hero.body,-9,0,10);arena.step(.1,[hero],battle.enemies);
  const health=()=>battle.enemies.reduce((sum,enemy)=>sum+enemy.hp,0);
  const before=health(),cast=()=>ctx.events.emit('cast',{caster:hero,key:'fire',mode:'bolt'});
  cast();cast();assert.equal(health(),before-1);
  arena.stop();cast();assert.equal(health(),before-1);
});

test('弹球计分触发护盾，增援分批预告，换图不保留护盾',task=>{
  const {arena,physics,battle,hero}=setup(task);
  battle.waves=stationWaves(4,6);battle.startWave(5);
  const bumper=physics.circles.find(circle=>circle.bumper===0);
  for(const enemy of battle.enemies){
    if(enemy.intro)physics.teleport(enemy.body,enemy.body.pos.x,0,enemy.body.pos.z);
    physics.emit('wallHit',{body:enemy.body,src:bumper});
  }
  battle.update(.1,.1,[hero]);assert.equal(hero.shield,1);
  assert.equal(battle.pendingCount,7);
  for(const enemy of battle.enemies.slice(2))enemy.remove();
  battle.update(.1,.2,[hero]);battle.update(.4,.6,[hero]);
  assert.equal(battle.pendingReinforcements[0].markers.length,4);
  battle.update(1.2,1.8,[hero]);assert.equal(battle.pendingCount,3);
  assert.equal(battle.enemies.length,6);
  battle.update(.1,1.9,[hero]);assert.equal(battle.pendingReinforcements[0].markers,undefined);
  for(const enemy of battle.enemies.slice(2))enemy.remove();
  battle.update(.1,2,[hero]);battle.update(.4,2.4,[hero]);
  assert.equal(battle.pendingReinforcements[0].markers.length,3);
  battle.update(1.2,3.6,[hero]);assert.equal(battle.pendingCount,0);
  assert.equal(battle.enemies.length,5);
  arena.start({floor:5,stage:1});assert.equal(hero.shield,0);
});
