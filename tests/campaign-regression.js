// 只测新战役接线，不是自然通关或难度证明，不执行旧六波浏览器回归。
// 通过真实DOM入口、真实Battle清除测试敌人，走完18关和5次奖励，再验模式重开/退出。
export async function runCampaignRegression(){
 const g=window.__huna,results=[];
 const check=(condition,name)=>{results.push({name,ok:!!condition});if(!condition)throw new Error(name);};
 const click=selector=>{const el=document.querySelector(selector);if(!el)throw new Error(`缺少${selector}`);el.click();};
 const originalRAF=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;
 try{
  g.resetSandbox();click('[data-act="campaign"]');
  check(g.mode==='campaign'&&g.campaign.total===18&&g.campaign.floor===1,'完整战役从1-1进入');
  check(g.battle.enemies.length===9,'1-1生成真实阵容');
  let rewards=0;
  for(let i=1;i<=18;i++){
   check(g.battle.wave===i,`第${i}关索引不跳跃`);
   // 这是生命周期夹具：清敌不是玩家伤害，不能计入自然战斗证据。
   for(const enemy of [...g.battle.enemies])enemy.remove();
   for(let n=0;n<20&&g.state==='PLAYING';n++){
    // 清掉到时的增援；待入场没有结束前，Battle不能清场。
    g.tick(.6);
    for(const enemy of [...g.battle.enemies])enemy.remove();
   }
   if(g.state==='CAMP_REWARD'){
    rewards++;
    const before={time:g.physics.time,energy:g.player.energy,build:g.campaign.build.length};
    g.tick(1);
    check(g.physics.time===before.time&&!g.input.enabled,`第${i}关奖励冻结真实模拟与输入`);
    const button=document.querySelector('[data-reward]');check(!!button,`第${i}关有奖励选项`);
    button.click();check(g.campaign.build.length===before.build,`第${i}关忽略清场连点`);
    await new Promise(resolve=>setTimeout(resolve,460));
    button.click();button.click();
    check(g.campaign.build.length===before.build+1,`第${i}关只领一次`);
    check(g.state==='WAVE_CLEAR'&&g.input.enabled,`第${i}关领取后回可施法波间`);
   }
   if(i%6===5)check([g.player,...g.teammates].every(h=>h.hp===h.maxHp&&h.state==='alive'),`第${i}关首领前全队满血整备`);
   if(i<18){check(g.state==='WAVE_CLEAR',`第${i}关不提前胜利`);g.tick(3.2);}
  }
  check(rewards===5,'完整战役恰好五次成长');check(g.state==='VICTORY','3-6统一胜利');
  check(document.querySelector('.hm-award-head').innerText.includes('十八关'),'完整战役结算明确');
  click('[data-act="restart"]');check(g.campaign.floor===1&&g.campaign.wave===1&&g.campaign.build.length===0,'完整重开清除本局构筑');
  g.resetSandbox();check(g.player.maxHp===(g.player.role.hp??5)&&!g.player.campaignPerks,'退出恢复角色基础属性');
  for(const floor of [2,3]){
   click(`[data-floor="${floor}"]`);
   check(g.campaign.practice&&g.campaign.floor===floor&&g.campaign.total===6,`第${floor}层演练入口与边界`);
   click('[data-act="pause"]');const time=g.physics.time;g.tick(1);
   check(g.physics.time===time,`第${floor}层Esc窗真暂停`);
   click('[data-pause="exit"]');check(g.state==='MENU'&&!g.campaign,'演练退出不残留战役');
  }
  return {passed:results.length,results};
 }catch(error){return {passed:results.filter(r=>r.ok).length,error:String(error),results};}
 finally{window.requestAnimationFrame=originalRAF;g.resetSandbox();}
}
