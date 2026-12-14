// HUD 组装：开局操作提示、底部技能栏、受伤泛红、法术图鉴、漂浮字、菜单、血量 / 波次 / Boss HUD 与颁奖页
// 调试按钮（重置沙盘 / 测试压扁）默认隐藏：按 ` 键或在地址后加 ?debug 显示；快捷键 Backspace / T 一直有效。
import { ELEMENT_LIST, SPELL_BOOK, ULT } from './config.js';
import { CSS } from './ui/style.js';
import { ULT_CSS } from './ui/ultStyle.js';
import { HUD_CSS } from './ui/hudStyle.js';
import { MENU_PAPER_CSS } from './ui/menuPaperStyle.js';
import { createPausePanel } from './ui/pausePanel.js';
import { createCampaignPanel, CAMPAIGN_CSS } from './ui/campaignPanel.js';
import { KEYBIND_CSS, createKeybindPanel } from './ui/keybindPanel.js';
import { applyLabels, onBindsChange, label } from './keybinds.js';
import { ultReady } from './ultimates.js';
import { createFloaters } from './ui/floaters.js';
import { createSpellbook } from './ui/spellbook.js';
import { createScreens } from './ui/screens.js';
import { createWorldBars } from './ui/worldBars.js';
import { createEdgeArrows } from './ui/edgeArrows.js';
import { flag } from './ui/hudDom.js';
import { comboKey } from './spells.js';

const HELP_TIME = 9; // 开局操作提示停留的秒数；按 H 可随时显示 / 收起
const LOW_HP = 2; // 玩家血量 ≤ 2 时屏幕边缘持续泛红、心形闪烁
const DEV = typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug');
const playing = (s) => s === 'PLAYING' || s === 'WAVE_CLEAR';
const DAMAGE = {
  self: { label: '自伤 ', color: '#d7a2ff' },
  friendly: { label: '误伤 ', color: '#ffa630' },
  enemy: { label: '', color: '#ff4d61' },
};

function slot(e) {
  if (!e) return '<span class="hm-slot empty"><b>+</b></span>';
  return `<span class="hm-slot" style="--c:${e.color}"><b>${e.key}</b><i>${e.name ?? ''}</i></span>`;
}

