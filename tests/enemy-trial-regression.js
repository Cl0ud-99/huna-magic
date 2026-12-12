// 在真实游戏页面运行；清场测试直接移除敌人，只验证流程，不代表自然通关。
import { projectiles } from '/src/spells/projectile.js';
export function runEnemyTrialRegression(h = window.__huna) {
  window.requestAnimationFrame = () => 0;
  const results = [], assert = (ok,message) => { if(!ok)throw Error(message); };
  const check=(name,fn)=>{try{fn();results.push({name,pass:true});}catch(e){results.push({name,pass:false,error:e.message});}};
  const clear=()=>{for(const e of [...h.battle.enemies])e.remove();h.tick(1/60);};
  const quiet=()=>{for(const a of h.teammates)a.makeDecision=()=>{};};
  h.resetSandbox();
  check('菜单有独立试玩入口',()=>assert(document.querySelector('[data-act="trial"]'),'缺少试玩按钮'));
  check('试玩按钮可见且可点击',()=>{
    const button=document.querySelector('[data-act="trial"]');button?.scrollIntoView({block:'nearest'});
    const r=button?.getBoundingClientRect();
    assert(r&&r.width>0&&r.height>0&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1,'试玩按钮超出视口');
    assert(button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),'试玩按钮被其他控件遮住');
  });
  document.querySelector('[data-act="trial"]')?.click();quiet();
  check('试玩第一组和四人小队',()=>{
    assert(h.mode==='trial'&&h.state==='PLAYING','未进入试玩');
    assert(h.battle.enemies.length===4&&h.battle.enemies.every(e=>e.kind==='goblin'&&e.lungeReadyAt!==undefined),'第一组应为四只试玩哥布林');
    assert(h.teammates.length===3,'缺少AI队友');
  });
  clear();for(let i=0;i<190;i++)h.tick(1/60);
  check('第二组加入投掷手',()=>assert(h.battle.wave===2&&h.battle.enemies.filter(e=>e.kind==='thrower').length===1,'第二组敌人不符'));
  clear();for(let i=0;i<190;i++)h.tick(1/60);
  check('第三波混编七个含祭司',()=>assert(h.battle.wave===3&&h.battle.enemies.length===7&&h.battle.enemies.filter(e=>e.kind==='thrower').length===2&&h.battle.enemies.filter(e=>e.kind==='priest').length===1,'第三波敌人不符'));
  clear();
  check('试玩完成结算',()=>assert(h.state==='VICTORY','试玩未结算'));
  document.querySelector('.hm-restart')?.click();quiet();
  check('再来一局保持试玩模式',()=>assert(h.mode==='trial'&&h.battle.wave===1&&h.battle.enemies.length===4,'重开变回原考核'));
  h.resetSandbox();
  check('退出清理预警与飞行罐',()=>assert(![...projectiles].some(p=>p.enemyTrial)&&h.battle.enemies.length===0,'残留试玩对象'));
  h.startMatch();quiet();
  check('六波考核入口与新扑打保留',()=>assert(h.mode==='exam'&&h.battle.waves.length===6&&h.battle.enemies.length===9&&h.battle.enemies.some(e=>e.kind==='boar')&&h.battle.enemies.filter(e=>e.kind==='goblin').every(e=>e.lungeReadyAt!==undefined),'考核入口或新行为错误'));
  h.resetSandbox();return {passed:results.filter(r=>r.pass).length,total:results.length,results};
}
