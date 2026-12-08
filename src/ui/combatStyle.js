// 战斗 HUD：血量 / 波次 / Boss 条 / 救援提示。描边用 box-shadow 画，盒子尺寸与旧版一致。
export const COMBAT_CSS = `
.hm-combat-hud { position: absolute; inset: 0; z-index: 12; display: none; pointer-events: none; }
.hm-combat-hud.show { display: block; }
/* 头顶已有血条：左上角只留一列紧凑的队伍状态，方便看不在画面里的队友 */
.hm-vitals { position: absolute; top: 14px; left: 14px; width: 132px; }
.hm-hearts { display: grid; gap: 4px; }
.hm-hearts [data-hero] { padding: 3px 8px; border-radius: 10px; color: var(--hm-ink); font-weight: 900; font-size: 11px; line-height: 16px;
  background: var(--hm-paper); box-shadow: var(--hm-line), 0 2px 0 2px var(--hm-ink); }
.hm-hearts [data-hero="master"] { background: #ffe7a6; }
.hm-hearts span { float: right; color: #e5304d; letter-spacing: 0; font-size: 11px; text-shadow: 0 1px 0 var(--hm-ink); }
.hm-hearts .down { background: #d8d0c3; color: #5b5364; }
.hm-hearts .down span { color: #8a8094; text-shadow: none; }
.hm-hearts .hurt { animation: hmHurt .42s ease-out; }
.hm-hearts .low:not(.down) span { animation: hmBlink .45s ease-in-out infinite alternate; }
@keyframes hmHurt { 0% { background: #ff8f9c; } 20% { transform: translateX(-4px); } 45% { transform: translateX(4px); } 70% { transform: translateX(-2px); } 100% { transform: none; } }
@keyframes hmBlink { to { opacity: .35; } }
.hm-wave-status { display: grid; gap: 1px; margin-top: 8px; padding: 6px 10px; border-radius: 10px;
  background: var(--hm-ink); color: #fff; box-shadow: 0 3px 0 rgba(25,21,48,.35); }
.hm-wave-status b { font-size: 12px; font-weight: 900; color: var(--hm-gold); letter-spacing: 1px; }
.hm-wave-status small { font-size: 12px; font-weight: 700; color: #fff; font-variant-numeric: tabular-nums; }
.hm-wave { position: absolute; top: 104px; left: 50%; transform: translateX(-50%); width: max-content;
  max-width: min(440px, calc(100% - 24px)); padding: 10px 26px; text-align: center; border-radius: 16px;
  background: var(--hm-robe); color: #fff; box-shadow: 0 0 0 3px var(--hm-ink), 0 6px 0 3px var(--hm-ink); }
.hm-wave b { display: block; font-size: 24px; font-weight: 900; line-height: 1.2; color: var(--hm-gold); letter-spacing: 2px;
  -webkit-text-stroke: 5px var(--hm-ink); paint-order: stroke fill; }
.hm-wave.show b { animation: hmStamp .42s cubic-bezier(.2,1.6,.4,1) both; }
@keyframes hmStamp { 0% { transform: scale(2.2) rotate(-6deg); opacity: 0; } 55% { opacity: 1; } 100% { transform: none; opacity: 1; } }
.hm-wave small { display: block; margin-top: 2px; color: #fff; font-size: 13px; font-weight: 700; }
.hm-bossbar { position: absolute; top: 14px; left: 50%; transform: translateX(-50%); width: min(360px, calc(100% - 388px));
  padding: 7px 12px; border-radius: 14px; text-align: center; color: #fff; background: #2b1d4d;
  box-shadow: var(--hm-line), var(--hm-drop); }
.hm-bossbar b { font-weight: 900; font-size: 14px; color: #f1d8ff; letter-spacing: 2px; }
.hm-bossbar [role="meter"] { height: 12px; margin-top: 3px; border: 2px solid var(--hm-ink); border-radius: 99px;
  background: #140e28; overflow: hidden; }
.hm-bossbar i { display: block; height: 100%; width: 100%; border-radius: inherit;
  background: linear-gradient(90deg, #c2255c, #ff6a86); transition: width .2s; }
.hm-bossbar small { font-size: 11px; color: #d8caee; font-variant-numeric: tabular-nums; }
.hm-revive { position: absolute; left: 50%; bottom: 98px; transform: translateX(-50%); width: max-content;
  max-width: calc(100% - 24px); padding: 9px 18px; border-radius: 16px; background: #ffd84d; color: var(--hm-ink);
  font-weight: 900; box-shadow: var(--hm-line), var(--hm-drop); text-align: center; }
.hm-revive b { display: block; font-size: 14px; }
.hm-revive-progress { height: 7px; margin-top: 5px; border-radius: 8px; background: rgba(25,21,48,.25); overflow: hidden; }
.hm-revive-progress i { display: block; height: 100%; width: 0; background: var(--hm-robe); border-radius: inherit; }
.hm-revive.progressing { animation: revivePulse 1s infinite alternate; }
@keyframes revivePulse { to { transform: translateX(-50%) scale(1.04); } }
`;
