// 调试按钮（重置沙盘 / 测试压扁）默认隐藏：按 ` 键或在地址后加 ?debug 显示；快捷键 Backspace / T 一直有效。
import { GAME_TITLE, ELEMENT_LIST, ULT } from './config.js';
import { CSS } from './ui/style.js';
import { ULT_CSS } from './ui/ultStyle.js';
import { HUD_CSS } from './ui/hudStyle.js';
import { SUGAR_CSS } from './ui/sugarStyle.js';
import { MENU_PAPER_CSS } from './ui/menuPaperStyle.js';
import { createPausePanel } from './ui/pausePanel.js';
import { createCampaignPanel, CAMPAIGN_CSS } from './ui/campaignPanel.js';
import { createSettingsPanel, ensureSettingsStyle } from './ui/settingsPanel.js';
import { activePalette, applyDocumentSettings, getSettings } from './settings.js';
import { applyLabels, onBindsChange, label } from './keybinds.js';
import { ultReady } from './ultimates.js';
import { createFloaters } from './ui/floaters.js';
import { createBanterPanel } from './ui/banterPanel.js';
import { createSpellbook } from './ui/spellbook.js';
import { createScreens } from './ui/screens.js';
import { createWorldBars } from './ui/worldBars.js';
import { createEdgeArrows } from './ui/edgeArrows.js';
import { flag } from './ui/hudDom.js';
import { createCastHint } from './ui/castHint.js';
import { spellIcon } from './ui/spellIcons.js';

const HELP_TIME = 9; // 开局操作提示停留的秒数；按 H 可随时显示 / 收起
const LOW_HP = 2; // 玩家血量 ≤ 2 时屏幕边缘持续泛红、心形闪烁
const DEV = typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug');
const playing = (s) => s === 'PLAYING' || s === 'WAVE_CLEAR';
const DAMAGE = {
  self: { label: '自伤 ' },
  friendly: { label: '误伤 ' },
  enemy: { label: '' },
};

