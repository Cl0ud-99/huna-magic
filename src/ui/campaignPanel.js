import { REWARDS } from '../campaign/content.js';
import { sticker } from './stickers.js';

// 成长是强制三选一：不倒计时，不用Esc默认选取；模拟由main的modalOpen门冻结。
export function createCampaignPanel(root,{onChange}={}){
  const el=document.createElement('div');el.className='hm-campaign';el.hidden=true;
  el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','hm-campaign-title');
  const card=document.createElement('section');card.className='hm-campaign-card';el.appendChild(card);root.appendChild(el);
  let choose=null,buttons=[],readyAt=0,revealTimer=null;
  const heldActivation=new Set();
  function close(){
    if(revealTimer!==null){clearTimeout(revealTimer);revealTimer=null;}
    if(el.hidden){choose=null;heldActivation.clear();return;}
    el.hidden=true;choose=null;heldActivation.clear();
    window.removeEventListener('keydown',onKey,true);window.removeEventListener('keyup',onKeyUp,true);onChange?.(false);
  }
  function onKeyUp(e){
    if(heldActivation.delete(e.code)){e.preventDefault();e.stopPropagation();}
  }
  function onKey(e){
    e.stopPropagation();
    if(['Space','Enter','NumpadEnter'].includes(e.code)&&(e.repeat||performance.now()<readyAt)){
      heldActivation.add(e.code);e.preventDefault();return;
    }
    if(e.code==='Escape'){e.preventDefault();return;}
    if(e.code==='Tab'){
      e.preventDefault();const i=buttons.indexOf(document.activeElement);
      buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus();
    }
  }
  function showReward(options,onChoose,info={}){
    close();card.replaceChildren();choose=onChoose;buttons=[];readyAt=0;
    const title=document.createElement('h2');title.id='hm-campaign-title';title.textContent=info.final?'毕业礼物':'课间抽卡';
    const counts={};
    for(const id of info.build??[]) counts[id]=(counts[id]??0)+1;
    const learned=Object.entries(counts).map(([id,n])=>REWARDS[id].name+(n>1?`×${n}`:'')).join('、');
    const sub=document.createElement('p');
    sub.textContent=learned?`已学　${learned}`:'挑一张，全班一起变强！';
    const list=document.createElement('div');list.className='hm-reward-list';
    for(const option of options){
      const button=document.createElement('button');button.type='button';button.dataset.reward=option.id;
      const icon=document.createElement('span');icon.className='hm-reward-icon';icon.innerHTML=sticker(option.id);
      const name=document.createElement('b');name.textContent=option.name;
      const level=document.createElement('small');level.textContent=`第 ${option.level??1} 级`;
      const desc=document.createElement('p');desc.textContent=option.desc;
      button.append(icon,name,level,desc);
      button.addEventListener('click',()=>{
        if(el.hidden||!choose||performance.now()<readyAt)return;
        const callback=choose;close();callback(option.id);
      });
      buttons.push(button);list.appendChild(button);
    }
    const note=document.createElement('small');note.textContent=info.final?'领完看成绩单':info.floorEnd?'下一站满血出发，保留能量和成长':'全员起立，回复 1 心，至少保留 3 心';
    if(info.stage){
      const ribbon=document.createElement('div');ribbon.className='hm-campaign-clear-ribbon'+(info.floorEnd||info.final?' is-boss-clear':'');
      ribbon.textContent=info.final?`🎓 ${info.floor}-${info.stage} 终极首领击破!`:info.floorEnd?`🏆 ${info.floor}-${info.stage} 首领击破!`:`✨ ${info.floor}-${info.stage} 清场过关!`;
      card.append(ribbon,title,sub,list,note);
    }else card.append(title,sub,list,note);
    const reveal=()=>{
      revealTimer=null;
      if(!choose)return;
      readyAt=performance.now()+450;
      el.hidden=false;
      window.addEventListener('keydown',onKey,true);window.addEventListener('keyup',onKeyUp,true);
      info.onReveal?.();info.onTurnCard?.();onChange?.(true);buttons[0]?.focus({preventScroll:true});
    };
    const reduced=typeof globalThis.matchMedia==='function'&&globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay=Number.isFinite(info.delayMs)&&info.delayMs>0?(reduced?Math.min(250,info.delayMs):info.delayMs):0;
    if(delay>0) revealTimer=setTimeout(reveal,delay);
    else reveal();
  }
  return {showReward,close,get isOpen(){return !el.hidden;}};
}
export const CAMPAIGN_CSS=`
.hm-campaign[hidden]{display:none!important}.hm-campaign{position:fixed;inset:0;z-index:140;display:grid;place-items:center;background:rgba(24,20,40,.7);pointer-events:auto;padding:20px;box-sizing:border-box}
.hm-campaign-card{width:min(800px,100%);max-height:calc(100dvh - 40px);overflow:auto;box-sizing:border-box;background:#f5e6bd;color:#403322;border:3px solid #93754c;border-radius:20px;padding:30px;box-shadow:0 15px 60px #16122d80;text-align:center}
.hm-campaign-card h2{font-size:28px;margin:0 0 8px}.hm-campaign-card>p{margin:0 0 24px;line-height:1.6}.hm-reward-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-bottom:20px}
.hm-reward-list button{font:inherit;color:inherit;background:#fff6dc;border:2px solid #b9a078;border-radius:14px;padding:22px 15px;cursor:pointer;text-align:left;min-height:200px;box-shadow:0 4px 0 #a78b58}
.hm-reward-list button:hover{border-color:#895d20;background:#fffbe9}.hm-reward-list button:focus-visible{outline:3px solid #407d9f;outline-offset:3px}.hm-reward-list b{display:block;font-size:21px;margin:12px 0 5px}.hm-reward-list small{color:#85683c}.hm-reward-list p{line-height:1.65;font-size:15px;margin:14px 0 0}.hm-reward-icon{font-size:28px;color:#98682b}.hm-campaign-card>small{line-height:1.7;display:block}
.hm-campaign-menu{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:12px 0 0;pointer-events:auto}.hm-campaign-menu button,.hm-campaign-menu a{font:inherit;color:#624724;border:1px solid #a68c61;background:#fff0c9;padding:7px 12px;border-radius:8px;text-decoration:none;cursor:pointer;font-size:13px}.hm-campaign-menu button:focus-visible,.hm-campaign-menu a:focus-visible{outline:3px solid #407d9f}.hm-campaign-menu small{flex-basis:100%;font-size:12px;color:#80643e}
.hm-campaign-status{max-width:240px;font-size:11px;line-height:1.5;margin-top:5px;color:#775a37;white-space:normal}.hm-campaign-status[hidden]{display:none}
@media(max-width:620px){.hm-campaign{padding:12px}.hm-campaign-card{padding:20px;max-height:calc(100dvh - 24px)}.hm-campaign-card h2{font-size:23px}.hm-reward-list{grid-template-columns:1fr;gap:10px}.hm-reward-list button{min-height:0;padding:14px}.hm-reward-icon{float:left;margin-right:12px}.hm-reward-list b{font-size:18px;margin:0}.hm-reward-list p{margin:8px 0 0;font-size:14px}.hm-campaign-status{max-width:170px;font-size:10px}}
`;
