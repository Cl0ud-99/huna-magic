// 主菜单 / 选角名牌 / 右上小按钮 / 改键面板 / 暂停窗 / 结算页的羊皮纸皮肤，和战斗 HUD（hudStyle.js）、法术图鉴同一套纸色和墨线。
// 只改颜色、背景、阴影和字体，不动尺寸（布局回归按盒子尺寸检查；menuCast 读名牌尺寸摆位，名牌的 transform 也不能碰）。
// 由 ui.js 接在 HUD_CSS 后面注入；纸色变量（--pp1 / --pk / --p-paper …）定义在 HUD_CSS 的 .hm-ui 上。
export const MENU_PAPER_CSS = `
/* ---------- 主菜单：去掉紫色暗角和辉光，标题墨线描边 + 硬投影 ---------- */
.hm-ui .hm-menu { background: radial-gradient(ellipse 85% 80% at 50% 45%, rgba(70,45,20,0) 50%, rgba(60,38,18,.34) 100%); }
.hm-ui .hm-menu h1 { background: linear-gradient(180deg, #fff9e0 0%, #ffd75e 45%, #e3961c 70%, #ffe7a0 100%); -webkit-background-clip: text; background-clip: text;
  -webkit-text-stroke: 2.5px var(--pk); filter: drop-shadow(0 5px 0 var(--pk)) drop-shadow(0 10px 6px rgba(42,34,56,.25)); }
.hm-ui .hm-dust { color: #fff3c4; text-shadow: none; -webkit-text-stroke: 1.2px var(--pk); paint-order: stroke fill; }
/* 副标题：和波次信息一样的纸丝带 */
.hm-ui .hm-menu p { position: relative; border-radius: 2px; background: var(--p-paper); color: var(--pk); font-family: var(--hm-body); font-weight: 700;
  box-shadow: none; filter: var(--p-outline) drop-shadow(0 3px 0 rgba(42,34,56,.6)); }
.hm-ui .hm-menu p::before, .hm-ui .hm-menu p::after { content: ''; position: absolute; top: 7px; bottom: -6px; width: 16px; background: var(--pp3); }
.hm-ui .hm-menu p::before { left: -16px; clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, 45% 50%); }
.hm-ui .hm-menu p::after { right: -16px; clip-path: polygon(0 0, 100% 0, 55% 50%, 100% 100%, 0 100%); }
.hm-ui .hm-menu-card p { display: table; margin: 9px auto 24px; }
.hm-ui .hm-campaign-menu { color: var(--pk); background: var(--p-paper); border-radius: 7px 12px 8px 11px;
  font: 400 13px/1.2 var(--hm-body); box-shadow: 0 0 0 2px var(--pk), 0 3px 0 2px var(--pk); }
.hm-ui .hm-campaign-menu span { color: var(--pac); letter-spacing: 1px; }
.hm-ui .hm-campaign-menu :is(button,a) { color: inherit; font-family: inherit; background: none; border: 0; border-radius: 6px; }
.hm-ui .hm-campaign-menu b { background: #33646a; color: #fff8da; border-radius: 50%; font: 700 12px/1 system-ui; }
.hm-ui .hm-campaign-menu [data-floor="3"] b { background: #53467b; }
.hm-ui .hm-campaign-menu a { box-shadow: -1.5px 0 #cfba94; border-radius: 0 5px 5px 0; }
.hm-ui .hm-campaign-menu :is(button,a):hover { background: #ffdf91; }
.hm-ui .hm-campaign-menu :is(button,a):focus-visible { outline: 2px solid var(--pac); }
.hm-ui .hm-award-card .hm-restart { margin: 6px 7px; }
.hm-ui .hm-award-card .hm-restart+.hm-restart { background: var(--p-paper); }
@media (max-height: 610px) { .hm-ui .hm-menu-card p { margin: 6px auto 17px; font-size: 12px; padding-block: 4px; } }
@media (max-height: 460px) { .hm-ui .hm-menu-card p { display: none; } }
@media (max-width: 365px) { .hm-ui .hm-menu-card p { letter-spacing: 0; font-size: 12px; } }

/* 「开始考核」暖色纸、「法术图鉴」白纸；「再来一局」同主按钮 */
.hm-ui .hm-menu-buttons button, .hm-ui .hm-restart { color: var(--pk); text-shadow: none; border-radius: 12px 16px 13px 15px; background: var(--p-warm);
  box-shadow: 0 0 0 2.5px var(--pk), inset 0 0 0 2px rgba(255,255,255,.55), 0 5px 0 2.5px var(--pk); }
.hm-ui .hm-menu-buttons button { background: var(--p-paper); font-family: var(--hm-body); border-radius: 10px 13px 11px 12px;
  box-shadow: 0 0 0 2px var(--pk), inset 0 0 0 2px #fff9e9, 0 4px 0 2px var(--pk); }
.hm-ui .hm-menu-buttons .hm-primary { font-family: var(--hm-hand); border-radius: 15px 19px 14px 18px;
  background: linear-gradient(178deg, #fff2b1, #ffd369 52%, #f4a93a); text-shadow: 0 1px #fff0a9;
  box-shadow: 0 0 0 3px var(--pk), inset 0 0 0 2px #fff0ab, inset 0 -5px #e48c2f, 0 5px 0 3px var(--pk), 0 10px 13px #35192446; }
.hm-ui .hm-menu-buttons .hm-resume { font-family: var(--hm-body); }
.hm-ui .hm-restart::before { color: var(--pac); text-shadow: none; }
.hm-ui .hm-menu-buttons button:hover, .hm-ui .hm-restart:hover {
  box-shadow: 0 0 0 2.5px var(--pk), inset 0 0 0 2px rgba(255,255,255,.55), 0 7px 0 2.5px var(--pk), 0 0 0 6px rgba(227,167,58,.35); }
.hm-ui .hm-menu-buttons button:hover { filter: brightness(1.06); }
.hm-ui .hm-menu-buttons button:active, .hm-ui .hm-restart:active { box-shadow: 0 0 0 2.5px var(--pk), 0 2px 0 2.5px var(--pk); }
.hm-ui .hm-menu-buttons button:focus-visible, .hm-ui .hm-restart:focus-visible { outline: 3px solid #fff7ad; outline-offset: 5px; }

/* 右上角小按钮（改键 / 声音 / 暂停 / 调试）：纸药丸 */
.hm-ui .hm-debug button, .hm-ui .hm-btn, .hm-ui .hm-menu-options .hm-btn { color: var(--pk); background: var(--p-paper); font-family: var(--hm-body); font-weight: 700;
  box-shadow: 0 0 0 2px var(--pk), 0 3px 0 2px var(--pk); }
.hm-ui .hm-debug button:hover, .hm-ui .hm-btn:hover, .hm-ui .hm-menu-options .hm-btn:hover { background: radial-gradient(ellipse at 50% 30%, #fffdf3 0 50%, var(--pp1) 100%);
  box-shadow: 0 0 0 2px var(--pk), 0 3px 0 2px var(--pk), 0 0 0 4px rgba(227,167,58,.4); }
.hm-ui .hm-debug button:active, .hm-ui .hm-btn:active { box-shadow: 0 0 0 2px var(--pk), 0 1px 0 2px var(--pk); }
.hm-ui .hm-debug button:focus-visible, .hm-ui .hm-btn:focus-visible { outline: 3px solid var(--pac); outline-offset: 2px; }

/* ---------- 选角名牌：纸标签，底边一条角色色；选中 = 暖色纸 + 同色外圈 ---------- */
.hm-ui .hm-role-plates button { color: var(--pk); background: var(--p-paper); border-radius: 10px 14px 11px 15px;
  box-shadow: 0 0 0 2px var(--pk), inset 0 -3px 0 color-mix(in srgb, var(--c) 75%, #fff), 0 3px 0 2px var(--pk); }
.hm-ui .hm-role-plates button::before { border-bottom-color: var(--pk); }
.hm-ui .hm-role-plates button b { font-family: var(--hm-hand); font-weight: 400; font-size: 16px; letter-spacing: 2px; }
.hm-ui .hm-menu .hm-role-plates button small { color: var(--pk2); font-family: var(--hm-body); font-weight: 700; }
.hm-ui .hm-role-plates button:hover { filter: brightness(1.04); }
.hm-ui .hm-role-plates button[aria-checked="true"] { background: linear-gradient(175deg, #fff4bf, #ffcb58);
  box-shadow: 0 0 0 2px var(--pk), inset 0 -3px 0 var(--c), 0 3px 0 2px var(--pk), 0 0 0 5px #fff3ab; }
.hm-ui .hm-menu .hm-role-plates button[aria-checked="true"] small { color: #78401c; }
.hm-ui .hm-role-plates button[aria-checked="true"]::after { content: '✓'; display: grid; place-items: center; top: -9px; right: 0;
  width: 19px; height: 19px; border-radius: 50%; background: var(--pk); color: #ffde7d; font: 700 13px/1 system-ui; }
.hm-ui .hm-role-plates button:focus-visible { outline: 3px solid #fff; outline-offset: 6px; }
.hm-ui .hm-pick-tip { color: #fffbe5; font: 400 14px/1.4 var(--hm-body); letter-spacing: 1px; -webkit-text-stroke: 4px var(--pk); paint-order: stroke fill; }

/* ---------- 底部键位条 + 所有纸面上的键帽 ---------- */
.hm-ui .hm-menu-hint { background: var(--p-paper); color: var(--pk); font-family: var(--hm-body); border-radius: 8px 14px 10px 16px;
  box-shadow: 0 0 0 2px var(--pk), 0 3px 0 2px var(--pk); }
.hm-ui .hm-menu-hint kbd, .hm-ui .hm-keys kbd, .hm-ui .hm-debug kbd, .hm-ui .hm-pause kbd, .hm-ui .hm-kb kbd, .hm-ui .hm-role-card kbd {
  color: var(--pk); background: #fffaf0; box-shadow: 0 0 0 1.5px var(--pk), 0 2px 0 1.5px var(--pk); }
.hm-ui .hm-menu-hint kbd.el, .hm-ui .hm-keys kbd.el { color: var(--pk); background: var(--c); }

/* ---------- 改键面板 ---------- */
/* ---------- 主菜单放大后的角色属性卡（跟着鼠标，不挡点击） ---------- */
.hm-ui .hm-role-card { position: absolute; z-index: 4; left: 0; top: 0; width: min(276px, calc(100vw - 20px)); box-sizing: border-box; padding: 14px 14px 11px;
  pointer-events: none; text-align: left; color: var(--pk); background: var(--p-paper); font: 400 12px/1.45 var(--hm-body);
  border-radius: 10px 16px 12px 18px; box-shadow: 0 0 0 2.5px var(--pk), 0 5px 0 2.5px var(--pk), 0 14px 30px rgba(40,25,10,.3);
  visibility: hidden; opacity: 0; transition: opacity .15s ease, visibility 0s linear .15s; }
.hm-ui .hm-role-card.show { visibility: visible; opacity: 1; transition: opacity .15s ease; }
.hm-ui .hm-role-card::before { content: ''; position: absolute; left: 16px; right: 16px; top: 0; height: 4px; border-radius: 0 0 3px 3px; background: var(--c); }
.hm-ui .hm-rc-head { display: flex; align-items: center; gap: 10px; }
.hm-ui .hm-rc-mark { flex: 0 0 38px; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; font: 400 20px/1 var(--hm-hand); color: #fdf6e3;
  background: radial-gradient(circle at 38% 32%, color-mix(in srgb, var(--c) 55%, #fff), var(--c) 58%, color-mix(in srgb, var(--c) 62%, #000));
  box-shadow: 0 0 0 2px var(--pk); -webkit-text-stroke: 3px var(--pk); paint-order: stroke fill; }
.hm-ui .hm-rc-head b { display: block; font: 400 24px/1.1 var(--hm-hand); letter-spacing: 2px; }
.hm-ui .hm-rc-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 3px; }
.hm-ui .hm-rc-tags em { font-style: normal; font-weight: 700; font-size: 11px; line-height: 1.5; padding: 0 7px; border-radius: 999px; background: #fffaf0;
  box-shadow: 0 0 0 1.2px var(--pk); }
.hm-ui .hm-rc-tags em + em { background: color-mix(in srgb, var(--c) 32%, #fff); }
.hm-ui .hm-rc-blurb { margin: 8px 0 0; color: var(--pk2); }
.hm-ui .hm-rc-rates { display: grid; grid-template-columns: 1fr 1fr; gap: 5px 12px; margin: 9px 0 7px; padding: 7px 0; border-block: 1.5px dashed rgba(42,34,56,.3); }
.hm-ui .hm-rc-rate { display: flex; align-items: center; gap: 6px; font-weight: 700; }
.hm-ui .hm-rc-bar { display: flex; gap: 2px; }
.hm-ui .hm-rc-bar i { width: 14px; height: 8px; border-radius: 2px; background: rgba(42,34,56,.1); box-shadow: 0 0 0 1.2px var(--pk); }
.hm-ui .hm-rc-bar i.on { background: var(--c); }
.hm-ui .hm-rc-facts .hm-rc-life { display: flex; align-items: center; }
.hm-ui .hm-rc-hp i { width: 16px; height: 9px; }
.hm-ui .hm-rc-hp i.on { background: #e5484d; }
.hm-ui .hm-rc-life b { margin-left: 8px; font-weight: 700; font-variant-numeric: tabular-nums; }
.hm-ui .hm-rc-facts div { margin-top: 4px; }
.hm-ui .hm-rc-facts em { display: inline-block; margin-right: 6px; padding: 0 5px; border-radius: 4px; font-style: normal; font-weight: 700; font-size: 11px;
  background: var(--pp2); box-shadow: 0 0 0 1.2px var(--pk); }
.hm-ui .hm-role-card kbd { min-width: 18px; height: 18px; }
@media (max-height: 500px), (max-width: 539px) and (max-height: 950px) {
  .hm-ui .hm-rc-blurb, .hm-ui .hm-rc-more { display: none; }
  .hm-ui .hm-rc-rates { margin: 6px 0 4px; padding: 5px 0; }
}
@media (max-width: 539px) and (min-height: 481px) and (max-height: 670px) {
  .hm-ui .hm-rc-rates { display: none; }
  .hm-ui .hm-role-card { padding-block: 9px; }
}
@media (max-width: 740px) and (max-height: 480px), (min-width: 540px) and (max-width: 740px) {
  .hm-ui .hm-role-card { width: clamp(176px, 37vw, 252px); padding: 10px; }
  .hm-ui .hm-rc-rates { gap: 4px 8px; }
  .hm-ui .hm-rc-rate { gap: 4px; }
  .hm-ui .hm-rc-rate i { width: clamp(7px, 1.6vw, 12px); }
  .hm-ui .hm-rc-head b { font-size: 19px; }
}

.hm-ui .hm-kb { background: rgba(48,30,14,.45); }
.hm-ui .hm-kb-card { color: var(--pk); background: var(--p-paper); font-family: var(--hm-body); border-radius: 10px 16px 12px 18px;
  box-shadow: 0 0 0 2.5px var(--pk), 0 6px 0 2.5px var(--pk), 0 18px 40px rgba(40,25,10,.35); }
.hm-ui .hm-kb-card h2 { color: var(--pk); font-family: var(--hm-hand); font-weight: 400; font-size: 28px; letter-spacing: 3px; }
.hm-ui .hm-kb-tip { color: var(--pk2); }
.hm-ui .hm-kb-row button { color: var(--pk); background: #fffaf0; font-family: var(--hm-body);
  box-shadow: 0 0 0 2px var(--pk), 0 3px 0 2px var(--pk); }
.hm-ui .hm-kb-row button:hover, .hm-ui .hm-kb-row button:focus-visible { background: #fff;
  box-shadow: 0 0 0 2px var(--pk), 0 3px 0 2px var(--pk), 0 0 0 5px rgba(227,167,58,.55); }
.hm-ui .hm-kb-row button.listening { background: var(--pgold); }
.hm-ui .hm-kb-msg { color: var(--pac); }
.hm-ui .hm-kb-foot button { color: var(--pk); background: var(--p-paper); font-family: var(--hm-body); box-shadow: 0 0 0 2px var(--pk), 0 3px 0 2px var(--pk); }
.hm-ui .hm-kb-foot button.primary { background: var(--p-warm); }
.hm-ui .hm-kb-foot button:focus-visible { outline-color: var(--pac); }

/* ---------- 暂停窗（Esc） ---------- */
.hm-ui .hm-pause { position: absolute; inset: 0; z-index: 60; display: grid; place-items: center; padding: 12px; pointer-events: auto;
  background: rgba(48,30,14,.42); }
.hm-ui .hm-pause[hidden] { display: none; }
.hm-ui .hm-pause-card { width: min(320px, 100%); padding: 18px 22px 14px; text-align: center; border-radius: 10px 16px 12px 18px; color: var(--pk);
  background: var(--p-paper); box-shadow: 0 0 0 2.5px var(--pk), 0 6px 0 2.5px var(--pk), 0 18px 40px rgba(40,25,10,.35);
  font: 400 13px/1.5 var(--hm-body); transform: rotate(-.6deg); animation: hmPauseIn .18s ease-out; }
@keyframes hmPauseIn { from { opacity: 0; transform: rotate(-.6deg) scale(.94); } }
.hm-ui .hm-pause-card h2 { margin: 0 0 2px; font: 400 32px/1.15 var(--hm-hand); letter-spacing: 3px; color: var(--pk); }
.hm-ui .hm-pause-card p { margin: 0 0 14px; color: var(--pk2); }
.hm-follow { display: grid; grid-template-columns: auto 1fr 1fr; align-items: center; gap: 4px; margin: 0 0 16px; }
.hm-follow span { margin-right: 6px; }
.hm-follow button { padding: 7px 3px; color: var(--pk); background: #e9dcbd; font: inherit; border: 1.5px solid #b9a685; border-radius: 8px; cursor: pointer; }
.hm-follow button:hover { border-color: var(--pk); }
.hm-follow button[aria-pressed=true] { color: #fff2ca; background: #41355b; border-color: var(--pk); box-shadow: 0 2px var(--pk); }
.hm-follow button[aria-pressed=true]::before { content: '✓ '; color: #ffdc78; }
@media (max-height: 335px) { .hm-ui .hm-pause-card { max-height: calc(100dvh - 30px); overflow: auto; } }
.hm-ui .hm-pause-btns { display: grid; gap: 10px; }
.hm-ui .hm-pause-btns button { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 46px; padding: 10px 18px; border: 0;
  border-radius: 12px 16px 13px 15px; cursor: pointer; font: 400 20px/1.2 var(--hm-hand); letter-spacing: 2px; color: var(--pk);
  background: var(--p-paper); box-shadow: 0 0 0 2.5px var(--pk), 0 4px 0 2.5px var(--pk); transition: transform .12s, box-shadow .12s; }
.hm-ui .hm-pause-btns button.primary { background: var(--p-warm); }
.hm-ui .hm-pause-btns button:hover { transform: translateY(-2px); box-shadow: 0 0 0 2.5px var(--pk), 0 6px 0 2.5px var(--pk), 0 0 0 5px rgba(227,167,58,.35); }
.hm-ui .hm-pause-btns button:active { transform: translateY(2px); box-shadow: 0 0 0 2.5px var(--pk), 0 1px 0 2.5px var(--pk); }
.hm-ui .hm-pause-btns button:focus-visible { outline: 3px solid var(--pac); outline-offset: 3px; }
.hm-ui .hm-pause kbd { letter-spacing: 0; }
.hm-ui .hm-pause small { display: block; margin-top: 10px; color: var(--pk2); font-size: 11px; }

/* ---------- 结算页：纸卡片 + 便签式奖项 ---------- */
.hm-ui .hm-awards { background: radial-gradient(ellipse at center, rgba(70,45,20,.3), rgba(36,24,12,.7)); }
.hm-ui .hm-award-card { color: var(--pk); background: var(--p-paper); scrollbar-color: var(--pp3) transparent;
  box-shadow: 0 0 0 3px var(--pk), 0 8px 0 3px var(--pk), 0 22px 60px rgba(30,20,10,.45); }
.hm-ui .hm-award-head small { color: var(--pac); font-family: var(--hm-body); }
.hm-ui .hm-award-head h2 { background: linear-gradient(180deg, #fff9e0 0%, #ffd75e 45%, #e3961c 70%, #ffe7a0 100%); -webkit-background-clip: text; background-clip: text;
  -webkit-text-stroke: 1.5px var(--pk); filter: drop-shadow(0 3px 0 var(--pk)); }
.hm-ui .hm-award-head p { color: var(--pk2); font-family: var(--hm-body); }
.hm-ui .hm-award-grid article { background: #fffaf0; font-family: var(--hm-body); box-shadow: 0 0 0 2px var(--pk), 0 3px 0 2px var(--pk); transform: rotate(-.4deg); }
.hm-ui .hm-award-grid article:nth-child(even) { transform: rotate(.5deg); }
.hm-ui .hm-award-grid article div { filter: none; }
.hm-ui .hm-award-grid article b { color: var(--pk); }
.hm-ui .hm-award-grid article strong { color: var(--pac); }
.hm-ui .hm-award-grid article small { color: var(--pk2); }
.hm-ui .hm-award-grid article p { color: #4a3f52; }
@media (prefers-reduced-motion: reduce) { .hm-ui .hm-pause-card { animation: none; } .hm-ui .hm-award-grid article { transform: none; } }
`;
