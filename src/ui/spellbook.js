// [Tab] 14 法术速查图鉴卡；打开时隔离背景交互，并把键盘焦点保留在图鉴中。
import { SPELL_BOOK, ELEMENTS } from '../config.js';

const keyOf = (id) => ELEMENTS[id];
let bookId = 0;

function chips(key) {
  return key.split('+').map((id) => {
    const e = keyOf(id);
    return `<kbd class="el" style="--c:${e.color};--t:#191530">${e.key}</kbd>`;
  }).join('<i>+</i>');
}

function row(key) {
  const s = SPELL_BOOK[key];
  const [left, right] = s.desc.split('｜');
  return `<div class="hm-spell" style="--sc:${s.color}">
    <div class="hm-spell-k">${chips(key)}</div>
    <div class="hm-spell-b"><b>${s.name}</b><small>冷却 ${s.cd}s</small>
      <p><em>左键</em>${left.replace(/^左：/, '')}</p><p><em>中键</em>${(right ?? '').replace(/^右：/, '')}</p></div>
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
    <div class="hm-book-head"><b id="${headingId}" role="heading" aria-level="2">胡闹法术图鉴</b><span>按任意顺序装填两颗元素，左键朝准星放、中键对自己放 · 塞第 3 颗会炸膛</span><button type="button" data-act="close-book" aria-label="关闭法术图鉴，返回游戏或菜单" title="关闭法术图鉴（Esc）">✕</button></div>
    <h4>单元素</h4><div class="hm-book-grid">${singles.map(row).join('')}</div>
    <h4>双元素组合</h4><div class="hm-book-grid">${combos.map(row).join('')}</div>
    <div class="hm-book-foot">元素反应：湿身 + 雷 = 抽搐 1.5 秒 · 雷劈喷泉 / 水洼 = 整池导电 · 火水互斥 · 油桶 0.55 秒后连环爆 · 木箱怕重击 · <kbd>Esc</kbd> 关闭 · <kbd>Tab</kbd> 切换焦点</div>
  </div>`;
  root.appendChild(el);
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
      const target = opener !== document.body && available(opener) ? opener : document.querySelector('canvas');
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
