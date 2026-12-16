// 基础主题、安全区和场景叠层；纸面外观由 HUD_CSS、MENU_PAPER_CSS 和 BOOK_CSS 定义。
// 游戏字体：站酷快乐体子集（SIL OFL 1.1，许可见 src/assets/hm-doodle-OFL.txt）。
const DOODLE_FONT_URL = new URL('../assets/hm-doodle.woff2', import.meta.url).href;

export const THEME_CSS = `
@font-face { font-family: 'HM Doodle'; src: url(${DOODLE_FONT_URL}) format('woff2'); font-weight: 400; font-style: normal; font-display: swap; }
.hm-ui { --hm-title-font: 'HM Doodle', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif;
  --hm-text: #f6e9ff; --hm-muted: #bcaad8; --hm-gold-hi: #ffd75e; }
.hm-menu h1, .hm-award-head h2, .hm-wave b, .hm-book-head b, .hm-menu-buttons button, .hm-restart {
  font-family: var(--hm-title-font); font-weight: 400; font-synthesis: none; }
/* 菜单角色气泡在菜单层之上；HUD 避开手机刘海和底部横条。 */
.hm-ui:has(.hm-menu:not(.hide)) .hm-floaters { z-index: 31; }
.hm-ui { top: env(safe-area-inset-top, 0px); right: env(safe-area-inset-right, 0px); bottom: env(safe-area-inset-bottom, 0px); left: env(safe-area-inset-left, 0px); }
.hm-bubble.below::after { top: -8px; bottom: auto; border: 8px solid transparent; border-top: 0; border-bottom-color: var(--hm-ink); }
.hm-ui button:focus-visible, .hm-ui [tabindex]:focus-visible { outline-color: var(--hm-gold-hi); }
.hm-keys { z-index: 12; }
.hm-edge-tag { background: linear-gradient(160deg, #ffe48f, #f2b23a);
  box-shadow: 0 0 0 2.5px var(--hm-ink), 0 3px 0 2.5px var(--hm-ink), 0 0 14px rgba(180,107,255,.7); }
.hm-award-head h2 { color: transparent; text-shadow: none; }
.hm-restart { position: relative; }
.hm-restart::before { content: '✶'; position: absolute; left: 14px; top: 50%; transform: translateY(-50%); font-size: 15px;
  transition: color .2s, text-shadow .2s; }
.hm-ui kbd { color: var(--hm-gold-hi); background: linear-gradient(180deg, #54408a, #2b1d4d);
  box-shadow: 0 0 0 1.5px var(--hm-ink), inset 0 0 0 1px rgba(242,193,78,.55), 0 2px 0 1.5px var(--hm-ink); }
.hm-ui kbd.el { color: var(--hm-ink); background: var(--c);
  box-shadow: 0 0 0 1.5px var(--hm-ink), inset 0 0 0 1px rgba(255,255,255,.45), 0 2px 0 1.5px var(--hm-ink), 0 0 8px color-mix(in srgb, var(--c) 65%, transparent); }
`;
