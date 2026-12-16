// 战斗中按 Esc（或点右上角「⏸ 暂停」）：弹出纸面小窗「继续上课 / 设置 / 回主菜单」。
// 打开期间 main 的 tick 直接返回（和图鉴一样真暂停）；按键在 window 捕获阶段拦下，游戏输入收不到。
import { sticker } from './stickers.js';
import { getSetting, onSettingsChange, setSetting } from '../settings.js';

export function createPausePanel(root, { onChange, onExit, onSettings } = {}) {
  const exitLabel = document.getElementById('school') ? '回教室' : '回主菜单';
  let followCursor = getSetting('castHintMode') === 'cursor';
  const el = document.createElement('div');
  el.className = 'hm-pause';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'hm-pause-title');
  el.innerHTML = `<div class="hm-pause-card">
    <h2 id="hm-pause-title">${sticker('bell')}停课通知</h2>
    <p>全班罚站，老师也一样。</p>
    <div class="hm-follow" role="group" aria-label="搓招提示">
      <span>搓招</span>
      <button type="button" data-follow="hero">跟人物</button>
      <button type="button" data-follow="cursor">跟光标</button>
    </div>
    <div class="hm-pause-btns">
      <button type="button" class="primary" data-pause="resume">${sticker('hat')}继续上课 <kbd>Esc</kbd></button>
      <button type="button" data-pause="settings">${sticker('settings')}设置</button>
      <button type="button" data-pause="exit">${exitLabel}</button>
    </div>
    <small>${exitLabel}会结束这一局</small>
  </div>`;
  root.appendChild(el);
  const btns = [...el.querySelectorAll('button')];
  const resume = el.querySelector('[data-pause="resume"]');
  const modes = el.querySelectorAll('[data-follow]');
  function syncMode() {
    followCursor = getSetting('castHintMode') === 'cursor';
    for (const option of modes) option.setAttribute('aria-pressed', String((option.dataset.follow === 'cursor') === followCursor));
  }
  for (const option of modes) option.addEventListener('click', () => {
    setSetting('castHintMode', option.dataset.follow === 'cursor' ? 'cursor' : 'hero');
    syncMode();
  });
  onSettingsChange(syncMode);
  syncMode();
  let opener = null;

  function onKey(e) {
    e.stopPropagation();
    if (e.code === 'Escape') {
      e.preventDefault();
      if (!e.repeat) close();
    } else if (e.code === 'Tab') {
      e.preventDefault();
      const i = btns.indexOf(document.activeElement);
      btns[(i + (e.shiftKey ? -1 : 1) + btns.length) % btns.length].focus();
    }
  }

  function open() {
    if (!el.hidden) return;
    opener = document.activeElement;
    // 从右上角按钮打开时，继续后把焦点还给画布，否则键盘输入会被按钮吃掉
    if (!opener || opener.closest?.('button')) opener = document.querySelector('#app canvas');
    syncMode();
    el.hidden = false;
    window.addEventListener('keydown', onKey, true);
    onChange?.(true);
    resume.focus({ preventScroll: true });
  }

  function close(restore = true) {
    if (el.hidden) return;
    el.hidden = true;
    window.removeEventListener('keydown', onKey, true);
    if (restore && opener?.isConnected) opener.focus?.({ preventScroll: true });
    opener = null;
    onChange?.(false);
  }

  resume.addEventListener('click', () => close());
  el.querySelector('[data-pause="settings"]').addEventListener('click', () => onSettings?.());
  el.querySelector('[data-pause="exit"]').addEventListener('click', () => { close(false); onExit?.(); });
  el.addEventListener('pointerdown', (e) => { if (e.target === el) { e.preventDefault(); close(); } });
  return { open, close, get isOpen() { return !el.hidden; }, get followCursor() { return followCursor; } };
}
