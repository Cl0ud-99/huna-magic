import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene, Group, Mesh, MeshBasicMaterial, Color } from 'three';
import { Teammate } from '../src/ai.js';
import { PhysicsWorld, createBody } from '../src/physics.js';
import { createArena, ARENAS } from '../src/world/arena.js';
import { BARRELS, CRATES, MUSHROOMS } from '../src/world/props.js';
import { ROLES } from '../src/roles.js';
import { ctx, conduct } from '../src/spells/core.js';
import { updateStonePower } from '../src/spells/stonePower.js';
import { hover } from '../src/entities/champion.js';
import { groundTarget } from '../src/spells/aim.js';
import { addZone, clearZoneFx, updateZoneFx } from '../src/spells/zoneFx.js';
import { Arcs } from '../src/spells/arcs.js';
import { CAMPAIGN_WAVES } from '../src/campaign/content.js';
import { heroStarts, enemyStarts } from '../src/world/floor2/spawns.js';
import { decks, END, DEPTH, workshopGround } from '../src/world/workshop.js';
import { discGround, discLanding, outline, jumpStarBeam, TIP } from '../src/world/starDisc.js';
import { mulberry32 } from '../src/util.js';

import { ELEMENTS as E } from '../src/config.js';

test('工坊队友避开贴身爆炸，空旷处和其他层保留双火',t=>{
  const {arena,physics,scene,actor}=setup(t);ctx.world={arena};
  const mate=new Teammate({physics,scene,role:ROLES.ayan,particles:ctx.particles});
  t.after(()=>mate.detach());arena.start({floor:2});mate.placeAt(6,0,8);
  const target=actor(-1,8,'enemy'), ally=actor(0,8);mate.allies=[ally];
  const aim=target.body.pos;
  mate.tryCast=()=>true;
  const cast=()=>{mate.cast([E.fire,E.fire],'bolt',aim);return mate.slots.list.length;};
  assert.equal(cast(),1);
  physics.teleport(ally.body,12,0,8);assert.equal(cast(),2);
  mate.placeAt(1,0,8);assert.equal(cast(),1);
  arena.start({floor:3});assert.equal(cast(),2);
});

test('队友能过桥救人，沿途有支撑，波间也能跟随',t=>{
  const {arena,physics,scene,actor}=setup(t);ctx.world={arena};
  const mate=new Teammate({physics,scene,role:ROLES.ahdai,particles:ctx.particles});
  t.after(()=>mate.detach());mate.cool=100;
  arena.start({floor:2});mate.placeAt(-9,0,0);
  const ally=actor(9,0);ally.state='downed';mate.player=ally;
  let rescued=false;ally.reviveTick=()=>{rescued=true;ally.state='alive';};
  for(let i=0;i<600&&!rescued;i++){
    mate.control(1/60);physics.step(1/60);assert.ok(mate.body.supported,`走到 ${mate.body.pos.toArray()}`);
  }
  assert.ok(rescued);arena.stop();physics.teleport(ally.body,-10,0,0);
  for(let i=0;i<540;i++){mate.control(1/60);physics.step(1/60);assert.ok(mate.body.supported);}
  assert.ok(mate.body.pos.x< -5);
});

test('双桥不变，工坊地面面积扩大 25%，两岸新增区域可通行且能刷怪',()=>{
  const area=decks.reduce((total,deck)=>total+deck.w*deck.d,0);
  assert.equal(area,(2*17*32+2*10*7)*1.25);
  for(const bridge of decks.filter(deck=>deck.bridge))assert.deepEqual([bridge.w,bridge.d],[10,7]);
  const random=mulberry32(25);
  const points=Array.from({length:20},()=>enemyStarts(12,{circles:ARENAS[2].cover},false,random)).flat();
  for(const side of [-1,1]){
    assert.ok(points.some(point=>point.x*side>22));
    for(const edge of [-1,1]){
      assert.equal(workshopGround(side*END,edge*DEPTH),0);
      assert.equal(workshopGround(side*(END+.01),edge*DEPTH),-Infinity);
      assert.equal(workshopGround(side*END,edge*(DEPTH+.01)),-Infinity);
    }
  }
});

