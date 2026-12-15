import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
// 去掉main模态早返回会推进simTime并触发不该发生的调用。
test('成长模态冻结真实tick的模拟与波间计时',()=>{
 const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 const start=source.indexOf('function tick(dt)');const end=source.indexOf('\nconst timer =',start);
 const scope=vm.createContext({ui:{modalOpen:true},simTime:7,waveBreakT:3,state:'CAMP_REWARD'});
 vm.runInContext(source.slice(start,end)+'\ntick(.1);',scope);
 assert.equal(scope.simTime,7);assert.equal(scope.waveBreakT,3);
});

test('选图和飞往战场时暂停模拟与波间计时',()=>{
 const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 const start=source.indexOf('function tick(dt)');const end=source.indexOf('\nconst timer =',start);
 const scope=vm.createContext({ui:{modalOpen:false},simTime:7,waveBreakT:3});
 vm.runInContext(source.slice(start,end),scope);
 for(const state of ['MAP_CHOICE','ARRIVING']){
  scope.state=state;
  scope.tick(.1);
  assert.equal(scope.simTime,7);assert.equal(scope.waveBreakT,3);
 }
});
