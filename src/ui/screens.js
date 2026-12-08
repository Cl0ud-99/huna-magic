// 菜单 / 战斗 HUD / 结算层。隐藏屏幕同时退出命中测试、键盘焦点和辅助技术树。
import { COMBAT_HUD, createCombatHUD } from './combatHud.js';
import { renderAwards } from './awards.js';
import { text, attr, flag, screenVisible } from './hudDom.js';

export function createScreens(root, callbacks) {
  const layer = document.createElement('div');
  layer.className = 'hm-screens';
  layer.innerHTML = `
    <section class="hm-menu" aria-label="主菜单" aria-hidden="false">
      <div class="hm-menu-options" aria-label="声音设置"></div>
      <div class="hm-menu-card">
        <div class="hm-menu-title">
          <i class="hm-dust" aria-hidden="true" style="--x:2%;--y:18%;--d:0s;--s:18px">✦</i>
          <i class="hm-dust" aria-hidden="true" style="--x:12%;--y:78%;--d:.5s">✧</i>
          <i class="hm-dust" aria-hidden="true" style="--x:30%;--y:-6%;--d:1.1s;--s:12px">✦</i>
          <i class="hm-dust" aria-hidden="true" style="--x:62%;--y:-4%;--d:.3s">✧</i>
          <i class="hm-dust" aria-hidden="true" style="--x:84%;--y:12%;--d:.8s;--s:20px">✦</i>
          <i class="hm-dust" aria-hidden="true" style="--x:94%;--y:70%;--d:1.4s;--s:12px">✧</i>
          <i class="hm-dust" aria-hidden="true" style="--x:48%;--y:92%;--d:.6s;--s:11px">✦</i>
          <h1>胡闹魔法</h1>
        </div>
        <p>一场注定误伤队友的炼金学院考核</p>
        <div class="hm-menu-buttons"><button type="button" data-act="start" data-rune="✶">开始考核</button><button type="button" data-act="book" data-rune="❖">法术图鉴</button></div>
        <div class="hm-menu-island">✦　浮空炼金露台　✦</div>
      </div>
      <div class="hm-menu-hint" role="note" aria-label="操作说明">
        <span><kbd class="w">WASD</kbd>移动</span><span><kbd class="w">Shift</kbd>冲刺</span><span><kbd class="w">中键</kbd>转视角</span>
        <span><kbd class="el" style="--c:#ff5a2a">Q</kbd><kbd class="el" style="--c:#29c7ff">F</kbd><kbd class="el" style="--c:#ffe135">E</kbd><kbd class="el" style="--c:#b5895a">R</kbd>装填元素</span>
        <span><kbd class="w">左键</kbd>前放 <kbd class="w">右键</kbd>自放</span><span><kbd class="w">Tab</kbd>图鉴</span>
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
    text(b, isMuted ? '🔇 关' : '🔊 开');
    attr(b, 'title', isMuted ? '打开声音' : '静音');
    attr(b, 'aria-label', isMuted ? '打开声音' : '静音');
    attr(b, 'aria-pressed', !!isMuted);
  }

  state('MENU');
  return { state, banner: combat.banner, update: combat.update, updateHUD, showAwards, mute, menu, hud };
}