test('工坊外角救援不受八边形边界限制',t=>{
  const {arena,physics,scene,actor}=setup(t);ctx.world={arena};arena.start({floor:2});
  const mate=new Teammate({physics,scene,role:ROLES.ahdai,particles:ctx.particles});
  t.after(()=>mate.detach());mate.placeAt(17,0,11);mate.cool=100;
  const ally=actor(END-.5,DEPTH-.5);ally.state='downed';mate.player=ally;
  let reached=false;ally.reviveTick=()=>{reached=true;};
  for(let i=0;i<240&&!reached;i++){mate.control(1/60);physics.step(1/60);}
  assert.ok(reached,`救援停在 ${mate.body.pos.toArray()}`);
});

test('工坊追兵在平台外角也能追上目标',t=>{
  const {arena,physics,scene,actor}=setup(t);ctx.world={arena};
  const battle=new Battle({world:ctx.world,scene,physics,particles:ctx.particles,waves:[{floor:2,list:[]}]});
  battle.startWave(1);t.after(()=>battle.clear());
  const goal=actor(END-.5,DEPTH-.5),enemy=battle.spawnEnemy('shield',END-5,DEPTH-5);
  for(let i=0;i<180&&enemy.body.pos.distanceTo(goal.body.pos)>2.5;i++){
    physics.step(1/60);battle.update(1/60,i/60,[goal]);
  }
  assert.ok(enemy.body.pos.distanceTo(goal.body.pos)<=2.5);
});

test('精英跳砸可以飞越沟面，落在桥上',t=>{
  const {arena,physics,scene,actor}=setup(t);ctx.world={arena};arena.start({floor:2});
  const battle=new Battle({world:ctx.world,scene,physics,particles:ctx.particles});t.after(()=>battle.clear());
  const elite=battle.spawnEnemy('elite',-6,0),target=actor(0,8);
  elite.startLeap(target);let landed=false;elite.slam=()=>{landed=elite.body.grounded;};
  for(let i=0;i<150&&!landed;i++){
    physics.step(1/60);elite.control(1/60,[target]);assert.ok(!elite.hovering,'跳砸被误判成坠落');
  }
  assert.ok(landed);assert.ok(Math.abs(elite.body.pos.x)<5);
});

test('上下两路的近战追兵能各走一桥，增援和精英不会出生在沟里',t=>{
  const {arena,physics,scene,actor}=setup(t);ctx.world={arena};
  const battle=new Battle({world:ctx.world,scene,physics,particles:ctx.particles,waves:[{floor:2,stage:3,list:[]}]});
  battle.startWave(1);t.after(()=>battle.clear());
  for(const p of battle.positions(18))assert.equal(physics.groundAt(p.x,p.z),0);
  const goal=actor(10,0);const crossed=new Set();
  for(const z of [-4,4])battle.spawnEnemy('goblin',-8,z);
  for(let i=0;i<720&&crossed.size<2;i++){
    physics.step(1/60);battle.update(1/60,i/60,[goal]);
    for(const e of battle.enemies){assert.ok(e.body.supported);if(e.body.pos.x>2)crossed.add(Math.sign(e.body.pos.z));}
  }
  assert.equal(crossed.size,2);
});

test('四名角色随机分驻两岸，各两人，所有搭档组合都能出现',()=>{
  const random=mulberry32(417),pairs=new Set();
  for(let round=0;round<96;round++){
    const starts=heroStarts(random);
    const upper=Object.keys(ROLES).filter(role=>starts[role].x<0);
    assert.equal(upper.length,2);
    assert.equal(new Set(Object.values(starts).map(point=>`${point.x},${point.z}`)).size,4);
    pairs.add(upper.join(','));
  }
  assert.equal(pairs.size,6);
});

