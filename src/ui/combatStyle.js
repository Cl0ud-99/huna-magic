// 战斗 HUD 的定位、进度条和动画；纸面配色在 hudStyle.js 中定义。
export const COMBAT_CSS = `
.hm-combat-hud { position: absolute; inset: 0; z-index: 12; display: none; pointer-events: none; }
.hm-combat-hud.show { display: block; }
.hm-vitals { position: absolute; top: 14px; left: 14px; }
.hm-hearts { display: grid; }
@keyframes hmBlink { to { opacity: .35; } }
.hm-wave { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; justify-content: center;
  width: max-content; max-width: calc(100% - 24px); text-align: center; }
.hm-wave-kicker { display: inline-block; }
.hm-wave b { display: block; line-height: 1.2; paint-order: stroke fill; }
.hm-wave.show b { animation: hmStamp .42s cubic-bezier(.2,1.6,.4,1) both; }
@keyframes hmStamp { 0% { transform: scale(2.2) rotate(-6deg); opacity: 0; } 55% { opacity: 1; } 100% { transform: none; opacity: 1; } }
.hm-wave small { display: block; margin-top: 2px; }
.hm-wave-next { display: flex; align-items: center; justify-content: center; gap: 12px; margin-top: 8px; }
.hm-wave-next:not([hidden]) { display: contents; }
.hm-wave-next[hidden], .hm-wave-bar[hidden] { display: none; }
.hm-wave-bar { width: 100%; height: 10px; margin-top: 9px; overflow: hidden; }
.hm-wave-bar i { display: block; height: 100%; width: 100%; }
.hm-bossbar { position: absolute; top: 14px; left: 50%; transform: translateX(-50%); width: min(720px, calc(100% - 424px));
  display: grid; grid-template-columns: auto 1fr auto; grid-template-rows: auto auto; align-items: center; column-gap: 0; row-gap: 4px; padding: 0; text-align: left; }
.hm-bossbar .hm-boss-face { grid-column: 1; grid-row: 1 / 3; align-self: center; z-index: 2; }
.hm-bossbar b { grid-column: 2; grid-row: 1; justify-self: start; min-width: 0; max-width: 100%; overflow: hidden; text-overflow: ellipsis; padding-left: 8px; white-space: nowrap; }
.hm-bossbar small { grid-column: 3; grid-row: 1; justify-self: end; padding-right: 4px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.hm-bossbar [role="meter"] { position: relative; grid-column: 2 / 4; grid-row: 2; height: 20px; margin-top: 0; margin-left: -18px; border: 3px solid var(--hm-ink); border-radius: 999px; overflow: hidden; }
.hm-bossbar i { display: block; height: 100%; width: 100%; border-radius: inherit; transition: width .22s cubic-bezier(.22, 1, .36, 1); }
.hm-revive { position: absolute; left: 50%; bottom: 112px; transform: translateX(-50%); width: max-content;
  max-width: calc(100% - 24px); padding: 9px 18px; font-weight: 900; text-align: center; }
.hm-revive b { display: block; }
.hm-revive-progress { height: 7px; margin-top: 5px; border-radius: 8px; overflow: hidden; }
.hm-revive-progress i { display: block; height: 100%; width: 0; border-radius: inherit; }
.hm-revive.progressing { animation: revivePulse 1s infinite alternate; }
@keyframes revivePulse { to { transform: translateX(-50%) scale(1.04); } }
`;
