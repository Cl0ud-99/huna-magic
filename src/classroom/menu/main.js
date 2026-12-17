import './style.css';
import { GAME_TITLE } from '../../config.js';
import { morning, morningMotion } from './morning.js';
import { journal, journalMotion } from './journal.js';
import { midnight } from './midnight.js';
import { emblem, icon } from './ornaments.js';
import { createSchoolMusic } from '../audio.js';
import { sticker } from '../../ui/stickers.js';
import { menuTrack } from '../musicBox.js';
import { playUiSound } from '../../soundBank.js';

const versions = {
  A: {name:'晨光云海', symbol:'sun', draw:morning, object:'纸飞机', lines:['后排传来的纸条，上面只写了一个「到」。','这架飞机已经迟到三圈了。','快藏好，老师在往这边看。']},
  B: {name:'纵横宇宙', symbol:'portal', draw:journal, object:'时空蛛丝', lines:['警告：检测到全班 19 个不同画风的同学正在死死盯着你。','团子奶龙倒挂事件已被列为全糖宇宙固定节点，不准松绳。','前排举搋子的大奶龙小声嘀咕：那个倒挂的不是我！','哪怕穿越 42 个教室，今天也照样摇铃点名上课！']},
  C: {name:'夜间星盘', symbol:'moon', draw:midnight, object:'月亮', lines:['今晚的流星，是谁的作业？','星星都到齐了。还差后排那位。','月亮替你请过假了。老师没批。']},
};
const keys = Object.keys(versions);
const arrow = '<svg class="next" viewBox="0 0 24 24" aria-hidden="true"><path d="m8 4 8 8-8 8"/></svg>';