test('工坊六关敌人含首领按两岸分散，避开英雄、铜罐和冷却管，增援按圈落地',t=>{
  const {arena,scene,physics}=setup(t);ctx.world={arena};
  const waves=CAMPAIGN_WAVES.filter(wave=>wave.floor===2);
  const battle=new Battle({world:ctx.world,scene,physics,particles:ctx.particles,waves});
  t.after(()=>battle.clear());
  const random=mulberry32(58);
  function verify(points){
    assert.ok(Math.abs(points.filter(point=>point.x<0).length*2-points.length)<=1);
    for(const [index,point] of points.entries()){
      assert.ok(Math.abs(point.x)>5 && physics.groundAt(point.x,point.z)===0);
      for(const role of Object.values(ROLES)){
        const start=arena.spawn({role});
        assert.ok(Math.hypot(start.x-point.x,start.z-point.z)>=6);
      }
      for(const other of points.slice(0,index))assert.ok(Math.hypot(point.x-other.x,point.z-other.z)>2);
      for(const obstacle of physics.circles)assert.ok(Math.hypot(point.x-obstacle.x,point.z-obstacle.z)>obstacle.radius+1);
    }
  }
  for(const [index,wave] of waves.entries()){
    battle.startWave(index+1);
    const initial=battle.enemies.length;
    assert.equal(initial,wave.list.reduce((total,[,count])=>total+count,Number(!!wave.boss)));
    verify(battle.enemies.map(enemy=>enemy.body.pos));
    for(let round=0;round<20;round++)verify(enemyStarts(initial,physics,false,random));
    if(battle.boss){
      battle.boss.summon();
      assert.equal(battle.enemies.length,initial+2);
      verify(battle.enemies.slice(initial).map(enemy=>enemy.body.pos));
    }
    const group=battle.pendingReinforcements[0];
    if(group){
      battle.waveTime=group.at-1;
      battle.update(.01,0,[]);
      const marks=group.markers.map(marker=>marker.position);
      verify(marks);
      battle.waveTime=group.at;
      battle.update(.01,0,[]);
      const coordinates=point=>[point.x,point.z];
      assert.deepEqual(battle.enemies.slice(initial).map(enemy=>coordinates(enemy.body.pos)),marks.map(coordinates));
    }
    battle.clear();
  }
});

test('工坊中心没有隐藏的导电池，精英和地面法术能找到落脚点',t=>{
  const {arena,physics,actor}=setup(t);arena.start({floor:2});ctx.world={arena};ctx.arcs={zap(){}};
  const a=actor(0,0);a.env={physics,particles:ctx.particles};
  assert.equal(conduct(a.body.pos,null),false);
  assert.equal(hover(a,.1),true);hover(a,8);assert.equal(physics.groundAt(a.body.pos.x,a.body.pos.z),0);
  const caster=actor(7,0);caster.aimPoint=caster.body.pos.clone().set(0,0,0);
  const p=groundTarget(caster,8);assert.equal(physics.groundAt(p.x,p.z),0);assert.ok(p.distanceTo(caster.body.pos)<=8);
});

test('桥边导电只命中桥面，沟内落雷不会反传，地面法术不在空中生成',t=>{
  const {arena,actor,scene,physics}=setup(t);
  arena.start({floor:2});ctx.arcs=new Arcs(scene);
  const bursts=[];
  ctx.arcs.burst=position=>bursts.push(position.clone());
  const edge=actor(0,4.8),drop=actor(0,2),falling=actor(0,3);
  falling.body.pos.y=-2.3;falling.body.offIsland=true;
  for(const kind of ['shock','ice','fire'])assert.equal(addZone(kind,0,2),null);
  const zone=addZone('shock',0,4.8);
  const marker=scene.children.at(-1);
  for(const age of [.017,5.983]){
    zone.age=age;updateZoneFx(.017);
    assert.equal(marker.scale.x,1);assert.equal(marker.children[1].material.opacity,1);
  }
  assert.equal(conduct(drop.body.pos,null),false);
  assert.equal(conduct(edge.body.pos,null),true);
  assert.deepEqual([edge.hp,drop.hp,falling.hp],[9,10,10]);
  assert.deepEqual(bursts.map(point=>point.z),[4.8]);
  assert.deepEqual([drop.body.statuses.shock,falling.body.statuses.shock],[0,0]);
  ctx.arcs.zap(edge.body.pos,drop.body.pos,{ground:physics.groundAt,jag:0,step:.1});
  assert.ok(ctx.arcs.segs.length>0);
  for(const {a,b} of ctx.arcs.segs) for(const point of [a,b])assert.equal(physics.groundAt(point.x,point.z),0);
  const outside=actor(3.3,4.8);
  zone.age=0;physics.step(.02);assert.equal(zone.inside.has(outside.body.id),false);
  clearZoneFx();
});

