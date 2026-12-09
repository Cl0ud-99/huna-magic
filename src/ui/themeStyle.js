// 全局统一风格：沿用主菜单的「暗紫符文石板 + 金边 + 烫金字 + 紫色辉光」。
// 只改颜色 / 背景 / 阴影，不动 padding、字号、边框（布局回归按盒子尺寸检查）。放在所有样式最后，覆盖旧的奶油纸卡片风格。
// 场景里的头顶血条、飘字、说话气泡保持原样，保证叠在浅色石板上依然清楚。
// 标题字体：站酷庆科黄油体 ZCOOL QingKe HuangYou 子集（work/fetch-title-font.mjs 生成，SIL OFL 1.1，许可见 src/assets/hm-title-OFL.txt）
const TITLE_FONT_URL = new URL('../assets/hm-title.woff2', import.meta.url).href;

export const THEME_CSS = `
@font-face { font-family: 'HM Title'; src: url(${TITLE_FONT_URL}) format('woff2'); font-display: swap; }
.hm-ui { --hm-title-font: 'HM Title', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif; }
.hm-menu h1, .hm-award-head h2, .hm-wave b, .hm-book-head b, .hm-menu-buttons button, .hm-restart {
  font-family: var(--hm-title-font); font-weight: 400; font-synthesis: none; }
/* 主菜单里角色的说话气泡要盖在菜单层（30）上面 */
.hm-ui:has(.hm-menu:not(.hide)) .hm-floaters { z-index: 31; }
/* 手机刘海 / 底部横条：HUD 整体收进安全区（桌面上 env() 为 0，不影响布局） */
.hm-ui { top: env(safe-area-inset-top, 0px); right: env(safe-area-inset-right, 0px); bottom: env(safe-area-inset-bottom, 0px); left: env(safe-area-inset-left, 0px); }
/* 脚下气泡：箭头朝上 */
.hm-bubble.below::after { top: -8px; bottom: auto; border: 8px solid transparent; border-top: 0; border-bottom-color: var(--hm-ink); }
.hm-ui { --hm-panel: linear-gradient(160deg, rgba(58,39,102,.96), rgba(34,22,63,.96));
  --hm-text: #f6e9ff; --hm-muted: #bcaad8; --hm-gold-hi: #ffd75e; --hm-violet: #c79bff;
  --hm-rim: inset 0 0 0 2px rgba(242,193,78,.5); --hm-rim-soft: inset 0 0 0 1.5px rgba(199,155,255,.35);
  --hm-aura: 0 0 22px rgba(180,107,255,.45);
  --hm-gold-text: linear-gradient(180deg, #fff7cc 0%, #ffd75e 42%, #e3961c 68%, #ffe48f 100%); }
.hm-ui button:focus-visible, .hm-ui [tabindex]:focus-visible { outline-color: var(--hm-gold-hi); }

/* ---------- 战斗中的面板：键位条、技能栏、队伍栏、波次、Boss 条、救援 ---------- */
.hm-glass, .hm-combo, .hm-wave, .hm-wave-status, .hm-bossbar, .hm-revive { background: var(--hm-panel); color: var(--hm-text); }
.hm-glass { box-shadow: var(--hm-line), var(--hm-rim), var(--hm-drop), var(--hm-aura); }
.hm-keys, .hm-combo { z-index: 12; } /* 开局魔法阵 (11) 不再盖住它们 */

.hm-combo { box-shadow: 0 0 0 2.5px var(--hm-ink), var(--hm-rim), 0 5px 0 2.5px var(--hm-ink), var(--hm-aura); }
.hm-combo.ready { background: linear-gradient(160deg, rgba(92,58,140,.97), rgba(46,26,82,.97));
  box-shadow: 0 0 0 2.5px var(--hm-ink), inset 0 0 0 2px var(--hm-gold-hi), 0 5px 0 2.5px var(--hm-ink), 0 0 0 7px rgba(255,215,94,.3), 0 0 30px rgba(255,215,94,.5); }
.hm-slot.empty { background: rgba(255,255,255,.06); box-shadow: inset 0 0 0 2.5px rgba(199,155,255,.4); }
.hm-slot.empty b { color: rgba(246,233,255,.35); }
.hm-spell-now b { color: var(--hm-gold-hi); text-shadow: 0 0 10px rgba(255,214,110,.45); }
.hm-combo.ready .hm-spell-now b { color: #ffb35c; text-shadow: 0 0 12px rgba(255,150,60,.7); }
.hm-spell-now small { color: var(--hm-muted); }
.hm-spell-now em { color: var(--hm-ink); background: var(--hm-gold-hi); }

.hm-hearts [data-hero] { color: var(--hm-text); background: var(--hm-panel); box-shadow: var(--hm-line), var(--hm-rim-soft), 0 2px 0 2px var(--hm-ink); }
.hm-hearts .me { color: var(--hm-gold-hi); background: linear-gradient(160deg, #6a4a9a, #3a2766);
  box-shadow: var(--hm-line), var(--hm-rim), 0 2px 0 2px var(--hm-ink), 0 0 12px rgba(255,215,94,.35); }
.hm-hearts span { color: #ff6b85; }
.hm-hearts .down { color: #948aa6; background: #3b3448; }
.hm-hearts .down span { color: #6f6582; }
@keyframes hmHurt { 0% { background: #a3264a; } 20% { transform: translateX(-4px); } 45% { transform: translateX(4px); } 70% { transform: translateX(-2px); } 100% { transform: none; } }

.hm-wave-status { box-shadow: var(--hm-line), var(--hm-rim-soft), 0 3px 0 2px var(--hm-ink); }
.hm-wave-status b { color: var(--hm-gold-hi); }
.hm-wave-status small { color: var(--hm-text); }
.hm-wave { box-shadow: 0 0 0 3px var(--hm-ink), inset 0 0 0 2px rgba(242,193,78,.6), 0 6px 0 3px var(--hm-ink), 0 0 30px rgba(180,107,255,.6); }
.hm-wave b { color: var(--hm-gold-hi); }
.hm-wave small { color: var(--hm-text); }
.hm-bossbar { box-shadow: var(--hm-line), var(--hm-rim), var(--hm-drop), var(--hm-aura); }
.hm-bossbar b { color: var(--hm-gold-hi); }
.hm-bossbar small { color: var(--hm-muted); }
.hm-revive { box-shadow: var(--hm-line), var(--hm-rim), var(--hm-drop), 0 0 24px rgba(255,215,94,.4); }
.hm-revive b { color: var(--hm-gold-hi); }
.hm-revive-progress { background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1.5px rgba(199,155,255,.4); }
.hm-revive-progress i { background: linear-gradient(90deg, #ffc12e, #ffe48f); }

/* 小按钮（调试 / 声音）：深紫药丸 */
.hm-debug button, .hm-btn { color: var(--hm-text); background: linear-gradient(160deg, #4a3578, #2b1d4d);
  box-shadow: var(--hm-line), var(--hm-rim-soft), 0 3px 0 2px var(--hm-ink); }
.hm-debug button:hover, .hm-btn:hover { background: linear-gradient(160deg, #5c4392, #3d2a6b);
  box-shadow: var(--hm-line), inset 0 0 0 1.5px rgba(255,215,94,.7), 0 3px 0 2px var(--hm-ink), 0 0 14px rgba(180,107,255,.6); }
.hm-debug button:active, .hm-btn:active { box-shadow: var(--hm-line), inset 0 0 0 1.5px rgba(255,215,94,.7), 0 1px 0 2px var(--hm-ink); }

/* 屏幕外队友箭头：金色徽章 + 紫色辉光 */
.hm-edge-tag { background: linear-gradient(160deg, #ffe48f, #f2b23a);
  box-shadow: 0 0 0 2.5px var(--hm-ink), 0 3px 0 2.5px var(--hm-ink), 0 0 14px rgba(180,107,255,.7); }

/* ---------- 结算 & 图鉴：暗紫卷轴卡片 ---------- */
.hm-awards { background: radial-gradient(ellipse at center, rgba(40,20,90,.45), rgba(16,10,36,.8)); }
.hm-book { background: rgba(20,12,44,.55); }
.hm-award-card, .hm-book-card { color: var(--hm-text); scrollbar-color: #6a5590 transparent;
  background: linear-gradient(165deg, #3d2a6b 0%, #2b1d4d 55%, #22163f 100%);
  box-shadow: 0 0 0 3px var(--hm-ink), inset 0 0 0 2px rgba(242,193,78,.6), 0 8px 0 3px var(--hm-ink),
    0 0 50px rgba(180,107,255,.45), 0 22px 70px rgba(10,8,30,.5); }

.hm-award-head small { color: #e8c374; }
.hm-award-head h2 { color: transparent; background: var(--hm-gold-text); -webkit-background-clip: text; background-clip: text;
  -webkit-text-stroke: 1.5px #3b1d5e; text-shadow: none; filter: drop-shadow(0 3px 0 #191530) drop-shadow(0 0 16px rgba(180,107,255,.8)); }
.hm-award-head p { color: var(--hm-muted); }
.hm-award-grid article, .hm-spell { background: linear-gradient(160deg, rgba(106,85,144,.35), rgba(20,12,40,.5));
  box-shadow: 0 0 0 2px var(--hm-ink), var(--hm-rim-soft), 0 3px 0 2px var(--hm-ink); }
.hm-award-grid article div { filter: drop-shadow(0 0 6px rgba(255,215,94,.55)); }
.hm-award-grid article b { color: var(--hm-gold-hi); }
.hm-award-grid article strong { color: var(--hm-violet); }
.hm-award-grid article small { color: var(--hm-muted); }
.hm-award-grid article p { color: #e6daf6; }

/* 「再来一局」= 主菜单的符文石板按钮 */
.hm-restart { position: relative; color: #ffe9a8; text-shadow: 0 0 8px rgba(255,214,110,.75); background: linear-gradient(160deg, #6a5590, #2b1d4d);
  box-shadow: 0 0 0 2.5px var(--hm-ink), inset 0 0 0 2px rgba(242,193,78,.55), 0 5px 0 2.5px var(--hm-ink), 0 0 22px rgba(180,107,255,.55); }
.hm-restart::before { content: '✶'; position: absolute; left: 14px; top: 50%; transform: translateY(-50%); font-size: 15px;
  color: var(--hm-violet); text-shadow: 0 0 10px #b46bff; transition: color .2s, text-shadow .2s; }
.hm-restart:hover { box-shadow: 0 0 0 2.5px var(--hm-ink), inset 0 0 0 2px var(--hm-gold-hi), 0 7px 0 2.5px var(--hm-ink), 0 0 34px rgba(200,140,255,.9); }
.hm-restart:hover::before { color: var(--hm-gold-hi); text-shadow: 0 0 12px var(--hm-gold-hi); }
.hm-restart:active { box-shadow: 0 0 0 2.5px var(--hm-ink), inset 0 0 0 2px var(--hm-gold-hi), 0 2px 0 2.5px var(--hm-ink); }

.hm-book-head b { color: var(--hm-gold-hi); text-shadow: 0 0 12px rgba(255,214,110,.45); }
.hm-book-head span { color: var(--hm-muted); }
.hm-book-head button { color: var(--hm-text); background: #2b1d4d; border-color: rgba(242,193,78,.6); box-shadow: 0 0 10px rgba(180,107,255,.4); }
.hm-book-head button:hover { color: var(--hm-gold-hi); border-color: var(--hm-gold-hi); }
.hm-book h4 { color: #e8c374; }
.hm-spell-k i, .hm-spell-b small, .hm-book-foot { color: var(--hm-muted); }
.hm-spell-b b { color: var(--hm-text); }
.hm-spell-b p { color: #ddd0ef; }
.hm-spell-b em { color: var(--hm-gold-hi); background: rgba(255,215,94,.16); }

/* 键帽：深紫石块 + 金字；元素键保留元素色，加一圈同色微光。只改颜色和阴影，尺寸不变 */
.hm-ui kbd { color: var(--hm-gold-hi); background: linear-gradient(180deg, #54408a, #2b1d4d);
  box-shadow: 0 0 0 1.5px var(--hm-ink), inset 0 0 0 1px rgba(242,193,78,.55), 0 2px 0 1.5px var(--hm-ink); }
.hm-ui kbd.el { color: var(--hm-ink); background: var(--c);
  box-shadow: 0 0 0 1.5px var(--hm-ink), inset 0 0 0 1px rgba(255,255,255,.45), 0 2px 0 1.5px var(--hm-ink), 0 0 8px color-mix(in srgb, var(--c) 65%, transparent); }
`;
