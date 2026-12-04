// HUD 组装：标题微标、键位、法术图鉴、漂浮字、动态菜单、血量/波次/Boss HUD 与背锅颁奖页
import { ELEMENT_LIST, SPELL_BOOK } from './config.js';
import { CSS } from './ui/style.js';
import { createFloaters } from './ui/floaters.js';
import { createSpellbook } from './ui/spellbook.js';
import { createScreens } from './ui/screens.js';
import { comboKey } from './spells.js';

export function createUI({ onReset, onSquash, onStart, onRestart, onMute, onModalChange }) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const elementKeys = ELEMENT_LIST.map((e) =>
    `<kbd class="el" style="--c:${e.color};--t:#191530">${e.key}</kbd><span>${e.name}</span>`
  ).join('');

  const root = document.createElement('div');
  root.className = 'hm-ui';
  root.innerHTML = `
    <div class="hm-title hm-glass"><span class="hm-badge">✦</span><b>胡闹魔法</b><i>浮空炼金露台</i></div>
    <div class="hm-keys hm-glass">
      <div><kbd class="w">右键</kbd><span>按住移动</span><kbd class="w">Shift</kbd><span>冲刺</span><kbd class="w">鼠标靠边</kbd><span>转视角</span></div>
      <div>${elementKeys}<span class="hm-dim">装填 ≤ 2</span></div>
      <div><kbd class="w">左键</kbd><span>前放</span><kbd class="w">中键</kbd><span>自放</span><kbd class="w">Tab</kbd><span>法术图鉴</span></div>
    </div>
    <div class="hm-combo hm-glass"></div>
    <div class="hm-debug">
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

  const floaters = createFloaters(root);
  const book = createSpellbook(root, { onChange: (open) => onModalChange?.(open) });
  const screens = createScreens(root, {
    onStart,
    onRestart,
    onBook: () => book.set(true),
    onMute: () => onMute?.(),
  });
  const comboEl = root.querySelector('.hm-combo');
  const title = root.querySelector('.hm-title');
  const keys = root.querySelector('.hm-keys');

  function setSlots(list) {
    if (!list.length) { comboEl.classList.remove('on'); return; }
    const s = SPELL_BOOK[comboKey(list)];
    const keycaps = list.map((e) => `<span style="color:${e.color}">${e.key}</span>`).join(' + ');
    comboEl.innerHTML = `${keycaps}　${s ? s.name : ''}<small>${list.length < 2 ? '再装一颗可组合' : '左键前放 · 中键自放'}</small>`;
    comboEl.style.color = '#2a2550';
    comboEl.classList.add('on');
  }

  let currentState = 'MENU';
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Tab' || e.defaultPrevented || book.open || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!['PLAYING', 'WAVE_CLEAR'].includes(currentState)) return;
    const focus = document.activeElement;
    if (focus !== document.body && focus?.tagName !== 'CANVAS') return;
    e.preventDefault();
    if (!e.repeat) book.set(true);
  });

  function state(s) {
    currentState = s;
    book.set(false);
    screens.state(s);
    const inMenu = s === 'MENU';
    title.style.opacity = inMenu ? '0' : '1';
    keys.style.opacity = inMenu ? '0' : '1';
    root.querySelector('[data-act="reset"]').style.display = inMenu ? 'none' : '';
    root.querySelector('[data-act="squash"]').style.display = inMenu ? 'none' : '';
  }

  state('MENU');

  return {
    root,
    say: floaters.say,
    bubble: floaters.bubble,
    setSlots,
    book,
    update(dt, camera) {
      floaters.update(dt, camera);
      screens.update(dt);
    },
    clearFloaters: floaters.clear,
    setState: state,
    banner: screens.banner,
    updateHUD: screens.updateHUD,
    showAwards: screens.showAwards,
    mute: screens.mute,
  };
}