// 重播一次性 CSS 动画：去掉类、强制回流、再加回去
function replay(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

import { recordEnemies } from './ui/encounters.js';
import { playUiSound } from './soundBank.js';

let hudMuted = false;

export function createUI({ cursor, onReset, onSquash, onStart, onTrial, onCampaign, getCheckpoint, getCompleted, onResume, onRetry, onRestart, onMute, onModalChange, onExit }) {
  const style = document.createElement('style');
  style.textContent = CSS + ULT_CSS + CAMPAIGN_CSS;
  document.head.appendChild(style);
  applyDocumentSettings();

  const elementKeys = ELEMENT_LIST.map((e) =>
    `<kbd class="el" style="--c:var(--el-${e.id}, ${e.color})" data-bind="${e.id}">${e.key}</kbd><span>${spellIcon(e.id)}${e.name}</span>`
  ).join('');

  const root = document.createElement('div');
  root.className = 'hm-ui';
  root.innerHTML = `
    <div class="hm-vignette" aria-hidden="true"></div>
    <div class="hm-warp" aria-hidden="true"><i></i><i></i></div>
    <div class="hm-title hm-glass" aria-hidden="true"><span class="hm-badge">✦</span><b>${GAME_TITLE}</b><i>浮空炼金露台</i></div>
    <div class="hm-keys hm-glass off" role="note" aria-label="操作提示" style="opacity: 0">
      <div><kbd class="w" data-bind="move">WASD</kbd><span>移动</span><kbd class="w" data-bind="dash">Shift</kbd><span>冲刺</span><kbd class="w">中键</kbd><span>转视角</span></div>
      <div>${elementKeys}<span class="hm-dim">最多装 2 颗</span></div>
      <div><kbd class="w">左键</kbd><span>瞄准</span><kbd class="w">右键</kbd><span>自身</span><kbd class="w" data-bind="ult">G</kbd><span>大招</span><kbd class="w">Tab</kbd><span>图鉴</span><kbd>H</kbd><span class="hm-dim">收起</span></div>
    </div>
    <div class="hm-combo"><span class="hm-ult"><i></i><b data-bind="ult"></b></span></div>
    <div class="hm-debug">
      <button type="button" data-act="pause" title="暂停（Esc）" aria-label="暂停（Esc）">⏸ 暂停</button>
      <button type="button" data-act="settings" title="游戏设置" aria-label="游戏设置" aria-haspopup="dialog">⚙ 设置</button>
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
  bind('settings', () => settingsPanel.open());

  const floaters = createFloaters(root);
  const banter = createBanterPanel(root);
  const bars = createWorldBars(root);
  const edges = createEdgeArrows(root);
  const castHint = createCastHint(root);
  function modalChanged(open) {
    if (open) castHint.hide();
    onModalChange?.(open);
  }
  const book = createSpellbook(root, { onChange: modalChanged, muted:()=>root.querySelector('[data-act="mute"]')?.getAttribute('aria-pressed')==='true' });
  let reopenPause = false;
  // Esc 暂停窗：和图鉴一样是模态，打开期间 main 不推进模拟
  const pause = createPausePanel(root, {
    onChange: modalChanged,
    onExit,
    onSettings: () => {
      reopenPause = true;
      settingsPanel.open();
      pause.close(false);
    },
  });
  const campaign = createCampaignPanel(root, { onChange: modalChanged });
  const screens = createScreens(root, {
    onStart: () => { warp(); onStart?.(); },
    onTrial: () => { warp(); onTrial?.(); },
    onCampaign: (options) => { warp(); onCampaign?.(options); },
    getCheckpoint, getCompleted,
    onResume: () => { if (!onResume?.()) return false; warp(); return true; },
    onRetry: () => { if (onRetry?.()) warp(); },
    onRestart: (options) => { warp(); onRestart?.(options); },
    onBook: () => book.set(true),
    onMute: () => onMute?.(),
  });
  const comboEl = root.querySelector('.hm-combo');
  const ult = comboEl.querySelector('.hm-ult');
  const keys = root.querySelector('.hm-keys');
  const vignette = root.querySelector('.hm-vignette');
  // 主菜单右上角「⚙ 设置」，和声音按钮放在一起
  const settingsPanel = createSettingsPanel(root, {
    onChange(open) {
      if (!open && reopenPause) {
        reopenPause = false;
        if (playing(currentState)) { pause.open(); return; }
      }
      modalChanged(open);
    },
    getMuted: () => root.querySelector('[data-act="mute"]')?.getAttribute('aria-pressed') === 'true',
    onToggleMute: () => onMute?.(),
  });
  const kbBtn = document.createElement('button');
  kbBtn.type = 'button'; kbBtn.className = 'hm-btn'; kbBtn.dataset.act = 'keys';
  kbBtn.textContent = '⚙ 设置'; kbBtn.title = '游戏设置'; kbBtn.setAttribute('aria-haspopup', 'dialog');
  kbBtn.addEventListener('click', () => settingsPanel.open());
  screens.menu.querySelector('.hm-menu-options')?.prepend(kbBtn);
  // 战斗 HUD 的羊皮纸皮肤：放在所有样式（含 screens 注入的主题）之后
  const hudStyle = document.createElement('style');
  hudStyle.textContent = HUD_CSS + MENU_PAPER_CSS + SUGAR_CSS;
  document.head.appendChild(hudStyle);
  ensureSettingsStyle();
  // 开始考核 / 过关 / 首领：全屏魔法阵展开再淡出（纯 CSS，不挡点击、不动镜头）
  function warp(kind = 'start') {
    if (!getSettings().screenFlash) return;
    const el = root.querySelector('.hm-warp');
    if (!el) return;
    flag(el, 'clear', kind === 'clear');
    flag(el, 'boss', kind === 'boss');
    replay(el, 'go');
  }

  let player = null, ultP = -1;
  function paintUlt(h) {
    const p = Math.round(Math.min(1, Math.max(0, (h?.energy ?? 0) / ULT.max)) * 100);
    const cooldown = Math.ceil(h?.snapCooldown ?? 0);
    const key = p + 101*cooldown;
    if (key === ultP) return;
    ultP = key;
    const on = ultReady(h);
    ult.style.setProperty('--p', String(p));
    flag(ult, 'ready', on);
    ult.title = cooldown ? `响指冷却 ${cooldown} 秒` : on ? `大招就绪：按 ${label('ult')}` : `大招能量 ${p}%`;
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
    const inPlay = playing(currentState);
    root.querySelector('[data-act="pause"]').style.display = inPlay ? '' : 'none';
    root.querySelector('[data-act="settings"]').style.display = inPlay ? '' : 'none';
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
    reopenPause = false;
    book.set(false);
    pause.close(false);
    settingsPanel.close();
    campaign.close();
    screens.state(s);
    const inGame = playing(s);
    flag(root, 'hm-in-game', inGame);
    if (s === 'PLAYING' && !playing(was)) {
      if (getSettings().showControlsHint) { showHelp(true); helpT = HELP_TIME; }
    } else if (!inGame) {
      player = null;
      castHint.hide();
      showHelp(false);
      bars.clear();
      edges.clear();
      flag(vignette, 'low', false);
      vignette.classList.remove('hit');
    }
    applyDebug();
  }

  function onDamage({ victim, by, dmg } = {}, isPlayer = false) {
    if (!victim?.body || !(dmg > 0)) return;
    const s = getSettings();
    const pal = activePalette(s.colorblind);
    const from = by?.userData?.actor;
    const kind = from === victim ? 'self' : from && from.team === victim.team ? 'friendly' : 'enemy';
    const { label } = DAMAGE[kind];
    const tint = kind === 'friendly' ? pal.seats[from.seat - 1] ?? pal.damage.friendly : pal.damage[kind];
    if (s.damageNumbers) floaters.say(victim.body, `${label}-${dmg}`, tint, { big: isPlayer || dmg >= 2 });
    if (victim.team === 'player') replay(root.querySelector(`[data-hero="${victim.statsId ?? 'master'}"]`), 'hurt');
    if (isPlayer && s.screenFlash) replay(vignette, 'hit');
  }

  state('MENU');
  applyLabels(root);
  onBindsChange(() => { applyLabels(root); ultP = -1; });

  return {
    root,
    say: floaters.say,
    bubble: floaters.bubble,
    showBanter: banter.show,
    get chatting() { return banter.visible; },
    setSlots: castHint.setSlots,
    book,
    pause,
    get paused() { return pause.isOpen; },
    campaign,
    get modalOpen() { return book.open || pause.isOpen || campaign.isOpen || settingsPanel.isOpen; },
    onDamage,
    onCast: bars.onCast,
    update(dt, camera) {
      const placed = bars.update(camera, dt);
      const dialogue = banter.update(camera, placed);
      floaters.update(dt, camera, dialogue);
      edges.update(camera);
      if (player) castHint.update(camera, player, cursor, getSettings().castHintMode === 'cursor');
      screens.update(dt);
      if (helpT > 0 && playing(currentState)) {
        helpT -= Math.max(0, dt || 0);
        if (helpT <= 0) showHelp(false);
      }
    },
    clearFloaters: floaters.clear,
    setState: state,
    banner: screens.banner,
    warp,
    updateHUD(d) {
      if (recordEnemies(d.enemies,d.waveDef?.mapBoss)) playUiSound('found', hudMuted);
      screens.updateHUD(d);
      const allies = d.allies ?? [];
      bars.sync(playing(currentState) ? [d.player, ...allies, ...(d.enemies ?? []), ...(d.buildings ?? [])] : []);
      if (playing(currentState)) edges.sync(d.player, allies); else edges.clear();
      const p = d.player;
      const low = playing(currentState) && getSettings().screenFlash && !!p && p.state === 'alive' && p.hp > 0 && p.hp <= LOW_HP;
      flag(vignette, 'low', low);
      const row = root.querySelector('.hm-hearts .me');
      if (row) {
        flag(row, 'low', low);
        if (comboEl.parentElement !== row) row.appendChild(comboEl);
      }
      if (playing(currentState)) { player = p; paintUlt(p); }
      for (const hero of [p, ...allies]) {
        if (!hero?.statsId) continue;
        const r = root.querySelector(`.hm-hearts [data-hero="${hero.statsId}"]`);
        if (r) flag(r, 'ult', playing(currentState) && ultReady(hero));
      }
    },
    showAwards: screens.showAwards,
    mute(v) { hudMuted = !!v; screens.mute(v); settingsPanel.sync(); },
    pickRole: screens.pickRole,
    restoreLineup: screens.restoreLineup,
    menuLayout: screens.menuLayout,
    placePlates: screens.placePlates,
    menuZoom: screens.menuZoom,
    roleCard: screens.roleCard,
    get role() { return screens.role; },
  };
}
