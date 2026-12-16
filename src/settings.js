const STORE = 'huna.settings.v1';
const LEGACY_CAST_STORE = 'huna-magic.cast-hint';
const SVG_NS = 'http://www.w3.org/2000/svg';

export const DEFAULT_SETTINGS = Object.freeze({
  cameraShake: 1,
  screenFlash: true,
  damageNumbers: true,
  graphicsQuality: 'balanced',
  liveMenu: true,
  showFps: false,
  colorblind: 'none',
  uiScale: 'normal',
  castHintMode: 'hero',
  showBanter: true,
  showControlsHint: true,
  cameraSensitivity: 1,
  invertCameraDrag: false,
  musicAlbum: 'A',
});

export const COLORBLIND_PALETTES = Object.freeze({
  none: {
    elements: { fire: '#ff5a2a', water: '#29c7ff', lightning: '#ffe135', rock: '#b5895a' },
    seats: ['#c19bff', '#58d9ff', '#ff907a', '#ffe063'],
    damage: { self: '#d7a2ff', friendly: '#ffa630', enemy: '#ff4d61' },
    enemyBar: '#ea5566',
    allyBar: '#5ce082',
  },
  protanopia: {
    elements: { fire: '#e66100', water: '#0072b2', lightning: '#f0e442', rock: '#cc79a7' },
    seats: ['#56b4e9', '#e69f00', '#cc79a7', '#f0e442'],
    damage: { self: '#cc79a7', friendly: '#56b4e9', enemy: '#e66100' },
    enemyBar: '#d55e00',
    allyBar: '#0072b2',
  },
  deuteranopia: {
    elements: { fire: '#e66100', water: '#0072b2', lightning: '#f0e442', rock: '#cc79a7' },
    seats: ['#56b4e9', '#e69f00', '#cc79a7', '#f0e442'],
    damage: { self: '#cc79a7', friendly: '#56b4e9', enemy: '#e66100' },
    enemyBar: '#d55e00',
    allyBar: '#0072b2',
  },
  tritanopia: {
    elements: { fire: '#d53e4f', water: '#00a087', lightning: '#ff9f43', rock: '#9e9ac8' },
    seats: ['#ff6b8a', '#00c2a8', '#ffb86c', '#c7b8ff'],
    damage: { self: '#b388ff', friendly: '#00c2a8', enemy: '#d53e4f' },
    enemyBar: '#d53e4f',
    allyBar: '#00a087',
  },
});

export const COLORBLIND_MATRICES = Object.freeze({
  protanopia: '1 0 0 0 0  0.2 0.8 0 0 0  0.55 -0.55 1 0 0  0 0 0 1 0',
  deuteranopia: '1 0 0 0 0  0.12 0.88 0 0 0  0.45 -0.55 1.1 0 0  0 0 0 1 0',
  tritanopia: '1 -0.35 0.35 0 0  0 1 0 0 0  0 0.35 0.65 0 0  0 0 0 1 0',
});

const sanitizeBool = (v) => (typeof v === 'boolean' ? v : null);
const sanitizeEnum = (list) => (v) => (list.includes(v) ? v : null);
const SANITIZE = {
  cameraShake: (v) => ([0, 0.5, 1].includes(v) ? v : null),
  screenFlash: sanitizeBool,
  damageNumbers: sanitizeBool,
  graphicsQuality: sanitizeEnum(['low', 'balanced', 'high']),
  liveMenu: sanitizeBool,
  showFps: sanitizeBool,
  colorblind: sanitizeEnum(['none', 'protanopia', 'deuteranopia', 'tritanopia']),
  uiScale: sanitizeEnum(['normal', 'large']),
  castHintMode: sanitizeEnum(['hero', 'cursor']),
  showBanter: sanitizeBool,
  showControlsHint: sanitizeBool,
  cameraSensitivity: (v) => (typeof v === 'number' && Number.isFinite(v)
    ? Math.round(Math.min(2, Math.max(0.5, v)) * 20) / 20
    : null),
  invertCameraDrag: sanitizeBool,
  musicAlbum: sanitizeEnum(['A', 'B', 'C']),
};

const current = { ...DEFAULT_SETTINGS };
const listeners = new Set();

function storage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

function persist() {
  const s = storage();
  if (!s) return;
  try { s.setItem(STORE, JSON.stringify(current)); } catch {}
  try { s.setItem(LEGACY_CAST_STORE, current.castHintMode); } catch {}
}