test('狂怒后两桥轮流喷发，每次仅一座受伤',t=>{
  const {arena,actor}=setup(t);arena.start({floor:2,stage:6});
  const pair=arena.pads.map(p=>actor(p.x,p.z));assert.equal(pair.length,2);
  for(let i=0;i<4;i++){
    arena.step(i?3.2:4.61,pair,[],true);
    assert.deepEqual(pair.map(a=>a.hp),[10-Math.ceil((i+1)/2),10-Math.floor((i+1)/2)]);
  }
});

test('冷却管从第四关启用，破裂后只在同一片水中导电，过期或清场移除',t=>{
  const {arena,actor,physics}=setup(t);ctx.arcs={zap(){},burst(){}};
  const pipes=()=>physics.circles.filter(c=>c.coolant);
  arena.start({floor:2,stage:3});assert.equal(pipes().length,0);
  arena.start({floor:2,stage:4});assert.equal(pipes().length,2);
  const [a,b]=pipes();
  for(const p of [a,b])ctx.events.emit('anvilImpact',{pos:p,radius:1});
  assert.equal(physics.waters.length,2);assert.equal(pipes().length,0);
  const heroes=[a,b].map(p=>actor(p.x,p.z));physics.step(.02);
  assert.ok(heroes.every(h=>h.body.inWater));assert.ok(conduct(heroes[0].body.pos,null));
  assert.deepEqual(heroes.map(h=>h.hp),[9,10]);arena.step(6.1,heroes,[]);assert.equal(physics.waters.length,0);
  arena.start({floor:2,stage:5});assert.equal(pipes().length,2);arena.stop();assert.equal(pipes().length,0);
});
import { installCanvas } from './helpers/canvas.js';
import { createSky } from '../src/world/sky.js';
import { Battle } from '../src/battle.js';
import { createWorld, groundAt } from '../src/world.js';

test('两桥贯通、桥间坠崖，工坊卸下旧岛机关，换层还原',t=>{
  installCanvas(t);
  const physics=new PhysicsWorld(), scene=new Scene(), particles={emit(){},spawn(){}};
  if(!globalThis.Path2D){globalThis.Path2D=class {constructor(){return document.createElement('canvas').getContext('2d');}};t.after(()=>delete globalThis.Path2D);}
  const world=createWorld({physics,scene,particles});
  const count=()=>['bodies','pads','segments','waters','circles'].map(k=>physics[k].length);
  const original=count();
  const body=physics.add(createBody({x:0,z:0}));
  world.arena.start({floor:2});
  assert.equal(world.groundAt(0,0),-Infinity);
  assert.deepEqual(count(),[1,0,0,0,ARENAS[2].cover.length]);
  assert.equal(world.stones.stones.length,0);
  assert.equal(world.railings.smashNear(0,0,100),0);
  for(const z of [-8,8]) for(let x=-21;x<=21;x+=.25) assert.equal(physics.groundAt(x,z),0);
  for(const z of [-15,-4,0,4,15]) assert.equal(physics.groundAt(0,z),-Infinity);
  for(let i=0;i<60;i++)physics.step(1/60);
  assert.ok(body.offIsland);physics.remove(body);
  const zone=physics.addZone({type:'shock',x:0,z:8});
  world.arena.start({floor:3});assert.equal(world.groundAt(0,0),0);
  assert.equal(world.stones.stones.length,0);assert.equal(zone.dead,true);
  assert.deepEqual(count(),[0,0,0,0,ARENAS[3].cover.length]);
  assert.equal(typeof physics.clipGround,'function');
  world.reset();assert.equal(physics.clipGround,null);assert.deepEqual(count(),original);
  assert.equal(world.groundAt(0,0),groundAt(0,0));assert.equal(world.stones.stones.length,4);
});

function setup(t) {
  installCanvas(t);
  const physics=new PhysicsWorld(), scene=new Scene(), particles={emit(){},spawn(){}};
  const old={...ctx}; Object.assign(ctx,{physics,particles,scene,say(){},sfx(){}});
  const sky=createSky(scene), base=new Group();scene.add(base);
  const fountain={statue:new Group(),rim:new Mesh(undefined,new MeshBasicMaterial()),waterColors:[new Color('#123456'),new Color('#345678')]};
  const arena=createArena({scene,physics,particles,sky,fountain,base});
  const actor=(x,z,team='player')=>{
    const a={state:'alive',hp:10,team,energy:0,ultLock:0,onHit(e){this.hp-=e.dmg;}};
    a.body=physics.add(createBody({x,z,userData:{actor:a}}));a.body.grounded=true;
    return a;
  };
  t.after(()=>{arena.reset();Object.assign(ctx,old);});
  return {scene,sky,arena,physics,base,actor,fountain};
}

