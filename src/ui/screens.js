// 菜单 / 战斗 HUD / 结算层。隐藏屏幕同时退出命中测试、键盘焦点和辅助技术树。
import { COMBAT_HUD, createCombatHUD } from './combatHud.js';
import { renderAwards } from './awards.js';
import { text, attr, flag, screenVisible } from './hudDom.js';

export function createScreens(root, callbacks) {
  const layer = document.createElement('div');
  layer.className = 'hm-screens';
  layer.innerHTML = `
    <section class="hm-menu" aria-label="主菜单" aria-hidden="false">
      <div class="hm-menu-card">
        <div class="hm-menu-spark">✦　✧　✦</div>
        <h1>胡闹魔法</h1>
        <p>一场注定误伤队友的炼金学院考核</p>
        <div class="hm-menu-buttons"><button type="button" data-act="start">开始考核</button><button type="button" data-act="book">法术图鉴</button></div>
        <div class="hm-menu-options" aria-label="声音设置"></div>
        <small>右键按住移动　|　Shift 冲刺　|　鼠标靠边转视角<br>W/A/S/D 装填元素（最多 2 颗）　|　左键前放　|　中键自放　|　Tab 法术图鉴</small>
        <div class="hm-menu-island">✦　浮空炼金露台　✦</div>
      </div>
    </section>
    <section class="hm-combat-hud" aria-label="战斗状态" aria-hidden="true" hidden inert>${COMBAT_HUD}</section>
    <section class="hm-awards" aria-label="考核结算" aria-hidden="true" hidden inert><div class="hm-award-card"></div></section>`;
  root.appendChild(layer);
  const menu = layer.querySelector('.hm-menu');
  const hud = layer.querySelector('.hm-combat-hud');
  // Keep the normal HUD below debug controls and the menu/results stacking layer.
  root.appendChild(hud);
  const awardsEl = layer.querySelector('.hm-awards');
  const combat = createCombatHUD(hud, root);
  let currentState;

  layer.querySelector('[data-act="start"]').addEventListener('click', callbacks.onStart);
  layer.querySelector('[data-act="book"]').addEventListener('click', callbacks.onBook);

  function state(s) {
    if (s === currentState) return;
    currentState = s;
    const playing = s === 'PLAYING' || s === 'WAVE_CLEAR';
    screenVisible(menu, s === 'MENU');
    flag(menu, 'hide', s !== 'MENU');
    screenVisible(hud, playing);
    flag(hud, 'show', playing);
    const results = s === 'VICTORY' || s === 'DEFEAT';
    screenVisible(awardsEl, results);
    flag(awardsEl, 'show', results);
    combat.state(s);
    placeMute();
  }

  function placeMute() {
    const button = root.querySelector('[data-act="mute"]');
    const parent = currentState === 'MENU' ? menu.querySelector('.hm-menu-options') : root.querySelector('.hm-debug');
    if (button && parent && button.parentElement !== parent) parent.appendChild(button);
  }

  function updateHUD(d) {
    if (d.state && d.state !== currentState) state(d.state);
    combat.updateHUD(d);
  }

  function showAwards(result, stats) {
    renderAwards(awardsEl.querySelector('.hm-award-card'), result, stats, callbacks.onRestart);
    state(result);
  }

  function mute(isMuted) {
    // One shared control: inside the menu card there, in the debug toolbar during play.
    let b = root.querySelector('[data-act="mute"]');
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.className = 'hm-btn mute'; b.dataset.act = 'mute';
      root.appendChild(b);
      b.addEventListener('click', () => callbacks.onMute?.());
    }
    placeMute();
    text(b, isMuted ? '声音：关' : '声音：开');
    attr(b, 'title', isMuted ? '打开声音' : '静音');
    attr(b, 'aria-label', isMuted ? '打开声音' : '静音');
    attr(b, 'aria-pressed', !!isMuted);
  }

  state('MENU');
  return { state, banner: combat.banner, update: combat.update, updateHUD, showAwards, mute, menu, hud };
}
