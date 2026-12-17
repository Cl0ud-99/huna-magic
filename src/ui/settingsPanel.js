// 统一游戏设置中心（糖纸手绘风）：画面 / 辅助（含色盲模式）/ 音频（原右上角混音器）/ 操控与改键。
// 打开期间在 window 捕获阶段拦下 keydown，游戏输入、菜单快捷键均不误触；支持局部「恢复本页默认」。
import { ACTIONS, ACTION_NAMES, getBinds, keyLabel, setBinding, resetBinds, onBindsChange } from '../keybinds.js';
import { defaults as AUDIO_DEFAULTS, mixLevels, setLevel, routeMedia } from '../audioMix.js';
import { clips } from '../studio/voices.js';
import { activePalette, getSettings, onSettingsChange, resetSettings, setSetting } from '../settings.js';
import { sticker } from './stickers.js';
import { playUiSound } from '../soundBank.js';

const FONT = `'HM Maiyuan', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif`;

const TABS = [
  ['display', '画面'],
  ['access', '辅助'],
  ['audio', '音频'],
  ['controls', '操控'],
];

const TAB_KEYS = {
  display: ['cameraShake', 'screenFlash', 'damageNumbers', 'graphicsQuality', 'liveMenu', 'showFps'],
  access: ['colorblind', 'uiScale', 'castHintMode', 'showBanter', 'showControlsHint'],
  controls: ['cameraSensitivity', 'invertCameraDrag'],
};

const CHANNELS = [
  ['master', '总音量'],
  ['music', '音乐'],
  ['effects', '音效'],
  ['voice', '语音'],
];

const segGroup = (key, label, items, desc = '') => `
  <div class="hm-set-row">
    <div class="hm-set-label"><b>${label}</b>${desc ? `<small>${desc}</small>` : ''}</div>
    <div class="hm-set-seg" role="group" aria-label="${label}">
      ${items.map(([val, text]) => `<button type="button" data-setting="${key}" data-val="${val}">${text}</button>`).join('')}
    </div>
  </div>`;

