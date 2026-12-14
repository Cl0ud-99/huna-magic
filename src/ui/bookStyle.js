// 法术图鉴：钢笔手札风（羊皮纸 + 横线 + 胶带便签 + 手写体），打开时像卷轴一样从中间向上下滚开。
// 字体：标题 / 法术名 站酷庆科黄油体 ZCOOL QingKe HuangYou，正文 寒蝉全圆体 ChillRoundF，均为 SIL OFL 1.1 子集（work/fetch-book-fonts.mjs 生成，许可见 src/assets/）。
// 卷轴动画只动 clip-path 和两根轴的位置，不改 .hm-book-card 的盒子尺寸（布局回归按盒子尺寸检查）；
// 关闭按钮是挂在上轴上的蜡封，不在被裁切的纸面里，动画全程都能点。结构规则先注入，再应用这里的图鉴外观。
const HAND_URL = new URL('../assets/hm-hand.woff2', import.meta.url).href;
const BODY_URL = new URL('../assets/hm-book.woff2', import.meta.url).href;
const svg = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const NOISE = svg(`<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .32 0 0 0 0 .22 0 0 0 0 .1 .7 0 0 0 -.25'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`);
const EASE = 'cubic-bezier(.25,.75,.25,1)';

export const BOOK_CSS = `
@font-face { font-family: 'HM Hand'; src: url(${HAND_URL}) format('woff2'); font-display: swap; }
@font-face { font-family: 'HM Book'; src: url(${BODY_URL}) format('woff2'); font-display: swap; }
.hm-ui .hm-book { --bk-paper1: #fbf3de; --bk-paper2: #ead8ae; --bk-ink: #26314a; --bk-ink2: #5b5f72; --bk-accent: #b5502a;
  --bk-gold: #8a6a3a; --bk-rule: rgba(70,90,130,.2); --bk-margin: 44px; --bk-rod: 18px;
  --bk-hand: 'HM Hand', 'HM Book', KaiTi, STKaiti, serif; --bk-body: 'HM Book', KaiTi, STKaiti, serif;
  background: rgba(15,8,4,.5); }

/* 卡片本身不再滚动也不画背景：纸面 (.hm-book-paper) + 滚动区 (.hm-book-scroll) + 上下两根轴 */
.hm-ui .hm-book-card, .hm-ui .hm-book.open .hm-book-card { position: relative; display: flex; flex-direction: column;
  width: min(980px, 100%); padding: calc(var(--bk-rod) / 2) 14px; overflow: visible; border-radius: 0; background: none;
  box-shadow: none; transform: none; transition: none; color: var(--bk-ink); font: 400 14px/1.5 var(--bk-body); }
.hm-book-defs { position: absolute; width: 0; height: 0; overflow: hidden; }
.hm-book-paper { position: absolute; inset: calc(var(--bk-rod) / 2) 14px; z-index: 0; border-radius: 3px; filter: url(#hm-book-rough);
  background: ${NOISE},
    linear-gradient(90deg, transparent var(--bk-margin), rgba(181,80,42,.4) var(--bk-margin) calc(var(--bk-margin) + 1px), transparent calc(var(--bk-margin) + 1px)),
    repeating-linear-gradient(transparent 0 29px, var(--bk-rule) 29px 30px),
    radial-gradient(ellipse at 50% 38%, var(--bk-paper1) 0 50%, var(--bk-paper2) 100%);
  box-shadow: inset 0 0 50px rgba(120,84,40,.32), inset 0 0 6px rgba(120,84,40,.32), 0 18px 40px rgba(0,0,0,.55); }
.hm-book-scroll { position: relative; z-index: 1; flex: 1 1 auto; min-height: 0; overflow: auto; overscroll-behavior: contain;
  padding: 28px 30px 18px calc(var(--bk-margin) + 18px); scrollbar-width: thin; scrollbar-color: var(--bk-gold) transparent; }

/* 木轴 + 两端铜帽；pointer-events 关掉，只有上面的蜡封能点 */
.hm-book-rod { position: absolute; left: 2px; right: 2px; z-index: 2; height: var(--bk-rod); border-radius: 9px; pointer-events: none;
  background: linear-gradient(180deg, #e0bb84 0%, #a8743c 35%, #7a4b22 70%, #4f2e12 100%);
  box-shadow: 0 3px 6px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,240,210,.5); }
.hm-book-rod.top { top: 0; }
.hm-book-rod.bottom { bottom: 0; }
.hm-book-rod::before, .hm-book-rod::after { content: ''; position: absolute; top: 50%; width: 14px; height: 28px; translate: 0 -50%;
  border-radius: 6px; background: radial-gradient(circle at 40% 35%, #f3d590, #b8862f 55%, #6e4a14); box-shadow: 0 2px 4px rgba(0,0,0,.45); }
.hm-book-rod::before { left: -2px; }
.hm-book-rod::after { right: -2px; }
.hm-ui .hm-book-rod button { position: absolute; right: 34px; top: 50%; translate: 0 -50%; width: 40px; height: 40px; padding: 0;
  display: grid; place-items: center; border: 0; border-radius: 50% 46% 52% 44%; cursor: pointer; pointer-events: auto;
  font: 700 18px/1 system-ui, sans-serif; color: #fbf3de;
  background: radial-gradient(circle at 38% 32%, #d0703f, var(--bk-accent) 55%, #7d3218);
  box-shadow: 0 2px 4px rgba(0,0,0,.45), inset 0 0 0 2px rgba(251,243,222,.45), inset 0 0 0 4px var(--bk-accent); transition: transform .12s; }
.hm-ui .hm-book-rod button:hover { transform: rotate(-8deg) scale(1.06); }
.hm-ui .hm-book-rod button:active { transform: scale(.94); }
.hm-ui .hm-book-rod button:focus-visible { outline: 2px solid var(--bk-ink); outline-offset: 2px; }

/* 展开：前 20% 合着的卷轴在中间浮现，然后上下轴滚开，纸面同步露出 */
.hm-book.open .hm-book-paper, .hm-book.open .hm-book-scroll { animation: hmUnroll .8s ${EASE} both; }
.hm-book.open .hm-book-rod.top { animation: hmRodTop .8s ${EASE} both; }
.hm-book.open .hm-book-rod.bottom { animation: hmRodBottom .8s ${EASE} both; }
@keyframes hmUnroll { 0%, 20% { clip-path: inset(50% -24px 50% -24px); } 100% { clip-path: inset(-24px -24px -48px -24px); } }
@keyframes hmRodTop { 0% { top: calc(50% - var(--bk-rod)); opacity: 0; transform: scaleX(.6); }
  20% { top: calc(50% - var(--bk-rod)); opacity: 1; transform: none; } 100% { top: 0; } }
@keyframes hmRodBottom { 0% { bottom: calc(50% - var(--bk-rod)); opacity: 0; transform: scaleX(.6); }
  20% { bottom: calc(50% - var(--bk-rod)); opacity: 1; transform: none; } 100% { bottom: 0; } }

.hm-ui .hm-book-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 18px; }
.hm-ui .hm-book-head b { flex: 0 0 auto; white-space: nowrap; font: 400 42px/1.1 var(--bk-hand); color: var(--bk-ink); letter-spacing: 2px; text-shadow: 0 0 1px currentColor; }
.hm-ui .hm-book-head span { flex: 1 1 260px; order: 0; color: var(--bk-ink2); font-size: 14px; }
.hm-ui .hm-book h4 { display: inline-block; margin: 18px 0 6px; padding: 0 14px 0 2px; font: 400 26px/1.15 var(--bk-hand); letter-spacing: 1px;
  color: var(--bk-ink); background: linear-gradient(transparent 58%, rgba(244,196,82,.55) 58% 92%, transparent 92%); }
.hm-ui .hm-book-grid { gap: 6px 26px; }

/* 角色便签：彩色圆章代替元素键，大招键是一枚小木牌 */
.hm-ui .hm-hero-mark { width: 38px; height: 38px; display: grid; place-items: center; border-radius: 50% 46% 52% 48%;
  font: 400 22px/1 var(--bk-hand); color: #fbf3de; background: radial-gradient(circle at 40% 35%, color-mix(in srgb, var(--c) 70%, #fff), var(--c) 60%, color-mix(in srgb, var(--c) 70%, #000));
  box-shadow: 0 0 0 1.5px var(--bk-ink), 0 2px 3px rgba(60,40,10,.3); }
.hm-ui .hm-book kbd.hm-hero-key { display: inline-block; min-width: 22px; margin: 0 2px; padding: 1px 6px; border-radius: 5px; text-align: center;
  font: 700 13px/1.3 var(--bk-body); color: var(--bk-ink); background: #f3e2b8; box-shadow: 0 0 0 1.2px var(--bk-ink), 0 2px 0 1.2px var(--bk-ink); }
.hm-ui .hm-hero-note { margin: 2px 0 4px; color: var(--bk-ink2); font-size: 13px; }

/* 每条法术 = 一张胶带贴着的便签 */
.hm-ui .hm-spell { position: relative; gap: 12px; margin: 8px 2px; padding: 12px 12px 10px; border: 0; border-radius: 2px;
  background: rgba(255,253,244,.78); box-shadow: 0 1px 3px rgba(60,40,10,.28); transform: rotate(var(--r, 0deg)); }
.hm-ui .hm-spell::before { content: ''; position: absolute; top: -7px; left: 50%; width: 54px; height: 15px; translate: -50% 0; rotate: -3deg;
  background: rgba(214,196,140,.7); box-shadow: 0 0 1px rgba(0,0,0,.2); }
.hm-ui .hm-spell-k { min-width: 66px; justify-content: center; align-self: center; }
.hm-ui .hm-spell-k:has(.hm-spell-icon) { flex-direction: column; gap: 5px; }
.hm-ui .hm-spell-k .hm-spell-icon { width: 46px; height: 46px; padding: 2px; border-radius: 50%; border: 2px solid var(--bk-ink);
  background: linear-gradient(#fffaed, color-mix(in srgb, var(--sc) 38%, #fff2d0)); box-shadow: 0 2px var(--bk-ink); }
.hm-ui .hm-spell-k > div { display: flex; align-items: center; gap: 3px; }
.hm-ui .hm-spell-k > div kbd.el { width: auto; min-width: 22px; height: 22px; font-size: 13px; }
.hm-ui .hm-spell-k i { font-style: normal; font-size: 13px; color: var(--bk-ink2); }
.hm-ui .hm-book kbd.el { width: 30px; height: 30px; display: grid; place-items: center; padding: 0; border-radius: 48% 52% 50% 46%;
  font: 700 15px/1 var(--bk-body); color: var(--bk-ink); box-shadow: 0 0 0 1.5px var(--bk-ink);
  background: radial-gradient(circle at 42% 38%, color-mix(in srgb, var(--c) 35%, var(--bk-paper1)), color-mix(in srgb, var(--c) 70%, var(--bk-paper2)) 85%); }
.hm-ui .hm-spell-b b { font: 400 24px/1.15 var(--bk-hand); color: var(--bk-ink); }
.hm-ui .hm-spell-b small { margin-left: 8px; color: var(--bk-gold); font-size: 13px; }
.hm-ui .hm-spell-b p { margin: 4px 0 0; font-size: 14px; line-height: 1.5; color: var(--bk-ink); }
.hm-ui .hm-spell-b em { display: inline-block; margin-right: 6px; padding: 0 5px; font-style: normal; font-weight: 400; font-size: 13px;
  line-height: 1.4; color: var(--bk-accent); background: none; border: 1px solid var(--bk-accent); border-radius: 3px; }
.hm-ui .hm-book-foot { margin-top: 14px; padding-top: 10px; border-top: 1px solid var(--bk-rule); font-size: 13px; color: var(--bk-ink2); }
.hm-ui .hm-book-foot kbd { padding: 1px 6px; font: 400 13px/1 var(--bk-body); color: var(--bk-ink); background: none;
  border: 1px solid var(--bk-ink2); border-radius: 3px; box-shadow: none; }

@media (max-width: 600px) {
  .hm-ui .hm-book { --bk-margin: 28px; }
  .hm-ui .hm-book-card, .hm-ui .hm-book.open .hm-book-card { padding-inline: 6px; }
  .hm-book-paper { inset: calc(var(--bk-rod) / 2) 6px; }
  .hm-book-scroll { padding: 26px 12px 14px calc(var(--bk-margin) + 10px); }
  .hm-ui .hm-book-head b { font-size: 32px; }
  .hm-ui .hm-book-head span { font-size: 13px; }
  .hm-ui .hm-book h4 { font-size: 22px; }
  .hm-ui .hm-spell-b b { font-size: 22px; }
  .hm-ui .hm-book-rod button { right: 22px; }
}
/* 窄屏：页边红线收窄，按键挪到法术名上方，说明文字不再被挤成两行 */
@media (max-width: 420px) {
  .hm-ui .hm-book { --bk-margin: 18px; }
  .hm-book-scroll { padding: 24px 10px 12px calc(var(--bk-margin) + 8px); }
  .hm-ui .hm-spell { flex-direction: column; gap: 6px; padding: 12px 10px 10px; }
  .hm-ui .hm-spell-k { align-self: flex-start; justify-content: flex-start; min-width: 0; }
  .hm-ui .hm-spell-k:has(.hm-spell-icon) { flex-direction: row; gap: 10px; }
}
@media (max-height: 460px) {
  .hm-book-scroll { padding-top: 24px; }
  .hm-ui .hm-book-head b { font-size: 30px; }
  .hm-ui .hm-book h4 { margin-top: 12px; font-size: 20px; }
  .hm-ui .hm-spell-b b { font-size: 20px; }
}
@media (prefers-reduced-motion: reduce) {
  .hm-book.open .hm-book-paper, .hm-book.open .hm-book-scroll, .hm-book.open .hm-book-rod { animation: none; }
}
`;
