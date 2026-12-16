// 只测新战役接线，不是自然通关或难度证明，不执行旧六波浏览器回归。
export async function runCampaignRegression(){
 const g=window.__huna,results=[];
 const key='huna-magic.campaign';
 const progressKey='huna-magic.stations.v1';
 if(localStorage.getItem(key)!==null || localStorage.getItem(progressKey)!==null)throw new Error('请在无战役存档的独立预览中运行');
 const check=(condition,name)=>{results.push({name,ok:!!condition});if(!condition)throw new Error(name);};
 const click=selector=>{const el=document.querySelector(selector);if(!el)throw new Error(`缺少${selector}`);el.click();};
 const originalRAF=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;
 const entries=new Map();
 function entry(){
  const team=[g.player,...g.teammates].map(hero=>({pos:hero.body.pos.clone(),slot:g.world.arena.spawn(hero)}));
  const enemies=g.battle.enemies.map(enemy=>enemy.body.pos.clone());
  return {team,enemies,waters:g.physics.waters.length};
 }
 const unsubscribe=g.physics.on('beforeContacts',()=>{
  if(g.state==='PLAYING'&&g.battle.waveTime===0&&!entries.has(g.battle.wave))entries.set(g.battle.wave,entry());
 });
 try{
  g.resetSandbox();const listeners=()=>g.physics.listeners.get('land').length,initial=listeners();
  check(document.querySelector('[data-floor="2"]').disabled,'未通过双桥时演练上锁');
  click('[data-act="campaign"]');
  check(g.mode==='campaign'&&g.campaign.total===36&&g.campaign.floor===1,'完整战役从1-1进入');
  check(g.battle.enemies.length===4,'1-1生成真实阵容');
  entries.set(1,entry());
  let rewards=0;
  for(let i=1;i<=36;i++){
   check(g.battle.wave===i,`第${i}关索引不跳跃`);
   check(g.campaign.floor===[1,4,6,2,5,3][Math.floor((i-1)/6)],`第${i}关遵循固定路线`);
   check(g.world.arena.floor===g.campaign.floor,`第${i}关地图与进度同步`);
   const workshop=g.campaign.floor===2;
   const garden=g.campaign.floor===1;
   check((g.world.groundAt(0,0)===-Infinity)===(workshop||g.campaign.floor===5) && g.physics.pads.length===(garden?3:0),`第${i}关切换桥间深沟和蘑菇`);
   const {team,enemies,waters}=entries.get(i);
   check(waters===(garden?1:0)&&g.world.stones.stones.length===(garden?4:0),`第${i}关独立水域和元素石`);
   check([...team.map(hero=>hero.pos),...enemies].every(pos=>Number.isFinite(g.world.groundAt(pos.x,pos.z))),`第${i}关全员安全入场`);
   if(workshop){
    check(team.length===4&&team.filter(hero=>hero.pos.x<0).length===2&&team.every(hero=>Math.hypot(hero.pos.x-hero.slot.x,hero.pos.z-hero.slot.z)<.2),`第${i}关两岸各两人，复活点与分组一致`);
    check(enemies.length>0&&Math.abs(enemies.filter(pos=>pos.x<0).length*2-enemies.length)<=1,`第${i}关两岸敌人数之差不超过一`);
   }
   if(i===22){
    for(const hero of [g.player,...g.teammates]){hero.hp=0;hero.state='downed';}
    g.tick(.05);click('[data-act="retry"]');
    check(g.state==='PLAYING'&&g.battle.wave===22&&g.physics.circles.filter(c=>c.coolant).length===2,'重试4-4重建双桥与冷却管');
    check([g.player,...g.teammates].filter(hero=>hero.body.pos.x<0).length===2,'重试也保持两岸各两人');
   }
   check(JSON.parse(localStorage.getItem('huna-magic.campaign')).run.wave===i,`第${i}关存档`);
   // 这是生命周期夹具：清敌不是玩家伤害，不能计入自然战斗证据。
   for(const enemy of [...g.battle.enemies])enemy.remove();
   for(let n=0;n<20&&g.state==='PLAYING';n++){
    // 清掉到时的增援；待入场没有结束前，Battle不能清场。
    g.tick(.6);
    for(const enemy of [...g.battle.enemies])enemy.remove();
   }
   check((g.state==='CAMP_REWARD')===(i%3===0),`第${i}关成长卡节奏`);
   if(g.state==='CAMP_REWARD'){
    rewards++;
    const before={time:g.physics.time,energy:g.player.energy,build:g.campaign.build.length};
    g.tick(1);
    check(g.physics.time===before.time&&!g.input.enabled,`第${i}关奖励冻结真实模拟与输入`);
    const button=document.querySelector('[data-reward]');check(!!button,`第${i}关有奖励选项`);
    button.click();check(g.campaign.build.length===before.build,`第${i}关忽略清场连点`);
    await new Promise(resolve=>setTimeout(resolve,460));
    const party=g.teammates;
    const lingering=i<36 && i%6===0 ? g.physics.addZone({type:'shock',x:6.63,z:6.63,radius:1,life:9}) : null;
    button.click();button.click();
    check(g.campaign.build.length===before.build+1,`第${i}关只领一次`);
    if(i===36)check(g.state==='VICTORY'&&!g.input.enabled&&g.stats.build.length===12,'领取第十二张卡后统一结算');
    else if(i%6===0)check(g.state==='PLAYING'&&g.teammates===party&&!g.physics.zones.includes(lingering),`第${i}关自动转场，队伍保留，电场清空`);
    else check(g.state==='WAVE_CLEAR'&&g.input.enabled,`第${i}关领取后回可施法波间`);
   }
   if(i%6===5)check([g.player,...g.teammates].every(h=>h.hp===h.maxHp&&h.state==='alive'),`第${i}关首领前全队满血整备`);
   if(i<36&&i%6===0){
    check(Number(localStorage.getItem(progressKey))===i/6,`第${i}关保存解锁进度`);
    entries.set(i+1,entry());
   }else if(i<36){
    check(g.state==='WAVE_CLEAR',`第${i}关不提前胜利`);
    g.tick(3.2);
   }
  }
  check(rewards===12,'完整战役恰好十二次成长');check(g.state==='VICTORY','6-6统一胜利');
  check(document.querySelector('.hm-award-head').innerText.includes('三十六关'),'完整战役结算明确');
  check(!localStorage.getItem('huna-magic.campaign'),'胜利清档');
  check(localStorage.getItem(progressKey)==='6','六站全部解锁');
  click('[data-act="restart"]');check(g.campaign.floor===1&&g.campaign.wave===1&&g.campaign.build.length===0,'完整重开清除本局构筑');
  g.resetSandbox();check(g.player.maxHp===(g.player.role.hp??5)&&!g.player.campaignPerks,'退出恢复角色基础属性');
  for(const floor of [2,3]){
   click(`[data-floor="${floor}"]`);
   check(g.campaign.practice&&g.campaign.floor===floor&&g.campaign.total===6,`第${floor}层演练入口与边界`);
   g.tick(1.5);
   if(floor===2){
    const visible=g.world.arena.pads.every(p=>[0,1,2,3].every(i=>{
     const angle=i*Math.PI/2;
     const v=g.player.body.pos.clone().set(p.x+p.radius*Math.cos(angle),.064,p.z+p.radius*Math.sin(angle)).project(g.camera);
     return Math.abs(v.x)<.96 && v.y<.7 && v.y>-.76;
    }));
    check(visible,'双桥开场两个蒸汽圈都在画面内，避开上下操作栏');
   }
   click('[data-act="pause"]');const time=g.physics.time;g.tick(1);
   check(g.physics.time===time,`第${floor}层Esc窗真暂停`);
   click('[data-pause="exit"]');check(g.state==='MENU'&&!g.campaign,'演练退出不残留战役');
  }
  check(listeners()===initial,'重开与演练不累积队友监听器');
  click('[data-act="resume"]');check(g.campaign.wave===1&&!g.campaign.practice,'演练不覆盖原战役');
  for(const hero of [g.player,...g.teammates]){hero.hp=0;hero.state='downed';}
  g.tick(.05);check(g.state==='DEFEAT','全队倒地结算');
  click('[data-act="retry"]');check(g.state==='PLAYING'&&g.player.hp>0&&g.battle.wave===1,'从失败页重试当前关');
  return {passed:results.length,results};
 }catch(error){return {passed:results.filter(r=>r.ok).length,error:String(error),results};}
 finally{unsubscribe();window.requestAnimationFrame=originalRAF;localStorage.removeItem(key);localStorage.removeItem(progressKey);g.resetSandbox();}
}
