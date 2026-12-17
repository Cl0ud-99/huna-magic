import { studioRole } from '../roles.js';
import { badgeIcon } from '../ui/playerMarker.js';
import { sticker } from '../ui/stickers.js';
import { ultIcon } from '../ui/ultIcons.js';
import { balancedCopy, hearts } from '../ui/studentNotes.js';
import { classmates } from './interactions.js';
import './studentCard.css';

export function setupStudentCard(room, register, openBook, boosted) {
  const card=document.createElement('aside');
  card.id='student-card';
  card.setAttribute('aria-label','学生证');
  card.hidden=true;
  let anchor, timer, held, press;
  const holdMs=440;
  const target=event=>event.target.closest('.student[data-id],button[data-pupil]');
  const cancel=()=>clearTimeout(timer);
  function hide() {
    cancel();
    anchor?.removeAttribute('aria-describedby');
    anchor=null;
    card.hidden=true;
  }
  function show(button) {
    hide();
    if (!button.isConnected || !button.getClientRects().length || button.closest('[inert]')) return;
    anchor=button;
    const look=button.dataset.id || button.dataset.pupil;
    const role=studioRole('master',look);
    const friends=classmates(look);
    const boost=boosted();
    card.style.setProperty('--tone',role.color);
    card.innerHTML=`<div class="pass-head">${badgeIcon(look)}
      <div><strong>${role.shortName}</strong><small>${role.card.role} · ${role.speed} 米/秒</small>
        ${hearts(role.hp+Number(boost))}${boost?'<small>加强</small>':''}</div>
      <button data-dismiss aria-label="收起学生证">×</button></div>
      <div class="pass-skill">${sticker('star')}<div><b>天赋 · ${role.trait}</b><small>${balancedCopy(role.talent.summary)}</small></div></div>
      <div class="pass-skill">${ultIcon(look)}<div><b>大招 · ${role.ult.name}</b><small>${balancedCopy(role.ult.desc)}</small></div></div>
      <div class="pass-bottom"><div>${friends.length?'好友 '+friends.map(badgeIcon).join(''):''}</div>
        <button data-details>查看图鉴 ›</button></div>`;
    (register.open?register:room).append(card);
    card.hidden=false;
    button.setAttribute('aria-describedby',card.id);
    const box=button.getBoundingClientRect();
    const {offsetWidth:width,offsetHeight:height}=card;
    const left=box.right+width+14<innerWidth?box.right+6:box.left-width-6;
    const nextTo=left>=8;
    const top=nextTo?(box.top+box.bottom-height)/2:
      box.top>innerHeight-box.bottom?box.top-height-10:box.bottom+10;
    card.style.left=Math.max(8,Math.min(innerWidth-width-8,nextTo?left:(innerWidth-width)/2))+'px';
    card.style.top=Math.max(8,Math.min(innerHeight-height-8,top))+'px';
  }
  function schedule(event) {
    const button=target(event);
    if (!button || button===anchor || button.contains(event.relatedTarget)) return;
    cancel();
    timer=setTimeout(()=>show(button),310);
  }
  function leave(event) {
    const button=target(event);
    if (!button || button.contains(event.relatedTarget)) return;
    cancel();
    if (anchor && !card.contains(event.relatedTarget)) timer=setTimeout(hide,240);
  }
  room.addEventListener('pointerover',event=>{if(event.pointerType==='mouse')schedule(event);});
  room.addEventListener('pointerout',event=>{if(event.pointerType==='mouse')leave(event);});
  room.addEventListener('focusin',event=>{if(event.target.matches(':focus-visible'))schedule(event);});
  room.addEventListener('focusout',leave);
  card.addEventListener('focusout',event=>{
    if (!card.contains(event.relatedTarget)) hide();
  });
  room.addEventListener('keydown',event=>{
    if (card.hidden) return;
    if (event.key==='Escape') {
      event.preventDefault();
      hide();
    } else if (event.key==='Tab' && !event.shiftKey && target(event)===anchor) {
      event.preventDefault();
      card.querySelector('[data-details]').focus();
    }
  });
  room.addEventListener('pointerdown',event=>{
    if (card.contains(event.target)) return;
    held=null;
    press=null;
    hide();
    const button=target(event);
    if (button && event.pointerType==='touch') {
      press={button,pointer:event.pointerId,start:event.timeStamp,x:event.clientX,y:event.clientY};
      timer=setTimeout(hold,holdMs);
    }
  },true);
  function hold() {
    if (!press || held) return;
    held=press.button;
    show(held);
  }
  function release() {
    press=null;
    cancel();
  }
  room.addEventListener('pointermove',event=>{
    if (press && event.pointerId===press.pointer && Math.hypot(event.clientX-press.x,event.clientY-press.y)>12) release();
  });
  room.addEventListener('pointerup',event=>{
    if (press && event.pointerId===press.pointer && event.timeStamp-press.start>=holdMs) hold();
    release();
  });
  room.addEventListener('pointercancel',release);
  room.addEventListener('contextmenu',event=>{if(target(event))event.preventDefault();});
  room.addEventListener('click',event=>{
    if (held && held===target(event) && event.detail>0) {
      event.preventDefault();
      event.stopPropagation();
    }
    held=null;
  },true);
  card.addEventListener('pointerenter',cancel);
  card.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse') timer=setTimeout(hide,200);});
  card.addEventListener('click',event=>{
    if (event.target.closest('[data-dismiss]')) return hide();
    if (!event.target.closest('[data-details]') || !anchor) return;
    const look=anchor.dataset.id || anchor.dataset.pupil;
    const opener=anchor;
    hide();
    if (register.open) register.close();
    else opener.focus({preventScroll:true});
    openBook(look);
  });
  register.addEventListener('close',hide);
  register.querySelector('#list').addEventListener('scroll',hide);
  window.addEventListener('resize',hide);
  return hide;
}