test('工坊与观测台独立建模，换层只保留本层实体，回菜单恢复原光照与喷泉',t=>{
  const {scene,sky,physics,base,arena,fountain}=setup(t);
  const original=physics.addCircle({x:0,z:0,radius:.92}),sun=sky.sun.color.clone(),fog=scene.fog.color.clone();
  for(const i of [2,2,3,2,3]){
    arena.start({floor:i,stage:1});
    assert.equal(physics.circles.length,ARENAS[i].cover.length+1);
    assert.equal(base.visible,false);assert.equal(fountain.statue.visible,false);
    assert.equal(scene.children.filter(o=>o.name.startsWith('arena-')).length,1);
    assert.ok(!sky.sun.color.equals(sun));
  }
  arena.reset();assert.deepEqual(physics.circles,[original]);assert.ok(base.visible&&fountain.statue.visible);
  assert.ok(sky.sun.color.equals(sun)&&scene.fog.color.equals(fog));assert.equal(arena.status,null);
  assert.equal(scene.children.filter(o=>o.name.startsWith('arena-')).length,0);
});
test('新掩体避开队伍出生点、元素石、木箱、水晶和蘑菇，能够实际阻挡刚体',t=>{
  const {arena,physics}=setup(t);
  for(const floor of [2,3]){
    arena.start({floor,stage:1});
    const points=[...Object.values(ROLES).map(r=>[r.spawn.x,r.spawn.z]),...BARRELS,...CRATES,...MUSHROOMS,[8.7,8.7],[8.7,-8.7],[-8.7,8.7],[-8.7,-8.7]];
    for(const c of physics.circles){
      assert.ok(points.every(([x,z])=>Math.hypot(x-c.x,z-c.z)>c.radius+1));
      const b=physics.add(createBody({x:c.x+.1,z:c.z}));physics.step(.02);
      assert.ok(b.pos.x-c.x>=c.radius+b.radius-.001);physics.remove(b);
    }
  }
});
test('蒸汽阀有完整预警，只结算一次，跳起与离圈能躲，追兵受双倍伤害',t=>{
  const {arena,actor}=setup(t);arena.start({floor:2,stage:2});
  const pts=arena.pads, p=pts[0], hero=actor(p.x,p.z),other=actor(0,0),e=actor(p.x,p.z,'enemy'),air=actor(p.x,p.z);air.body.pos.y=2;
  arena.step(3,[hero,other,air],[e]);assert.ok(arena.status.includes('蒸汽'));assert.equal(hero.hp,10);
  arena.step(1.5,[hero,other,air],[e]);assert.equal(hero.hp,10);
  arena.step(.2,[hero,other,air],[e]);arena.step(.2,[hero,other,air],[e]);
  assert.deepEqual([hero.hp,e.hp,other.hp,air.hp],[9,8,10,10]);assert.ok(e.body.vel.y>0);
  arena.stop();arena.step(20,[hero],[e]);assert.equal(hero.hp,9);assert.equal(arena.status,null);
});
test('一层水石靠近加速，全队回血灭火，敌人只被打湿',t=>{
  const {actor}=setup(t);
  const water={id:'water',x:6,z:0,pivot:{position:{y:1}}};
  ctx.world={stones:{stones:[water]}};
  const hero=actor(6,0),ally=actor(-6,0),enemy=actor(6,1,'enemy');
  for(const member of [hero,ally,enemy]){member.maxHp=12;member.body.statuses.burn=2;}
  updateStonePower(7.4);assert.equal(hero.hp,10);
  updateStonePower(.1);
  assert.deepEqual([hero.hp,ally.hp,enemy.hp],[11,11,10]);
  assert.equal(hero.body.statuses.burn+ally.body.statuses.burn,0);
  assert.ok(enemy.body.statuses.wet>0);
});

