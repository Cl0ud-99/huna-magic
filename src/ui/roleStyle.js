// 主菜单选角名牌（radiogroup）：四块名牌挂在露台上各自角色的脚下，menuCast 每帧算好屏幕坐标写进 transform。
// 由 screens.js 在其它样式之后注入；同时把菜单卡片挪到画面上方，给下方的角色和名牌留出位置。
export const ROLE_CSS = `
.hm-menu { align-items: start; }
.hm-menu-card { margin-top: clamp(4px, 2.4vh, 36px); }
.hm-role-plates { position: absolute; inset: 0; z-index: 3; pointer-events: none; overflow: hidden; }
.hm-role-plates button { position: absolute; left: 0; top: 0; visibility: hidden; pointer-events: auto; width: 100px; min-height: 46px;
  padding: 5px 11px; border: 0; border-radius: 12px; cursor: pointer; color: #f6e9ff; background: rgba(43,29,77,.9); font: inherit;
  box-shadow: 0 0 0 2px #2b1d4d, inset 0 0 0 2px color-mix(in srgb, var(--c) 45%, transparent), 0 3px 0 2px #2b1d4d; transition: filter .12s, box-shadow .2s; }
.hm-role-plates button.placed { visibility: visible; }
.hm-menu.hide .hm-role-plates button { visibility: hidden !important; }
.hm-role-plates button::before { content: ''; position: absolute; left: 50%; top: -7px; margin-left: -6px; border: 6px solid transparent; border-top: 0; border-bottom-color: #2b1d4d; }
.hm-role-plates button b { display: block; font-size: 14px; letter-spacing: 1px; line-height: 1.25; }
.hm-menu .hm-role-plates button small { display: block; color: #cbb8e8; font-size: 11px; line-height: 1.35; }
.hm-role-plates button:hover { filter: brightness(1.15); }
.hm-role-plates button[aria-checked="true"] { background: linear-gradient(160deg, color-mix(in srgb, var(--c) 55%, #2b1d4d), #2b1d4d);
  box-shadow: 0 0 0 2px #2b1d4d, inset 0 0 0 2px var(--c), 0 3px 0 2px #2b1d4d, 0 0 16px color-mix(in srgb, var(--c) 65%, transparent); }
.hm-menu .hm-role-plates button[aria-checked="true"] small { color: #fff3c4; }
.hm-role-plates button[aria-checked="true"]::after { content: '✦'; position: absolute; top: 1px; right: 5px; color: var(--c); font-size: 10px; }
.hm-role-plates button:focus-visible { outline: 3px solid #ffd75e; outline-offset: 2px; }
.hm-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
/* 滚轮缩放：卡片渐隐，凑近后隐藏；键位条里的提示在两种文案间切换 */
.hm-menu-card { opacity: calc(1 - var(--hm-zoom, 0) * 1.8); }
.hm-menu.zoomed .hm-menu-card { visibility: hidden; }
.hm-zoom-tip i { font-style: normal; }
.hm-zoom-tip .out, .hm-menu.zoomed .hm-zoom-tip .in { display: none; }
.hm-menu.zoomed .hm-zoom-tip .out { display: inline; }
@media (max-width: 520px) {
  .hm-menu-card { margin-top: 36px; }
  .hm-role-plates button { width: clamp(62px,20vw,84px); padding: 5px 2px; }
  .hm-menu .hm-role-plates button small { font-size: 10px; white-space: nowrap; }
}
@media (max-height: 480px) {
  .hm-role-plates button { width: 64px; min-height: 32px; padding: 4px 8px; }
  .hm-menu .hm-role-plates button small { display: none; }
}
@media (max-height: 480px) { .hm-menu-island { display: none; } .hm-menu-card { margin-top: 0; } }
@media (prefers-reduced-motion: reduce) { .hm-role-plates button { transition: none; } }
`;
