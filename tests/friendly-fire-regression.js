// 在实际游戏页面验证四名英雄共用的友伤结算，运行后刷新恢复正常动画。
import { hit } from '/src/spells/core.js';
import { Hero } from '/src/entities/hero.js';
import { Vector3 } from 'three';

export function runFriendlyFireRegression(h=window.__huna) {
  window.requestAnimationFrame=()=>0;
  const results=[],assert=(ok,message)=>{if(!ok)throw Error(message);};
  const check=(name,fn)=>{try{fn();results.push({name,pass:true});}catch(e){results.push({name,pass:false,error:e.message});}};
  h.resetSandbox();h.startMatch('trial');
  const p=h.player,allies=h.teammates,enemy=h.battle.enemies[0];
  const prepare=(hero=p)=>{hero.reset();hero.hp=hero.maxHp;};
  const advance=(seconds,hero=p)=>{for(let t=0;t<seconds-1e-8;t+=1/60)Hero.prototype.control.call(hero,Math.min(1/60,seconds-t));};
  try {
    check('队友1点原伤害折算为1 HP',()=>{
      prepare();hit(p.body,{by:allies[0].body,dmg:1});assert(p.hp===p.maxHp-1,'1点友伤未向上取整');
    });
    check('队友3点原伤害折算为2 HP',()=>{
      prepare();hit(p.body,{by:allies[0].body,dmg:3});assert(p.hp===p.maxHp-2,'3点友伤应扣2HP');
    });
    check('不同队友共享两秒保护且拦截不续时',()=>{
      prepare();hit(p.body,{by:allies[0].body,dmg:1});advance(1.5);
      hit(p.body,{by:allies[1].body,dmg:1});assert(p.hp===p.maxHp-1,'1.5秒内重复扣血');
      advance(.51);hit(p.body,{by:allies[2].body,dmg:1});assert(p.hp===p.maxHp-2,'保护超过2秒仍未结束');
    });
    check('友伤保护期间敌人伤害仍按原规则结算',()=>{
      prepare();hit(p.body,{by:allies[0].body,dmg:1});advance(1);
      hit(p.body,{by:enemy.body,dmg:1});assert(p.hp===p.maxHp-2,'敌人伤害被友伤保护挡下');
      hit(p.body,{by:enemy.body,dmg:1});assert(p.hp===p.maxHp-2,'原受伤无敌期失效');
    });
    check('自伤不减半',()=>{
      prepare();hit(p.body,{by:p.body,dmg:2});assert(p.hp===p.maxHp-2,'自伤被错误折算');
    });
    check('石甲吸收友伤后仍保护两秒',()=>{
      prepare();p.shield=1;hit(p.body,{by:allies[0].body,dmg:1});assert(p.shield===0&&p.hp===p.maxHp,'石甲未吸收');
      advance(1);hit(p.body,{by:allies[1].body,dmg:1});assert(p.hp===p.maxHp,'友伤过早穿过石甲保护');
      advance(1.01);hit(p.body,{by:allies[1].body,dmg:1});assert(p.hp===p.maxHp-1,'石甲保护未按时结束');
    });
    check('三名AI队友也使用相同友伤规则',()=>{
      for(const ally of allies){prepare(ally);hit(ally.body,{by:p.body,dmg:1});assert(ally.hp===ally.maxHp-1,'AI友伤未取整');advance(1,ally);hit(ally.body,{by:p.body,dmg:1});assert(ally.hp===ally.maxHp-1,'AI两秒保护失效');}
    });
    check('重复友伤保留击退与电击状态',()=>{
      prepare();hit(p.body,{by:allies[0].body,dmg:1});advance(1);
      hit(p.body,{by:allies[1].body,dmg:1,shock:true,impulse:new Vector3(4,2,0)});
      assert(p.hp===p.maxHp-1&&p.body.vel.x>0&&p.body.statuses.shock>0,'击退或状态被保护吞掉');
    });
    check('重开清除友伤保护',()=>{
      prepare();hit(p.body,{by:allies[0].body,dmg:1});p.reset();hit(p.body,{by:allies[0].body,dmg:1});
      assert(p.hp===p.maxHp-1,'重开残留友伤保护');
    });
  } finally {h.resetSandbox();}
  return {passed:results.filter(r=>r.pass).length,total:results.length,results};
}