test('双炉自动充能，近身施法加速，联动只治疗存活队员，不会叠加监听',t=>{
  const {arena,actor,physics}=setup(t);
  const casts=()=>ctx.events.map.get('cast')?.length??0,initial=casts();
  arena.start({floor:2});arena.start({floor:2});assert.equal(casts(),initial+1);
  const upper=actor(-13,0),lower=actor(13,0),down=actor(6,0),enemy=actor(13,0,'enemy');
  down.state='downed';down.hp=0;
  for(const hero of [upper,lower,down,enemy]){
    hero.maxHp=10;hero.body.statuses.burn=2;hero.cooldowns={fire:physics.time+4};
  }
  upper.hp=8;
  const step=dt=>arena.step(dt,[upper,lower,down],[enemy]);
  for(const caster of [upper,upper,enemy])ctx.events.emit('cast',{caster});
  ctx.events.emit('cast',{caster:lower,backfire:true});
  step(6);assert.equal(upper.hp,8);assert.match(arena.status,/100%.*80%/);
  ctx.events.emit('cast',{caster:lower});step(.01);
  assert.deepEqual([upper.hp,lower.hp,down.hp,enemy.hp],[9,10,0,10]);
  assert.deepEqual([upper,lower,down,enemy].map(hero=>hero.body.statuses.burn),[0,0,2,2]);
  assert.equal(upper.cooldowns.fire,physics.time+2);
  arena.start({floor:3});assert.equal(casts(),initial);
  arena.step(16,[upper],[]);assert.equal(upper.hp,9);
});

test('四翼星台模型、落点、缓冲区与深空边界一致',()=>{
  let area=0;
  outline.forEach(([x,z],index)=>{
    const [nextX,nextZ]=outline[(index+1)%outline.length];
    area+=(x*nextZ-z*nextX)/2;
    assert.equal(discGround(x,z),0);
    const midX=(x+nextX)/2,midZ=(z+nextZ)/2;
    const outwardX=Math.sign(nextZ-z)*.01,outwardZ=Math.sign(x-nextX)*.01;
    assert.equal(discGround(midX+outwardX,midZ+outwardZ),-Infinity);
    assert.equal(discGround(midX-outwardX,midZ-outwardZ),0);
  });
  assert.equal(area,1560*.8);assert.equal(discGround(16,16),-Infinity);
  for(const point of [[11,5],[14,3.5],[16,5],[22,8]])assert.equal(discGround(...point),0);
  for(const point of [[14,3.51],[15.9,5],[10,10],[18,8]])assert.equal(discGround(...point),-Infinity);
  for(const role of Object.values(ROLES))assert.deepEqual(discLanding(role.spawn),role.spawn);
  for(const {x,z} of ARENAS[3].cover)assert.deepEqual(discLanding({x,z},1.4),{x,z});
  for(const pad of ARENAS[3].pads){
    for(let step=0;step<=TIP;step+=.25)assert.equal(discGround(Math.sign(pad.x)*step,Math.sign(pad.z)*step),0);
    assert.deepEqual(discLanding(pad,pad.radius),{x:pad.x,z:pad.z});
  }
  for(let x=-34;x<=34;x++)for(let z=-34;z<=34;z++){
    const point=discLanding({x,z},2.7);
    for(let angle=0;angle<6.28;angle+=.4)assert.equal(discGround(point.x+2.3*Math.cos(angle),point.z+2.3*Math.sin(angle)),0);
  }
});

test('星桥上的传送门与翼台的增援预警都在安全出生点',t=>{
  const {arena,physics,scene}=setup(t);ctx.world={arena};
  const waves=CAMPAIGN_WAVES.filter(wave=>wave.floor===3);
  const battle=new Battle({world:ctx.world,scene,physics,particles:ctx.particles,waves});
  t.after(()=>battle.clear());
  for(const [index,wave] of waves.entries()){
    battle.startWave(index+1);
    for(const enemy of battle.enemies){
      const {x,z}=enemy.body.pos;
      assert.deepEqual(discLanding({x,z},1.25),{x,z});
    }
    const group=battle.pendingReinforcements[0];
    if(group){
      battle.waveTime=group.at-1;battle.update(.01,0,[]);
      const sites=group.markers.map(({position:{x,z}})=>({x,z}));
      battle.waveTime=group.at;battle.update(.01,0,[]);
      assert.deepEqual(battle.enemies.slice(-sites.length).map(({body:{pos:{x,z}}})=>({x,z})),sites);
    }
    battle.clear();
  }
});

