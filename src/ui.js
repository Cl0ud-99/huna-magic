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
import { flag, attr, text, width } from './ui/hudDom.js';
import { sticker } from './ui/stickers.js';
import { createCastHint } from './ui/castHint.js';
import { spellIcon } from './ui/spellIcons.js';
import { ultIcon } from './ui/ultIcons.js';
import { badgeIcon } from './ui/playerMarker.js';
import { ROLES } from './roles.js';

const HELP_TIME = 4;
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

import { recordBossClear, recordEnemies } from './ui/encounters.js';
import { playUiSound } from './soundBank.js';

let hudMuted = false;

export function createUI({ cursor, onReset, onSquash, onStart, onTrial, onCampaign, getCheckpoint, getCompleted, onResume, onRetry, onRestart, onMute, onModalChange, onExit }) {
  const style = document.createElement('style');
  style.textContent = CSS + ULT_CSS + CAMPAIGN_CSS;
  document.head.appendChild(style);
  applyDocumentSettings();

  const dockElementKeys = ELEMENT_LIST.map((element) =>
    `<div class="hm-dock-el" data-el="${element.id}" style="--c:var(--el-${element.id}, ${element.color})"><kbd data-bind="${element.id}">${element.key}</kbd>${spellIcon(element.id)}<span>${element.name}</span></div>`
  ).join('');

  const root = document.createElement('div');
  root.className = 'hm-ui';
  root.innerHTML = `
    <div class="hm-vignette" aria-hidden="true"></div>
    <div class="hm-warp" aria-hidden="true"><i></i><i></i></div>
    <div class="hm-title hm-glass" aria-hidden="true"><span class="hm-badge">✦</span><b>${GAME_TITLE}</b><i>浮空炼金露台</i></div>
    <div class="hm-keys hm-glass off" id="combat-keys" role="note" aria-label="操作提示" style="opacity: 0">
      <div><span><kbd data-bind="move"></kbd>移动</span><span><kbd data-bind="dash"></kbd>冲刺</span><span><kbd>中键</kbd>转视角</span><span><kbd>左键</kbd>瞄准</span><span><kbd>右键</kbd>自身</span><span><kbd data-bind="ult"></kbd>大招</span><span><kbd>Tab</kbd>图鉴</span></div>
    </div>
    <div class="hm-dock" role="region" aria-label="战斗状态栏">
      <div class="hm-dock-hero" data-seat="1">
        <span class="hm-dock-avatar" aria-hidden="true"></span>
        <div class="hm-dock-meta">
          <b class="hm-dock-name"></b>
          <span class="hm-dock-hpnum"></span>
        </div>
        <em class="hm-dock-shield" hidden>护盾</em>
        <div class="hm-dock-hpbar" role="meter" aria-label="你的生命值" aria-valuemin="0"><i></i></div>
      </div>
      <div class="hm-dock-els" aria-label="元素技能">${dockElementKeys}</div>
      <div class="hm-dock-slots" role="group" aria-label="已装填元素"><span class="hm-dock-slot" data-slot="0"></span><b aria-hidden="true">+</b><span class="hm-dock-slot" data-slot="1"></span></div>
      <div class="hm-combo"><span class="hm-ult" role="img"><i></i><span class="hm-ult-icon" aria-hidden="true"></span><b data-bind="ult"></b></span></div>
    </div>
    <div class="hm-debug">
      <button type="button" data-act="help" aria-controls="combat-keys" aria-expanded="false" aria-label="操作提示（H）" title="操作提示（H）"><kbd>H</kbd><span>操作</span></button>
      <button type="button" data-act="pause" title="暂停（Esc）" aria-label="暂停（Esc）">${sticker('pause')}</button>
      <button type="button" data-act="settings" title="游戏设置" aria-label="游戏设置" aria-haspopup="dialog">${sticker('settings')}</button>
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
  bind('help', () => showHelp(keys.classList.contains('off')));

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
  const ultIconEl = ult.querySelector('.hm-ult-icon');
  const dock = root.querySelector('.hm-dock');
  const dockElNodes = Object.fromEntries(ELEMENT_LIST.map((e) => [e.id, dock.querySelector(`.hm-dock-el[data-el="${e.id}"]`)]));
  const dockSlotsWrap = dock.querySelector('.hm-dock-slots');
  const dockSlotNodes = [...dockSlotsWrap.querySelectorAll('.hm-dock-slot')];
  const dockHero = dock.querySelector('.hm-dock-hero');
  const dockAvatar = dockHero.querySelector('.hm-dock-avatar');
  const dockName = dockHero.querySelector('.hm-dock-name');
  const dockShield = dockHero.querySelector('.hm-dock-shield');
  const dockHpNum = dockHero.querySelector('.hm-dock-hpnum');
  const dockHpMeter = dockHero.querySelector('.hm-dock-hpbar');
  const dockHpFill = dockHpMeter.querySelector('i');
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

  let player = null, ultP = '', ultLook = '', dockHeroKey = '';
  function syncUltLook(h) {
    if (!h) return;
    const statsId = h.statsId ?? 'master';
    const look = h.role?.look || h.visual?.m?.face?.look || ROLES[statsId]?.look || 'taffy';
    const color = h.role?.color || ROLES[statsId]?.color || '#ffd66e';
    const key = `${look}/${color}`;
    if (key === ultLook) return;
    ultLook = key;
    ult.dataset.look = look;
    ult.style.setProperty('--ult-c', color);
    ultIconEl.innerHTML = ultIcon(look);
  }
  function paintUlt(h) {
    syncUltLook(h);
    const p = Math.round(Math.min(1, Math.max(0, (h?.energy ?? 0) / ULT.max)) * 100);
    const cooldown = Math.ceil(h?.snapCooldown ?? 0);
    const on = ultReady(h);
    const ultName = h?.role?.ult?.name || ROLES[h?.statsId ?? 'master']?.ult?.name || '大招';
    const key = `${p}/${cooldown}/${on ? 1 : 0}/${ultName}`;
    if (key === ultP) return;
    ultP = key;
    ult.style.setProperty('--p', String(p));
    flag(ult, 'ready', on);
    flag(ult, 'cd', cooldown > 0);
    ult.dataset.status = cooldown > 0 ? `${cooldown}s` : on ? '就绪' : '大招';
    ult.title = cooldown ? `${ultName} 冷却 ${cooldown} 秒` : on ? `${ultName} 就绪：按 ${label('ult')}` : `${ultName} 能量 ${p}%`;
    attr(ult,'aria-label',ult.title);
  }
  function paintDockSlots(list = []) {
    attr(dockSlotsWrap,'aria-label',list.length ? '已装填'+list.map(item=>item.name).join('加') : '两个元素槽均为空');
    const counts = new Map();
    for (const item of list) {
      if (item?.id) counts.set(item.id, (counts.get(item.id) ?? 0) + 1);
    }
    for (const e of ELEMENT_LIST) {
      const node = dockElNodes[e.id];
      if (!node) continue;
      const n = counts.get(e.id) ?? 0;
      flag(node, 'loaded', n >= 1);
      flag(node, 'double', n >= 2);
    }
    dockSlotNodes.forEach((slotEl, index) => {
      const item = list[index];
      if (item?.id) {
        slotEl.style.setProperty('--c', `var(--el-${item.id}, ${item.color})`);
        flag(slotEl, 'filled', true);
        slotEl.innerHTML = spellIcon(item.id);
      } else {
        slotEl.style.removeProperty('--c');
        flag(slotEl, 'filled', false);
        slotEl.innerHTML = '';
      }
    });
  }
  function paintDockPlayer(p, low) {
    if (!p) return;
    syncUltLook(p);
    const statsId = p.statsId ?? 'master';
    const look = p.visual?.m?.face?.look || ROLES[statsId]?.look || 'taffy';
    const name = p.shortName ?? ROLES[statsId]?.shortName ?? '玩家';
    const seat = p.seat ?? 1;
    const idKey = `${statsId}/${look}/${name}/${seat}`;
    if (idKey !== dockHeroKey) {
      dockHeroKey = idKey;
      dockHero.dataset.seat = String(seat);
      dockAvatar.innerHTML = badgeIcon(look);
      dockName.textContent = name;
      dockHpMeter.setAttribute('aria-label', `${name}生命值`);
    }
    const max = Math.max(1, p.maxHp ?? 6);
    const hp = Math.min(max, Math.max(0, p.hp ?? 0));
    const sh = !p.downed && (p.shield ?? 0) > 0;
    const shieldLow = sh && (p.shieldT ?? 0) < 1.5;
    const sPct = sh ? Math.round(Math.min(1, Math.max(0, (p.shieldT ?? 0) / (p.shieldDur || 1))) * 100)+'%' : '';
    if (dockHero.style.getPropertyValue('--s') !== sPct) dockHero.style.setProperty('--s', sPct);
    const divisions = String(Math.ceil(max));
    if (dockHpMeter.style.getPropertyValue('--n')!==divisions) dockHpMeter.style.setProperty('--n',divisions);
    width(dockHpFill,Math.round((hp / max) * 1000) / 10);
    text(dockHpNum,p.downed ? '倒地' : `${hp} / ${max}`);
    if (dockShield.hidden===sh) dockShield.hidden = !sh;
    flag(dockHero, 'low', low);
    flag(dockHero, 'down', !!p.downed);
    flag(dockHero, 'shielded', sh);
    flag(dockHero, 'shield-low', shieldLow);
    flag(dockSlotsWrap, 'overload', !!p.slots?.locked);
    attr(dockHpMeter,'aria-valuemax',max);
    attr(dockHpMeter,'aria-valuenow',hp);
    attr(dockHpMeter,'aria-valuetext',`${hp} / ${max}${sh ? '，石甲护盾' : ''}${p.downed ? '，倒地' : ''}`);
  }

  let currentState = null, helpT = 0, dev = DEV;
  function showHelp(on) {
    helpT = 0;
    const help = root.querySelector('[data-act="help"]');
    attr(help,'aria-expanded',on);
    text(help.querySelector('span'),on ? '收起' : '操作');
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
    if (s === 'PLAYING' && !playing(was) && was!=='CAMP_REWARD') {
      if (getSettings().showControlsHint) { showHelp(true); helpT = HELP_TIME; }
    } else if (!inGame) {
      player = null;
      dockHeroKey = '';
      ultLook = '';
      ultP = '';
      paintDockSlots([]);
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
    if (isPlayer) {
      replay(dockHero, 'hurt');
      if (s.screenFlash) replay(vignette, 'hit');
    }
  }

  state('MENU');
  function updateLabels() {
    applyLabels(root);
    for (const key of dock.querySelectorAll('[data-bind]')) flag(key,'long-key',key.textContent.length>2);
    ultP = '';
  }
  updateLabels();
  onBindsChange(updateLabels);

  return {
    root,
    say: floaters.say,
    bubble: floaters.bubble,
    showBanter: banter.show,
    get chatting() { return banter.visible; },
    setSlots(list) { castHint.setSlots(list); paintDockSlots(list); },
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
    onBossClear: recordBossClear,
    onEncounter(enemy,boss) {
      if (recordEnemies([enemy],boss)) playUiSound('found',hudMuted);
    },
    updateHUD(d) {
      screens.updateHUD(d);
      const allies = d.allies ?? [];
      bars.sync(playing(currentState) ? [d.player, ...allies, ...(d.enemies ?? []), ...(d.buildings ?? [])] : []);
      if (playing(currentState)) edges.sync(d.player, allies); else edges.clear();
      const p = d.player;
      const low = playing(currentState) && !!p && p.state === 'alive' && p.hp > 0 && p.hp <= LOW_HP;
      flag(vignette, 'low', low && getSettings().screenFlash);
      const row = root.querySelector('.hm-hearts .me');
      if (row) flag(row, 'low', low);
      if (playing(currentState)) {
        player = p;
        paintUlt(p);
        paintDockPlayer(p, low);
      }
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