function notify() {
  applyDocumentSettings();
  const snap = getSettings();
  for (const fn of listeners) fn(snap);
}

/** 根据色盲模式返回对应调色板 */
export function activePalette(mode = current.colorblind) {
  return COLORBLIND_PALETTES[mode] ?? COLORBLIND_PALETTES.none;
}

/** 将色盲滤镜 SVG 与文档数据属性同步到当前页面 */
export function applyDocumentSettings(doc = globalThis.document) {
  const root = doc?.documentElement;
  if (!root) return;
  if (typeof doc.createElementNS === 'function' && !doc.getElementById?.('hm-cvd-filters')) {
    const svg = doc.createElementNS(SVG_NS, 'svg');
    svg.id = 'hm-cvd-filters';
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
    const defs = doc.createElementNS(SVG_NS, 'defs');
    for (const [id, values] of Object.entries(COLORBLIND_MATRICES)) {
      const filter = doc.createElementNS(SVG_NS, 'filter');
      filter.id = `hm-cvd-${id}`;
      const matrix = doc.createElementNS(SVG_NS, 'feColorMatrix');
      matrix.setAttribute('type', 'matrix');
      matrix.setAttribute('color-interpolation-filters', 'sRGB');
      matrix.setAttribute('values', values);
      filter.appendChild(matrix);
      defs.appendChild(filter);
    }
    svg.appendChild(defs);
    (doc.body || root).appendChild(svg);
  }
  if (current.colorblind !== 'none') root.dataset.colorblind = current.colorblind;
  else delete root.dataset.colorblind;
  if (current.uiScale === 'large') root.dataset.uiScale = 'large';
  else delete root.dataset.uiScale;
  if (!current.screenFlash) root.dataset.noFlash = 'true';
  else delete root.dataset.noFlash;
  if (!current.liveMenu) root.dataset.liveMenu = 'off';
  else delete root.dataset.liveMenu;

  const pal = activePalette();
  for (const [id, color] of Object.entries(pal.elements)) root.style?.setProperty(`--el-${id}`, color);
  root.style?.setProperty('--cb-enemy', pal.enemyBar);
  root.style?.setProperty('--cb-ally', pal.allyBar);
  pal.seats.forEach((color, idx) => root.style?.setProperty(`--cb-seat-${idx + 1}`, color));
}

/** 从 localStorage 载入设置并兼容旧搓招位置存储 */
export function loadSettings() {
  Object.assign(current, DEFAULT_SETTINGS);
  const s = storage();
  let saved = null;
  try { saved = JSON.parse(s?.getItem(STORE) ?? 'null'); } catch {}
  if (saved && typeof saved === 'object') {
    for (const [key, fn] of Object.entries(SANITIZE)) {
      const clean = fn(saved[key]);
      if (clean !== null) current[key] = clean;
    }
  }
  if (!saved || SANITIZE.castHintMode(saved.castHintMode) === null) {
    try {
      const legacy = s?.getItem(LEGACY_CAST_STORE);
      if (legacy === 'cursor' || legacy === 'hero') current.castHintMode = legacy;
    } catch {}
  }
  applyDocumentSettings();
  return getSettings();
}

export const getSettings = () => ({ ...current });
export const getSetting = (key) => current[key];

/** 更新单项设置、持久化并广播变更 */
export function setSetting(key, value) {
  const fn = SANITIZE[key];
  if (!fn) return false;
  const clean = fn(value);
  if (clean === null) return false;
  if (current[key] === clean) return true;
  current[key] = clean;
  persist();
  notify();
  return true;
}

/** 恢复全部或指定分组的默认设置 */
export function resetSettings(keys) {
  const targets = Array.isArray(keys) ? keys : Object.keys(DEFAULT_SETTINGS);
  let changedAny = false;
  for (const key of targets) {
    if (!Object.hasOwn(DEFAULT_SETTINGS, key)) continue;
    if (current[key] !== DEFAULT_SETTINGS[key]) {
      current[key] = DEFAULT_SETTINGS[key];
      changedAny = true;
    }
  }
  if (changedAny) {
    persist();
    notify();
  }
  return getSettings();
}

/** 订阅设置变更 */
export function onSettingsChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

loadSettings();