test('队友从翼台过两座星桥救人，追兵能绕过缺口跨翼',t=>{
  const {arena,physics,scene,actor}=setup(t);ctx.world={arena};
  const battle=new Battle({world:ctx.world,scene,physics,particles:ctx.particles,waves:[{floor:3,stage:1,list:[]}]});
  battle.startWave(1);t.after(()=>battle.clear());
  const mate=new Teammate({physics,scene,role:ROLES.ahdai,particles:ctx.particles});
  t.after(()=>mate.detach());mate.placeAt(25,0,6);mate.cool=100;
  const ally=actor(-4,25);ally.state='downed';mate.player=ally;
  let reached=false;ally.reviveTick=()=>{reached=true;};
  for(let frame=0;frame<960&&!reached;frame++){
    mate.control(1/60);physics.step(1/60);assert.ok(mate.body.supported);
  }
  assert.ok(reached,`救援停在 ${mate.body.pos.toArray()}`);
  const goal=actor(-23,-3),enemy=battle.spawnEnemy('goblin',5,-24);
  for(let frame=0;frame<1200&&enemy.body.pos.distanceTo(goal.body.pos)>2.5;frame++){
    physics.step(1/60);battle.update(1/60,frame/60,[goal]);assert.ok(enemy.body.supported);
  }
  assert.ok(enemy.body.pos.distanceTo(goal.body.pos)<=2.5,`追兵停在 ${enemy.body.pos.toArray()}`);
});

test('星轨预警两秒，每轮仅伤一次，跳跃和外翼可避开，激活星印立即停转',t=>{
  const {arena,actor,scene}=setup(t);arena.start({floor:3,stage:3});
  const target=actor(6,0),jumper=actor(9,0),wing=actor(18.5,0),enemy=actor(13,0,'enemy');
  const beam=scene.getObjectByName('star-beam');
  const step=dt=>arena.step(dt,[target,jumper,wing],[enemy]);
  step(4);assert.ok(beam.visible);step(1.99);assert.equal(target.hp,10);
  jumper.canAct=()=>true;jumpStarBeam(jumper);assert.ok(jumper.body.vel.y>0);jumper.body.pos.y=.9;
  step(.01);step(.005);assert.deepEqual([target.hp,jumper.hp,wing.hp,enemy.hp],[9,10,10,9]);
  wing.body.pos.x=22;step(1);assert.equal(beam.visible,false);assert.equal(wing.energy,2);
  arena.stop();assert.equal(beam.visible,false);
});

test('星陨固定预警落点，离开不受伤，敌人可被引入，跨关不残留',t=>{
  const {arena,actor,scene}=setup(t);arena.start({floor:3,stage:2});
  const hero=actor(4,3),enemy=actor(4,3,'enemy');
  const marker=scene.getObjectByName('star-impact');
  const step=dt=>arena.step(dt,[hero],[enemy]);
  step(3);assert.ok(marker.visible);hero.body.pos.x+=4;step(1.59);
  assert.equal(marker.position.x,4);assert.equal(enemy.hp,10);
  step(.02);assert.equal(enemy.hp,8);assert.equal(hero.hp,10);assert.equal(marker.visible,false);
  step(6.1);assert.ok(marker.visible);arena.start({floor:3,stage:1});step(12);
  assert.equal(marker.visible,false);assert.equal(hero.hp,10);
});

test('四翼星印只派最近的队友，救援优先，超时无惩罚',t=>{
  const {arena,physics,scene,actor}=setup(t);arena.start({floor:3,stage:1});
  const mate=new Teammate({physics,scene,role:ROLES.ahdai,particles:ctx.particles});
  t.after(()=>mate.detach());mate.placeAt(10,0,0);
  const player=actor(17,0),far=actor(6,0);far.body.type='apprentice';far.moveDir=far.body.drive;
  const heroes=[player,far,mate];arena.step(2.1,heroes,[]);
  arena.steer(mate,false);arena.steer(far,false);
  assert.ok(mate.moveDir.x>.9);assert.equal(far.moveDir.length(),0);
  mate.moveDir.set(-1,0,0);arena.steer(mate,true);assert.equal(mate.moveDir.x,-1);
  arena.step(6.1,heroes,[]);assert.equal(player.hp,10);assert.equal(player.energy,0);
});