// 重播一次性 CSS 动画：去掉类、强制回流、再加回去
function replay(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

export function createUI({ onReset, onSquash, onStart, onTrial, onCampaign, getCheckpoint, onResume, onRetry, onRestart, onMute, onModalChange, onExit }) {
  const style = document.createElement('style');
  style.textContent = CSS + ULT_CSS + KEYBIND_CSS + CAMPAIGN_CSS;
  document.head.appendChild(style);

  const elementKeys = ELEMENT_LIST.map((e) =>
    `<kbd class="el" style="--c:${e.color}" data-bind="${e.id}">${e.key}</kbd><span>${e.name}</span>`
  ).join('');

  const root = document.createElement('div');
  root.className = 'hm-ui';
  root.innerHTML = `
    <div class="hm-vignette" aria-hidden="true"></div>
    <div class="hm-warp" aria-hidden="true"><i></i><i></i></div>
    <div class="hm-title hm-glass" aria-hidden="true"><span class="hm-badge">✦</span><b>胡闹魔法</b><i>浮空炼金露台</i></div>
    <div class="hm-keys hm-glass off" role="note" aria-label="操作提示" style="opacity: 0">
      <div><kbd class="w" data-bind="move">WASD</kbd><span>移动</span><kbd class="w" data-bind="dash">Shift</kbd><span>冲刺</span><kbd class="w">中键拖动</kbd><span>转视角</span></div>
      <div>${elementKeys}<span class="hm-dim">最多装 2 颗</span></div>
      <div><kbd class="w">左键</kbd><span>前放</span><kbd class="w">右键</kbd><span>自放</span><kbd class="w" data-bind="ult">G</kbd><span>大招</span><kbd class="w">Tab</kbd><span>图鉴</span><kbd>H</kbd><span class="hm-dim">收起</span><span class="hm-dim">· 站到倒地队友身边就能拉起</span></div>
    </div>
    <div class="hm-combo" aria-label="已装填元素"></div>
    <div class="hm-debug">
      <button type="button" data-act="pause" title="暂停（Esc）" aria-label="暂停（Esc）">⏸ 暂停</button>
      <button type="button" data-act="reset">重置沙盘 <kbd class="w">⌫</kbd></button>
      <button type="button" data-act="squash">测试压扁 <kbd>T</kbd></button>
    </div>`;
  document.body.appendChild(root);

  const bind = (act, fn) => {
    const btn = root.querySelector(`[data-act="${act}"]`);
    btn?.addEventListener('click', () => { fn?.(); btn.blur(); });
  };
  bind('reset', onReset);
  bind('squash', onSquash);
  bind('pause', () => pause.open());

  const floaters = createFloaters(root);
  const bars = createWorldBars(root);
  const edges = createEdgeArrows(root);
  const book = createSpellbook(root, { onChange: (open) => onModalChange?.(open) });
  // Esc 暂停窗：和图鉴一样是模态，打开期间 main 不推进模拟
  const pause = createPausePanel(root, { onChange: (open) => onModalChange?.(open), onExit: () => onExit?.() });
  const campaign = createCampaignPanel(root, {onChange: () => onModalChange?.()});
  const screens = createScreens(root, {
    onStart: () => { warp(); onStart?.(); },
    onTrial: () => { warp(); onTrial?.(); },
    onCampaign: (options) => { warp(); onCampaign?.(options); },
    getCheckpoint,
    onResume: () => { if (!onResume?.()) return false; warp(); return true; },
    onRetry: () => { if (onRetry?.()) warp(); },
    onRestart: (options) => { warp(); onRestart?.(options); },
    onBook: () => book.set(true),
    onMute: () => onMute?.(),
  });
  const comboEl = root.querySelector('.hm-combo');
  const keys = root.querySelector('.hm-keys');
  const vignette = root.querySelector('.hm-vignette');
  // 主菜单右上角「⌨ 改键」，和声音按钮放在一起
  const keybinds = createKeybindPanel(root);
  const kbBtn = document.createElement('button');
  kbBtn.type = 'button'; kbBtn.className = 'hm-btn'; kbBtn.dataset.act = 'keys';
  kbBtn.textContent = '⌨ 改键'; kbBtn.title = '自定义按键'; kbBtn.setAttribute('aria-haspopup', 'dialog');
  kbBtn.addEventListener('click', () => keybinds.open());
  screens.menu.querySelector('.hm-menu-options')?.prepend(kbBtn);
  // 战斗 HUD 的羊皮纸皮肤：放在所有样式（含 screens 注入的主题）之后
  const hudStyle = document.createElement('style');
  hudStyle.textContent = HUD_CSS + MENU_PAPER_CSS;
  document.head.appendChild(hudStyle);
  // 开始考核：全屏魔法阵展开再淡出（纯 CSS，不挡点击、不动镜头）
  function warp() { replay(root.querySelector('.hm-warp'), 'go'); }

  // 底部技能栏：两个元素槽 + 当前法术名 + 施放方式 + 大招能量环
  let lastCount = 0, lastList = [], ultP = 0, ultOn = false;
  function setSlots(list = []) {
    lastList = list;
    const spell = list.length ? SPELL_BOOK[comboKey(list)] : null;
    const name = list.length ? spell?.name ?? '？？？' : '空手';
    const cast = '<em>左键</em>前放 <em>右键</em>自放';
    const hint = list.length === 0 ? `按 ${ELEMENT_LIST.map((e) => e.key).join(' / ')} 装填元素` : list.length === 1 ? `${cast} · 可再装一颗` : cast;
    comboEl.innerHTML = `${slot(list[0])}${slot(list[1])}<span class="hm-spell-now"><b>${name}</b><small>${hint}</small></span>`
      + `<span class="hm-ult${ultOn ? ' ready' : ''}" style="--p:${ultP}" aria-hidden="true"><i></i><b>${label('ult')}</b></span>`;
    flag(comboEl, 'ready', list.length >= 2);
    if (list.length > lastCount) replay(comboEl, 'pop');
    lastCount = list.length;
  }
  function paintUlt(h) {
    const p = Math.round(Math.min(1, Math.max(0, (h?.energy ?? 0) / ULT.max)) * 100);
    const on = p >= 100;
    const el = comboEl.querySelector('.hm-ult');
    if (!el || (p === ultP && on === ultOn && el.dataset.painted)) return;
    ultP = p; ultOn = on; el.dataset.painted = '1';
    el.style.setProperty('--p', String(p));
    flag(el, 'ready', on);
    el.title = on ? `大招就绪：按 ${label('ult')}` : `大招能量 ${p}%`;
  }

  let currentState = null, helpT = 0, dev = DEV;
  function showHelp(on) {
    helpT = 0;
    keys.style.opacity = on ? '1' : '0';
    flag(keys, 'off', !on);
  }
  function applyDebug() {
    flag(root, 'hm-dev', dev);
    const hide = currentState === 'MENU' || !dev;
    for (const act of ['reset', 'squash']) root.querySelector(`[data-act="${act}"]`).style.display = hide ? 'none' : '';
    root.querySelector('[data-act="pause"]').style.display = playing(currentState) ? '' : 'none';
  }

  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Tab' || e.defaultPrevented || book.open || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!playing(currentState)) return;
    const focus = document.activeElement;
    if (focus !== document.body && focus?.tagName !== 'CANVAS') return;
    e.preventDefault();
    if (!e.repeat) book.set(true);
  });
  // 战斗中按 Esc：暂停并询问是否回主菜单（图鉴 / 暂停窗打开时 Esc 由它们自己处理）
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || e.defaultPrevented || e.repeat || book.open || pause.isOpen) return;
    if (!playing(currentState)) return;
    e.preventDefault();
    pause.open();
  });
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.repeat || book.open || e.ctrlKey || e.metaKey || e.altKey) return;
    const focus = document.activeElement;
    if (focus !== document.body && focus?.tagName !== 'CANVAS') return;
    if (e.code === 'Backquote') { dev = !dev; applyDebug(); }
    else if (e.code === 'KeyH' && playing(currentState)) showHelp(keys.classList.contains('off'));
  });

  function state(s) {
    const was = currentState;
    currentState = s;
    book.set(false);
    pause.close(false);
    campaign.close();
    screens.state(s);
    const inGame = playing(s);
    flag(root, 'hm-in-game', inGame);
    if (s === 'PLAYING' && !playing(was)) { showHelp(true); helpT = HELP_TIME; }
    else if (!inGame) {
      showHelp(false);
      bars.clear();
      edges.clear();
      flag(vignette, 'low', false);
      vignette.classList.remove('hit');
    }
    applyDebug();
  }

  // 掉血反馈：误伤橙色、自伤紫色、敌人伤害红色；玩家自己受伤时屏幕边缘闪红
  function onDamage({ victim, by, dmg } = {}, isPlayer = false) {
    if (!victim?.body || !(dmg > 0)) return;
    const from = by?.userData?.actor;
    const kind = from === victim ? 'self' : from && from.team === victim.team ? 'friendly' : 'enemy';
    const { label, color } = DAMAGE[kind];
    floaters.say(victim.body, `${label}-${dmg}`, color, { big: isPlayer || dmg >= 2 });
    if (victim.team === 'player') replay(root.querySelector(`[data-hero="${victim.statsId ?? 'master'}"]`), 'hurt');
    if (isPlayer) replay(vignette, 'hit');
  }

  setSlots([]);
  state('MENU');
  applyLabels(root);
  onBindsChange(() => { applyLabels(root); setSlots(lastList); });

  return {
    root,
    say: floaters.say,
    bubble: floaters.bubble,
    setSlots,
    book,
    pause,
    get paused() { return pause.isOpen; },
    campaign,
    get modalOpen() { return book.open || pause.isOpen || campaign.isOpen; },
    onDamage,
    update(dt, camera) {
      floaters.update(dt, camera);
      bars.update(camera, dt);
      edges.update(camera);
      screens.update(dt);
      if (helpT > 0 && playing(currentState)) {
        helpT -= Math.max(0, dt || 0);
        if (helpT <= 0) showHelp(false);
      }
    },
    clearFloaters: floaters.clear,
    setState: state,
    banner: screens.banner,
    updateHUD(d) {
      screens.updateHUD(d);
      const allies = d.allies ?? [];
      bars.sync(playing(currentState) ? [d.player, ...allies, ...(d.enemies ?? []), ...(d.buildings ?? [])] : []);
      if (playing(currentState)) edges.sync(d.player, allies); else edges.clear();
      const p = d.player;
      const low = playing(currentState) && !!p && p.state === 'alive' && p.hp > 0 && p.hp <= LOW_HP;
      flag(vignette, 'low', low);
      const row = root.querySelector('.hm-hearts .me');
      if (row) flag(row, 'low', low);
      if (playing(currentState)) paintUlt(p);
      for (const hero of [p, ...allies]) {
        if (!hero?.statsId) continue;
        const r = root.querySelector(`.hm-hearts [data-hero="${hero.statsId}"]`);
        if (r) flag(r, 'ult', playing(currentState) && ultReady(hero));
      }
    },
    showAwards: screens.showAwards,
    mute: screens.mute,
    pickRole: screens.pickRole,
    menuLayout: screens.menuLayout,
    placePlates: screens.placePlates,
    menuZoom: screens.menuZoom,
    roleCard: screens.roleCard,
    get role() { return screens.role; },
  };
}