export function modeBadge(state) {
  if (!state) return null;
  const { story, free, completed = 0 } = state;
  if (story) {
    return {
      text: `续 ${story.station}-${story.stage}`,
      kind: 'resume',
      label: `有主线进度 第 ${story.station} 站 第 ${story.stage} 关`,
    };
  }
  if (free) {
    return {
      text: `续 自由 ${free.station}-${free.stage}`,
      kind: 'resume',
      label: `有自由挑战进度 第 ${free.station} 站 第 ${free.stage} 关`,
    };
  }
  if (completed >= 6) {
    return { text: '已毕业', kind: 'progress', label: '已通关全部 6 站' };
  }
  if (completed > 0) {
    return { text: `${completed}/6 站`, kind: 'progress', label: `已通关 ${completed}/6 站` };
  }
  return null;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function createMenu(school,initial,setMuted,enter,options={}) {
  const { getModeState, onContinue } = options;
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
        <button id="one">${sticker('hat')}<span>单人上课</span><i class="save-badge" hidden></i>${arrow}</button>
        <button id="four" title="带上三位人机同学">${sticker('group')}<span>四人组队</span><i class="save-badge" hidden></i>${arrow}</button>
        <div class="school-tools">
          <button data-tool="book">${sticker('book')}图鉴</button>
          <button data-tool="music">${sticker('music')}音乐盒</button>
          <button data-tool="settings" title="游戏设置">${sticker('settings')}设置</button>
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
    <dialog id="mode-entry" aria-labelledby="entry-title">
      <button class="close" aria-label="关闭">×</button>
      <h2 id="entry-title"></h2>
      <p id="entry-meta" class="entry-meta" hidden></p>
      <div id="entry-actions" class="entry-actions"></div>
    </dialog>
    <dialog id="handbook" aria-labelledby="guide-title">
      <button class="close" aria-label="关闭">×</button>
      <h2 id="guide-title">入学指南</h2>
      <p>${sticker('group')}先点自己，再挑三位人机同桌。</p>
      <p>${sticker('bell')}摇铃出发，六站各六关。每三关抽卡。</p>
      <p>${sticker('book')}按元素键搓招，左键打出去，右键对自己。</p>
      <p>${sticker('trophy')}有进度时主菜单可直接续玩。毕业后开放自由挑战。</p>
      <p class="controls">方向键移动　Tab 查招　Esc 暂停</p>
    </dialog>`;
  school.append(menu);
  morningMotion(menu);
  const find = selector=>menu.querySelector(selector);
  const sound = find('#foyer-sound');
  let active = keys.includes(initial) ? initial : 'A';
  const initialTrack = menuTrack(active);
  const music = createSchoolMusic(initialTrack.url, .36, initialTrack.id);
  const introPosition = journalMotion(menu, music);

  function refreshMusic() {
    const track = menuTrack(active);
    music.setTrack(track.url, track.id, track.loopStart, active === 'B' ? introPosition : null);
  }

  const note = find('#note');
  const solo = find('#solo-options');
  const entryDialog = find('#mode-entry');
  const oneBtn = find('#one');
  const fourBtn = find('#four');
  let noticeTimer, line = 0;

  const uiSound = id => playUiSound(id, sound.getAttribute('aria-pressed') === 'true');
  function select(version) {
    if (menu.dataset.scene===version) return;
    if (menu.dataset.scene) uiSound('select');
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
    refreshMusic();
  }

  function showNote(message) {
    clearTimeout(noticeTimer);
    note.textContent = message;
    note.hidden = false;
    noticeTimer = setTimeout(()=>{ note.hidden = true; },3200);
  }

  function updateSound(value) {
    setMuted(value);
    music.setMuted(mutedValue(value));
    sound.setAttribute('aria-pressed',value);
    sound.setAttribute('aria-label',value?'开启声音':'静音');
  }

  function mutedValue(v) { return Boolean(v); }

  function applyBadge(button, baseTitle, single) {
    const badge = button.querySelector('.save-badge');
    const info = modeBadge(getModeState?.(single));
    if (!info) {
      badge.hidden = true;
      badge.textContent = '';
      delete badge.dataset.kind;
      if (baseTitle) button.title = baseTitle;
      else button.removeAttribute('title');
      return;
    }
    badge.hidden = false;
    badge.textContent = info.text;
    badge.dataset.kind = info.kind;
    button.title = baseTitle ? `${baseTitle} · ${info.label}` : info.label;
  }

  function refreshBadges() {
    applyBadge(oneBtn, '', true);
    applyBadge(fourBtn, '带上三位人机同学', false);
  }

  function start(single,boost=false,targetMode='story',fresh=false) {
    if (solo.open) solo.close();
    if (entryDialog.open) entryDialog.close();
    note.hidden = true;
    music.close();
    enter(single,boost,targetMode,fresh);
  }

  function buildContinueButton(id, title, glyph, single, modeKey, info) {
    const btn = el('button', 'entry-btn entry-continue' + (modeKey === 'free' ? ' entry-free-continue' : ''));
    btn.id = id;
    btn.insertAdjacentHTML('beforeend', glyph);
    const body = el('span', 'entry-body');
    const head = el('span', 'entry-head');
    head.append(el('strong', '', title), el('b', 'entry-tag', `${info.station}-${info.stage}`));
    if (single) head.append(el('b', `entry-tag${info.boost ? ' boost' : ''}`, info.boost ? '加强' : '普通'));
    const place = el('small', 'entry-place',
      `${info.arena} · 第 ${info.station} 站 第 ${info.stage}/6 关${info.localOnly ? '（仅本页）' : ''}`);
    const roster = el('small', 'entry-roster', `${single ? '角色' : '队伍'}：${info.names.join(' · ')}`);
    body.append(head, place, roster);
    btn.append(body);
    btn.insertAdjacentHTML('beforeend', arrow);
    btn.onclick = () => {
      if (entryDialog.open) entryDialog.close();
      note.hidden = true;
      music.close();
      onContinue?.(single, modeKey);
    };
    return btn;
  }

  function buildOptionButton(id, className, svgMarkup, title, subtitle, withArrow, onClick) {
    const btn = el('button', className);
    btn.id = id;
    btn.insertAdjacentHTML('beforeend', svgMarkup);
    const span = el('span');
    span.append(title, el('small', '', subtitle));
    btn.append(span);
    if (withArrow) btn.insertAdjacentHTML('beforeend', arrow);
    btn.onclick = onClick;
    return btn;
  }

  function openModeEntry(single, state) {
    find('#entry-title').textContent = single ? '单人上课' : '四人组队';
    const meta = find('#entry-meta');
    if (state.completed > 0) {
      meta.textContent = `已通关 ${state.completed} / 6 站`;
      meta.hidden = false;
    } else if (state.story || state.free) {
      meta.textContent = '上次进度已自动保存';
      meta.hidden = false;
    } else {
      meta.hidden = true;
    }

    const actions = find('#entry-actions');
    const nodes = [];
    if (state.story) {
      nodes.push(buildContinueButton('continue-story', '继续主线冒险', sticker('bell'), single, 'story', state.story));
    }
    if (state.free) {
      nodes.push(buildContinueButton('continue-free', '继续自由挑战', sticker('star'), single, 'free', state.free));
    }

    if (!single) {
      nodes.push(buildOptionButton(
        'new-squad',
        'entry-btn entry-secondary',
        icon('group'),
        '从头开始',
        state.story ? '进教室重选四人阵容 · 出发后替换旧进度' : '进教室重选四人阵容',
        true,
        () => start(false, false, 'story', true),
      ));
    } else {
      const split = el('div', 'entry-split');
      split.append(
        buildOptionButton('new-regular', 'entry-btn entry-compact', icon('hat'), '普通新开', '原始属性 · 进教室', false,
          () => start(true, false, 'story', true)),
        buildOptionButton('new-extra', 'entry-btn entry-compact', icon('heart'), '加强新开', '多一颗心 · 进教室', false,
          () => start(true, true, 'story', true)),
      );
      nodes.push(split);
      if (state.story) {
        nodes.push(el('p', 'entry-footnote', '新开仅在选站「出发」后替换旧进度，已解锁地图保留'));
      }
    }

    if (state.story || state.free || state.completed >= 1) {
      const extras = el('div', 'entry-extras');
      if (state.story || state.free) {
        const swapBtn = el('button', 'entry-chip');
        swapBtn.id = 'entry-swap';
        swapBtn.append('换人继续', el('small', '', '进教室改阵容续打'));
        swapBtn.onclick = () => start(single, null, state.story ? 'story' : 'free', false);
        extras.append(swapBtn);
      }
      if (state.completed >= 1) {
        const practiceBtn = el('button', 'entry-chip');
        practiceBtn.id = 'entry-practice';
        practiceBtn.append('单层演练', el('small', '', '重打已通关站点'));
        practiceBtn.onclick = () => start(single, null, 'practice', true);
        extras.append(practiceBtn);
      }
      if (state.completed >= 6 && !state.free) {
        const freeBtn = el('button', 'entry-chip');
        freeBtn.id = 'entry-free';
        freeBtn.append('自由挑战', el('small', '', '任意顺序六站连打'));
        freeBtn.onclick = () => start(single, null, 'free', true);
        extras.append(freeBtn);
      }
      nodes.push(extras);
    }

    actions.replaceChildren(...nodes);
    entryDialog.showModal();
    const first = actions.querySelector('button');
    first?.focus();
  }

  for (const button of menu.querySelectorAll('[data-version]')) button.onclick = ()=>select(button.dataset.version);
  for (const button of menu.querySelectorAll('.close')) button.onclick = ()=>{ uiSound('back'); button.closest('dialog').close(); };
  for (const dialog of [solo, entryDialog]) {
    dialog.addEventListener('click', event => {
      if (event.target === dialog) {
        uiSound('back');
        dialog.close();
      }
    });
  }
  sound.onclick = ()=>updateSound(sound.getAttribute('aria-pressed')!=='true');
  menu.addEventListener('pointerdown',music.play);
  menu.addEventListener('click',music.play);
  oneBtn.onclick = ()=>{
    uiSound('select');
    const state = getModeState?.(true);
    if (state && (state.story || state.free || state.completed > 0)) {
      openModeEntry(true, state);
      return;
    }
    solo.showModal();
    find('#regular').focus();
  };
  find('#regular').onclick = ()=>start(true,false,'story',true);
  find('#extra').onclick = ()=>start(true,true,'story',true);
  fourBtn.onclick = ()=>{
    const state = getModeState?.(false);
    if (state && (state.story || state.free || state.completed > 0)) {
      uiSound('select');
      openModeEntry(false, state);
      return;
    }
    start(false,false,'story',true);
  };
  find('#guide').onclick = ()=>{ uiSound('bookOpen'); find('#handbook').showModal(); };
  find('#secret').onclick = ()=>{
    const lines = versions[active].lines;
    showNote(lines[line++ % lines.length]);
  };
  window.addEventListener('keydown',event=>{
    if (menu.hidden || school.inert || school.querySelector('.hm-book.open') || event.altKey || event.ctrlKey || event.metaKey) return;
    void music.play();
    const opened = find('dialog[open]');
    const key = event.key;
    if (key==='ArrowUp' || key==='ArrowDown') {
      const choices = [...(opened || find('.options')).querySelectorAll('button:not([hidden]):not([disabled])')];
      if (!choices.length) return;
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
  let hoveredBtn = null;
  const hoverSel = '.options button, #mode-entry button, #solo-options button';
  menu.addEventListener('pointerover', event => {
    const btn = event.target.closest?.(hoverSel);
    if (!btn || btn === hoveredBtn || btn.disabled) return;
    hoveredBtn = btn;
    uiSound('hover');
  });
  menu.addEventListener('pointerout', event => {
    if (!hoveredBtn) return;
    if (event.relatedTarget?.closest?.(hoverSel) !== hoveredBtn) hoveredBtn = null;
  });
  return {music,refreshMusic,updateSound,refresh:refreshBadges,showNote,close() { menu.hidden = true; },open(muted) {
    menu.hidden = false;
    updateSound(muted);
    uiSound('menuOpen');
    refreshBadges();
    select(active);
    music.open();
  }};
}