test('星印只由站稳的存活角色启动，回能封顶，控制/离圈打断，占领后不会连发',t=>{
  const {arena,actor}=setup(t);arena.start({floor:3,stage:1});
  const {x,z}=arena.pads[0],hero=actor(x,z),other=actor(x+10,z),e=actor(x+4,z,'enemy'),far=actor(x+9,z,'enemy');
  hero.energy=7;const step=dt=>arena.step(dt,[hero,other],[e,far]);
  step(2);step(.6);hero.body.statuses.shock=1;step(.5);hero.body.statuses.shock=0;step(.5);
  hero.body.pos.x+=4;step(.2);hero.body.pos.x=x;step(.6);assert.equal(e.hp,10);
  step(.4);step(1);assert.deepEqual([hero.energy,other.energy,e.hp,far.hp],[8,2,7,10]);
  hero.state='downed';step(5);assert.equal(e.hp,7);
});
test('移除队友同时退订战斗事件，不让重试留下旧队员',t=>{
  const {physics,scene}=setup(t);
  const counts=()=>['hit','heroFell','anvilSquash'].map(k=>ctx.events.map.get(k)?.length??0);
  const before=counts();
  const mate=new Teammate({physics,scene,role:ROLES.ahdai,particles:ctx.particles});
  mate.detach();assert.deepEqual(counts(),before);
});

test('队友绕开正前方的罐体，离开预警阀，站上星印后能停留充能',t=>{
  const {arena,physics,scene,actor}=setup(t), prev=ctx.world;
  ctx.world={arena};t.after(()=>{ctx.world=prev;});
  const mate=new Teammate({physics,scene,role:ROLES.ahdai,particles:ctx.particles});
  t.after(()=>mate.detach());
  mate.body.grounded=true;mate.cool=100;
  const lead=actor(18,4);mate.player=lead;
  arena.start({floor:2,stage:1});mate.body.pos.set(9,0,4);mate.control(.01);
  assert.ok(Math.abs(mate.moveDir.z)>.5,'不能一直顶着圆罐');
  arena.step(3.4,[mate],[]);mate.body.pos.set(-1,0,arena.pads[0].z);mate.control(.01);
  assert.ok(mate.moveDir.x<0,'朝最近的安全边缘移动');
  arena.start({floor:3,stage:1});mate.body.pos.set(arena.pads[0].x,0,arena.pads[0].z);arena.step(2.1,[mate],[]);mate.control(.01);
  assert.equal(mate.moveDir.length(),0);arena.step(1,[mate],[]);mate.control(.01);
  assert.equal(mate.energy,2);assert.ok(mate.moveDir.length()>0);
});

test('非战役模式和波间没有场地伤害，真实 Battle 在清场时停掉机关',t=>{
  const {arena,physics,scene,actor}=setup(t),hero=actor(6.6,0);
  const battle=new Battle({world:{arena,props:{refill(){}}},scene,physics,waves:[{floor:2,stage:1,list:[]},{list:[]}]});
  battle.startWave(1);assert.ok(arena.status);battle.update(.01,0,[hero]);assert.equal(arena.status,null);
  battle.update(10,10,[hero]);assert.equal(hero.hp,10);battle.startWave(2);assert.equal(arena.floor,1);battle.clear();
});

test('工坊波间开怪时避开英雄当前站位而非仅避开出生槽', () => {
  const bodies = [
    { type: 'player', fallen: false, offIsland: false, pos: { x: 14, z: 0 } },
    { type: 'apprentice', fallen: false, offIsland: false, pos: { x: -14, z: 4 } },
  ];
  const mockPhysics = { bodies, circles: [] };
  const spawns = enemyStarts(10, mockPhysics, false, mulberry32(7));
  for (const pt of spawns) {
    for (const heroBody of bodies) {
      assert.ok(Math.hypot(pt.x - heroBody.pos.x, pt.z - heroBody.pos.z) >= 2.5);
    }
  }
});
