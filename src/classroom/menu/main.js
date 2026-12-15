import './style.css';
import { GAME_TITLE } from '../../config.js';
import { morning } from './morning.js';
import { journal } from './journal.js';
import { midnight } from './midnight.js';
import { emblem, icon } from './ornaments.js';
import { createMenuMusic } from '../audio.js';
import theme from './assembly.mp3';

const versions = {
  A: {name:'晨光云海', symbol:'sun', draw:morning, object:'纸飞机', lines:['后排传来的纸条，上面只写了一个「到」。','这架飞机已经迟到三圈了。','快藏好，老师在往这边看。']},
  B: {name:'课桌手册', symbol:'book', draw:journal, object:'值日猫', lines:['喵。今天的作业被我压住了。','这枚爪印算你签到。','嘘，我在替老师监考。']},
  C: {name:'夜间星盘', symbol:'moon', draw:midnight, object:'月亮', lines:['今晚的流星，是谁的作业？','星星都到齐了。还差后排那位。','月亮替你请过假了。老师没批。']},
};
const keys = Object.keys(versions);
const arrow = '<svg class="next" viewBox="0 0 24 24" aria-hidden="true"><path d="m8 4 8 8-8 8"/></svg>';

export function createMenu(school,initial,setMuted,enter) {
  const menu = document.createElement('section');
  menu.id = 'foyer';
  menu.setAttribute('aria-label',GAME_TITLE+'主菜单');
  menu.innerHTML = `
    <div class="variants" role="group" aria-label="切换主菜单主题">
      ${keys.map(key=>`<button data-version="${key}" aria-label="${versions[key].name}" aria-keyshortcuts="${key}" title="${versions[key].name}  ·  ${key}">${icon(versions[key].symbol)}</button>`).join('')}
    </div>
    <button id="foyer-sound">${school.querySelector('#sound').innerHTML}</button>
    <div class="spread">
      <div class="scenery" aria-hidden="true"></div>
      <div class="wordmark" role="heading" aria-level="1" aria-label="${GAME_TITLE}"></div>
      <button id="secret" tabindex="-1"></button>
      <div class="options">
        <button id="one">${icon('hat')}<span>单人模式<em>独自上课，可选普通或加强</em></span>${arrow}</button>
        <button id="four">${icon('group')}<span>四人模式<em>带上三位人机同学</em></span>${arrow}</button>
        <button id="guide">${icon('book')}入学指南</button>
      </div>
    </div>
    <div id="note" role="status" hidden></div>
    <dialog id="solo-options" aria-labelledby="single-title">
      <button class="close" aria-label="关闭">×</button>
      <h2 id="single-title">单人模式</h2>
      <button id="regular">${icon('hat')}<span>普通<small>按原始属性出发</small></span>${arrow}</button>
      <button id="extra">${icon('heart')}<span>加强<small>开局多一颗心</small></span>${arrow}</button>
    </dialog>
    <dialog id="handbook" aria-labelledby="guide-title">
      <button class="close" aria-label="关闭">×</button>
      <h2 id="guide-title">入学指南</h2>
      <p><b>点名</b>点击同学或翻开点名册选角。四人模式先选自己，再选三位人机队友。</p>
      <p><b>摇铃</b>六张地图任选首站，从简单开始。每过一站，从剩下的地图里选下一站，难度升一级。</p>
      <p><b>实习</b>每站六关，每三关选一次成长。全队带着成长卡连闯六站，共三十六关。</p>
      <p class="controls">方向键移动　鼠标瞄准　左键施法<br>Tab 查法术　Esc 暂停</p>
      ${document.documentElement.hasAttribute('data-menus') && location.protocol!=='file:' ? '<a href="./classic.html">经典入口 · 读档、演练与改键</a>' : ''}
    </dialog>`;
  school.append(menu);
  const find = selector=>menu.querySelector(selector);
  const sound = find('#foyer-sound');
  const music = createMenuMusic(theme);
  const note = find('#note');
  const solo = find('#solo-options');
  let active = keys.includes(initial) ? initial : 'A';
  let noticeTimer, line = 0;

  function select(version) {
    if (menu.dataset.scene===version) return;
    active = version;
    const scene = versions[active];
    menu.dataset.scene = active;
    for (const button of menu.querySelectorAll('[data-version]')) {
      button.setAttribute('aria-pressed',button.dataset.version===active);
    }
    note.hidden = true;
    line = 0;
    find('.scenery').innerHTML = scene.draw();
    find('.wordmark').innerHTML = emblem(active);
    find('#secret').setAttribute('aria-label',scene.object);
  }

  function updateSound(value) {
    setMuted(value);
    music.setMuted(value);
    sound.setAttribute('aria-pressed',value);
    sound.setAttribute('aria-label',value?'开启声音':'静音');
  }

  function start(single,boost=false) {
    if (solo.open) solo.close();
    note.hidden = true;
    music.close();
    enter(single,boost);
  }

  for (const button of menu.querySelectorAll('[data-version]')) button.onclick = ()=>select(button.dataset.version);
  for (const button of menu.querySelectorAll('.close')) button.onclick = ()=>button.closest('dialog').close();
  sound.onclick = ()=>updateSound(sound.getAttribute('aria-pressed')!=='true');
  menu.addEventListener('pointerdown',music.play);
  menu.addEventListener('click',music.play);
  find('#one').onclick = ()=>{ solo.showModal(); find('#regular').focus(); };
  find('#regular').onclick = ()=>start(true);
  find('#extra').onclick = ()=>start(true,true);
  find('#four').onclick = ()=>start(false);
  find('#guide').onclick = ()=>find('#handbook').showModal();
  find('#secret').onclick = ()=>{
    clearTimeout(noticeTimer);
    const lines = versions[active].lines;
    note.textContent = lines[line++ % lines.length];
    note.hidden = false;
    noticeTimer = setTimeout(()=>{ note.hidden = true; },3000);
  };
  window.addEventListener('keydown',event=>{
    if (menu.hidden || event.altKey || event.ctrlKey || event.metaKey) return;
    void music.play();
    const opened = find('dialog[open]');
    const key = event.key;
    if (key==='ArrowUp' || key==='ArrowDown') {
      const choices = [...(opened || find('.options')).querySelectorAll('button')];
      const from = choices.indexOf(document.activeElement);
      choices[from<0 ? 0 : (from+choices.length+(key==='ArrowUp'?-1:1))%choices.length].focus();
      event.preventDefault();
    }
    if (opened) return;
    if (keys.includes(key.toUpperCase())) select(key.toUpperCase());
    if (key==='ArrowLeft' || key==='ArrowRight') {
      select(keys[(keys.indexOf(active)+keys.length+(key==='ArrowLeft'?-1:1))%keys.length]);
      if (document.activeElement.matches('[data-version]')) find(`[data-version=${active}]`).focus();
      event.preventDefault();
    }
  });
  return {close() { menu.hidden = true; },open(muted) {
    menu.hidden = false;
    updateSound(muted);
    select(active);
  }};
}
