// 层级：受伤泛红 (8)、漂浮字 (9)、常规 HUD (<=12)、调试 (20)、菜单 / 结算 (30)、图鉴 (50)。
// 游戏风：不透明纸底 + 墨色粗描边 + 硬投影。描边用 box-shadow 画，不改变盒子尺寸（布局回归按盒子尺寸检查）。
import { SCREEN_CSS } from './screenStyle.js';
import { COMBAT_CSS } from './combatStyle.js';
import { RESPONSIVE_CSS } from './responsiveStyle.js';
import { MENU_CSS } from './menuStyle.js';
import { THEME_CSS } from './themeStyle.js';
import { BOOK_CSS } from './bookStyle.js';

const FONT = `'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif`;

export const CSS = `
.hm-ui { --hm-robe: #24348c; --hm-ink: #191530; --hm-paper: #fff6e3; --hm-glass: #fff6e3; --hm-gold: #f2c14e; --hm-stone: #d3c6ae;
  --hm-potion: #7dff6a; --hm-muted: #5b4f68; --hm-line: 0 0 0 2px var(--hm-ink); --hm-drop: 0 4px 0 2px var(--hm-ink);
  position: fixed; inset: 0; pointer-events: none; z-index: 10; user-select: none;
  font: 700 12px/1.4 ${FONT}; color: var(--hm-ink); }
.hm-ui, .hm-ui *, .hm-ui *::before, .hm-ui *::after { box-sizing: border-box; }
.hm-glass { background: var(--hm-paper); box-shadow: var(--hm-line), var(--hm-drop); }
.hm-title { display: none; }
.hm-keys { position: absolute; z-index: 10; left: 50%; bottom: 94px; transform: translateX(-50%); width: max-content;
  max-width: calc(100% - 24px); padding: 8px 12px; border-radius: 14px; display: grid; gap: 6px; transition: opacity .3s, visibility .3s; }
.hm-keys.off, .hm-ui.hm-has-rescue .hm-keys { visibility: hidden; opacity: 0; }
.hm-keys div { display: flex; flex-wrap: wrap; align-items: center; gap: 3px; row-gap: 6px; }
.hm-keys span { margin: 0 8px 0 2px; }
.hm-ui kbd { display: inline-grid; place-items: center; flex-shrink: 0; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 6px;
  background: #fff; box-shadow: 0 0 0 1.5px var(--hm-ink), 0 2px 0 1.5px var(--hm-ink); color: var(--hm-ink); font: 900 11px/1 ui-monospace, Consolas, monospace; }
.hm-ui kbd.w { font-family: inherit; }
.hm-ui kbd.el { background: var(--c); }
.hm-dim { color: var(--hm-muted); }
.hm-debug { position: absolute; z-index: 20; top: 14px; right: 14px; display: flex; gap: 6px; pointer-events: auto; }
.hm-debug button, .hm-btn { display: flex; align-items: center; gap: 5px; padding: 4px 6px 4px 10px; border: none; border-radius: 999px;
  font: 800 11px/1.2 ${FONT}; color: var(--hm-ink); cursor: pointer; background: var(--hm-paper);
  box-shadow: var(--hm-line), 0 3px 0 2px var(--hm-ink); transition: transform .12s, box-shadow .12s; }
.hm-debug button:hover, .hm-btn:hover { background: #fff; transform: translateY(-1px); }
.hm-debug button:active, .hm-btn:active { transform: translateY(2px); box-shadow: var(--hm-line), 0 1px 0 2px var(--hm-ink); }
.hm-debug button.mute { padding: 4px 10px; }
.hm-vignette { position: absolute; z-index: 8; inset: 0; opacity: 0;
  background: radial-gradient(ellipse 72% 68% at center, rgba(255,40,70,0) 50%, rgba(214,18,48,.42) 80%, rgba(176,8,36,.82) 100%); }
.hm-vignette.hit { animation: hmHit .5s ease-out; }
.hm-vignette.low { animation: hmLow 1s ease-in-out infinite alternate; }
.hm-vignette.low.hit { animation: hmHit .5s ease-out, hmLow 1s .5s ease-in-out infinite alternate; }
@keyframes hmHit { from { opacity: 1; } to { opacity: 0; } }
@keyframes hmLow { from { opacity: .22; } to { opacity: .6; } }
.hm-floaters { position: absolute; z-index: 9; inset: 0; overflow: hidden; }
.hm-hpbars { position: absolute; z-index: 9; inset: 0; overflow: hidden; }
.hm-hpbar { position: absolute; left: 0; top: 0; display: none; text-align: center; will-change: transform; }
.hm-hpbar b { display: block; margin: 0 auto 3px; font: 900 11px/1 ${FONT}; color: #fff; white-space: nowrap;
  -webkit-text-stroke: 3px var(--hm-ink); paint-order: stroke fill; letter-spacing: .5px; }
.hm-hpbar b:empty { display: none; }
.hm-hpbar.down b { color: var(--hm-gold); font-size: 12px; }
.hm-hpbar-track { position: relative; width: 46px; height: 8px; margin: 0 auto; border-radius: 5px; background: #3a2f4a;
  box-shadow: 0 0 0 2px var(--hm-ink); overflow: hidden; }
.hm-hpbar.me .hm-hpbar-track { width: 60px; height: 10px; box-shadow: 0 0 0 2px var(--hm-ink), 0 0 0 4px var(--hm-gold); }
.hm-hpbar.foe .hm-hpbar-track { width: 34px; height: 6px; }
.hm-hpbar-track i { display: block; height: 100%; width: 100%; background: #5fd35a; transition: width .15s; }
.hm-hpbar.foe .hm-hpbar-track i { background: #ff4d61; }
.hm-hpbar.bld .hm-hpbar-track { width: 54px; height: 7px; }
.hm-hpbar.bld .hm-hpbar-track i { background: #e0a83e; }
.hm-edges { position: absolute; z-index: 11; inset: 0; overflow: hidden; }
.hm-edge { position: absolute; left: 0; top: 0; display: none; width: 0; height: 0; will-change: transform; }
.hm-edge-dir { position: absolute; left: 0; top: 0; width: 0; height: 0; transform-origin: 0 0; }
.hm-edge-dir::after { content: ''; position: absolute; left: 21px; top: -10px; border: 10px solid transparent; border-right: 0;
  border-left: 14px solid var(--hm-ink); }
.hm-edge-tag { position: absolute; left: 0; top: 0; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%;
  display: grid; place-items: center; background: #ffd84d; box-shadow: 0 0 0 2.5px var(--hm-ink), 0 3px 0 2.5px var(--hm-ink);
  animation: hmEdgePulse .7s ease-in-out infinite alternate; }
.hm-edge-tag b { font: 900 13px/1 ${FONT}; color: var(--hm-ink); white-space: nowrap; }
.hm-edge small { position: absolute; left: 0; top: 27px; transform: translateX(-50%); white-space: nowrap; font: 900 11px/1 ${FONT};
  color: #fff; -webkit-text-stroke: 3px var(--hm-ink); paint-order: stroke fill; }
@keyframes hmEdgePulse { to { transform: scale(1.12); } }
.hm-hpbar.low .hm-hpbar-track i { background: #ffb02e; animation: hmBlink .45s ease-in-out infinite alternate; }
.hm-hpbar.down .hm-hpbar-track { width: 56px; background: #6b6478; }
.hm-hpbar.down .hm-hpbar-track i { background: var(--hm-gold); transition: none; }
.hm-hpbar-track::after { content: ''; position: absolute; inset: 0; pointer-events: none;
  background: repeating-linear-gradient(90deg, transparent 0 calc(100% / var(--n, 5) - 1.5px), var(--hm-ink) calc(100% / var(--n, 5) - 1.5px) calc(100% / var(--n, 5))); }
.hm-hpbar.down .hm-hpbar-track::after { display: none; }
/* 石甲护盾：血条外圈换成亮蓝描边 + 下面一根亮蓝进度条，最后 1.5 秒闪烁 */
.hm-hpbar.shielded .hm-hpbar-track { box-shadow: 0 0 0 2px var(--hm-ink), 0 0 0 4px #7cc8ff, 0 0 10px 3px rgba(124,200,255,.7); }
.hm-hpbar-shield { display: none; width: 50px; height: 6px; margin: 4px auto 0; border-radius: 4px; overflow: hidden; background: #1c2436;
  box-shadow: 0 0 0 2px var(--hm-ink), 0 0 8px 2px rgba(124,200,255,.8); }
.hm-hpbar.shielded .hm-hpbar-shield { display: block; }
.hm-hpbar.me .hm-hpbar-shield { width: 64px; height: 7px; }
.hm-hpbar-shield i { display: block; height: 100%; width: 100%; background: linear-gradient(#f4fbff, #7cc8ff 55%, #3d8fe0); transition: width .15s; }
.hm-hpbar.shield-low .hm-hpbar-shield i { animation: hmBlink .3s ease-in-out infinite alternate; }
.hm-float { position: absolute; left: 0; top: 0; white-space: nowrap; font: 900 18px/1 ${FONT};
  -webkit-text-stroke: 5px var(--hm-ink); paint-order: stroke fill; letter-spacing: 1px; will-change: transform, opacity; }
.hm-float.big { font-size: 26px; -webkit-text-stroke-width: 7px; }
.hm-bubble { position: absolute; left: 0; top: 0; display: none; max-width: 220px; padding: 7px 12px; border-radius: 14px; background: #fff;
  color: var(--hm-ink); font: 800 13px/1.35 ${FONT}; box-shadow: var(--hm-line), var(--hm-drop); white-space: nowrap; }
.hm-bubble::after { content: ''; position: absolute; left: 50%; bottom: -10px; margin-left: -7px; border: 8px solid transparent; border-bottom: 0; border-top-color: var(--hm-ink); }
.hm-bubble.dean { background: #f3e8ff; color: #3b1d5e; }
.hm-combo { position: absolute; z-index: 10; left: 50%; bottom: 16px; transform: translateX(-50%); display: flex; align-items: center; gap: 8px; width: max-content;
  height: 68px; max-width: calc(100% - 24px); padding: 0 18px 0 10px; border-radius: 24px; background: var(--hm-paper);
  box-shadow: 0 0 0 2.5px var(--hm-ink), 0 5px 0 2.5px var(--hm-ink); visibility: hidden; opacity: 0; transition: opacity .2s, box-shadow .2s; }
.hm-ui.hm-in-game .hm-combo { visibility: visible; opacity: 1; }
.hm-combo.ready { background: #fff1c2; box-shadow: 0 0 0 2.5px var(--hm-ink), 0 5px 0 2.5px var(--hm-ink), 0 0 0 8px rgba(242,193,78,.6); }
.hm-slot { position: relative; flex: 0 0 48px; width: 48px; height: 48px; border-radius: 50%; display: grid; place-items: center;
  background: var(--c); box-shadow: inset 0 -6px 0 rgba(25,21,48,.22), 0 0 0 2.5px var(--hm-ink); }
.hm-slot b { font: 900 21px/1 ${FONT}; color: #fff; -webkit-text-stroke: 5px var(--hm-ink); paint-order: stroke fill; }
.hm-slot i { position: absolute; right: -5px; bottom: -4px; min-width: 20px; height: 20px; padding: 0 4px; border-radius: 10px; background: #fff;
  box-shadow: 0 0 0 2px var(--hm-ink); font: 900 11px/20px ${FONT}; text-align: center; color: var(--hm-ink); }
.hm-slot i:empty { display: none; }
.hm-slot.empty { background: rgba(25,21,48,.06); box-shadow: inset 0 0 0 2.5px rgba(25,21,48,.28); }
.hm-slot.empty b { color: rgba(25,21,48,.3); -webkit-text-stroke: 0; }
.hm-combo.pop .hm-slot:not(.empty) { animation: hmSlotPop .24s ease-out; }
@keyframes hmSlotPop { 0% { transform: scale(.55); } 65% { transform: scale(1.15); } 100% { transform: scale(1); } }
.hm-spell-now { display: grid; gap: 3px; min-width: 0; margin-left: 6px; }
.hm-spell-now b { font: 900 19px/1.15 ${FONT}; color: var(--hm-robe); letter-spacing: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hm-combo.ready .hm-spell-now b { color: #b4321f; }
.hm-spell-now small { font: 700 12px/1.3 ${FONT}; color: var(--hm-muted); }
.hm-spell-now em { display: inline-block; margin-right: 3px; padding: 0 5px; border-radius: 6px; font-style: normal; font-weight: 900; color: #fff; background: var(--hm-ink); }
${SCREEN_CSS}
${COMBAT_CSS}
${RESPONSIVE_CSS}
${MENU_CSS}
${THEME_CSS}
${BOOK_CSS}
`;
