import academy from './academy.webp';
import tall from './academy-tall.webp';
import guest from './cloud-guest.webp';
import guestTall from './cloud-guest-tall.webp';
import clouds from './cloud-veil.webp';
import { star } from './ornaments.js';
import './morning.css';

export function morningMotion(menu) {
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const scenery = menu.querySelector('.scenery');
  function drift(horizontal,vertical) {
    scenery.style.setProperty('--drift-x',horizontal+'%');
    scenery.style.setProperty('--drift-y',vertical+'%');
  }
  menu.addEventListener('pointermove',event=>{
    if (menu.dataset.scene!=='A' || quiet.matches || event.pointerType==='touch') return;
    drift(.5-event.clientX/innerWidth,.5-event.clientY/innerHeight);
  });
  menu.addEventListener('pointerleave',()=>drift(0,0));
}

const sparks = [[4,43],[8,24],[19,37],[23,22],[26,32],[30,17],[37,8],[42,49],[52,6],[61,18],[67,43],[69,30],[73,17],[77,50],[80,23],[87,13],[94,28],[97,42],[12,80],[26,75],[57,69],[71,63],[90,77],[81,86],[7,60],[45,86]];
const note = '<svg viewBox="0 0 36 42"><path d="M12 28V8L32 3v25a7 5 0 1 1-4-4V12l-12 3v17a7 5 0 1 1-4-4Z"/></svg>';

export function morning() {
  return `<div class="daylight"><div class="day-art">
    <picture><source media="(max-aspect-ratio:1/1)" srcset="${tall}"><img class="poster" alt="" width="2400" height="1350" fetchpriority="high" decoding="async" src="${academy}"></picture>
    <div class="sun-sweep"></div>
    <div class="distant mist-left"><img src="${clouds}" alt=""></div>
    <div class="distant mist-right"><img src="${clouds}" alt=""></div>
    <div class="pennants">${[0,1,2].map(index=>`<svg class="flag flag-${index}" viewBox="0 0 42 20"><path fill="#fd6441" d="M1 1C16-3 27 14 41 6Q31 16 18 12T1 13Z"/></svg>`).join('')}</div>
    <div class="guest" data-look="nailong_baby"><div class="hop">
      <picture><source media="(max-aspect-ratio:1/1)" srcset="${guestTall}"><img alt="" src="${guest}"></picture>
      <svg class="delight" viewBox="0 0 120 110"><defs><radialGradient id="lid"><stop offset="70%" stop-color="#ffdc59"/><stop offset="100%" stop-color="#ffdc59" stop-opacity="0"/></radialGradient></defs><g fill="url(#lid)"><ellipse cx="31" cy="29" rx="16" ry="18"/><ellipse cx="85" cy="28" rx="16" ry="18"/></g><g stroke="#43213b" stroke-width="4.6" fill="none" stroke-linecap="round"><path d="M23 32Q31 19 39 31M77 31Q84 18 93 32"/></g><g fill="#f78259" opacity=".85"><ellipse cx="23" cy="46" rx="7" ry="4"/><ellipse cx="92" cy="46" rx="7" ry="4"/></g></svg>
    </div></div>
    <div class="cloud-pocket"><img alt="" src="${clouds}"></div>
    <div class="song">${note}${note}${note}</div>
    <div class="wand-flash"></div>
    <div class="morning-sparks">${sparks.map(([across,down],index)=>`<i style="left:${across}%;top:${down}%;--period:${3+index%6*.54}s;--phase:-${index*.73}s;--span:${.6+index%4*.34}%"></i>`).join('')}</div>
    <div class="cloud-bank"><img alt="" src="${clouds}"><img alt="" src="${clouds}"></div>
  </div></div>
  <svg class="glider" viewBox="0 0 180 120">
    <path d="M61 71C-35 139-104 44-34 21C49-5-55 188-370 32" stroke="#fffdf0" stroke-dasharray="5 12" stroke-width="3"/>
    <g transform="rotate(-12 90 60)" stroke="#58618d" stroke-width="2.5">
      <path d="M7 37 171 7 88 109 72 71Z" fill="#fffdef"/>
      <path d="M7 37 171 7 71 60Z" fill="#fff7da"/>
      <path d="M71 60 171 7 88 109Z" fill="#9fcde4"/>
      <path d="M89 72 171 7 139 108Z" fill="#fffcf3"/>
      <path d="M89 72 88 109 108 86Z" fill="#6976af"/>
      <path d="M22 40 53 35M111 78 136 96" stroke="#e98753" stroke-width="5"/>
      ${star(131,64,11,'#f4a229')}
    </g>
  </svg>`;
}
