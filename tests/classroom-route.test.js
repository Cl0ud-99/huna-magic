import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
import {ClassTrip, destinations} from '../src/classroom/trip.js';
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

function setup(completed,point=null) {
  const root=new Element();
  const get=selector=>root.querySelector(selector);
  const markup=source('school.html');
  for (const [,mode] of markup.matchAll(/data-mode="(\w+)"/g)) {
    const button=new Element();
    button.dataset.mode=mode;
    get('#journey-modes').append(button);
  }
  const departures=[];
  const store={peek:()=>point,resume:()=>point};
  const context=vm.createContext({
    THREE,DIFFICULTY,STATION_BOSSES,MAPS,destinations,innerWidth:1280,innerHeight:800,
    document:{querySelector:get,createElement:()=>new Element(),createElementNS:()=>new Element()},
    window:{addEventListener(){},confirm:()=>true},matchMedia:()=>({matches:true}),ResizeObserver:class{observe(){}},
    island:()=>new THREE.Mesh(new THREE.BoxGeometry()),circleOfLight:()=>null,cloudscape:()=>new THREE.Texture(),
    game:{audio:{muted:true}},stage:{students:new Map(['taffy','maodie'].map(name=>[name,{name}]))},
    team:['maodie'],boost:false,atlas:null,tripSaves:{story:store,free:{peek:()=>null}},campaignProgress:{read:()=>completed},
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

test('续玩恢复旧队伍，演练和确认重开使用新点名队伍，毕业可另开自由挑战',async()=>{
  const run=new ClassTrip();
  run.clearWave(1);run.advance();
  const point={run,solo:true,boost:true,looks:['taffy']};
  const {context,get,available,departures,modes}=setup(2,point);
  await context.chooseStation();
  assert.equal(get('#depart span').textContent,'继续');
  assert.equal(modes[2].hidden,true);
  get('#depart').onclick();
  assert.equal(departures[0][2].point,point);
  assert.deepEqual(departures[0][2].party.team,['taffy']);
  assert.equal(departures[0][2].party.boost,true);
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
