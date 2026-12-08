// 主菜单「场景即菜单」：不再用大卡片挡住浮空岛。烫金悬浮标题 + 星尘、紫色缎带副标题、符文石板按钮、
// 底部淡色键位条、右上角小喇叭；开始考核时全屏展开一道魔法阵。放在其它样式之后，覆盖旧的卡片样式。
const FONT = `'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif`;

export const MENU_CSS = `
.hm-menu { background: radial-gradient(ellipse 80% 75% at 50% 42%, rgba(40,20,90,0) 45%, rgba(25,12,60,.5) 100%); }
.hm-menu-card { width: min(660px, 100%); padding: 20px; border: 0; border-radius: 0; background: none; box-shadow: none;
  scrollbar-gutter: auto; text-align: center; }
.hm-menu-title { position: relative; display: inline-block; padding: 8px 30px 4px; animation: hmFloat 3.2s ease-in-out infinite alternate; }
.hm-menu h1 { margin: 0; padding-left: 8px; font: 1000 clamp(44px, 9vw, 86px)/1.12 ${FONT}; letter-spacing: 8px; text-shadow: none;
  color: transparent; background: linear-gradient(180deg, #fff7cc 0%, #ffd75e 42%, #e3961c 68%, #ffe48f 100%);
  -webkit-background-clip: text; background-clip: text; -webkit-text-stroke: 2px #3b1d5e;
  filter: drop-shadow(0 5px 0 #191530) drop-shadow(0 0 22px rgba(180,107,255,.85)); }
.hm-dust { position: absolute; left: var(--x); top: var(--y); font-style: normal; font-size: var(--s, 15px); line-height: 1; color: #ffe48f;
  text-shadow: 0 0 8px #b46bff, 0 0 2px #fff; pointer-events: none; animation: hmTwinkle 1.7s var(--d, 0s) ease-in-out infinite alternate; }
@keyframes hmFloat { from { transform: translateY(3px); } to { transform: translateY(-5px); } }
@keyframes hmTwinkle { from { opacity: .15; transform: scale(.55) rotate(0deg); } to { opacity: 1; transform: scale(1.15) rotate(25deg); } }
.hm-menu p { display: inline-block; margin: 10px 0 22px; padding: 6px 20px; border-radius: 999px; background: rgba(43,29,77,.88);
  color: #f6e9ff; font: 800 15px/1.4 ${FONT}; letter-spacing: 2px; box-shadow: 0 0 0 2px var(--hm-ink), 0 0 18px rgba(180,107,255,.5); }
.hm-menu-buttons { gap: 14px; margin-bottom: 18px; }
.hm-menu-buttons button { position: relative; border: 0; border-radius: 14px; min-height: 50px; padding: 13px 28px 13px 46px; cursor: pointer;
  font: 900 17px/1.2 ${FONT}; letter-spacing: 2px; color: #ffe9a8; text-shadow: 0 0 8px rgba(255,214,110,.75);
  background: linear-gradient(160deg, #6a5590, #2b1d4d);
  box-shadow: 0 0 0 2.5px var(--hm-ink), inset 0 0 0 2px rgba(242,193,78,.55), 0 5px 0 2.5px var(--hm-ink), 0 0 22px rgba(180,107,255,.55);
  transition: transform .12s, box-shadow .2s; }
.hm-menu-buttons button::before { content: attr(data-rune); position: absolute; left: 17px; top: 50%; transform: translateY(-50%);
  font-size: 18px; color: #c79bff; text-shadow: 0 0 10px #b46bff; transition: color .2s, text-shadow .2s; }
.hm-menu-buttons button + button { color: #fff6e3; text-shadow: none; background: linear-gradient(160deg, #8d8499, #554d63);
  box-shadow: 0 0 0 2.5px var(--hm-ink), inset 0 0 0 2px rgba(255,255,255,.25), 0 5px 0 2.5px var(--hm-ink); }
.hm-menu-buttons button + button::before { color: #e8e0f2; text-shadow: none; }
.hm-menu-buttons button:hover { transform: translateY(-2px);
  box-shadow: 0 0 0 2.5px var(--hm-ink), inset 0 0 0 2px #ffd75e, 0 7px 0 2.5px var(--hm-ink), 0 0 34px rgba(200,140,255,.9); }
.hm-menu-buttons button:hover::before { color: #ffd75e; text-shadow: 0 0 12px #ffd75e; }
.hm-menu-buttons button:active { transform: translateY(3px); box-shadow: 0 0 0 2.5px var(--hm-ink), inset 0 0 0 2px #ffd75e, 0 2px 0 2.5px var(--hm-ink); }
.hm-menu-island { margin-top: 4px; color: #ffe9a8; font: 900 13px/1.3 ${FONT}; letter-spacing: 4px;
  -webkit-text-stroke: 3px var(--hm-ink); paint-order: stroke fill; }
.hm-menu-options { position: absolute; z-index: 2; top: 14px; right: 14px; margin: 0; }
.hm-menu-options .hm-btn { min-height: 32px; padding: 6px 12px; color: #f6e9ff; background: rgba(43,29,77,.88);
  box-shadow: 0 0 0 2px var(--hm-ink), 0 3px 0 2px var(--hm-ink); }
.hm-menu-options .hm-btn:hover { background: #3d2a6b; }
.hm-menu-hint { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); width: max-content; max-width: calc(100% - 24px);
  display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 5px 12px; padding: 7px 16px; border-radius: 16px;
  background: rgba(25,16,48,.72); color: #f3e8ff; font: 700 12px/1.3 ${FONT}; }
.hm-menu-hint span { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
/* z-index 11：在战斗 HUD（12，含「第 N 波」横幅、血条）之下，在场景和键位条之上；中心不再泛白 */
.hm-warp { position: absolute; z-index: 11; inset: 0; display: grid; place-items: center; pointer-events: none; overflow: hidden;
  visibility: hidden; opacity: 0; background: radial-gradient(circle, rgba(150,80,230,.16), rgba(110,50,200,.2) 45%, transparent 72%); }
.hm-warp i { position: absolute; width: 70vmin; height: 70vmin; border-radius: 50%; border: 3px dashed #ffd75e;
  box-shadow: 0 0 0 10px rgba(180,107,255,.25), inset 0 0 40px rgba(180,107,255,.6), 0 0 40px rgba(255,215,94,.6); }
.hm-warp i + i { width: 42vmin; height: 42vmin; border: 6px double #c79bff; box-shadow: 0 0 24px rgba(180,107,255,.7), inset 0 0 18px rgba(180,107,255,.5); }
.hm-warp.go { visibility: visible; animation: hmWarp .9s ease-out forwards; }
.hm-warp.go i { animation: hmWarpRing .9s ease-out forwards; }
.hm-warp.go i + i { animation-name: hmWarpRing2; }
@keyframes hmWarp { 0% { opacity: 0; } 18% { opacity: 1; } 100% { opacity: 0; } }
@keyframes hmWarpRing { from { transform: scale(.2) rotate(0deg); } to { transform: scale(2.4) rotate(160deg); } }
@keyframes hmWarpRing2 { from { transform: scale(.3) rotate(0deg); } to { transform: scale(2.8) rotate(-210deg); } }
@media (max-width: 620px) {
  .hm-menu-card { padding: 16px 12px; }
  .hm-menu h1 { letter-spacing: 4px; padding-left: 4px; }
  .hm-menu-title { padding-inline: 16px; }
  .hm-menu p { font-size: 13px; letter-spacing: 1px; padding-inline: 14px; }
  .hm-menu-buttons { gap: 10px; }
  .hm-menu-buttons button { padding: 12px 18px 12px 38px; font-size: 15px; letter-spacing: 1px; }
  .hm-menu-buttons button::before { left: 13px; }
  .hm-menu-hint { gap: 4px 9px; font-size: 11px; padding: 6px 10px; }
}
@media (max-height: 460px) {
  .hm-menu-card { padding-block: 10px; }
  .hm-menu-title { padding-block: 2px; }
  .hm-menu h1 { font-size: 40px; }
  .hm-menu p { margin: 6px 0 12px; font-size: 13px; }
  .hm-menu-buttons { margin-bottom: 8px; }
  .hm-menu-buttons button { min-height: 42px; padding-block: 9px; }
  .hm-menu-island { font-size: 11px; }
  .hm-menu-hint { bottom: 8px; font-size: 11px; padding: 5px 10px; }
  .hm-menu-options { top: 8px; right: 8px; }
}
`;
