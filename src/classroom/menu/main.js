import './style.css';
import { GAME_TITLE } from '../../config.js';
import { morning, morningMotion } from './morning.js';
import { journal } from './journal.js';
import { midnight } from './midnight.js';
import { emblem, icon } from './ornaments.js';
import { createSchoolMusic } from '../audio.js';
import { sticker } from '../../ui/stickers.js';
import { menuTrack } from '../musicBox.js';
import { defaults, mixLevels, setLevel, routeMedia } from '../../audioMix.js';
import { clips } from '../../studio/voices.js';

const versions = {
  A: {name:'晨光云海', symbol:'sun', draw:morning, object:'纸飞机', lines:['后排传来的纸条，上面只写了一个「到」。','这架飞机已经迟到三圈了。','快藏好，老师在往这边看。']},
  B: {name:'课桌手册', symbol:'book', draw:journal, object:'值日猫', lines:['喵。今天的作业被我压住了。','这枚爪印算你签到。','嘘，我在替老师监考。']},
  C: {name:'夜间星盘', symbol:'moon', draw:midnight, object:'月亮', lines:['今晚的流星，是谁的作业？','星星都到齐了。还差后排那位。','月亮替你请过假了。老师没批。']},
};
const keys = Object.keys(versions);
const channels = {master:'总音量',music:'音乐',effects:'音效',voice:'语音'};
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
    <button id="foyer-mix" aria-label="音量设置" title="音量设置" aria-haspopup="dialog">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></svg>
    </button>
    <dialog id="mixer" aria-labelledby="mixer-title">
      <button class="close" aria-label="关闭">×</button>
      <h2 id="mixer-title">音量设置</h2>
      ${Object.entries(channels).map(([channel,label])=>`<label><span>${label}</span><input type="range" min="0" max="100" name="${channel}" aria-label="${label}"><output></output></label>`).join('')}
      <div><button id="reset-mix">恢复默认</button><button id="sample-voice">试听语音</button></div>
    </dialog>
    <div class="spread">
      <div class="scenery" aria-hidden="true"></div>
      <div class="wordmark" role="heading" aria-level="1" aria-label="${GAME_TITLE}"></div>
      <button id="secret" tabindex="-1"></button>
      <div class="options">
        <button id="one">${sticker('hat')}<span>单人上课</span>${arrow}</button>
        <button id="four" title="带上三位人机同学">${sticker('group')}<span>四人组队</span>${arrow}</button>
        <div class="school-tools">
          <button data-tool="book">${sticker('book')}图鉴</button>
          <button data-tool="music">${sticker('music')}音乐盒</button>
          <button data-tool="settings" title="按键设置">${sticker('settings')}设置</button>
          <button id="guide">${sticker('guide')}指南</button>
        </div>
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
      <p>${sticker('group')}先点自己，再挑三位人机同桌。</p>
      <p>${sticker('bell')}摇铃出发，六站各六关。每三关抽卡。</p>
      <p>${sticker('book')}按元素键搓招，左键打出去，右键对自己。</p>
      <p>${sticker('trophy')}摇铃可续玩。毕业后开放自由挑战。</p>
      <p class="controls">方向键移动　Tab 查招　Esc 暂停</p>
    </dialog>`;
  school.append(menu);
  morningMotion(menu);
  const find = selector=>menu.querySelector(selector);
  const sound = find('#foyer-sound');
  const music = createSchoolMusic(menuTrack().url,.36,menuTrack().id);
  const mixer = find('#mixer');
  const sample = new Audio();
  const refreshMixer = ()=>{
    const levels = mixLevels();
    for (const slider of mixer.querySelectorAll('input')) {
      slider.value = levels[slider.name];
      slider.nextElementSibling.value = slider.value+'%';
    }
  };
  find('#foyer-mix').onclick = ()=>{ refreshMixer(); mixer.showModal(); };
  mixer.oninput = event=>{
    const slider = event.target;
    setLevel(slider.name,slider.valueAsNumber);
    slider.nextElementSibling.value = slider.value+'%';
  };
  find('#reset-mix').onclick = ()=>{
    for (const [channel,value] of Object.entries(defaults)) setLevel(channel,value);
    refreshMixer();
  };
  find('#sample-voice').onclick = ()=>{
    if (sound.getAttribute('aria-pressed')==='true') updateSound(false);
    sample.src = clips.heartSugar.url;
    sample.volume = .64;
    routeMedia(sample,'heartSugar');
    sample.play().catch(()=>music.setDucked(false));
  };
  sample.onplaying = ()=>music.setDucked(true);
  sample.onended = sample.onpause = sample.onerror = ()=>music.setDucked(false);
  mixer.onclose = ()=>sample.pause();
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
    if (menu.hidden || school.inert || school.querySelector('.hm-book.open') || event.altKey || event.ctrlKey || event.metaKey) return;
    void music.play();
    const opened = find('dialog[open]');
    if (opened===mixer) return;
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
  return {music,updateSound,close() { menu.hidden = true; },open(muted) {
    menu.hidden = false;
    updateSound(muted);
    music.open();
    select(active);
  }};
}
