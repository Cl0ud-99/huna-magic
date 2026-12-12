import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {CampaignRun} from '../src/campaign/run.js';

// WebGL启动不适合Node，加载真实main的波次回调；只替换展示与环境端口。
// 若main忽略战役奖励、领奖后重复推进或提前胜利，真实run/state的断言会失败。
const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
function setup(){
 const run=new CampaignRun();const calls=[];
 const context=vm.createContext({
  campaign:run,matchMode:'campaign',state:'PLAYING',battle:null,
  scene:{},physics:{},particles:{},world:{},player:{},ui:{banner(){},campaign:{showReward(options,choose){context.options=options;context.choose=choose;}}},
  Battle:class{constructor(env){Object.assign(this,env);}},WAVES:[],ENEMY_TRIAL_WAVES:[],
  COMBAT:{waveBreak:3},waveBreakT:0,
  setGameState(s){context.state=s;},finishMatch(s){calls.push(s);context.state=s;},
  prepareCampaignWave(full){calls.push(full?'full':'heal');},applyBuild(){},battleHeroes:[],audio:{play(){}},renderer:{domElement:{focus(){}}},
 });
 const start=source.indexOf('function makeBattle()');const end=source.indexOf('\nfunction startMatch',start);
 vm.runInContext(source.slice(start,end)+'\nmakeBattle();',context);
 return {context,run,calls,clear(w){context.state='PLAYING';context.battle.onWaveClear(w);}};
}
test('战役1-3清场进入强制选择，选择一次后继续且不跳波',()=>{
 const a=setup();a.clear(1);a.run.advance();a.clear(2);a.run.advance();a.clear(3);
 assert.equal(a.context.state,'CAMP_REWARD');assert.equal(a.options?.length??a.context.options?.length,3);
 assert.equal(a.run.current.stage,3);assert.ok(a.context.choose);
 a.context.choose(a.context.options[0].id);assert.equal(a.context.state,'WAVE_CLEAR');
 assert.equal(a.run.build.length,1);assert.equal(a.run.current.stage,3);
 a.context.choose(a.context.options[0].id);assert.equal(a.run.build.length,1);
});
test('战役第5关清场为首领前满血整备，普通第4关仍是小补给',()=>{
 const a=setup();
 for(let w=1;w<=5;w++){
  a.clear(w);if(a.context.state==='CAMP_REWARD')a.context.choose(a.context.options[0].id);
  if(w===4)assert.equal(a.calls.at(-1),'heal');
  if(w<5)a.run.advance();
 }
 assert.equal(a.calls.at(-1),'full');assert.equal(a.context.state,'WAVE_CLEAR');
});
test('战役1-6不是胜利，3-6才结算完整战役',()=>{
 const a=setup();
 for(let w=1;w<=18;w++){
  a.clear(w);
  if(a.context.state==='CAMP_REWARD')a.context.choose(a.context.options[0].id);
  if(w<18){assert.equal(a.calls.includes('VICTORY'),false);a.run.advance();}
 }
 assert.deepEqual(a.calls.filter(x=>x==='VICTORY'),['VICTORY']);
 assert.equal(a.run.finished,true);
});
