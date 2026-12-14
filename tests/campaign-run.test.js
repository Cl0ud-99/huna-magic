import assert from 'node:assert/strict';
import test from 'node:test';
import { CampaignRun } from '../src/campaign/run.js';
import { FLOORS, waveSummary } from '../src/campaign/content.js';

// 跳关、重复领奖或演练边界丢失，都会改变真实流程而令断言失败。
test('十八关内容汇总包括后续增援与首领', () => {
  const run = new CampaignRun();
  assert.equal(run.current.floor,1);assert.equal(run.current.stage,1);
  assert.equal(FLOORS.length,3);assert.ok(FLOORS.every(f=>f.waves.length===6));
  assert.equal(waveSummary(FLOORS[0].waves[0]).count,9);
  assert.equal(waveSummary(FLOORS[0].waves[5]).hp,82);
  assert.equal(waveSummary(FLOORS[1].waves[1]).count,14);
  assert.equal(waveSummary(FLOORS[1].waves[5]).hp,92);
  assert.equal(waveSummary(FLOORS[2].waves[5]).hp,121);
});

test('不能跳波或重复清场，奖励未选不能推进', () => {
  const r=new CampaignRun();
  assert.equal(r.clearWave(2),null);assert.equal(r.advance(),false);
  assert.equal(r.clearWave(1).type,'break');assert.equal(r.clearWave(1),null);
  assert.equal(r.advance(),true);r.clearWave(2);r.advance();
  const result=r.clearWave(3);assert.equal(result.type,'reward');
  assert.equal(r.advance(),false);assert.equal(r.choose('unknown'),false);
  assert.equal(r.choose(result.options[0].id),true);assert.equal(r.choose(result.options[0].id),false);
  assert.equal(r.build.length,1);assert.equal(r.advance(),true);assert.equal(r.current.stage,4);
});

test('完整战役每三关一次成长，3-6选完第六张卡才胜利',()=>{
  const r=new CampaignRun();let rewards=0;
  for(let w=1;w<=18;w++){
    const result=r.clearWave(w);assert.ok(result);
    assert.equal(result.type,w%3?'break':'reward');
    assert.equal(r.finished,false);
    if(result.type==='reward'){rewards++;assert.equal(result.options.length,3);r.choose(result.options[0].id);}
    if(w<18)assert.equal(r.advance(),true);else assert.equal(result.final,true);
  }
  assert.equal(rewards,6);assert.equal(r.finished,true);assert.equal(r.advance(),false);
  assert.equal(r.current.floor,3);assert.equal(r.clearWave(18),null);
});

test('第二层演练固定初始成长，只打六关',()=>{
  const r=new CampaignRun({floor:2,practice:true});
  assert.deepEqual(r.build,['vitality','haste']);assert.equal(r.waves.length,6);
  for(let w=1;w<=6;w++){
    const event=r.clearWave(w);if(event.type==='reward')r.choose(event.options[0].id);
    if(w<6)r.advance();else assert.equal(event.final,true);
  }
  assert.equal(r.current.floor,2);assert.equal(r.finished,true);assert.equal(r.build.length,4);
});
for(const floor of [0,4,NaN,'2'])test(`拒绝无效演练层 ${floor}`,()=>{
  assert.throws(()=>new CampaignRun({floor,practice:true}),RangeError);
});
test('快照不能篡改内部成长',()=>{
  const r=new CampaignRun({floor:3,practice:true});r.snapshot().build.push('fire');
  assert.equal(r.build.length,4);assert.equal(r.snapshot().localWave,1);
});
