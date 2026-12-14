// 程序化实战压力样本：只走真实键鼠输入、施法冷却与物理，不改HP、不清敌、不传送。
// 固定随机源便于比较输入策略，但缓存与帧调度仍可能影响结果；不是人工手感或胜率证明。
import * as THREE from 'three';
import { codeOf } from '../src/keybinds.js';
import { ELEMENTS } from '../src/config.js';
import { spellReady } from '../src/spells.js';

export async function runCampaignPlaytest({floor=2,seed=20261212,limit=180,maxRetries=0}={}){
  const keyName='huna-magic.campaign',retries=[];
  if(floor===1&&localStorage.getItem(keyName)!==null)throw new Error('请在无战役存档的独立预览中运行');
  const g=window.__huna,canvas=g.renderer.domElement;
  const oldRandom=Math.random,oldRAF=window.requestAnimationFrame;
  let rng=seed>>>0,held=new Set();
  Math.random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
  window.requestAnimationFrame=()=>0;
  const key=(code,down)=>canvas.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
  const tap=action=>{const code=codeOf(action);key(code,true);key(code,false);};
  const move=actions=>{const next=new Set(actions.map(codeOf));for(const c of held)if(!next.has(c))key(c,false);for(const c of next)if(!held.has(c))key(c,true);held=next;};
  const aim=pos=>{const v=pos.clone();v.y=0;v.project(g.camera);const r=canvas.getBoundingClientRect();canvas.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:r.x+(v.x+1)*r.width/2,clientY:r.y+(1-v.y)*r.height/2}));};
  const waves=[],rewards=[],endings=[];
  let wallStart=performance.now(),steps=0,lastWave=0;
  try{
    g.resetSandbox();
    document.querySelector(floor===1?'[data-act="campaign"]':`[data-floor="${floor}"]`).click();
    canvas.focus();
    for(let t=0;t<limit;t+=.25){
      if(g.state==='DEFEAT'&&floor===1&&retries.length<maxRetries){
        retries.push(g.battle.wave);move([]);document.querySelector('[data-act="retry"]').click();canvas.focus();continue;
      }
      if(g.state==='VICTORY'||g.state==='DEFEAT')break;
      if(g.state==='CAMP_REWARD'){
        const buttons=[...document.querySelectorAll('[data-reward]')];
        const button=['supply','vitality','haste','rescue','mobility','fire'].map(id=>buttons.find(b=>b.dataset.reward===id)).find(Boolean);
        await new Promise(resolve=>setTimeout(resolve,460));
        rewards.push(button.dataset.reward);button.click();canvas.focus();continue;
      }
      if(g.battle.wave!==lastWave){
        if(lastWave)endings.push({wave:lastWave,hp:[g.player,...g.teammates].map(h=>h.hp)});
        lastWave=g.battle.wave;
        waves.push({wave:lastWave,floor:g.campaign.floor,stage:g.campaign.localWave,at:+g.stats.elapsed.toFixed(2),hp:[g.player,...g.teammates].map(h=>h.hp)});
      }
      const p=g.player,b=p.body;
      const enemies=g.battle.enemies.filter(e=>!e.dead&&e.hp>0&&!e.body.fallen&&!e.body.offIsland&&e.body.pos.y<2);
      const dist=e=>Math.hypot(e.body.pos.x-b.pos.x,e.body.pos.z-b.pos.z);
      const priority=e=>dist(e)+(e.kind==='warden'?-4:['priest','alchemist','hooker'].includes(e.kind)?-2:0);
      enemies.sort((a,c)=>priority(a)-priority(c));
      const target=enemies[0],rescue=g.teammates.filter(h=>h.state==='downed'&&dist(h)<11).sort((a,c)=>dist(a)-dist(c))[0];
      if(p.state==='alive'&&(target||rescue)){
        const goal=rescue??target,d=dist(goal),desired=new THREE.Vector3().subVectors(goal.body.pos,b.pos).setY(0).normalize();
        if(!rescue&&d<5)desired.multiplyScalar(-.5);
        if(!rescue&&d<9){const tangent=new THREE.Vector3(-desired.z,0,desired.x);desired.addScaledVector(tangent,.7);}
        if(rescue&&d<2)desired.set(0,0,0);
        if(g.world.arena.floor===2){
          const v=desired.clone();g.world.arena.walk(b,v,goal.body.pos);desired.copy(v);
          if(!Number.isFinite(g.world.groundAt(b.pos.x+2*desired.x,b.pos.z+2*desired.z)))desired.set(0,0,0);
        }else if(Math.hypot(b.pos.x,b.pos.z)>18)desired.set(-b.pos.x,0,-b.pos.z).normalize();
        const forward=new THREE.Vector3();g.camera.getWorldDirection(forward).setY(0).normalize();
        const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0));
        const f=desired.dot(forward),r=desired.dot(right),actions=[];
        if(Math.abs(f)>.3)actions.push(f>0?'up':'down');if(Math.abs(r)>.3)actions.push(r>0?'right':'left');move(actions);
        aim((target??goal).body.pos);
        if(!rescue&&target&&d<13&&p.canAct()){
          if(!p.slots.list.length){
            // 队友贴着目标时不用爆炸：此策略仍会被弹道和误伤规则约束。
            const crowd=g.teammates.some(h=>h.state==='alive'&&Math.hypot(h.body.pos.x-target.body.pos.x,h.body.pos.z-target.body.pos.z)<3.5);
            const pools=crowd?[['rock'],['water','rock'],['water']]:p.body.statuses.wet>0?[['rock','rock'],['fire','rock'],['fire','fire'],['rock']]:[['rock','rock'],['fire','rock'],['fire','fire'],['fire','lightning'],['rock']];
            const combo=pools.find(ids=>spellReady(p,ids.map(id=>ELEMENTS[id])));
            if(combo){for(const id of combo)tap(id);canvas.dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true,clientX:canvas.getBoundingClientRect().x+(g.input.ndc.x+1)*canvas.clientWidth/2,clientY:canvas.getBoundingClientRect().y+(1-g.input.ndc.y)*canvas.clientHeight/2}));canvas.dispatchEvent(new MouseEvent('mouseup',{button:0,bubbles:true}));}
          }
          tap('ult');
          if(d<2.8&&Math.hypot(b.pos.x,b.pos.z)<17){
            const dash=forward.multiplyScalar(Math.abs(f)>.3?Math.sign(f):0).addScaledVector(right,Math.abs(r)>.3?Math.sign(r):0).normalize();
            const clear=dash.lengthSq()>0 && [1,2,3,4,5].every(s=>Number.isFinite(g.world.groundAt(b.pos.x+dash.x*s,b.pos.z+dash.z*s)));
            if(g.world.arena.floor!==2||clear)tap('dash');
          }
        }
      }else move([]);
      g.tick(.25);steps++;
    }
    return {seed,floor,limit,steps,retries,state:g.state,progress:g.campaign,waves,rewards,endings,elapsed:+g.stats.elapsed.toFixed(2),heroes:[g.player,...g.teammates].map(h=>({role:h.role.id,hp:h.hp,maxHp:h.maxHp,state:h.state})),enemies:g.battle.enemies.map(e=>({kind:e.kind,profile:e.profileId,hp:e.hp})),wallSeconds:+((performance.now()-wallStart)/1000).toFixed(2)};
  }finally{
    for(const c of held)key(c,false);
    Math.random=oldRandom;window.requestAnimationFrame=oldRAF;
    if(floor===1)localStorage.removeItem(keyName);
    g.resetSandbox();
  }
}