export const SETTINGS_CSS = `
:root[data-colorblind="protanopia"] :is(#app canvas, #school canvas, #foyer .scenery) { filter: url(#hm-cvd-protanopia); }
:root[data-colorblind="deuteranopia"] :is(#app canvas, #school canvas, #foyer .scenery) { filter: url(#hm-cvd-deuteranopia); }
:root[data-colorblind="tritanopia"] :is(#app canvas, #school canvas, #foyer .scenery) { filter: url(#hm-cvd-tritanopia); }
:root[data-colorblind] .hm-ui [data-seat="1"] { --seat: var(--cb-seat-1); }
:root[data-colorblind] .hm-ui [data-seat="2"] { --seat: var(--cb-seat-2); }
:root[data-colorblind] .hm-ui [data-seat="3"] { --seat: var(--cb-seat-3); }
:root[data-colorblind] .hm-ui [data-seat="4"] { --seat: var(--cb-seat-4); }
:root[data-colorblind] .hm-ui .hm-hpbar.ally .hm-hpbar-track i { background: var(--cb-ally); }
:root[data-colorblind] .hm-ui .hm-hpbar.foe .hm-hpbar-track i { background: repeating-linear-gradient(-45deg, rgba(255,255,255,.32) 0 4px, transparent 4px 8px), var(--cb-enemy); }
:root[data-colorblind] .hm-ui .hm-bossbar i { background: repeating-linear-gradient(-45deg, rgba(255,255,255,.26) 0 6px, transparent 6px 12px), var(--cb-enemy); }
:root[data-colorblind] .hm-ui .hm-pips i.on::before { background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--cb-ally) 45%, #fff), var(--cb-ally) 60%, color-mix(in srgb, var(--cb-ally) 72%, #000)); }
:root[data-colorblind] .hm-ui .hm-campaign-status.warning, :root[data-colorblind] .hm-ui .hm-bossbar b { color: var(--cb-enemy); }
:root[data-no-flash="true"] .hm-vignette, :root[data-no-flash="true"] .hm-warp { display: none !important; }
:root[data-ui-scale="large"] #school { font-size: clamp(16px, 1.38vw, 24px); }
:root[data-ui-scale="large"] #school #foyer .school-tools { font-size: clamp(13px, 1.16em, 24px); flex-wrap: wrap; max-width: calc(100vw - 24px); }
:root[data-ui-scale="large"] #classroom #hint { font-size: 1.06em; }
:root[data-ui-scale="large"] .hm-set-card { font-size: 16px; }
:root[data-ui-scale="large"] .hm-set-label b { font-size: 17px; }
:root[data-ui-scale="large"] .hm-set-label small,
:root[data-ui-scale="large"] .hm-set-kb-tip,
:root[data-ui-scale="large"] .hm-set-swatches { font-size: 13.5px; }
:root[data-ui-scale="large"] .hm-set-seg button,
:root[data-ui-scale="large"] .hm-set-btn,
:root[data-ui-scale="large"] .hm-set-tabs button,
:root[data-ui-scale="large"] .hm-set-kb-row span,
:root[data-ui-scale="large"] .hm-set-kb-row button { font-size: 15px; }
:root[data-ui-scale="large"] .hm-ui .hm-hero-tag b { font-size: clamp(12px,2vw,18px); }
:root[data-ui-scale="large"] .hm-ui .hm-wave-status b { font-size: clamp(15px,2.2vw,21px); }
:root[data-ui-scale="large"] .hm-ui .hm-wave-status small { font-size: clamp(12px,1.5vw,14px); }
:root[data-ui-scale="large"] .hm-ui .hm-dock-name { font-size: clamp(16px,2vw,19px); }
:root[data-ui-scale="large"] .hm-ui .hm-dock-hpnum { font-size: clamp(14px,1.6vw,16px); }
@media(max-width:760px){
  :root[data-ui-scale="large"] .hm-ui .hm-wave-status .hm-stages { display:none; }
}
:root[data-ui-scale="large"] .hm-ui .hm-float { font-size: 21px; }
:root[data-ui-scale="large"] .hm-ui .hm-float.big { font-size: 30px; }
:root[data-ui-scale="large"] .hm-ui .hm-banter [data-seat] { font-size: 18px; }
:root[data-ui-scale="large"] .hm-ui .hm-keys { font-size: 14px; }
:root[data-ui-scale="large"] .hm-ui .hm-cast-hint { scale: 1.14; }
:root[data-ui-scale="large"] .hm-ui .hm-pause-card { font-size: 17px; }

.hm-set { position: fixed; inset: 0; z-index: 80; display: grid; place-items: center;
  background: rgba(24, 14, 42, .62); backdrop-filter: blur(5px); font-synthesis: none; pointer-events: auto; }
.hm-set[hidden] { display: none; }
.hm-set-card { position: relative; display: flex; flex-direction: column; width: min(580px, calc(100vw - 24px)); max-height: calc(100dvh - 24px);
  box-sizing: border-box; border: 3px solid #30213f; border-radius: 26px; padding: 18px 20px 16px; color: #30213f;
  background: radial-gradient(#f3d8a7 1.4px, transparent 1.8px) 0 0/18px 18px, #fff9de;
  box-shadow: inset 0 -6px #f1c891, 0 6px #30213f, 0 18px 46px rgba(24, 12, 42, .48);
  font: 700 14px/1.4 ${FONT}; }
.hm-set-card *, .hm-set-card *::before, .hm-set-card *::after { box-sizing: border-box; }
.hm-set-head { display: flex; align-items: center; justify-content: center; position: relative; padding-bottom: 10px; }
.hm-set-head h2 { display: inline-flex; align-items: center; gap: .35em; margin: 0; font: 900 24px/1.15 ${FONT}; color: #30213f; letter-spacing: 2px; }
.hm-set-head h2 svg.hm-sticker { width: 1.25em; height: 1.25em; }
.hm-set-close { position: absolute; right: -4px; top: -4px; width: 34px; height: 34px; border-radius: 50%; border: 2px solid #30213f;
  background: #ff9689; color: #30213f; font: 900 20px/1 sans-serif; cursor: pointer; box-shadow: 0 2px #30213f;
  display: grid; place-items: center; padding: 0; }
.hm-set-close:hover { background: #ffb2a7; }
.hm-set-tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; padding: 5px; border-radius: 16px;
  background: #f4e1ba; border: 2px solid #30213f; margin-bottom: 12px; }
.hm-set-tabs button { border: 0; border-radius: 11px; padding: 7px 6px; cursor: pointer; font: 900 15px/1.2 ${FONT};
  color: #5e4466; background: transparent; transition: background .12s, transform .1s; }
.hm-set-tabs button:hover { background: #fff4cf; color: #30213f; }
.hm-set-tabs button[aria-selected="true"] { background: linear-gradient(#ffe894, #ffc44d); color: #30213f;
  box-shadow: 0 0 0 2px #30213f, 0 2px 0 2px #30213f; }
.hm-set-body { flex: 1; min-height: 0; overflow-y: auto; padding: 2px 4px 6px; scrollbar-width: thin; }
.hm-set-panel { display: grid; gap: 10px; }
.hm-set-panel[hidden] { display: none; }
.hm-set-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 12px;
  border-radius: 15px; background: #fffdf2; border: 2px solid #d9bc8c; }
.hm-set-label { display: grid; gap: 1px; min-width: 0; }
.hm-set-label b { font: 800 15px/1.25 ${FONT}; color: #30213f; }
.hm-set-label small { font: 600 12px/1.25 ${FONT}; color: #7a5c73; }
.hm-set-seg { display: inline-flex; flex-wrap: wrap; gap: 5px; justify-content: flex-end; }
.hm-set-seg button, .hm-set-btn { border: 2px solid #30213f; border-radius: 2em; padding: 5px 12px; min-height: 31px;
  cursor: pointer; font: 800 13px/1 ${FONT}; color: #30213f; background: #fff3d1; box-shadow: 0 2px #30213f; white-space: nowrap; }
.hm-set-seg button:hover, .hm-set-btn:hover { background: #ffe9aa; }
.hm-set-seg button[aria-pressed="true"], .hm-set-btn.primary, .hm-set-btn[aria-pressed="true"] {
  background: linear-gradient(#ffe894, #ffc64c); box-shadow: 0 2px #30213f, inset 0 1px #fffbe0; }
.hm-set-swatches { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 8px 12px;
  border-radius: 13px; background: #f8e8c8; border: 1.5px dashed #b98952; font-size: 12px; color: #5b435e; }
.hm-set-swatch { display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 2em;
  background: #fffdf4; border: 1.5px solid #30213f; font-weight: 800; }
.hm-set-swatch i { width: 12px; height: 12px; border-radius: 50%; border: 1.5px solid #30213f; display: inline-block; }
.hm-set-audio { display: grid; gap: 10px; padding: 12px 14px; border-radius: 15px; background: #fffdf2; border: 2px solid #d9bc8c; }
.hm-set-slider { display: grid; grid-template-columns: 3.6em 1fr 3.4em; align-items: center; gap: 10px; }
.hm-set-slider span { font: 800 14px/1 ${FONT}; }
.hm-set-slider input[type="range"] { width: 100%; min-width: 0; accent-color: #7c4996; cursor: pointer; height: 22px; }
.hm-set-slider output { text-align: right; font: 900 14px/1 ${FONT}; color: #67418c; font-variant-numeric: tabular-nums; }
.hm-set-range { display: flex; align-items: center; gap: 8px; min-width: 170px; }
.hm-set-range input[type="range"] { width: 120px; accent-color: #7c4996; cursor: pointer; }
.hm-set-range output { min-width: 3em; text-align: right; color: #67418c; font: 900 13px/1 ${FONT}; font-variant-numeric: tabular-nums; }
.hm-set-kb-wrap { padding: 10px 12px; border-radius: 15px; background: #fffdf2; border: 2px solid #d9bc8c; }
.hm-set-kb-tip { margin: 0 0 8px; font: 600 12px/1.35 ${FONT}; color: #7a5c73; }
.hm-set-kb-list { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 14px; }
.hm-set-kb-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }
.hm-set-kb-row span { white-space: nowrap; font-size: 13px; }
.hm-set-kb-row button { min-width: 72px; min-height: 30px; padding: 4px 10px; border: 2px solid #30213f; border-radius: 2em;
  cursor: pointer; font: 900 13px/1 ${FONT}; color: #30213f; background: #ffe9ba; box-shadow: 0 2px #30213f; }
.hm-set-kb-row button:hover { background: #ffd458; }
.hm-set-kb-row button.listening { background: #ffd458; animation: hmSetBlink .5s ease-in-out infinite alternate; }
@keyframes hmSetBlink { to { opacity: .48; } }
.hm-set-msg { min-height: 1.35em; margin: 8px 2px 6px; font: 800 13px/1.3 ${FONT}; color: #9c3d22; }
.hm-set-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; border-top: 1.5px dashed #c89658; padding-top: 10px; }
.hm-set-card button:focus-visible, .hm-set-card input:focus-visible { outline: 3px solid #f09d2c; outline-offset: 2px; }
@media (max-width: 520px) {
  .hm-set-card { padding: 14px 13px 13px; border-radius: 20px; }
  .hm-set-row { flex-direction: column; align-items: stretch; gap: 8px; }
  .hm-set-seg { justify-content: flex-start; }
  .hm-set-range { width: 100%; justify-content: space-between; }
  .hm-set-range input[type="range"] { flex: 1; }
  .hm-set-kb-list { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) { .hm-set-kb-row button.listening { animation: none; } }
`;

