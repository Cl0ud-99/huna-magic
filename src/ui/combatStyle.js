// 战斗 HUD 的定位、进度条和动画；纸面配色在 hudStyle.js 中定义。
export const COMBAT_CSS = `
.hm-combat-hud { position: absolute; inset: 0; z-index: 12; display: none; pointer-events: none; }
.hm-combat-hud.show { display: block; }
.hm-vitals { position: absolute; top: 14px; left: 14px; }
.hm-hearts { display: grid; }
@keyframes hmBlink { to { opacity: .35; } }
.hm-wave { position: absolute; top: 104px; left: 50%; transform: translateX(-50%); width: max-content;
  min-width: min(250px, calc(100% - 24px)); max-width: min(460px, calc(100% - 24px)); text-align: center; }
.hm-wave-kicker { display: inline-block; }
.hm-wave b { display: block; line-height: 1.2; paint-order: stroke fill; }
.hm-wave.show b { animation: hmStamp .42s cubic-bezier(.2,1.6,.4,1) both; }
@keyframes hmStamp { 0% { transform: scale(2.2) rotate(-6deg); opacity: 0; } 55% { opacity: 1; } 100% { transform: none; opacity: 1; } }
.hm-wave small { display: block; margin-top: 2px; }
.hm-wave-next { display: flex; align-items: center; justify-content: center; gap: 12px; margin-top: 8px; }
.hm-wave-next[hidden], .hm-wave-bar[hidden] { display: none; }
.hm-wave-bar { width: 100%; height: 10px; margin-top: 9px; overflow: hidden; }
.hm-wave-bar i { display: block; height: 100%; width: 100%; }
.hm-bossbar { position: absolute; top: 14px; left: 50%; transform: translateX(-50%); width: min(360px, calc(100% - 388px));
  padding: 7px 12px; text-align: center; }
.hm-bossbar [role="meter"] { height: 12px; margin-top: 3px; border: 2px solid var(--hm-ink); border-radius: 99px; overflow: hidden; }
.hm-bossbar i { display: block; height: 100%; width: 100%; border-radius: inherit; transition: width .2s; }
.hm-bossbar small { font-variant-numeric: tabular-nums; }
.hm-revive { position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%); width: max-content;
  max-width: calc(100% - 24px); padding: 9px 18px; font-weight: 900; text-align: center; }
.hm-revive b { display: block; }
.hm-revive-progress { height: 7px; margin-top: 5px; border-radius: 8px; overflow: hidden; }
.hm-revive-progress i { display: block; height: 100%; width: 0; border-radius: inherit; }
.hm-revive.progressing { animation: revivePulse 1s infinite alternate; }
@keyframes revivePulse { to { transform: translateX(-50%) scale(1.04); } }
`;
