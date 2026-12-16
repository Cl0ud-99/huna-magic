import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(String(k), String(v)); },
    removeItem: (k) => { data.delete(k); },
    clear: () => { data.clear(); },
  };
}

globalThis.localStorage = memoryStorage();
const settingsMod = await import('../src/settings.js');
const {
  DEFAULT_SETTINGS,
  COLORBLIND_PALETTES,
  COLORBLIND_MATRICES,
  loadSettings,
  getSettings,
  getSetting,
  setSetting,
  resetSettings,
  onSettingsChange,
  activePalette,
} = settingsMod;
const { SETTINGS_CSS } = await import('../src/ui/settingsPanel.js');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test.beforeEach(() => {
  globalThis.localStorage.clear();
  loadSettings();
});

test('默认设置完整且符合预期默认值', () => {
  const s = getSettings();
  assert.deepEqual(s, DEFAULT_SETTINGS);
  assert.equal(getSetting('cameraShake'), 1);
  assert.equal(getSetting('colorblind'), 'none');
  assert.equal(getSetting('graphicsQuality'), 'balanced');
});

test('setSetting 校验非法值并对镜头灵敏度做区间夹紧与步进取整', () => {
  assert.equal(setSetting('cameraShake', 0.5), true);
  assert.equal(getSetting('cameraShake'), 0.5);
  assert.equal(setSetting('cameraShake', 0.8), false);
  assert.equal(getSetting('cameraShake'), 0.5);

  assert.equal(setSetting('cameraSensitivity', 5), true);
  assert.equal(getSetting('cameraSensitivity'), 2);
  assert.equal(setSetting('cameraSensitivity', 0.1), true);
  assert.equal(getSetting('cameraSensitivity'), 0.5);
  assert.equal(setSetting('cameraSensitivity', 1.24), true);
  assert.equal(getSetting('cameraSensitivity'), 1.25);
  assert.equal(setSetting('cameraSensitivity', Number.NaN), false);

  assert.equal(setSetting('colorblind', 'protanopia'), true);
  assert.equal(setSetting('colorblind', 'invalid'), false);
  assert.equal(getSetting('colorblind'), 'protanopia');

  assert.equal(setSetting('graphicsQuality', 'low'), true);
  assert.equal(setSetting('graphicsQuality', 'ultra'), false);
  assert.equal(setSetting('musicAlbum', 'B'), true);
  assert.equal(getSetting('musicAlbum'), 'B');
  assert.equal(setSetting('musicAlbum', 'C'), true);
  assert.equal(getSetting('musicAlbum'), 'C');
  assert.equal(setSetting('musicAlbum', 'D'), false);
  assert.equal(getSetting('musicAlbum'), 'C');
  assert.equal(setSetting('screenFlash', 'yes'), false);
  assert.equal(getSetting('screenFlash'), true);
  assert.equal(setSetting('unknownKey', 123), false);
});

test('localStorage 持久化、损坏 JSON 容错与旧版搓招配置双向兼容', () => {
  globalThis.localStorage.setItem('huna-magic.cast-hint', 'cursor');
  loadSettings();
  assert.equal(getSetting('castHintMode'), 'cursor');

  assert.equal(setSetting('colorblind', 'tritanopia'), true);
  assert.equal(setSetting('castHintMode', 'hero'), true);
  assert.equal(globalThis.localStorage.getItem('huna-magic.cast-hint'), 'hero');

  loadSettings();
  assert.equal(getSetting('colorblind'), 'tritanopia');
  assert.equal(getSetting('castHintMode'), 'hero');

  globalThis.localStorage.setItem('huna.settings.v1', '{broken-json');
  globalThis.localStorage.removeItem('huna-magic.cast-hint');
  loadSettings();
  assert.deepEqual(getSettings(), DEFAULT_SETTINGS);
});

test('resetSettings 支持局部与全部重置并正确触发变更订阅', () => {
  const seen = [];
  const off = onSettingsChange((snap) => seen.push(snap));

  setSetting('cameraShake', 0);
  setSetting('colorblind', 'deuteranopia');
  assert.equal(seen.length, 2);

  resetSettings(['cameraShake']);
  assert.equal(getSetting('cameraShake'), 1);
  assert.equal(getSetting('colorblind'), 'deuteranopia');
  assert.equal(seen.length, 3);

  resetSettings();
  assert.deepEqual(getSettings(), DEFAULT_SETTINGS);
  assert.equal(seen.length, 4);

  off();
  setSetting('liveMenu', false);
  assert.equal(seen.length, 4);
});

test('四种色盲模式调色板与 Daltonization 滤镜矩阵完整且行和为 1', () => {
  for (const mode of ['none', 'protanopia', 'deuteranopia', 'tritanopia']) {
    const pal = activePalette(mode);
    assert.ok(pal && COLORBLIND_PALETTES[mode] === pal);
    assert.equal(pal.seats.length, 4);
    assert.equal(new Set(Object.values(pal.elements)).size, 4, `${mode} distinct elements`);
    assert.notEqual(pal.enemyBar, pal.allyBar);
  }
  for (const mode of ['protanopia', 'deuteranopia', 'tritanopia']) {
    const nums = COLORBLIND_MATRICES[mode].trim().split(/\s+/).map(Number);
    assert.equal(nums.length, 20, `${mode} matrix length`);
    for (let r = 0; r < 4; r++) {
      const sum = nums.slice(r * 5, r * 5 + 5).reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(sum - 1) < 1e-6, `${mode} row ${r} sum=${sum}`);
    }
  }
});

test('色盲滤镜与字号样式覆盖全场景，且所有界面均提供设置入口', () => {
  for (const mode of ['protanopia', 'deuteranopia', 'tritanopia']) {
    assert.ok(
      SETTINGS_CSS.includes(`:root[data-colorblind="${mode}"] :is(#app canvas, #school canvas, #foyer .scenery)`),
      `${mode} covers battle, school, and menu scenery`,
    );
  }
  assert.ok(SETTINGS_CSS.includes('.hm-hpbar.foe .hm-hpbar-track i { background: repeating-linear-gradient('));
  assert.ok(SETTINGS_CSS.includes('.hm-bossbar i { background: repeating-linear-gradient('));
  assert.ok(SETTINGS_CSS.includes(':root[data-ui-scale="large"] #school'));
  assert.ok(SETTINGS_CSS.includes(':root[data-ui-scale="large"] .hm-set-card'));

  const schoolHtml = fs.readFileSync(path.join(ROOT, 'src/classroom/school.html'), 'utf8');
  const classroomPart = schoolHtml.split('<section id="atlas"')[0];
  const atlasPart = schoolHtml.split('<section id="atlas"')[1];
  assert.ok(classroomPart.includes('data-tool="settings"'), 'classroom header has settings entry');
  assert.ok(atlasPart.includes('data-tool="settings"'), 'atlas header has settings entry');

  const uiJs = fs.readFileSync(path.join(ROOT, 'src/ui.js'), 'utf8');
  assert.ok(uiJs.includes('data-act="settings"'), 'combat top-right bar has settings entry');
  assert.ok(uiJs.includes('onSettings:') && uiJs.includes('settingsPanel.open()'), 'pause menu and direct settings open same panel');

  const menuStyle = fs.readFileSync(path.join(ROOT, 'src/classroom/menu/style.css'), 'utf8');
  assert.ok(menuStyle.includes(':root[data-live-menu="off"] #foyer :is(.cat,.orbit-wheel,.shine)'));
});
