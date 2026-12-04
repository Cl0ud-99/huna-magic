// Local stack: normal HUD (<=12), debug (20), menu/results (30), book (50).
import { SCREEN_CSS } from './screenStyle.js';
import { COMBAT_CSS } from './combatStyle.js';
import { RESPONSIVE_CSS } from './responsiveStyle.js';

export const CSS = `
.hm-ui { --hm-robe: #24348c; --hm-ink: #191530; --hm-glass: #fffdf6; --hm-gold: #f2c14e; --hm-stone: #d3c6ae;
  --hm-potion: #7dff6a; --hm-muted: #61566c; position: fixed; inset: 0; pointer-events: none; z-index: 10; user-select: none;
  font: 12px/1.4 "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; color: var(--hm-ink); }
.hm-ui, .hm-ui *, .hm-ui *::before, .hm-ui *::after { box-sizing: border-box; }
.hm-glass { background: rgba(255,253,246,.92); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
  box-shadow: 0 2px 12px rgba(40,60,120,.12); }
.hm-title { position: absolute; z-index: 10; top: 14px; left: 50%; transform: translateX(-50%); display: flex; align-items: center;
  gap: 8px; padding: 5px 14px 5px 6px; border-radius: 999px; white-space: nowrap; transition: opacity .3s; }
.hm-title b { font-size: 14px; letter-spacing: 3px; color: var(--hm-robe); }
.hm-title i { font-style: normal; font-size: 11px; color: var(--hm-muted); }
.hm-badge { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; color: var(--hm-gold); font-size: 12px;
  background: var(--hm-robe); }
.hm-keys { position: absolute; z-index: 10; left: 14px; bottom: 14px; padding: 8px 10px; border-radius: 12px; display: grid; gap: 5px; }
.hm-keys div { display: flex; align-items: center; gap: 3px; }
.hm-keys span { margin: 0 7px 0 2px; }
.hm-ui kbd { display: inline-grid; place-items: center; flex-shrink: 0; min-width: 18px; height: 18px; padding: 0 4px;
  border-radius: 5px; background: #fffdf6; border-bottom: 2px solid #b5aac5; color: var(--hm-ink); font: 700 11px/1 ui-monospace, Consolas, monospace; }
.hm-ui kbd.w { font-family: inherit; }
.hm-ui kbd.el { background: var(--c); color: var(--hm-ink); border-bottom-color: rgba(25,21,48,.3); }
.hm-dim { color: var(--hm-muted); opacity: 1; }
.hm-debug { position: absolute; z-index: 20; top: 14px; right: 14px; display: flex; gap: 6px; pointer-events: auto; }
.hm-debug button, .hm-btn { display: flex; align-items: center; gap: 5px; padding: 4px 6px 4px 10px; border: none; border-radius: 999px;
  font: 600 11px/1.2 "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; color: var(--hm-ink); cursor: pointer;
  background: rgba(255,253,246,.95); backdrop-filter: blur(8px); box-shadow: 0 1px 8px rgba(40,60,120,.14); transition: background .15s, transform .15s; }
.hm-debug button:hover { background: #fff; transform: translateY(-1px); }
.hm-debug button:active { transform: translateY(1px) scale(.97); }
.hm-debug button.mute { padding: 4px 10px; }
.hm-floaters { position: absolute; z-index: 9; inset: 0; overflow: hidden; }
.hm-float { position: absolute; left: 0; top: 0; white-space: nowrap; font: 900 17px/1 "PingFang SC", "Microsoft YaHei", sans-serif;
  -webkit-text-stroke: 4px rgba(40,30,60,.85); paint-order: stroke fill; letter-spacing: 1px; will-change: transform, opacity; }
.hm-float.big { font-size: 26px; -webkit-text-stroke-width: 6px; }
.hm-bubble { position: absolute; left: 0; top: 0; display: none; max-width: 220px; padding: 7px 12px; border-radius: 14px; background: #fffdf6;
  color: #3a2a1a; font: 700 13px/1.35 "PingFang SC", "Microsoft YaHei", sans-serif; box-shadow: 0 3px 0 #e2c9a2, 0 6px 16px rgba(60,40,20,.25); white-space: nowrap; }
.hm-bubble::after { content: ''; position: absolute; left: 50%; bottom: -8px; margin-left: -7px; border: 8px solid transparent; border-bottom: 0; border-top-color: #fffdf6; }
.hm-bubble.dean { background: #f3e8ff; color: #3b1d5e; box-shadow: 0 3px 0 #c6a8ea, 0 6px 16px rgba(60,20,90,.3); }
.hm-bubble.dean::after { border-top-color: #f3e8ff; }
.hm-combo { position: absolute; z-index: 10; left: 50%; bottom: 22px; transform: translateX(-50%); padding: 6px 16px; border-radius: 999px; font-weight: 800;
  font-size: 14px; letter-spacing: 1px; visibility: hidden; opacity: 0; transition: opacity .15s, transform .15s; white-space: nowrap; }
.hm-combo.on { visibility: visible; opacity: 1; transform: translateX(-50%) translateY(-4px); }
.hm-combo small { font-weight: 500; color: var(--hm-muted); margin-left: 6px; font-size: 12px; }
${SCREEN_CSS}
${COMBAT_CSS}
${RESPONSIVE_CSS}
`;
