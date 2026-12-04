export const COMBAT_CSS = `
.hm-combat-hud { position: absolute; inset: 0; z-index: 12; display: none; pointer-events: none; }
.hm-combat-hud.show { display: block; }
.hm-vitals { position: absolute; top: 14px; left: 14px; width: 160px; }
.hm-hearts { display: grid; gap: 6px; }
.hm-hearts [data-hero] { padding: 7px 10px; border-radius: 13px; color: var(--hm-ink); font-weight: 800;
  background: rgba(255,253,246,.94); box-shadow: 0 2px 8px rgba(40,30,80,.14); }
.hm-hearts span { float: right; color: #b72e49; letter-spacing: 2px; font-size: 15px; }
.hm-hearts .down { background: #e7dfd1; color: #5b5364; }
.hm-hearts .down span { color: #5b5364; }
.hm-wave-status { display: grid; gap: 1px; margin-top: 8px; padding: 6px 10px; border-radius: 10px;
  background: rgba(255,253,246,.94); color: var(--hm-ink); }
.hm-wave-status b { font-size: 12px; color: var(--hm-robe); }
.hm-wave-status small { font-size: 12px; color: var(--hm-muted); font-variant-numeric: tabular-nums; }
.hm-wave { position: absolute; top: 104px; left: 50%; transform: translateX(-50%); width: max-content;
  max-width: min(420px, calc(100% - 24px)); padding: 10px 22px; text-align: center; border-radius: 18px;
  background: rgba(255,253,246,.96); box-shadow: 0 4px 0 #e5d6bb, 0 12px 30px rgba(30,20,60,.22); }
.hm-wave b { display: block; font-size: 21px; color: var(--hm-robe); letter-spacing: 2px; }
.hm-wave small { display: block; color: #6b5436; font-size: 12px; }
.hm-bossbar { position: absolute; top: 14px; left: 50%; transform: translateX(-50%); width: min(360px, calc(100% - 388px));
  padding: 7px 12px; border-radius: 14px; text-align: center; color: var(--hm-ink); background: rgba(255,253,246,.96);
  box-shadow: 0 3px 0 #d3c6ae, 0 6px 16px rgba(25,21,48,.18); }
.hm-bossbar b { font-weight: 900; font-size: 14px; }
.hm-bossbar [role="meter"] { height: 12px; margin-top: 3px; border: 2px solid #a87b1d; border-radius: 99px;
  background: var(--hm-ink); overflow: hidden; }
.hm-bossbar i { display: block; height: 100%; width: 100%; border-radius: inherit;
  background: linear-gradient(90deg, #dca632, #f2c14e); transition: width .2s; }
.hm-bossbar small { font-size: 11px; color: var(--hm-muted); font-variant-numeric: tabular-nums; }
.hm-ui.hm-has-boss > .hm-title { visibility: hidden; }
.hm-revive { position: absolute; left: 50%; bottom: 156px; transform: translateX(-50%); width: max-content;
  max-width: calc(100% - 24px); padding: 9px 18px; border-radius: 16px; background: #fff0b5; color: #523c0d;
  font-weight: 900; box-shadow: 0 3px 0 #c5a14a; text-align: center; }
.hm-revive b { display: block; font-size: 13px; }
.hm-revive-progress { height: 6px; margin-top: 5px; border-radius: 8px; background: #d7bc73; overflow: hidden; }
.hm-revive-progress i { display: block; height: 100%; width: 0; background: var(--hm-robe); border-radius: inherit; }
.hm-revive.progressing { animation: revivePulse 1s infinite alternate; }
@keyframes revivePulse { to { transform: translateX(-50%) scale(1.04); } }
`;
