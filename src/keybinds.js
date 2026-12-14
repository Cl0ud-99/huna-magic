// 自定义按键：移动 / 冲刺 / 四元素装填 / 大招。存进 localStorage；和别的操作冲突时两者互换；方向键始终也能移动。
// 系统占用的键（Esc、Tab、Backspace、` 调试、H 提示、T 压扁测试、方向键、Ctrl / Alt / Win、F1–F12 等）不能绑定。
// 改键后同步 ELEMENTS[id].key / code：技能栏、图鉴这些读元素键名的地方自动跟着变；带 data-bind 的 <kbd> 由 applyLabels 刷新。
import { ELEMENTS } from './config.js';

export const DEFAULT_BINDS = Object.freeze({
  up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD', dash: 'ShiftLeft',
  fire: 'KeyQ', water: 'KeyF', lightning: 'KeyE', rock: 'KeyR', ult: 'KeyG', jump: 'Space',
});
export const ACTIONS = [
  ['up', '前进'], ['left', '左移'], ['down', '后退'], ['right', '右移'], ['dash', '冲刺'],
  ['fire', '装填 火'], ['water', '装填 水'], ['lightning', '装填 雷'], ['rock', '装填 石'], ['ult', '大招'],
  ['jump','星盘跳跃'],
];
export const ACTION_NAMES = Object.fromEntries(ACTIONS);
const ARROWS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const MOVES = ['up', 'down', 'left', 'right'];
const ELEMENT_IDS = ['fire', 'water', 'lightning', 'rock'];
const STORE = 'huna-magic.keys';
const RESERVED = new Set([
  'Escape', 'Tab', 'Backspace', 'Backquote', 'KeyH', 'KeyT', 'Enter', 'NumpadEnter', 'CapsLock', 'ContextMenu',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'OSLeft', 'OSRight',
  'PrintScreen', 'ScrollLock', 'Pause', 'NumLock',
]);
const NAMES = {
  Space: '空格', ShiftLeft: 'Shift', ShiftRight: 'Shift', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']',
  Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', IntlBackslash: '\\',
  Insert: 'Ins', Delete: 'Del', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn',
  NumpadAdd: '小键盘+', NumpadSubtract: '小键盘-', NumpadMultiply: '小键盘*', NumpadDivide: '小键盘/', NumpadDecimal: '小键盘.',
};

const binds = { ...DEFAULT_BINDS };
const listeners = new Set();
const norm = (code) => (code === 'ShiftRight' ? 'ShiftLeft' : code);
function storage() { try { return globalThis.localStorage ?? null; } catch { return null; } }

export function isReserved(code) { return !code || RESERVED.has(code) || /^F\d+$/.test(code); }

export function keyLabel(code) {
  if (!code) return '—';
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad\d$/.test(code)) return '小键盘' + code.slice(6);
  return NAMES[code] ?? code;
}

function valid(saved) {
  if (!saved || typeof saved !== 'object') return false;
  const seen = new Set();
  for (const k of Object.keys(DEFAULT_BINDS)) {
    const c = norm(saved[k]);
    if (typeof c !== 'string' || isReserved(c) || seen.has(c)) return false;
    seen.add(c);
  }
  return true;
}

function sync() {
  for (const id of ELEMENT_IDS) {
    if (!ELEMENTS[id]) continue;
    ELEMENTS[id].code = binds[id];
    ELEMENTS[id].key = keyLabel(binds[id]);
  }
}
function save() { try { storage()?.setItem(STORE, JSON.stringify(binds)); } catch {} }
function changed() { sync(); save(); const snap = getBinds(); for (const fn of listeners) fn(snap); }

export function loadBinds() {
  let saved = null;
  try { saved = JSON.parse(storage()?.getItem(STORE) ?? 'null'); } catch {}
  if (saved && typeof saved==='object' && !saved.jump) {
    saved.jump = ['Space',...Object.values(DEFAULT_BINDS)].find(code=>!Object.values(saved).map(norm).includes(code));
  }
  Object.assign(binds, DEFAULT_BINDS);
  if (valid(saved)) for (const k of Object.keys(DEFAULT_BINDS)) binds[k] = norm(saved[k]);
  sync();
  return getBinds();
}

export const getBinds = () => ({ ...binds });
export const codeOf = (action) => binds[action];
export function onBindsChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// 返回 { ok, reason?, swapped? }：swapped 是被换走原按键的那个操作
export function setBinding(action, code) {
  if (!(action in binds)) return { ok: false, reason: 'unknown' };
  code = norm(code);
  if (isReserved(code)) return { ok: false, reason: 'reserved' };
  const prev = binds[action];
  if (prev === code) return { ok: true, swapped: null };
  const other = Object.keys(binds).find((k) => k !== action && binds[k] === code) ?? null;
  if (other) binds[other] = prev;
  binds[action] = code;
  changed();
  return { ok: true, swapped: other };
}

export function resetBinds() { Object.assign(binds, DEFAULT_BINDS); changed(); }

// 绑定的是 Shift 时左右两个 Shift 都算
export function matches(action, code) { const b = binds[action]; return !!b && (b === code || (b === 'ShiftLeft' && code === 'ShiftRight')); }
export const moveCodes = (dir) => [binds[dir], ...(binds[dir] === 'ShiftLeft' ? ['ShiftRight'] : []), ARROWS[dir]];
export const isMoveCode = (code) => MOVES.some((d) => matches(d, code) || ARROWS[d] === code);
export function elementFor(code) { const id = ELEMENT_IDS.find((e) => matches(e, code)); return id ? ELEMENTS[id] : null; }

// 界面上显示的键名：'move' 是四个移动键合起来（都是单字母就写成 WASD，否则用 / 分开）
export function label(name) {
  if (name === 'move') {
    const ks = ['up', 'left', 'down', 'right'].map((d) => keyLabel(binds[d]));
    return ks.every((k) => k.length === 1) ? ks.join('') : ks.join('/');
  }
  return keyLabel(binds[name]);
}

export function applyLabels(root) {
  if (!root?.querySelectorAll) return;
  for (const el of root.querySelectorAll('[data-bind]')) {
    const t = label(el.dataset.bind);
    if (el.textContent !== t) el.textContent = t;
  }
}

loadBinds();
