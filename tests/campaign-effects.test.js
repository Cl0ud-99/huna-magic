import assert from 'node:assert/strict';
import test from 'node:test';
import {Vector3} from 'three';
import {applyBuild,settleWave,resetBuild} from '../src/campaign/effects.js';
import {ROLES} from '../src/roles.js';
import {Player} from '../src/entities.js';
import {PLAYER} from '../src/config.js';
import {spellCtx} from '../src/spells.js';
function hero(role=ROLES.master){return {role,state:'alive',hp:role.hp??5,maxHp:role.hp??5,perks:role.perks,speedMul:1,body:{pos:new Vector3(2,0,5),vel:new Vector3(),drive:new Vector3(),statuses:{burn:0,wet:0,shock:0,sheep:0,squashed:0},userData:{}},slots:{clear(){}},cooldowns:{},invuln:0,energy:0,shield:0,dashT:0};}
// 冲刺必须消费局内成长，而不是只在描述上显示。
test('玩家实际冲刺使用局内冷却，原速度不变',()=>{
 const h=hero();h.canAct=()=>true;h.particles={emit(){}};h.visual={kick(){}};
 const old=spellCtx.sfx;spellCtx.sfx=()=>{};
 try {applyBuild(h,['mobility']);assert.equal(Player.prototype.dash.call(h,new Vector3(1,0,0)),true);assert.ok(Math.abs(h.dashT-PLAYER.dashCooldown*.9)<1e-9);assert.equal(h.body.vel.x,PLAYER.dashSpeed);}
 finally {spellCtx.sfx=old;}
});
// 原地叠加、修改共享perks或忘记重置都会令角色实际属性错误。
test('同一构筑重复应用不叠加，也不修改角色特长',()=>{
 const h=hero(ROLES.ayuan),before={...ROLES.ayuan.perks};
 for(let i=0;i<2;i++){
  applyBuild(h,['vitality','haste','mobility','rescue']);
  assert.equal(h.maxHp,6);assert.ok(Math.abs(h.perks.cdMul-.72)<1e-9);
  assert.equal(h.perks.reviveMul,1.25);assert.equal(h.speedMul,1.06);assert.equal(h.campaignPerks.dashCdMul,.9);
 }
 assert.deepEqual(ROLES.ayuan.perks,before);assert.notEqual(h.perks,ROLES.ayuan.perks);
});
test('手控角色额外缩短法术冷却，队友仅享受特长与成长卡',()=>{
 for(const [type,bonus,protection] of [['player',.92,1],['apprentice',1,.9]]){
  const actor=hero(ROLES.ayuan);actor.body.type=type;
  applyBuild(actor,['haste']);applyBuild(actor,['haste']);
  assert.ok(Math.abs(actor.perks.cdMul-.8*bonus*.9)<1e-9);
  assert.equal(actor.campaignPerks.hitProtection,protection);
  assert.equal(actor.campaignPerks.reviveTime,1.2);
  resetBuild(actor);assert.equal(actor.campaignPerks,null);assert.equal(actor.perks.cdMul,.8);
 }
});
test('清场先保底三心，再为残血与倒地的队员结算补给',()=>{
 for(const state of ['alive','downed']){
  for(const supply of [false,true]){
   const actor=hero();actor.hp=state==='alive'?1:0;actor.state=state;
   applyBuild(actor,supply?['supply']:[]);settleWave([actor]);
   assert.equal(actor.hp,supply?4:3);assert.equal(actor.state,'alive');
  }
 }
});
test('成长有上限，忽略非法奖励',()=>{
 const h=hero(ROLES.ayan);applyBuild(h,['vitality','vitality','vitality','haste','haste','haste','fire','fire','supply','unknown']);
 assert.equal(h.maxHp,6);assert.equal(h.perks.fireBonus,3);assert.ok(Math.abs(h.perks.cdMul-.81)<1e-9);assert.equal(h.campaignPerks.healBonus,1);
});
test('清场回复1与拉起倒地，层末清除状态并满血但保留能量',()=>{
 const a=hero(),b=hero(ROLES.ayan);a.hp=2;b.state='downed';b.hp=0;
 settleWave([a,b]);assert.equal(a.hp,3);assert.equal(b.state,'alive');assert.equal(b.hp,3);
 a.body.statuses.burn=2;a.body.statuses.wet=2;a.cooldowns.fire=100;a.energy=4;
 settleWave([a,b],true);assert.equal(a.hp,6);assert.equal(b.hp,4);
 assert.equal(a.body.statuses.burn,0);assert.equal(a.body.statuses.wet,0);assert.deepEqual(a.cooldowns,{});assert.equal(a.energy,4);
});
test('额外补给不溢出，退出战役恢复原角色属性',()=>{
 const a=hero(ROLES.ahdai);applyBuild(a,['vitality','supply','fire','rescue']);a.hp=3;
 settleWave([a]);assert.equal(a.hp,5);settleWave([a]);assert.equal(a.hp,6);
 resetBuild(a);assert.equal(a.maxHp,5);assert.equal(a.hp,5);assert.deepEqual(a.perks,ROLES.ahdai.perks);assert.equal(a.speedMul,1);assert.equal(a.campaignPerks,null);
});
