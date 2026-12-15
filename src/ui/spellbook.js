// [Tab] 14 法术速查图鉴卡；打开时像卷轴一样从中间向上下滚开（样式见 bookStyle.js），隔离背景交互，并把键盘焦点保留在图鉴中。
import { GAME_TITLE, SPELL_BOOK, ELEMENTS, ULT } from '../config.js';
import { ROLES, ROLE_ORDER } from '../roles.js';
import { label } from '../keybinds.js';
import { spellIcon } from './spellIcons.js';

const BOOK_TITLE = GAME_TITLE + '法术图鉴';
const keyOf = (id) => ELEMENTS[id];
let bookId = 0;
// 便签随机歪一点点，像手贴上去的
const TILT = [-0.6, 0.5, -0.3, 0.7, 0.2, -0.5];
// 纸边的毛糙撕边（只作用在纸面背景层，不影响文字）
const ROUGH = `<svg class="hm-book-defs" width="0" height="0" aria-hidden="true" focusable="false"><filter id="hm-book-rough" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="3" seed="7"/><feDisplacementMap in="SourceGraphic" scale="10" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;

function chips(key) {
  return key.split('+').map((id) => {
    const e = keyOf(id);
    return `<kbd class="el" style="--c:${e.color};--t:#191530" data-bind="${id}">${e.key}</kbd>`;
  }).join('<i>+</i>');
}

function row(key, i = 0) {
  const s = SPELL_BOOK[key];
  const [left, right] = s.desc.split('｜');
  return `<div class="hm-spell" style="--sc:${s.color};--r:${TILT[i % TILT.length]}deg">
    <div class="hm-spell-k">${spellIcon(key)}<div>${chips(key)}</div></div>
    <div class="hm-spell-b"><b>${s.name}</b><small>冷却 ${s.cd}s</small>
      <p><em>左键</em>${left.replace(/^左：/, '')}</p><p><em>右键</em>${(right ?? '').replace(/^右：/, '')}</p></div>
  </div>`;
}

// 角色便签：圆章（师 / 呆 / 焰 / 圆）+ 名字 + 特长 + 大招；大招键带 data-bind，改键后跟着变
function heroRow(id, i = 0) {
  const r = ROLES[id];
  const mark = r.shortName.length === 2 && r.shortName.startsWith('阿') ? r.shortName[1] : r.shortName[0];
  return `<div class="hm-spell hm-hero" style="--sc:${r.color};--r:${TILT[(i + 3) % TILT.length]}deg">
    <div class="hm-spell-k"><span class="hm-hero-mark" style="--c:${r.color}">${mark}</span></div>
    <div class="hm-spell-b"><b>${r.name}</b><small>${r.trait}</small>
      <p><em>特长</em>${r.blurb}</p>
      <p><em>大招</em><kbd class="hm-hero-key" data-bind="ult">${label('ult')}</kbd> ${r.ult?.name ?? ''}：${r.ult?.desc ?? ''}</p></div>
  </div>`;
}

export function createSpellbook(root, options = {}) {
  const keys = Object.keys(SPELL_BOOK);
  const singles = keys.filter((k) => !k.includes('+'));
  const combos = keys.filter((k) => k.includes('+'));
  const headingId = `hm-book-title-${++bookId}`;
  const el = document.createElement('div');
  el.className = 'hm-book';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', headingId);
  el.setAttribute('aria-hidden', 'true');
  el.tabIndex = -1;
  el.hidden = el.inert = true;
  el.style.display = 'none';
  el.innerHTML = `<div class="hm-book-card">
    <div class="hm-book-rod top"><button type="button" data-act="close-book" aria-label="关闭法术图鉴，返回游戏或菜单" title="关闭法术图鉴（Esc）">✕</button></div>
    <div class="hm-book-paper" aria-hidden="true"></div>
    <div class="hm-book-scroll">
      <div class="hm-book-head"><b id="${headingId}" role="heading" aria-level="2">${BOOK_TITLE}</b><span>按任意顺序装填两颗元素，左键朝准星放、右键对自己放 · 塞第 3 颗会炸膛</span></div>
      <h4>角色与大招</h4>
      <p class="hm-hero-note">打中敌人、救起队友都能攒大招能量（打队友不算），攒满 ${ULT.max} 点按 <kbd class="hm-hero-key" data-bind="ult">${label('ult')}</kbd> 开大；队友攒满了也会自己找时机放。</p>
      <div class="hm-book-grid">${ROLE_ORDER.map((id, i) => heroRow(id, i)).join('')}</div>
      <h4>单元素</h4><div class="hm-book-grid">${singles.map((k, i) => row(k, i)).join('')}</div>
      <h4>双元素组合</h4><div class="hm-book-grid">${combos.map((k, i) => row(k, i + singles.length)).join('')}</div>
      <div class="hm-book-foot">元素反应：湿身 + 雷 = 抽搐 1.5 秒 · 雷劈喷泉 / 水洼 = 整池导电 · 火水互斥 · 爆炸水晶 0.55 秒后连环爆 · 木箱怕重击 · <kbd>Esc</kbd> 关闭 · <kbd>Tab</kbd> 切换焦点</div>
    </div>
    <div class="hm-book-rod bottom" aria-hidden="true"></div>
    ${ROUGH}
  </div>`;
  root.appendChild(el);
  // 手写字体是懒加载的：先在后台拉下来，第一次打开图鉴时就不会闪一下系统字体
  setTimeout(() => { for (const f of ['24px "HM Hand"', '14px "HM Book"']) document.fonts?.load(f, BOOK_TITLE)?.catch(() => {}); }, 0);
  const closeButton = el.querySelector('[data-act="close-book"]');
  const siblings = new Map();
  let open = false;
  let opener = null;

  const available = (node) => node?.isConnected && !node.matches(':disabled')
    && !node.closest('[inert], [hidden], [aria-hidden="true"]')
    && node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden';
  const focusInside = () => closeButton.focus({ preventScroll: true });

  function set(value) {
    const next = Boolean(value);
    if (open === next) return;
    open = next;
    el.classList.toggle('open', open);
    if (open) {
      el.querySelector('.hm-book-grid').innerHTML = ROLE_ORDER.map(heroRow).join('');
      opener = document.activeElement;
      // 最后一个同级层，再由样式的 z-index 保证图鉴覆盖菜单与结算页。
      root.appendChild(el);
      el.hidden = el.inert = false;
      el.style.display = '';
      el.setAttribute('aria-hidden', 'false');
      for (const child of root.children) {
        if (child === el) continue;
        siblings.set(child, child.inert);
        child.inert = true;
      }
      options.onChange?.(true);
      focusInside();
    } else {
      for (const [child, wasInert] of siblings) child.inert = wasInert;
      siblings.clear();
      const target = opener !== document.body && available(opener) ? opener : document.querySelector('#app canvas');
      target?.focus({ preventScroll: true });
      opener = null;
      el.hidden = el.inert = true;
      el.style.display = 'none';
      el.setAttribute('aria-hidden', 'true');
      options.onChange?.(false);
    }
  }

  closeButton.addEventListener('click', () => set(false));
  el.addEventListener('pointerdown', (event) => {
    if (event.target !== el) return;
    event.preventDefault();
    set(false);
  });
  document.addEventListener('focusin', (event) => {
    if (open && !el.contains(event.target)) focusInside();
  });
  document.addEventListener('keydown', (event) => {
    if (!open) return;
    if (event.code === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      set(false);
    } else if (event.code === 'Tab') {
      event.preventDefault();
      event.stopPropagation();
      const stops = [...el.querySelectorAll('button, a[href], input, select, textarea, [tabindex], [contenteditable="true"]')]
        .filter((node) => (node.tabIndex >= 0 || node.isContentEditable) && available(node));
      const index = stops.indexOf(document.activeElement);
      const next = index < 0 ? (event.shiftKey ? stops.length - 1 : 0)
        : (index + (event.shiftKey ? -1 : 1) + stops.length) % stops.length;
      (stops[next] ?? el).focus({ preventScroll: true });
    }
  }, true);
  return { toggle: () => set(!open), set, get open() { return open; } };
}
