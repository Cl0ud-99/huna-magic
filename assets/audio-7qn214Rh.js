import{a as e,r as t,s as n}from"./settings-BVScI4TS.js";import{c as r}from"./config-Bss3mZaf.js";import{t as i}from"./stickers-DgMr1D4M.js";import{d as a,n as o,o as s}from"./soundBank-C99xTAfF.js";import{c,o as l,r as u,t as d}from"./audioMix-DQY67Asw.js";var f=new URL(`assembly-eqX_P2NF.mp3`,import.meta.url).href,p=new URL(`rollcall-DS92zCvk.mp3`,import.meta.url).href,m={campus:`校园`,A:`卡通管弦`,B:`街机电子`,C:`国风游园`},h={"01":`star`,"02":`supply`,"03":`book`,"04":`mobility`,"05":`haste`,"06":`settings`,"07":`enemy`,"08":`fire`,"09":`music`,10:`bell`,11:`guide`,12:`trophy`,13:`heart`,14:`rescue`},g={A:[`#aee47e`,`#ffa4ba`,`#aba0f8`,`#7fdcf2`,`#ffe178`,`#9fbcff`,`#ff9e7d`,`#ffb970`,`#ff94cc`,`#81eaf8`,`#9ce6cb`,`#ffd66e`,`#ffb194`,`#b5c6f0`],B:[`#7ee8fa`,`#b39cff`,`#ff8bd1`,`#74f2ce`,`#ffe46b`,`#86c5ff`,`#ff859d`,`#ffae63`,`#e68aff`,`#63f0e8`,`#a0e77d`,`#ffd452`,`#95f5b8`,`#9bb0f5`],C:[`#ffac8b`,`#ffd782`,`#9fe0c0`,`#f7b2d9`,`#f5c782`,`#9cc6f0`,`#ff8f7d`,`#f5b376`,`#ff9cbb`,`#95e2e8`,`#b7dba3`,`#ffcf6e`,`#ffa89e`,`#b9b8ea`]};function _(e){if(e.id===`assembly`)return{cover:`hat`,tint:`#ffbb76`};if(e.id===`multiverse`)return{cover:`plane`,tint:`#ff7399`};if(e.id===`headstart`)return{cover:`haste`,tint:`#77e4ff`};if(e.id===`rollcall`)return{cover:`group`,tint:`#80e0ca`};let t=Math.max(1,Number(e.slot||1))-1,n=g[e.album]||g.A;return{cover:h[e.slot]||`music`,tint:n[t%n.length]}}var v=a.music.map(e=>{let{cover:t,tint:n}=_(e);return{id:e.id,menuScene:e.menuScene,album:e.album||(e.id===`assembly`||e.id===`rollcall`?`campus`:e.id[0]),slot:e.slot||(e.id.length===3?e.id.slice(1):null),name:e.title,scene:e.scene,category:e.category,bpm:e.bpm,duration:e.duration,loop:e.loop,loopStart:e.loopStart??0,url:e.id===`assembly`?f:e.id===`rollcall`?p:o(e.file),cover:t,tint:n}}),y=`huna.turntable.v1`,b;try{b=JSON.parse(localStorage.getItem(y))}catch{}var x=new Set(v.map(e=>e.id)),S=new Set(Array.isArray(b?.likes)?b.likes.filter(e=>x.has(e)):[]),C=v.find(e=>e.id===b?.menu&&e.loop),w=new Map(v.filter(e=>e.menuScene).map(e=>[e.menuScene,e])),T=e=>C??w.get(e)??w.get(`A`);function E(e){return!Number.isFinite(e)||e<0?`0:00`:`${Math.floor(e/60)}:${String(Math.floor(e%60)).padStart(2,`0`)}`}function D(r,o,c,u,d,f){let p=a.albums||[{id:`A`,name:`卡通管弦`},{id:`B`,name:`街机电子`},{id:`C`,name:`国风游园`}],h=()=>{let e=t(`musicAlbum`);return e===`B`||e===`C`?e:`A`},g=document.createElement(`dialog`);g.className=`hm-player`,g.setAttribute(`aria-label`,`音乐盒`),g.innerHTML=`<button class="sugar-close" aria-label="关闭">×</button>
    <div class="player-stage">
      <div class="player-deck-stage">
        <div class="player-deck">
          <div class="player-disc"><div></div></div><div class="player-arm"></div>
          <span>♪</span><span>♫</span>
        </div>
        <a class="player-concert" href="./scripts/concert/preview.html">▶ 天台放课班 PV</a>
      </div>
      <div class="player-side">
        <div class="player-meta"><span class="player-album-tag"></span><span class="player-tag"></span><span class="player-bpm"></span></div>
        <h2></h2>
        <p class="player-scene"></p>
        <div class="player-slider"><time></time><input aria-label="播放进度" type="range" min="0" max="1" step="0.001" value="0"><time></time></div>
        <div class="player-buttons">
          <button data-play="loop" title="单曲循环" aria-label="单曲循环">↻</button>
          <button data-play="prev" aria-label="上一首">◀</button>
          <button data-play="play" aria-label="播放"></button>
          <button data-play="next" aria-label="下一首">▶</button>
          <button data-play="like" title="收藏" aria-label="收藏">${i(`heart`)}</button>
        </div>
        <button data-play="menu"></button>
      </div>
    </div>
    <div class="player-playlist">
      <div class="player-global">
        <span class="player-global-label">全局战斗配乐</span>
        <div class="player-albums" role="radiogroup" aria-label="全局战斗配乐风格">
          ${p.map(e=>`<button type="button" role="radio" data-album="${e.id}" aria-checked="false">${e.name}</button>`).join(``)}
        </div>
      </div>
      <div class="player-tabs" role="tablist" aria-label="曲目筛选">
        <button type="button" role="tab" data-tab="suite" aria-selected="true">本套 <b data-count="suite"></b></button>
        <button type="button" role="tab" data-tab="all" aria-selected="false">全部 <b data-count="all">${v.length}</b></button>
        <button type="button" role="tab" data-tab="fav" aria-selected="false">收藏 <b data-count="fav">${S.size}</b></button>
      </div>
      <div class="player-list-wrap" data-top="false" data-more="false"><div class="player-list" role="listbox" aria-label="曲目列表"></div></div>
    </div>`;let _=new Audio;_.volume=.42;let b=e=>g.querySelector(e),x=e=>b(`[data-play="${e}"]`),w=b(`input`),D=g.querySelectorAll(`time`),O=b(`.player-list-wrap`),k=b(`.player-list`),A=r.querySelector(`#foyer`),j=()=>T(A?.dataset.scene),M=A&&!A.hidden?v.indexOf(j()):1,N=`suite`,P=!1;function F(){let e=k.scrollHeight-k.clientHeight;O.dataset.top=String(k.scrollTop>4),O.dataset.more=String(e>4&&k.scrollTop<e-4)}let I=()=>{let e=h();return v.filter(t=>t.album===`campus`||t.album===e)},L=()=>N===`fav`?v.filter(e=>S.has(e.id)):N===`all`?v:I();function R(){try{localStorage.setItem(y,JSON.stringify({likes:[...S],menu:C?.id}))}catch{}}function z(){let e=h();b(`[data-count="suite"]`).textContent=String(I().length),b(`[data-count="all"]`).textContent=String(v.length),b(`[data-count="fav"]`).textContent=String(S.size);for(let t of g.querySelectorAll(`[data-album]`))t.setAttribute(`aria-checked`,String(t.dataset.album===e));for(let e of g.querySelectorAll(`[data-tab]`))e.setAttribute(`aria-selected`,String(e.dataset.tab===N));let t=L();if(!t.length){k.innerHTML=`<div class="player-empty">还没有收藏的曲目<br><small>点击心形按钮收藏喜欢的配乐</small></div>`,requestAnimationFrame(F);return}let n=v[M].id;k.innerHTML=t.map((e,t)=>{let r=e.id===n,a=S.has(e.id),o=j()===e?` <em class="player-badge">菜单</em>`:``,s=m[e.album]||e.album,c=(N===`suite`?[e.category,e.scene]:s===e.category?[s,e.scene]:[s,e.category,e.scene]).filter(Boolean).join(` · `);return`<div class="player-row${r?` active`:``}" data-row="${e.id}">
        <button type="button" class="player-pick" data-track="${e.id}" aria-selected="${r}">
          <span class="player-num">${r?`♪`:String(t+1).padStart(2,`0`)}</span>
          <span class="player-info"><b>${e.name}${o}</b><small>${c}</small></span>
          <span class="player-dur">${E(e.duration)}</span>
        </button>
        <button type="button" class="player-fav" data-fav="${e.id}" aria-pressed="${a}" title="${a?`取消收藏`:`收藏`}" aria-label="${a?`取消收藏`:`收藏`} ${e.name}">${i(`heart`)}</button>
      </div>`}).join(``),requestAnimationFrame(F)}function B(){let e=v[M],t=!_.paused&&!_.ended;g.classList.toggle(`playing`,t),x(`play`).textContent=t?`Ⅱ`:`▶`,x(`play`).setAttribute(`aria-label`,t?`暂停`:`播放`),x(`loop`).setAttribute(`aria-pressed`,String(_.loop)),x(`like`).setAttribute(`aria-pressed`,String(S.has(e.id)));let n=h();for(let e of g.querySelectorAll(`[data-album]`))e.setAttribute(`aria-checked`,String(e.dataset.album===n));let r=x(`menu`);e.loop?C===e?(r.textContent=`恢复跟随主题`,r.disabled=!1):j()===e?(r.textContent=`✓ 跟随菜单主题`,r.disabled=!0):(r.textContent=`设为菜单配乐`,r.disabled=!1):(r.textContent=`结算短曲（不可循环）`,r.disabled=!0);let i=m[e.album]||e.album,a=b(`.player-album-tag`);a.textContent=i,a.dataset.alb=e.album;let o=b(`.player-tag`);o.textContent=e.category,o.hidden=!e.category||e.category===i,b(`.player-bpm`).textContent=`${e.bpm} BPM`,b(`.player-scene`).textContent=e.scene;let s=L(),c=new Map(s.map((e,t)=>[e.id,t+1]));for(let t of k.querySelectorAll(`[data-row]`)){let n=t.dataset.row,r=n===e.id,i=S.has(n);t.classList.toggle(`active`,r),t.querySelector(`.player-pick`)?.setAttribute(`aria-selected`,String(r));let a=t.querySelector(`.player-num`);a&&(a.textContent=r?`♪`:String(c.get(n)||``).padStart(2,`0`)),t.querySelector(`.player-fav`)?.setAttribute(`aria-pressed`,String(i))}b(`[data-count="fav"]`).textContent=String(S.size)}function V(){u&&(u=!1,c?c.updateSound(!1):d(!1)),_.play().catch(e=>{e.name!==`AbortError`&&(b(`h2`).textContent=`播放失败，再试一次`)})}function H(){let e=Number.isFinite(_.duration)?_.duration:v[M].duration;D[0].textContent=E(_.currentTime),D[1].textContent=E(e),w.value=e>0?_.currentTime/e:0}function U(e,t=!0){M=(e%v.length+v.length)%v.length;let n=v[M];_.src=n.url,l(_,n.id,`music`,_.volume),g.style.setProperty(`--tint`,n.tint),b(`.player-disc div`).innerHTML=i(n.cover),b(`h2`).textContent=n.name,B(),H(),b(`[data-row="${n.id}"]`)?.scrollIntoView({block:`nearest`}),t&&V()}function W(e){let t=L(),n=t.length?t:v,r=n.indexOf(v[M]),i=r<0?n[0]:n[(r+e+n.length)%n.length];U(v.indexOf(i))}function G(e){S.has(e)?S.delete(e):S.add(e),R(),s(`select`,u),N===`fav`&&z(),B()}function K(e){if(![`A`,`B`,`C`].includes(e))return;n(`musicAlbum`,e),s(`select`,u);let t=v[M];if(t.slot){let n=v.findIndex(n=>n.id===`${e}${t.slot}`);if(n>=0&&n!==M){let e=!_.paused&&!_.ended;z(),U(n,e||!u);return}}z(),B()}function q(){document.hidden?(P=!_.paused,_.pause()):P&&V()}let J=e(()=>{z(),B()}),Y=document.activeElement;o.setSuspended(!0),c?.music.setSuspended(!0),f?.setSuspended(!0),r.inert=!0,document.body.append(g),z(),g.onclose=function(){J(),document.removeEventListener(`visibilitychange`,q),window.removeEventListener(`resize`,F),_.onended=null,_.pause(),_.removeAttribute(`src`),_.load(),g.remove(),r.inert=!1,o.setSuspended(!1),c?.music.setSuspended(!1),f?.setSuspended(!1),Y?.focus({preventScroll:!0})},g.onclick=e=>{let t=e.target.closest(`button`);if(!t)return;if(t.matches(`.sugar-close`))return s(`back`,u),g.close();if(t.dataset.album)return K(t.dataset.album);if(t.dataset.tab){N=t.dataset.tab,k.scrollTop=0,s(`page`,u),z(),B();return}if(t.dataset.track){let e=v.findIndex(e=>e.id===t.dataset.track);e>=0&&U(e);return}if(t.dataset.fav)return G(t.dataset.fav);let n=t.dataset.play;if(n){if(n===`prev`||n===`next`)return W(n===`prev`?-1:1);if(n===`play`)return _.paused?V():_.pause();if(n===`loop`)_.loop=!_.loop,s(_.loop?`switchOn`:`switchOff`,u);else if(n===`menu`&&v[M].loop)C=C===v[M]?void 0:v[M],c?.refreshMusic(),R(),s(`select`,u),z();else if(n===`like`)return G(v[M].id);B()}},w.oninput=()=>{let e=Number.isFinite(_.duration)?_.duration:v[M].duration;e>0&&(_.currentTime=w.value*e)},_.onloadedmetadata=_.ontimeupdate=H,_.onplaying=_.onpause=B,_.onended=()=>W(1),k.addEventListener(`scroll`,F,{passive:!0}),window.addEventListener(`resize`,F),document.addEventListener(`visibilitychange`,q),g.showModal(),U(M,!u),requestAnimationFrame(F),x(`play`).focus()}var O=(e,t)=>Array.from({length:e},(e,n)=>t(n)).join(``);function k(e,t,n,r=`#fff6bf`){return`<path transform="translate(${e} ${t}) scale(${n/10})" fill="${r}" stroke="none" d="M0-11Q1-1 10 0 1 1 0 11-1 1-10 0-1-1 0-11"/>`}function A(e,t,n=`vertical`){let r=n===`radial`,i=r?`radialGradient`:`linearGradient`;return`<${i} id="${e}" ${r?``:`x2="${n===`vertical`?0:1}" y2="${n===`horizontal`?0:1}"`}>${t.map((e,n)=>`<stop offset="${n/(t.length-1)}" stop-color="${e}"/>`).join(``)}</${i}>`}function j(e){return`<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${{1:`M10 11Q14 10 17 6V26M10 26H23`,2:`M9 11C11 4 23 4 23 11C23 17 11 19 9 26H24`,3:`M9 9C12 5 23 4 22 11Q22 15 15 16C26 14 26 26 16 26Q11 26 8 23`,hat:`M4 22Q10 17 13 7L24 3 20 9 25 20Q32 21 29 25C25 29 3 29 2 25Q1 23 4 22ZM8 18Q15 22 24 17M5 22Q16 26 26 21M5 5V12M2 8.5H8`,group:`M16 5a5 5 0 1 0 .01 10 5 5 0 0 0-.01-10ZM8 27V24A8 7 0 0 1 24 24V27ZM7 8a4 4 0 0 0 0 8M25 8a4 4 0 0 1 0 8M5 19Q1 19 1 25H4M27 19Q31 19 31 25H28`,heart:`M16 28C5 20-2 12 5 6Q11 2 16 9Q22 2 27 6C34 12 27 20 16 28ZM8 12Q8 9 11 9`,book:`M16 9Q10 5 2 6V24Q10 23 16 27Q22 23 30 24V6Q22 5 16 9V27M7 12L11 13M7 17L11 18M25 12L21 13M25 17L21 18`}[e]}"/></svg>`}function M(e,t){return`<g class="school-candy" transform="translate(${e} ${t}) rotate(-9)" stroke="#43346d" stroke-width="4" stroke-linejoin="round">
        <path fill="#ffd061" d="M-12 0-34-12-31 0-34 12ZM12 0 34-12 31 0 34 12Z"/>
        <circle r="17" fill="#f35b72"/>
        <path d="M-14 4Q-4 0-2-14M14-4Q4 0 2 14" stroke="#fff4c6" fill="none" stroke-width="6"/>
        <path d="M-10-6Q-9-9-6-10" stroke="#fff" stroke-linecap="round"/>
      </g>`}function N(){let e=[...r].map((e,t)=>{let n=[-9,4,-5,8][t],r=[174,153,160,171][t];return`<text text-anchor="middle" font-size="${t===1||t===2?147:141}" transform="translate(${96+t*135} ${r}) rotate(${n})">${e}</text>`}).join(``);return`<svg viewBox="0 0 600 256" aria-hidden="true">
    <defs>
      ${A(`letterSun`,[`#fffefd`,`#fff9d6`,`#ffe393`,`#ffba3d`])}
      ${A(`letterGold`,[`#fff8d2`,`#ffc95a`,`#de782b`])}
      <g id="academy-name" font-family="MenuTitle,Book,sans-serif" stroke-linejoin="round" paint-order="stroke">${e}</g>
    </defs>
    <g transform="rotate(-3 300 122)">
      <use href="#academy-name" y="10" stroke="#fff9d8" stroke-width="29"/>
      <use href="#academy-name" y="9" stroke="#34214e" stroke-width="23"/>
      <use href="#academy-name" stroke="#43346d" stroke-width="20"/>
      <use href="#academy-name" fill="#c26230" stroke="#993633" stroke-width="3.5" y="5"/>
      <use href="#academy-name" fill="url(#letterSun)" stroke="#fff2ba" stroke-width="2.2"/>
      ${k(55,27,23,`url(#letterGold)`)}${k(82,6,8,`#fff9c1`)}
      ${k(489,16,27,`url(#letterGold)`)}${k(522,29,9,`#ffffdb`)}
      <path fill="#43346d" d="M61 224Q133 210 232 215L232 220Q139 217 61 224M539 224Q467 210 368 215L368 220Q461 217 539 224"/>
      ${k(244,217,10,`#ed9430`)}${k(356,217,10,`#ed9430`)}
      ${M(300,217)}
    </g>
  </svg>`}function P(e,t){let n=`sv-`+e;return`<g class="sv-word sv-word-${e}">
    <defs>
      <g id="${n}" font-size="152" font-family="MenuTitle,Book,sans-serif" stroke-linejoin="miter" stroke-miterlimit="1.8" paint-order="stroke">
        ${t.map((e,t)=>`<text text-anchor="middle" x="${t?71:-71}" y="59">${e}</text>`).join(``)}
      </g>
    </defs>
    <use class="sv-burst" href="#sv-flare" transform="scale(${e===`left`?1:-1} 1)"/>
    <use class="sv-cyan" href="#${n}" x="-11" y="9" fill="#0ef1ff" stroke="#0ef1ff" stroke-width="21"/>
    <use class="sv-red" href="#${n}" x="10" y="-5" fill="#ff1745" stroke="#ff1745" stroke-width="17"/>
    <use href="#${n}" x="-4" y="13" fill="#12091d" stroke="#12091d" stroke-width="21"/>
    <use href="#${n}" fill="#12091d" stroke="#12091d" stroke-width="18"/>
    <use href="#${n}" x="1" y="5" fill="#8d001e" stroke="#710022" stroke-width="4"/>
    <use href="#${n}" fill="url(#svMain)" stroke="#ffeed7" stroke-width="3.5"/>
    <use href="#${n}" fill="url(#sv-dots)" opacity=".35"/>
  </g>`}function F(e){if(e===`A`)return N();if(e===`B`){let e=[...r];return`<svg class="sv-title" viewBox="0 0 640 228" aria-hidden="true">
      <defs>
        ${A(`svMain`,[`#ffd16b`,`#ff6733`,`#ff2439`,`#c50642`])}
        <pattern id="sv-dots" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(27)">
          <circle cx="3" cy="3" r="1.3" fill="#45001e"/>
        </pattern>
        <g id="sv-flare">
          <path d="M-96 -46 -211 -106 -163 -36 -201 -48 -146 18 -231 45 -170 53 -220 94 -72 66 65 99 42 66 153 86 116 22 150 -90 72 -55 32 -103 -25 -43Z" fill="#160b23"/>
          <path d="M-127 -33 -201 -97 -161 -40M-104 44 -217 46 -147 30M-215 91 -151 61 -100 65" fill="#00ecff"/>
          <path d="M-108 -49 -199 -94 -140 -44M-202 82 -160 48 -128 53M70 57 146 82 84 78" fill="#ff2452"/>
          ${k(-210,-10,14,`#ff9340`)}${k(-236,-29,7,`#ffbb36`)}
        </g>
      </defs>
      ${P(`left`,e.slice(0,2))}
      ${P(`right`,e.slice(2))}
      <g class="sv-sweet" transform="translate(320 217) rotate(-5)">
        <path d="M-215 7 -72 -5 -78 2ZM215 -7 72 5 78 -2Z" fill="#593555"/>
        <path d="M-189 10 -74 -1 -79 5ZM189 -10 74 1 79 -5Z" fill="#ffb635"/>
        ${k(-56,0,13,`#ff9e33`)}${k(56,0,13,`#ff9e33`)}
        ${M(0,0)}
      </g>
    </svg>`}let t=[...r].map((e,t)=>`<text text-anchor="middle" x="${117+t*147}" y="154">${e}</text>`).join(``);return`<svg class="arcade-title" viewBox="0 0 680 220" aria-hidden="true">
    <defs>
      ${A(`letterMoon`,[`#ffffff`,`#fffbd5`,`#ffef91`,`#ffbe43`,`#ff9941`])}
      <g id="arcade-name" font-family="MenuTitle,Book,sans-serif" font-size="164" stroke-linejoin="round" paint-order="stroke">${t}</g>
    </defs>
    <g transform="translate(9 0) skewX(-6)">
      ${[!1,!0].map(e=>`<g transform="translate(${e?680:0} 0) scale(${e?-1:1} 1)">
        <path d="M88 58H2L25 73H88M90 81H-9L28 98H90M88 106H12L49 123H88" fill="${e?`#ff7cb5`:`#62fffa`}" stroke="#281a50" stroke-width="7"/>
        ${k(48,29,18)}${k(18,10,7,`#ffbc68`)}
      </g>`).join(``)}
      <use href="#arcade-name" y="11" stroke="#29173f" stroke-width="32"/>
      <use href="#arcade-name" y="11" stroke="#ff69a3" stroke-width="23" x="3"/>
      <use href="#arcade-name" y="6" stroke="#79f6ff" stroke-width="25" x="-3"/>
      <use href="#arcade-name" y="6" stroke="#452468" stroke-width="20"/>
      <use href="#arcade-name" stroke="#321d57" stroke-width="18"/>
      <use href="#arcade-name" y="6" fill="#d56246" stroke="#a13950" stroke-width="5"/>
      <use href="#arcade-name" fill="url(#letterMoon)" stroke="#fffacf" stroke-width="3"/>
    </g>
    <g transform="translate(334 195)">
      ${[1,-1].map(e=>`<g transform="scale(${e} 1)">
        <path d="M66-3H241L210 3H66Z" fill="#fff7d2"/>
        <path d="M70 8H167L146 11H70Z" fill="#ffb340"/>
        ${k(51,0,9,`#ffea82`)}
      </g>`).join(``)}
      ${M(0,0)}
    </g>
  </svg>`}function I(){try{let e=c();return e?(e.state!==`running`&&e.resume().catch(()=>{}),e):null}catch{return null}}function L(e,t=.36,n,r){let i=!1,a=!1,o=!1,s=null,c=!1,l,f,p,m,h=0,g=0,_=!1,v=()=>i&&!a&&!_&&!document.hidden,y=()=>o?t*.4:t,b=[`pointerdown`,`keydown`,`touchend`,`click`],x=!1;function S(e){e.target?.closest?.(`[data-audio-unlock]`)||T()}function C(e){if(x!==e){x=e,r?.(e);for(let t of b)e?window.addEventListener(t,S,{capture:!0,passive:!0}):window.removeEventListener(t,S,{capture:!0})}}function w(t){if(s)return s;let n=fetch(e).then(e=>{if(!e.ok)throw Error(e.statusText);return e.arrayBuffer()}).then(e=>t.decodeAudioData(e)).catch(e=>{s===n&&(s=null),console.warn(`学院音乐未能加载`,e)});return s=n,n}async function T(){if(!v()||l&&m.state===`running`)return;let e=I();if(!e||(c||(c=!0,e.addEventListener(`statechange`,()=>{C(v()&&e.state!==`running`),e.state===`running`&&T()})),C(e.state!==`running`),l))return;let r=w(e),i=await r;if(i&&r===s&&v()&&!l){if(e.state!==`running`)C(!0);else{C(!1);try{let r=e.currentTime;m=e;let a=e.createGain();a.gain.value=d(n,`music`,t),f=e.createGain(),f.gain.setValueAtTime(0,r),f.gain.linearRampToValueAtTime(y(),r+.08),l=e.createBufferSource(),l.buffer=i,l.loop=!0,l.loopStart=g,l.connect(f),f.connect(a),a.connect(u(`music`)),l.start(r,h),p=r-h}catch(e){l=null,console.warn(`学院音乐未能播放`,e)}}}}function E(){let e=m.currentTime-p;return e<g?e:g+(e-g)%(l.buffer.duration-g)}function D(e){if(!l)return;let t=m.currentTime;h=E(),f.gain.cancelScheduledValues(t),f.gain.setTargetAtTime(0,t,e/5),l.stop(t+e),l=null}function O(){v()?T():(C(!1),D(.025))}return document.addEventListener(`visibilitychange`,O),{play:T,position(e){return l&&n===e&&m.state===`running`?E():null},open(){i=!0,O()},setMuted(e){a=e,O()},setSuspended(e){_=e,O()},setTrack(t,r,i=0){(t!==e||i!==g)&&(D(.025),e=t,n=r,g=i,s=null,h=g,O())},setDucked(e){o!==e&&(o=e,l&&f.gain.setTargetAtTime(y(),m.currentTime,o?.025:.12))},close(){i=!1,C(!1),D(.28),s=null,h=g}}}export{O as a,D as c,j as i,p as l,F as n,k as o,A as r,T as s,L as t};