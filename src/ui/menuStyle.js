// 主菜单「场景即菜单」：不再用大卡片挡住浮空岛。烫金悬浮标题 + 星尘、紫色缎带副标题、符文石板按钮、
// 底部淡色键位条、右上角小喇叭；开始考核时全屏展开一道魔法阵。放在其它样式之后，覆盖旧的卡片样式。
const FONT = `'HM Maiyuan', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif`;

export const MENU_CSS = `
.hm-menu { background: radial-gradient(ellipse 80% 75% at 50% 42%, rgba(40,20,90,0) 45%, rgba(25,12,60,.5) 100%); }
.hm-menu-card { width: min(880px, 100%); padding: 14px; border: 0; border-radius: 0; background: none; box-shadow: none;
  scrollbar-gutter: auto; text-align: center; }
.hm-menu-title { position: relative; display: inline-block; padding: 8px 30px 4px; animation: hmFloat 3.2s ease-in-out infinite alternate; }
.hm-menu h1 { margin: 0; padding-left: 8px; font: 1000 clamp(52px, min(13.5vw, 11vh), 108px)/1.12 ${FONT}; letter-spacing: 8px; text-shadow: none;
  color: transparent; background: linear-gradient(180deg, #fff7cc 0%, #ffd75e 42%, #e3961c 68%, #ffe48f 100%);
  -webkit-background-clip: text; background-clip: text; -webkit-text-stroke: 2px #3b1d5e;
  filter: drop-shadow(0 5px 0 #191530) drop-shadow(0 0 22px rgba(180,107,255,.85)); }
.hm-dust { position: absolute; left: var(--x); top: var(--y); font-style: normal; font-size: var(--s, 15px); line-height: 1; color: #ffe48f;
  text-shadow: 0 0 8px #b46bff, 0 0 2px #fff; pointer-events: none; animation: hmTwinkle 1.7s var(--d, 0s) ease-in-out infinite alternate; }
@keyframes hmFloat { from { transform: translateY(3px); } to { transform: translateY(-5px); } }
@keyframes hmTwinkle { from { opacity: .15; transform: scale(.55) rotate(0deg); } to { opacity: 1; transform: scale(1.15) rotate(25deg); } }
.hm-menu p { display: inline-block; margin: 10px 0 22px; padding: 6px 20px; border-radius: 999px; background: rgba(43,29,77,.88);
  color: #f6e9ff; font: 800 15px/1.4 ${FONT}; letter-spacing: 2px; box-shadow: 0 0 0 2px var(--hm-ink), 0 0 18px rgba(180,107,255,.5); }
.hm-menu-buttons { display: grid; grid-template-columns: repeat(3, minmax(0, 138px)); gap: 16px 14px; align-items: center; margin-bottom: 16px; }
.hm-menu.has-save .hm-menu-buttons { grid-template-columns: repeat(4, minmax(0, 134px)); }
.hm-menu-buttons button { position: relative; display: flex; align-items: center; justify-content: center; gap: 8px;
  min-height: 41px; padding: 8px 6px; cursor: pointer; white-space: nowrap; font-size: 16px; letter-spacing: 1px; }
.hm-menu-buttons button[hidden] { display: none; }
.hm-menu-buttons svg { width: 19px; height: 19px; flex: none; fill: none; stroke: #456487; stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
.hm-menu-buttons .hm-primary {
  grid-column: 1 / -1; justify-self: center; min-width: min(258px, 100%); max-width: 100%; min-height: 56px; padding-inline: 26px;
  font-size: 24px; letter-spacing: 3px; }
.hm-menu-buttons .hm-resume { font-size: 19px; letter-spacing: 1px; padding-inline: 48px; }
.hm-menu-buttons .hm-primary::before,
.hm-menu-buttons .hm-primary::after { content: ''; position: absolute; width: 17px; height: 23px;
  clip-path: polygon(50% 0, 65% 37%, 100% 50%, 65% 63%, 50% 100%, 35% 63%, 0 50%, 35% 37%); background: #984420; }
.hm-menu-buttons .hm-primary::before { left: 16px; }
.hm-menu-buttons .hm-primary::after { right: 16px; }
.hm-menu-buttons button:hover { transform: translateY(-2px); }
.hm-menu-island { margin-top: 4px; color: #ffe9a8; font: 900 13px/1.3 ${FONT}; letter-spacing: 4px;
  -webkit-text-stroke: 3px var(--hm-ink); paint-order: stroke fill; }
.hm-menu-options { position: absolute; z-index: 2; top: 14px; right: 14px; margin: 0; }
.hm-menu-options .hm-btn { min-height: 32px; padding: 6px 12px; color: #f6e9ff; background: rgba(43,29,77,.88);
  box-shadow: 0 0 0 2px var(--hm-ink), 0 3px 0 2px var(--hm-ink); }
.hm-menu-options .hm-btn:hover { background: #3d2a6b; }
.hm-menu-hint { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); width: max-content; max-width: calc(100% - 24px);
  display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 5px 12px; padding: 7px 16px; border-radius: 16px;
  background: rgba(25,16,48,.72); color: #f3e8ff; font: 700 12px/1.3 ${FONT}; }
.hm-menu-hint span { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; white-space: nowrap; }
.hm-menu-hint kbd { max-width: 100%; }
.hm-menu-hint kbd[data-bind="move"] { flex-shrink: 1; white-space: normal; overflow-wrap: anywhere; min-height: 20px; height: auto; }
.hm-menu.zoomed .hm-menu-hint span:not(.hm-zoom-tip) { display: none; }
.hm-menu .hm-campaign-menu { display: inline-flex; flex-wrap: nowrap; align-items: center; max-width: 100%; margin: 0; padding: 3px 7px; gap: 3px; }
.hm-menu .hm-campaign-menu :is(button,a) { display: inline-flex; align-items: center; justify-content: center; gap: 5px; padding: 5px 10px; white-space: nowrap; min-height: 30px; }
.hm-campaign-menu span { padding: 0 6px; }
.hm-campaign-menu b { display: grid; place-items: center; width: 18px; height: 18px; }
.hm-menu .hm-campaign-menu a { margin-left: 3px; }
.hm-pick-tip { position: absolute; left: 50%; transform: translateX(-50%); white-space: nowrap; pointer-events: none; }
.hm-menu.zoomed .hm-pick-tip { display: none; }
/* z-index 11：在战斗 HUD（12，含「第 N 波」横幅、血条）之下，在场景和键位条之上；中心不再泛白 */
.hm-warp { position: absolute; z-index: 11; inset: 0; display: grid; place-items: center; pointer-events: none; overflow: hidden;
  visibility: hidden; opacity: 0; background: radial-gradient(circle, rgba(150,80,230,.16), rgba(110,50,200,.2) 45%, transparent 72%); }
.hm-warp i { position: absolute; width: 70vmin; height: 70vmin; border-radius: 50%; border: 3px dashed #ffd75e;
  box-shadow: 0 0 0 10px rgba(180,107,255,.25), inset 0 0 40px rgba(180,107,255,.6), 0 0 40px rgba(255,215,94,.6); }
.hm-warp i + i { width: 42vmin; height: 42vmin; border: 6px double #c79bff; box-shadow: 0 0 24px rgba(180,107,255,.7), inset 0 0 18px rgba(180,107,255,.5); }
.hm-warp.clear { background: radial-gradient(circle, rgba(255,220,102,.2), rgba(255,159,90,.14) 48%, transparent 74%); }
.hm-warp.clear i { border-color: #ffe066; box-shadow: 0 0 0 10px rgba(255,224,102,.25), inset 0 0 40px rgba(255,180,84,.55), 0 0 42px rgba(255,224,102,.7); }
.hm-warp.clear i + i { border-color: #ff9f5a; box-shadow: 0 0 24px rgba(255,159,90,.65), inset 0 0 18px rgba(255,224,102,.55); }
.hm-warp.boss { background: radial-gradient(circle, rgba(255,75,102,.22), rgba(180,30,60,.18) 48%, transparent 74%); }
.hm-warp.boss i { border-color: #ff4b66; box-shadow: 0 0 0 10px rgba(255,75,102,.24), inset 0 0 40px rgba(255,75,102,.6), 0 0 44px rgba(255,210,87,.65); }
.hm-warp.boss i + i { border-color: #ffd257; box-shadow: 0 0 26px rgba(255,210,87,.7), inset 0 0 18px rgba(255,75,102,.55); }
.hm-warp.go { visibility: visible; animation: hmWarp .9s ease-out forwards; }
.hm-warp.go i { animation: hmWarpRing .9s ease-out forwards; }
.hm-warp.go i + i { animation-name: hmWarpRing2; }
@keyframes hmWarp { 0% { opacity: 0; } 18% { opacity: 1; } 100% { opacity: 0; } }
@keyframes hmWarpRing { from { transform: scale(.2) rotate(0deg); } to { transform: scale(2.4) rotate(160deg); } }
@keyframes hmWarpRing2 { from { transform: scale(.3) rotate(0deg); } to { transform: scale(2.8) rotate(-210deg); } }
@media (max-width: 620px) {
  .hm-menu-card { padding: 8px 4px; }
  .hm-menu h1 { letter-spacing: 4px; padding-left: 4px; }
  .hm-menu-title { padding-inline: 16px; }
  .hm-menu p { font-size: 13px; letter-spacing: 1px; padding-inline: 14px; }
  .hm-menu-buttons { gap: 14px 10px; }
  .hm-menu-buttons button { padding: 6px 3px; min-height: 38px; font-size: 14px; letter-spacing: .5px; gap: 4px; }
  .hm-menu.has-save .hm-menu-buttons { grid-template-columns: repeat(2,minmax(0,160px)); gap: 12px 10px; }
  .hm-menu-buttons .hm-primary { min-height: 46px; min-width: min(220px, 100%); }
  .hm-menu-buttons .hm-resume { padding-inline: 36px; letter-spacing: 0; font-size: 16px; }
  .hm-menu-buttons .hm-primary::before { left: 11px; }
  .hm-menu-buttons .hm-primary::after { right: 11px; }
  .hm-menu-buttons svg { width: 16px; height: 16px; }
  .hm-menu .hm-campaign-menu { padding-inline: 4px; gap: 1px; }
  .hm-menu .hm-campaign-menu :is(button,a) { font-size: 12px; padding: 5px; gap: 3px; }
  .hm-campaign-menu span { padding-inline: 4px; }
  .hm-menu-hint { gap: 7px 10px; font-size: 11px; padding: 8px 10px; }
  .hm-menu-hint .hm-extra-key, .hm-menu:not(.zoomed) .hm-zoom-tip { display: none; }
}
@media (max-width: 365px) {
  .hm-campaign-menu span, .hm-menu-buttons svg { display: none; }
  .hm-menu-buttons .hm-resume { font-size: 14px; }
}
@media (max-height: 610px) {
  .hm-menu-card { padding-block: 6px; }
  .hm-menu-title { padding-block: 2px; }
  .hm-menu h1 { font-size: clamp(39px,10vh,58px); }
  .hm-menu-buttons { margin-bottom: 12px; gap: 11px 10px; }
  .hm-menu-buttons button { min-height: 34px; padding-block: 5px; }
  .hm-menu-hint { bottom: 8px; font-size: 11px; padding: 5px 10px; }
  .hm-menu-options { top: 8px; right: 8px; }
}
@media (min-width: 480px) and (max-height: 560px) {
  .hm-menu .hm-menu-card .hm-menu-buttons { display: flex; align-items: center; gap: 12px; }
  .hm-menu .hm-menu-buttons button { min-width: 0; font-size: 14px; padding: 6px 12px; }
  .hm-menu .hm-menu-buttons .hm-primary { min-height: 40px; font-size: 16px; padding-inline: 33px; letter-spacing: .5px; }
  .hm-menu-buttons .hm-primary::before { left: 9px; }
  .hm-menu-buttons .hm-primary::after { right: 9px; }
}
@media (max-height: 460px) {
  .hm-menu .hm-pick-tip { display: none; }
  .hm-menu-title { margin-bottom: 12px; }
  .hm-menu .hm-campaign-menu :is(button,a) { min-height: 27px; padding-block: 3px; }
}
@media (max-height: 560px) and (max-width: 780px) {
  .hm-menu-buttons svg, .hm-menu-hint .hm-extra-key { display: none; }
  .hm-menu .hm-menu-buttons button { padding-inline: 5px; }
}
@media (min-width: 480px) and (max-width: 650px) and (max-height: 560px) {
  .hm-menu .hm-menu-buttons button { font-size: 13px; letter-spacing: 0; }
  .hm-menu .hm-menu-buttons .hm-resume { font-size: 14px; padding-inline: 10px; }
  .hm-menu-buttons .hm-resume::before, .hm-menu-buttons .hm-resume::after { display: none; }
}
@media (max-height: 425px) and (max-width: 530px) {
  .hm-menu:not(.zoomed) .hm-menu-hint { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .hm-warp { display: none !important; }
  .hm-menu-title, .hm-dust { animation: none; }
  .hm-menu-buttons button { transition: none; }
}
`;