/** 确保全局设置样式表存在并位于 <head> 末尾，优先覆盖基础 HUD / 糖纸配色 */
export function ensureSettingsStyle(doc = globalThis.document) {
  const head = doc?.head;
  if (!head || typeof doc.createElement !== 'function') return null;
  let style = doc.getElementById?.('hm-settings-css');
  if (!style) {
    style = doc.createElement('style');
    style.id = 'hm-settings-css';
    style.textContent = SETTINGS_CSS;
  }
  head.appendChild(style);
  return style;
}

export function createSettingsPanel(root, options = {}) {
  ensureSettingsStyle(root?.ownerDocument ?? globalThis.document);
  const el = document.createElement('div');
  el.className = 'hm-set';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'hm-set-title');
  el.innerHTML = `<div class="hm-set-card">
    <div class="hm-set-head">
      <h2 id="hm-set-title">${sticker('settings')}游戏设置</h2>
      <button type="button" class="hm-set-close" data-set-act="done" aria-label="关闭">×</button>
    </div>
    <div class="hm-set-tabs" role="tablist" aria-label="设置分类">
      ${TABS.map(([id, name], i) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${i === 0}">${name}</button>`).join('')}
    </div>
    <div class="hm-set-body">
      <div class="hm-set-panel" role="tabpanel" data-panel="display">
        ${segGroup('cameraShake', '镜头抖动', [['0', '关闭'], ['0.5', '柔和'], ['1', '标准']], '爆炸与重击时的震屏幅度')}
        ${segGroup('screenFlash', '受击闪红与屏闪', [['true', '开'], ['false', '关']], '低血红边提醒与开战法阵闪光')}
        ${segGroup('damageNumbers', '伤害飘字', [['true', '开'], ['false', '关']], '命中目标头顶显示伤害数字')}
        ${segGroup('graphicsQuality', '画面质量', [['low', '流畅'], ['balanced', '均衡'], ['high', '精致']], '实时调节渲染分辨率与实时阴影')}
        ${segGroup('liveMenu', '主菜单动态壁纸', [['true', '开'], ['false', '关']], '关闭后静止省电、保留海报构图')}
        ${segGroup('showFps', '显示帧率 FPS', [['false', '关'], ['true', '开']], '左下角显示实时帧率（战斗中含渲染统计）')}
      </div>
      <div class="hm-set-panel" role="tabpanel" data-panel="access" hidden>
        ${segGroup('colorblind', '色盲模式', [['none', '关闭'], ['protanopia', '红色盲'], ['deuteranopia', '绿色盲'], ['tritanopia', '蓝色盲']], '全局色觉滤镜矫正，并切换高辨识元素与敌我斜纹血条')}
        <div class="hm-set-swatches" aria-live="polite"></div>
        ${segGroup('uiScale', '界面字号', [['normal', '标准'], ['large', '大号']], '放大界面、血条名牌、波次提示与吐槽文字')}
        ${segGroup('castHintMode', '搓招提示位置', [['hero', '跟人物'], ['cursor', '跟光标']], '已装填元素与可合成法术预览位置')}
        ${segGroup('showBanter', '战斗吐槽气泡', [['true', '开'], ['false', '关']], '队友互坑与击杀时的对话气泡')}
        ${segGroup('showControlsHint', '开局操作提示', [['true', '开'], ['false', '关']], '开战时底部展示键位小抄（H 键仍可呼出）')}
      </div>
      <div class="hm-set-panel" role="tabpanel" data-panel="audio" hidden>
        <div class="hm-set-row">
          <div class="hm-set-label"><b>全局声音</b><small>与右上角静音喇叭保持同步</small></div>
          <div class="hm-set-seg">
            <button type="button" data-set-mute="false">开启声音</button>
            <button type="button" data-set-mute="true">已静音</button>
          </div>
        </div>
        <div class="hm-set-audio">
          ${CHANNELS.map(([id, label]) => `<label class="hm-set-slider"><span>${label}</span><input type="range" min="0" max="100" data-audio="${id}" aria-label="${label}"><output></output></label>`).join('')}
        </div>
        ${segGroup('musicAlbum', '全局战斗原声', [['A', '卡通管弦'], ['B', '街机电子'], ['C', '国风游园']], '全局生效：所有战斗地图、首领战与结算配乐同步切换')}
        <div class="hm-set-row">
          <div class="hm-set-label"><b>角色语音试听</b><small>按当前总音量与语音比例试听</small></div>
          <button type="button" class="hm-set-btn primary" data-set-act="sample">试听语音</button>
        </div>
      </div>
      <div class="hm-set-panel" role="tabpanel" data-panel="controls" hidden>
        <div class="hm-set-row">
          <div class="hm-set-label"><b>镜头拖动灵敏度</b><small>按住鼠标中键左右拖动旋转视角的速度</small></div>
          <div class="hm-set-range">
            <input type="range" min="50" max="200" step="10" data-setting-range="cameraSensitivity" aria-label="镜头拖动灵敏度">
            <output></output>
          </div>
        </div>
        ${segGroup('invertCameraDrag', '反转中键旋转', [['false', '关'], ['true', '开']], '向左拖改为视角向左旋转')}
        <div class="hm-set-kb-wrap">
          <p class="hm-set-kb-tip">点一下想改的键，再按新键（Esc 取消）。撞键了就两边互换；方向键永远能走路。</p>
          <div class="hm-set-kb-list">${ACTIONS.map(([id, name]) => `<div class="hm-set-kb-row"><span>${name}</span><button type="button" data-kb="${id}"></button></div>`).join('')}</div>
        </div>
      </div>
    </div>
    <p class="hm-set-msg" role="status" aria-live="polite"></p>
    <div class="hm-set-foot">
      <button type="button" class="hm-set-btn" data-set-act="reset">恢复本页默认</button>
      <button type="button" class="hm-set-btn primary" data-set-act="done">完成</button>
    </div>
  </div>`;
  root.appendChild(el);

  const tabs = [...el.querySelectorAll('[role="tab"]')];
  const panels = [...el.querySelectorAll('[data-panel]')];
  const msg = el.querySelector('.hm-set-msg');
  const swatchBox = el.querySelector('.hm-set-swatches');
  const segBtns = [...el.querySelectorAll('[data-setting]')];
  const muteBtns = [...el.querySelectorAll('[data-set-mute]')];
  const audioSliders = [...el.querySelectorAll('[data-audio]')];
  const sensSlider = el.querySelector('[data-setting-range="cameraSensitivity"]');
  const kbBtns = [...el.querySelectorAll('[data-kb]')];
  const btnOf = (id) => kbBtns.find((b) => b.dataset.kb === id);

  const sample = typeof Audio === 'function' ? new Audio() : null;
  if (sample) {
    sample.onplaying = () => options.onVoiceDuck?.(true);
    sample.onended = sample.onpause = sample.onerror = () => options.onVoiceDuck?.(false);
  }

  let activeTab = 'display';
  let capturing = null;
  let opener = null;

  const say = (text) => { msg.textContent = text; };

  function setTab(next) {
    if (!TABS.some(([id]) => id === next)) return;
    capturing = null;
    activeTab = next;
    for (const t of tabs) t.setAttribute('aria-selected', String(t.dataset.tab === next));
    for (const p of panels) p.hidden = p.dataset.panel !== next;
    say('');
    sync();
  }

  function renderSwatches(mode) {
    const pal = activePalette(mode);
    const items = [
      ['火', pal.elements.fire],
      ['水', pal.elements.water],
      ['雷', pal.elements.lightning],
      ['石', pal.elements.rock],
      ['友方', pal.allyBar],
      ['敌方', pal.enemyBar],
    ];
    swatchBox.innerHTML = `<span>当前色板：</span>${items.map(([name, color]) => `<span class="hm-set-swatch"><i style="background:${color}"></i>${name}</span>`).join('')}`;
  }

  function sync() {
    const s = getSettings();
    for (const b of segBtns) {
      b.setAttribute('aria-pressed', String(String(s[b.dataset.setting]) === b.dataset.val));
    }
    if (sensSlider) {
      const pct = Math.round(s.cameraSensitivity * 100);
      sensSlider.value = String(pct);
      sensSlider.nextElementSibling.value = `${pct}%`;
    }
    renderSwatches(s.colorblind);

    const muted = Boolean(options.getMuted?.());
    for (const b of muteBtns) {
      b.setAttribute('aria-pressed', String((b.dataset.setMute === 'true') === muted));
    }
    const levels = mixLevels();
    for (const sl of audioSliders) {
      sl.value = String(levels[sl.dataset.audio]);
      sl.nextElementSibling.value = `${sl.value}%`;
    }

    const binds = getBinds();
    for (const btn of kbBtns) {
      const id = btn.dataset.kb;
      const on = capturing === id;
      btn.textContent = on ? '按下新按键…' : keyLabel(binds[id]);
      btn.classList.toggle('listening', on);
      btn.setAttribute('aria-label', `${ACTION_NAMES[id]}：${keyLabel(binds[id])}${on ? '，正在等待新按键' : '，点击后按下新按键'}`);
    }
  }

  function parseSettingValue(raw) {
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    const num = Number(raw);
    return raw !== '' && Number.isFinite(num) ? num : raw;
  }

  function resetCurrentTab() {
    capturing = null;
    if (activeTab === 'audio') {
      for (const [channel, val] of Object.entries(AUDIO_DEFAULTS)) setLevel(channel, val);
      resetSettings(['musicAlbum']);
      if (options.getMuted?.()) options.onToggleMute?.(false);
      say('已恢复默认音量与配乐');
    } else if (activeTab === 'controls') {
      resetSettings(TAB_KEYS.controls);
      resetBinds();
      say('已恢复默认操控与按键');
    } else {
      resetSettings(TAB_KEYS[activeTab]);
      say(activeTab === 'display' ? '已恢复画面默认设置' : '已恢复辅助默认设置');
    }
    sync();
  }

  function onKey(e) {
    if (el.hidden) return;
    e.stopPropagation();
    if (!capturing) {
      if (e.code === 'Escape') { e.preventDefault(); close(); return; }
      if (document.activeElement?.getAttribute('role') === 'tab' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
        e.preventDefault();
        const idx = tabs.findIndex((t) => t.dataset.tab === activeTab);
        const next = tabs[(idx + (e.code === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length];
        setTab(next.dataset.tab);
        next.focus();
      }
      return;
    }
    e.preventDefault();
    if (e.repeat || !e.code) return;
    const id = capturing;
    if (e.code === 'Escape') { capturing = null; say('已取消'); sync(); btnOf(id)?.focus(); return; }
    const r = setBinding(id, e.code);
    if (!r.ok) { playUiSound('conflict', options.getMuted?.()); say(`「${keyLabel(e.code)}」是系统按键，占不了，换一个吧`); return; }
    playUiSound('bind', options.getMuted?.());
    capturing = null;
    const now = getBinds();
    say(r.swapped
      ? `${ACTION_NAMES[id]}改为 ${keyLabel(now[id])}，${ACTION_NAMES[r.swapped]}换成了 ${keyLabel(now[r.swapped])}`
      : `${ACTION_NAMES[id]}改为 ${keyLabel(now[id])}`);
    sync();
    btnOf(id)?.focus();
  }

  function open(tab) {
    if (tab) setTab(tab);
    if (!el.hidden) return;
    opener = document.activeElement;
    capturing = null;
    say('');
    sync();
    el.hidden = false;
    options.onChange?.(true);
    window.addEventListener('keydown', onKey, true);
    (tabs.find((t) => t.dataset.tab === activeTab) || tabs[0])?.focus({ preventScroll: true });
  }

  function close() {
    if (el.hidden) return;
    capturing = null;
    sample?.pause();
    el.hidden = true;
    window.removeEventListener('keydown', onKey, true);
    options.onChange?.(false);
    if (opener?.isConnected) opener.focus?.({ preventScroll: true });
    opener = null;
  }

  el.addEventListener('click', (e) => {
    const uiMuted = !!options.getMuted?.();
    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) { playUiSound('page', uiMuted); setTab(tabBtn.dataset.tab); return; }

    const setBtn = e.target.closest('[data-setting]');
    if (setBtn) {
      const nextVal = parseSettingValue(setBtn.dataset.val);
      playUiSound(typeof nextVal === 'boolean' ? (nextVal ? 'switchOn' : 'switchOff') : 'select', uiMuted);
      setSetting(setBtn.dataset.setting, nextVal);
      sync();
      return;
    }

    const muteBtn = e.target.closest('[data-set-mute]');
    if (muteBtn) {
      const wantMute = muteBtn.dataset.setMute === 'true';
      if (Boolean(options.getMuted?.()) !== wantMute) options.onToggleMute?.(wantMute);
      if (!wantMute) playUiSound('switchOn', false);
      sync();
      return;
    }

    const kbBtn = e.target.closest('[data-kb]');
    if (kbBtn) {
      playUiSound('select', uiMuted);
      capturing = kbBtn.dataset.kb;
      say(`按下「${ACTION_NAMES[capturing]}」的新按键，Esc 取消`);
      sync();
      return;
    }

    const actBtn = e.target.closest('[data-set-act]');
    if (!actBtn) return;
    const act = actBtn.dataset.setAct;
    if (act === 'done') { playUiSound('back', uiMuted); close(); }
    else if (act === 'reset') { playUiSound('select', uiMuted); resetCurrentTab(); }
    else if (act === 'sample' && sample && clips.heartSugar) {
      if (options.getMuted?.()) options.onToggleMute?.(false);
      sample.src = clips.heartSugar.url;
      sample.volume = 0.64;
      routeMedia(sample, 'heartSugar');
      sample.play().catch(() => options.onVoiceDuck?.(false));
      sync();
    }
  });

  el.addEventListener('input', (e) => {
    const sl = e.target;
    if (sl.dataset.audio) {
      setLevel(sl.dataset.audio, sl.valueAsNumber);
      sl.nextElementSibling.value = `${sl.value}%`;
    } else if (sl.dataset.settingRange) {
      setSetting(sl.dataset.settingRange, sl.valueAsNumber / 100);
      sl.nextElementSibling.value = `${sl.value}%`;
    }
  });

  el.addEventListener('change', (e) => {
    if (e.target?.dataset?.audio) playUiSound('slider', options.getMuted?.());
  });

  el.addEventListener('pointerdown', (e) => { if (e.target === el) { e.preventDefault(); close(); } });

  onBindsChange(sync);
  onSettingsChange(sync);
  return { open, close, sync, get isOpen() { return !el.hidden; } };
}
