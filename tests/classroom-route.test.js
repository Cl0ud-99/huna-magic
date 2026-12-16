import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
import {ClassTrip, destinations, partyScope} from '../src/classroom/trip.js';
import {DIFFICULTY, MAPS} from '../src/campaign/route.js';
import {STATION_BOSSES} from '../src/cast.js';

const source=name=>readFileSync(new URL(`../src/classroom/${name}`,import.meta.url),'utf8');

class Element {
  children=[];
  dataset={};
  style={};
  classList={toggle(){}};
  nodes=new Map();
  append(...items){this.children.push(...items);}
  replaceChildren(...items){this.children=items;}
  setAttribute(key,value){this[key]=value;}
  focus(){}
  querySelector(selector){
    if (!this.nodes.has(selector)) this.nodes.set(selector,new Element());
    return this.nodes.get(selector);
  }
  getBoundingClientRect(){return {left:0,top:0,width:180,height:120};}
}

function setup(completed,point=null,squadCompleted=completed,squadPoint=point) {
  const root=new Element();
  const get=selector=>root.querySelector(selector);
  const markup=source('school.html');
  for (const [,mode] of markup.matchAll(/data-mode="(\w+)"/g)) {
    const button=new Element();
    button.dataset.mode=mode;
    get('#journey-modes').append(button);
  }
  const departures=[];
  const empty={peek:()=>null,resume:()=>null};
  const store={peek:()=>point,resume:()=>point};
  const squadStore={peek:()=>squadPoint,resume:()=>squadPoint};
  const context=vm.createContext({
    THREE,DIFFICULTY,STATION_BOSSES,MAPS,destinations,partyScope,innerWidth:1280,innerHeight:800,
    document:{querySelector:get,createElement:()=>new Element(),createElementNS:()=>new Element()},
    window:{addEventListener(){},confirm:()=>true},matchMedia:()=>({matches:true}),ResizeObserver:class{observe(){}},
    island:()=>new THREE.Mesh(new THREE.BoxGeometry()),circleOfLight:()=>null,cloudscape:()=>new THREE.Texture(),
    game:{audio:{muted:true}},stage:{students:new Map(['taffy','maodie','nailong','doubao'].map(name=>[name,{name}]))},
    team:['maodie'],boost:false,atlas:null,
    tripSaves:{solo:{story:store,free:empty},squad:{story:squadStore,free:empty}},
    tripProgress:{solo:{read:()=>completed},squad:{read:()=>squadCompleted}},
    travel:async (target,swap)=>swap(),showSchool(){},setMuted(){},backToClass(){},depart:(...args)=>departures.push(args),
  });
  const atlas=source('atlas.js').replace(/^import .*;\r?\n/gm,'').replace('export function createAtlas','function createAtlas');
  const school=source('main.js');
  vm.runInContext(atlas+school.slice(school.indexOf('async function chooseStation('),school.indexOf('async function depart(')),context);
  const available=()=>get('#map-grid').children.filter(button=>!button.disabled).map(button=>button.dataset.map);
  return {context,get,available,departures,modes:get('#journey-modes').children};
}

test('学院地图只开放当前站，跨站连线后自动出发，不接受重复确认',async()=>{
  const {get,context,available,departures}=setup(0);
  await context.chooseStation();
  assert.deepEqual(available(),[1]);
  assert.equal(get('#journey-modes').hidden,true);
  assert.equal(get('#route-lines').children.length,5);
  get('#depart').onclick();
  assert.deepEqual(departures[0].slice(0,2),[1,1]);
  const run=new ClassTrip();
  for (let wave=1;wave<=6;wave++) {
    const result=run.clearWave(wave);
    if (result.options) run.choose(result.options[0].id);
    run.advance();
  }
  await context.chooseStation(run);
  assert.deepEqual(available(),[4]);
  assert.equal(get('#map-grid').inert,true);
  assert.equal(get('#depart').disabled,true);
  assert.deepEqual(departures[1].slice(0,2),[4,2]);
  get('#depart').onclick();
  assert.equal(departures.length,2);
});

