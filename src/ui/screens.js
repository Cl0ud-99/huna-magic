// 菜单 / 战斗 HUD / 结算层。隐藏屏幕同时退出命中测试、键盘焦点和辅助技术树。
import { COMBAT_HUD, createCombatHUD } from './combatHud.js';
import { renderAwards } from './awards.js';
import { text, attr, flag, screenVisible } from './hudDom.js';
import { ROLES, ROLE_ORDER } from '../roles.js';
import { ROLE_CSS } from './roleStyle.js';

const ROLE_KEY = 'huna-magic.role'; // 记住上次选的角色
function savedRole() {
  try { const id = localStorage.getItem(ROLE_KEY); return ROLES[id] ? id : 'master'; } catch { return 'master'; }
}
// 选角名牌：跟着露台上的角色走（位置由 menuCast 每帧算好），完整介绍放在 title 和读屏播报里
const roleButton = (id) => `<button type="button" role="radio" data-role="${id}" aria-checked="false" tabindex="-1" title="${ROLES[id].name}：${ROLES[id].blurb}" style="--c:${ROLES[id].color}"><b>${ROLES[id].shortName}</b><small>${ROLES[id].trait}</small></button>`;

export function createScreens(root, callbacks) {
  const layer = document.createElement('div');
  layer.className = 'hm-screens';
  layer.innerHTML = `
    <section class="hm-menu" aria-label="主菜单" aria-hidden="false">
      <div class="hm-menu-options" aria-label="设置"></div>
      <div class="hm-role-plates" role="radiogroup" aria-label="选择你要操控的角色（方向键切换），其余三位由 AI 操控">${ROLE_ORDER.map(roleButton).join('')}</div>
      <span class="hm-role-blurb hm-sr" aria-live="polite"></span>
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
        <span><kbd class="w" data-bind="move">WASD</kbd>移动</span><span><kbd class="w" data-bind="dash">Shift</kbd>冲刺</span><span><kbd class="w">中键</kbd>转视角</span>
        <span><kbd class="el" style="--c:#ff5a2a" data-bind="fire">Q</kbd><kbd class="el" style="--c:#29c7ff" data-bind="water">F</kbd><kbd class="el" style="--c:#ffe135" data-bind="lightning">E</kbd><kbd class="el" style="--c:#b5895a" data-bind="rock">R</kbd>装填元素</span>
        <span><kbd class="w">左键</kbd>前放 <kbd class="w">右键</kbd>自放</span><span><kbd class="w" data-bind="ult">G</kbd>大招</span><span><kbd class="w">Tab</kbd>图鉴</span>
        <span class="hm-zoom-tip"><kbd class="w">滚轮</kbd><i class="in">放大看角色</i><i class="out">拉远回菜单</i></span>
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

  // 选角：四个单选按钮，方向键切换；选择存进 localStorage，开局时 main 读 role
  const roleStyle = document.createElement('style');
  roleStyle.textContent = ROLE_CSS;
  document.head.appendChild(roleStyle);
  const pickButtons = [...layer.querySelectorAll('[data-role]')];
  const blurb = layer.querySelector('.hm-role-blurb');
  let role = 'master';
  function pickRole(id) {
    if (!ROLES[id]) return;
    role = id;
    for (const b of pickButtons) {
      const on = b.dataset.role === id;
      attr(b, 'aria-checked', on);
      attr(b, 'tabindex', on ? 0 : -1);
    }
    text(blurb, `${ROLES[id].name}：${ROLES[id].blurb}`);
    try { localStorage.setItem(ROLE_KEY, id); } catch {}
  }
  pickButtons.forEach((b, i) => {
    b.addEventListener('click', () => pickRole(b.dataset.role));
    b.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const next = pickButtons[(i + step + pickButtons.length) % pickButtons.length];
      pickRole(next.dataset.role);
      next.focus();
    });
  });
  pickRole(savedRole());
  const plateOf = Object.fromEntries(pickButtons.map((b) => [b.dataset.role, b]));

  // menuCast 用来摆人：卡片内容底边、键位条顶边、名牌尺寸（200ms 缓存一次，避免每帧读布局）
  let layoutAt = -Infinity, layoutCache = null;
  function menuLayout() {
    const now = performance.now();
    if (layoutCache && now - layoutAt < 200) return layoutCache;
    layoutAt = now;
    const card = menu.querySelector('.hm-menu-card');
    const shown = [...card.children].filter((e) => e.offsetHeight > 0); // 矮窗口会隐藏「浮空炼金露台」
    const last = shown[shown.length - 1] ?? card;
    const hint = menu.querySelector('.hm-menu-hint').getBoundingClientRect();
    const plate = plateOf[role] ?? pickButtons[0];
    layoutCache = {
      top: Math.min(card.getBoundingClientRect().bottom, last.getBoundingClientRect().bottom + 4),
      bottom: hint.height > 0 ? hint.top : innerHeight,
      plateW: plate.offsetWidth || 90, plateH: plate.offsetHeight || 44,
    };
    return layoutCache;
  }

  function placePlates(list) {
    for (const p of list) {
      const b = plateOf[p.id];
      if (!b) continue;
      flag(b, 'placed', p.ok);
      b.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, 0)`;
    }
  }

  // 菜单缩放：卡片随镜头凑近渐隐，过半后隐藏（不挡人物、也退出键盘焦点）；名牌一直可点
  function menuZoom(z) {
    menu.style.setProperty('--hm-zoom', z.toFixed(3));
    flag(menu, 'zoomed', z > 0.45);
  }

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
  return { state, banner: combat.banner, update: combat.update, updateHUD, showAwards, mute, menu, hud, pickRole, menuLayout, placePlates, menuZoom, get role() { return role; } };
}
