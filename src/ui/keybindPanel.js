// 主菜单「⌨ 改键」面板：点一个操作的按键按钮，再按下新键；Esc 取消；冲突时两者互换；系统按键拒绝并提示。
// 面板打开时在 window 捕获阶段拦下所有 keydown，游戏输入、菜单缩放、图鉴快捷键都收不到。
import { ACTIONS, ACTION_NAMES, getBinds, keyLabel, setBinding, resetBinds, onBindsChange } from '../keybinds.js';

const FONT = `'HM Maiyuan', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif`;

export const KEYBIND_CSS = `
.hm-menu-options { display: flex; gap: 8px; }
.hm-kb { position: fixed; inset: 0; z-index: 70; display: grid; place-items: center; background: rgba(14,8,30,.55); font-synthesis: none; }
.hm-kb[hidden] { display: none; }
.hm-kb-card { width: min(440px, calc(100vw - 24px)); max-height: calc(100vh - 24px); overflow: auto; padding: 18px 20px 16px; border-radius: 18px;
  background: var(--hm-panel, #2b1d4d); color: var(--hm-text, #f6e9ff); font: 600 14px/1.4 ${FONT};
  box-shadow: 0 0 0 2.5px var(--hm-ink, #1c1230), 0 6px 0 2.5px var(--hm-ink, #1c1230), 0 18px 40px rgba(0,0,0,.45); }
.hm-kb-card h2 { margin: 0 0 4px; font: 900 22px/1.2 ${FONT}; color: var(--hm-gold-hi, #ffd66e); letter-spacing: 2px; }
.hm-kb-tip { margin: 0 0 12px; font-size: 12px; color: var(--hm-muted, #cbb8e8); }
.hm-kb-list { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; }
.hm-kb-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; }
.hm-kb-row span { white-space: nowrap; }
.hm-kb-row button { min-width: 76px; min-height: 32px; padding: 4px 10px; border: 0; border-radius: 9px; cursor: pointer;
  font: 900 14px/1 ${FONT}; color: var(--hm-ink, #1c1230); background: #efe6ff;
  box-shadow: 0 0 0 2px var(--hm-ink, #1c1230), 0 3px 0 2px var(--hm-ink, #1c1230); }
.hm-kb-row button:hover, .hm-kb-row button:focus-visible { background: #fff; outline: none;
  box-shadow: 0 0 0 2px var(--hm-ink, #1c1230), 0 3px 0 2px var(--hm-ink, #1c1230), 0 0 0 5px var(--hm-gold-hi, #ffd66e); }
.hm-kb-row button.listening { background: var(--hm-gold-hi, #ffd66e); animation: hmBlink .5s ease-in-out infinite alternate; }
.hm-kb-msg { min-height: 1.4em; margin: 12px 0 8px; font-size: 13px; color: var(--hm-gold-hi, #ffd66e); }
.hm-kb-foot { display: flex; justify-content: flex-end; gap: 10px; }
.hm-kb-foot button { min-height: 34px; padding: 6px 16px; border: 0; border-radius: 10px; cursor: pointer; font: 900 14px/1 ${FONT};
  color: #f6e9ff; background: #4a3580; box-shadow: 0 0 0 2px var(--hm-ink, #1c1230), 0 3px 0 2px var(--hm-ink, #1c1230); }
.hm-kb-foot button.primary { color: var(--hm-ink, #1c1230); background: var(--hm-gold-hi, #ffd66e); }
.hm-kb-foot button:focus-visible { outline: 3px solid var(--hm-gold-hi, #ffd66e); outline-offset: 2px; }
@media (max-width: 400px) { .hm-kb-list { grid-template-columns: 1fr; } }
@media (prefers-reduced-motion: reduce) { .hm-kb-row button.listening { animation: none; } }
`;

export function createKeybindPanel(root, options={}) {
  const el = document.createElement('div');
  el.className = 'hm-kb';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'hm-kb-title');
  el.innerHTML = `<div class="hm-kb-card">
    <h2 id="hm-kb-title">改键</h2>
    <p class="hm-kb-tip">点一下想改的键，再按新键（Esc 取消）。撞键了就两边互换；方向键永远能走路。</p>
    <div class="hm-kb-list">${ACTIONS.map(([id, name]) => `<div class="hm-kb-row"><span>${name}</span><button type="button" data-kb="${id}"></button></div>`).join('')}</div>
    <p class="hm-kb-msg" role="status" aria-live="polite"></p>
    <div class="hm-kb-foot"><button type="button" data-kb-act="reset">恢复默认</button><button type="button" class="primary" data-kb-act="done">完成</button></div>
  </div>`;
  root.appendChild(el);
  const msg = el.querySelector('.hm-kb-msg');
  const btns = [...el.querySelectorAll('[data-kb]')];
  const btnOf = (id) => btns.find((b) => b.dataset.kb === id);
  let capturing = null, opener = null;

  function render() {
    const b = getBinds();
    for (const btn of btns) {
      const id = btn.dataset.kb, on = capturing === id;
      btn.textContent = on ? '按下新按键…' : keyLabel(b[id]);
      btn.classList.toggle('listening', on);
      btn.setAttribute('aria-label', `${ACTION_NAMES[id]}：${keyLabel(b[id])}${on ? '，正在等待新按键' : '，点击后按下新按键'}`);
    }
  }
  const say = (t) => { msg.textContent = t; };

  function onKey(e) {
    if (el.hidden) return;
    e.stopPropagation(); // 面板打开时，游戏和菜单都收不到按键
    if (!capturing) {
      if (e.code === 'Escape') { e.preventDefault(); close(); }
      return; // Tab / Enter / 空格照常在按钮之间切换、点击
    }
    e.preventDefault();
    if (e.repeat || !e.code) return;
    const id = capturing;
    if (e.code === 'Escape') { capturing = null; say('已取消'); render(); btnOf(id)?.focus(); return; }
    const r = setBinding(id, e.code);
    if (!r.ok) { say(`「${keyLabel(e.code)}」是系统按键，占不了，换一个吧`); return; }
    capturing = null;
    const now = getBinds();
    say(r.swapped
      ? `${ACTION_NAMES[id]}改为 ${keyLabel(now[id])}，${ACTION_NAMES[r.swapped]}换成了 ${keyLabel(now[r.swapped])}`
      : `${ACTION_NAMES[id]}改为 ${keyLabel(now[id])}`);
    render();
    btnOf(id)?.focus();
  }

  function open() {
    if (!el.hidden) return;
    opener = document.activeElement;
    capturing = null;
    say('');
    render();
    el.hidden = false;
    options.onChange?.(true);
    window.addEventListener('keydown', onKey, true);
    btns[0]?.focus();
  }
  function close() {
    if (el.hidden) return;
    capturing = null;
    el.hidden = true;
    options.onChange?.(false);
    window.removeEventListener('keydown', onKey, true);
    if (opener?.isConnected) opener.focus?.({ preventScroll: true });
    opener = null;
  }

  for (const btn of btns) btn.addEventListener('click', () => { capturing = btn.dataset.kb; say(`按下「${ACTION_NAMES[capturing]}」的新按键，Esc 取消`); render(); });
  el.querySelector('[data-kb-act="reset"]').addEventListener('click', () => { capturing = null; resetBinds(); say('已恢复默认按键'); render(); });
  el.querySelector('[data-kb-act="done"]').addEventListener('click', close);
  el.addEventListener('pointerdown', (e) => { if (e.target === el) { e.preventDefault(); close(); } });
  onBindsChange(render);
  return { open, close, get isOpen() { return !el.hidden; } };
}