test('续玩支持带着教室新选角色续打，演练和确认重开使用新点名队伍，毕业可另开自由挑战',async()=>{
  const run=new ClassTrip();
  run.clearWave(1);run.advance();
  const point={run,solo:true,boost:true,looks:['taffy']};
  const {context,get,available,departures,modes}=setup(2,point);
  await context.chooseStation();
  assert.equal(get('#depart span').textContent,'继续');
  assert.equal(get('#party').children[0],'单人普通');
  assert.equal(modes[2].hidden,true);
  get('#depart').onclick();
  assert.equal(departures[0][2].point,point);
  assert.deepEqual(departures[0][2].party.team,['maodie']);
  assert.equal(departures[0][2].party.boost,false);
  modes[1].onclick();
  assert.deepEqual(available(),[1,4]);
  get('#map-grid').children[1].onclick();get('#depart').onclick();
  assert.deepEqual(departures[1].slice(0,2),[4,2]);
  assert.equal(departures[1][2].mode,'practice');
  assert.deepEqual(departures[1][2].party.team,['maodie']);
  modes[0].onclick();get('#new-journey').onclick();get('#depart').onclick();
  assert.equal(departures[2][2].point,null);
  assert.deepEqual(departures[2][2].party.team,['maodie']);
  const graduate=setup(6);
  await graduate.context.chooseStation();
  assert.equal(graduate.modes[2].hidden,false);
  graduate.modes[2].onclick();
  assert.equal(graduate.available().length,6);
  graduate.get('#map-grid').children[5].onclick();graduate.get('#depart').onclick();
  assert.deepEqual(graduate.departures[0].slice(0,2),[3,1]);
  assert.equal(graduate.departures[0][2].mode,'free');
});

test('单人与四人进度和存档完全独立，有单人存档时进入四人组队仍按四人新开',async()=>{
  const soloRun=new ClassTrip();
  soloRun.clearWave(1);soloRun.advance();
  const soloPoint={run:soloRun,solo:true,boost:true,looks:['taffy','maodie','nailong','doubao']};
  const {context,get,available,departures}=setup(2,soloPoint,0,null);
  await context.chooseStation(undefined,undefined,{team:['taffy','maodie','nailong','doubao'],boost:false});
  assert.equal(get('#map-top h2').textContent,'冒险进度 0/6');
  assert.equal(get('#journey-modes').hidden,true);
  assert.equal(get('#depart span').textContent,'出发');
  assert.equal(get('#party').children[0],'四人小队');
  assert.deepEqual(available(),[1]);
  get('#depart').onclick();
  assert.equal(departures[0][2].point,null);
  assert.deepEqual(departures[0][2].party.team,['taffy','maodie','nailong','doubao']);
  await context.chooseStation(undefined,undefined,{team:['maodie'],boost:false});
  assert.equal(get('#map-top h2').textContent,'冒险进度 2/6');
  assert.equal(get('#depart span').textContent,'继续');
  assert.equal(get('#party').children[0],'单人普通');
  get('#depart').onclick();
  assert.equal(departures[1][2].point,soloPoint);
  assert.deepEqual(departures[1][2].party.team,['maodie']);
  assert.equal(departures[1][2].party.boost,false);
});

test('主菜单选择从头开始或演练时，选站地图按目标模式新开而不被旧档覆盖',async()=>{
  const run=new ClassTrip();
  run.clearWave(1);run.advance();
  const oldPoint={run,solo:true,boost:true,looks:['taffy']};
  const {context,get,available,departures,modes}=setup(3,oldPoint);
  await context.chooseStation(undefined,undefined,{team:['maodie'],boost:false},{fresh:true,initialMode:'story'});
  assert.equal(get('#depart span').textContent,'出发');
  assert.equal(get('#new-journey').hidden,true);
  modes[1].onclick();
  modes[0].onclick();
  assert.equal(get('#depart span').textContent,'出发');
  get('#depart').onclick();
  assert.equal(departures[0][2].point,null);
  assert.equal(departures[0][2].mode,'story');
  assert.deepEqual(departures[0][2].party.team,['maodie']);

  const practice=setup(3,oldPoint);
  await practice.context.chooseStation(undefined,undefined,{team:['maodie'],boost:false},{fresh:true,initialMode:'practice'});
  assert.equal(practice.get('#map-top h2').textContent,'单层演练');
  assert.equal(practice.get('#depart span').textContent,'演练');
  assert.deepEqual(practice.available(),[1,4,6]);
  practice.get('#map-grid').children[2].onclick();
  practice.get('#depart').onclick();
  assert.deepEqual(practice.departures[0].slice(0,2),[6,3]);
  assert.equal(practice.departures[0][2].mode,'practice');
  assert.deepEqual(practice.departures[0][2].party.team,['maodie']);
});
