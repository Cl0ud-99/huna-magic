// 战斗 HUD 的羊皮纸手绘皮肤：沿用法术图鉴的纸色、墨线和手写体（HM Hand / HM Book，字形子集由 work/fetch-book-fonts.mjs 生成）。
// 只改外观，DOM / 类名不变；由 ui.js 在结构样式之后注入。
// 宽屏（宽 > 820 且高 > 460）波次横幅挂在画面顶部正中；窄屏 / 矮屏仍放在左上队伍栏下面。
const HEART = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 22'%3E%3Cpath d='M12 21.5C5 15.6 1 11.6 1 6.8 1 3.5 3.5 1 6.6 1c2.3 0 4.3 1.3 5.4 3.3C13.1 2.3 15.1 1 17.4 1 20.5 1 23 3.5 23 6.8c0 4.8-4 8.8-11 14.7Z'/%3E%3C/svg%3E") center / contain no-repeat`;

const SHIELD = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 22'%3E%3Cpath d='M10 1 19 4v6c0 5.6-3.8 9.6-9 11C4.8 19.6 1 15.6 1 10V4Z'/%3E%3C/svg%3E")`;

export const SEAT_COLORS = ['#c19bff', '#58d9ff', '#ff907a', '#ffe063'];

export const HUD_CSS = `
${SEAT_COLORS.map((color, index) => `.hm-ui [data-seat="${index + 1}"] { --seat: ${color}; }`).join('\n')}
.hm-seat { display: grid; place-items: center; position: absolute; width: 19px; height: 19px;
  background: var(--seat); border-radius: 50%; border: 1.8px solid var(--hm-ink); color: var(--hm-ink);
  font: 900 13px/1 Arial, sans-serif; box-shadow: inset 0 2px 0 #ffffff65, 0 1px 0 var(--hm-ink); }
.hm-hpbar .hm-seat { left: calc(50% - 44px); bottom: -5px; }
.hm-player-marker { display: block; width: max-content; margin: 0 auto; filter: drop-shadow(0 2px 1px #25163370); }
.hm-player-marker svg { display: block; overflow: visible; }
.hm-drop-copy text { font: 400 20.5px 'HM Maiyuan',sans-serif; }
.hm-player-marker.blink .hm-eyes { transform-origin: 10px 14px; transform: scaleY(.18); }
@media (prefers-reduced-motion: no-preference) {
  .hm-player-marker .hm-talking { transform-origin: 16px 22px; animation: hmSpeak .18s ease-in-out alternate infinite; }
  @keyframes hmSpeak { to { transform: scaleY(.3); } }
}
.hm-hpbar.me .hm-seat { left: calc(50% - 53px); bottom: -4px; }
.hm-hpbar.down .hm-seat { left: calc(50% - 50px); }
.hm-hpbar.shielded .hm-seat { bottom: 6px; }
.hm-hpbar.casting .hm-seat { transform: scale(1.15); box-shadow: 0 0 0 2px #fff7dc, 0 0 8px 3px var(--seat); }
.hm-hpbar.casting b { color: var(--seat); }
.hm-spell-mark { left: 0; top: 0; width: 17px; height: 17px; font-size: 12px; box-shadow: 0 0 0 1px #fff9e4cc; }
.hm-spell-mark::after { content: ''; position: absolute; top: 100%; border: 4px solid transparent; border-top: 5px solid var(--hm-ink); }
.hm-spell-mark.area { opacity: .85; }
.hm-ui { --pp1: #fdf6e3; --pp2: #ecdcb2; --pp3: #d6bb80; --pk: #2a2238; --pk2: #6b5f70; --pac: #b5502a; --pgold: #e3a73a;
  --hm-hand: 'HM Maiyuan', 'HM Hand', sans-serif; --hm-body: 'HM Maiyuan', 'HM Book', sans-serif;
  --p-paper: radial-gradient(ellipse at 50% 30%, var(--pp1) 0 50%, var(--pp2) 100%);
  --p-warm: radial-gradient(ellipse at 50% 30%, #fff4cf 0 50%, #f0d48a 100%);
  --p-outline: drop-shadow(1.6px 0 0 var(--pk)) drop-shadow(-1.6px 0 0 var(--pk)) drop-shadow(0 1.6px 0 var(--pk)) drop-shadow(0 -1.6px 0 var(--pk)); }
/* 两套界面字体都只有一个字重：不让浏览器把 font-weight 700/900 硬描粗（描出来边缘发糊），按字体原本的粗细显示 */
.hm-ui { font-synthesis: none; }

/* ---------- 左上队伍栏：圆章（外圈 = 大招能量）+ 名字 + 心形血格 ---------- */
.hm-ui .hm-vitals { width: 156px; }
.hm-ui .hm-hearts { gap: 6px; }
.hm-ui .hm-hearts [data-hero] { position: relative; display: flex; align-items: center; gap: 7px; padding: 3px 10px 3px 3px;
  border-radius: 24px 10px 12px 24px; background: var(--p-paper); color: var(--pk); font: 400 14px/1 var(--hm-hand);
  box-shadow: 0 0 0 2px var(--pk), 0 3px 0 2px var(--pk); transform: rotate(-.6deg); }
.hm-ui .hm-hearts [data-hero]:nth-child(even) { transform: rotate(.7deg); }
.hm-ui .hm-hearts [data-hero].ult::after { content: none; }
.hm-ui .hm-medal { position: relative; flex: 0 0 38px; width: 38px; height: 38px; padding: 3px; box-sizing: border-box; border-radius: 50%;
  background: conic-gradient(var(--pgold) calc(var(--e, 0) * 1%), rgba(42,34,56,.16) 0); box-shadow: 0 0 0 2px var(--pk); }
.hm-ui .hm-medal b { display: grid; place-items: center; width: 100%; height: 100%; border-radius: 50%; font: 900 20px/1 Arial, sans-serif; color: var(--pk);
  background: radial-gradient(circle at 38% 32%, color-mix(in srgb, var(--seat) 55%, #fff), var(--seat) 58%, color-mix(in srgb, var(--seat) 76%, #000));
  box-shadow: 0 0 0 1.5px var(--pk); }
.hm-ui .hm-hero-tag { display: grid; gap: 4px; min-width: 0; }
.hm-ui .hm-hero-tag b { font: 400 16px/1 var(--hm-hand); letter-spacing: 1px; color: var(--pk); white-space: nowrap; }
.hm-ui .hm-pips { display: flex; gap: 2px; font-style: normal; }
.hm-ui .hm-pips i { position: relative; flex: 0 0 auto; width: 14px; height: 13px; background: var(--pk); -webkit-mask: ${HEART}; mask: ${HEART}; }
.hm-ui .hm-pips i::before { content: ''; position: absolute; inset: 2px; background: var(--pp1); -webkit-mask: ${HEART}; mask: ${HEART}; }
.hm-ui .hm-pips i.on::before { background: radial-gradient(circle at 35% 30%, #ff8d9b, #e0394f 55%, #a51e36); }
/* 石甲护盾格：盾牌形，填充从下往上表示剩余时间 */
.hm-ui .hm-pips i.shield { width: 15px; height: 16px; margin: -2px 0 -1px 4px; -webkit-mask: ${SHIELD}; mask: ${SHIELD}; }
.hm-ui .hm-pips i.shield::before { inset: 2px; -webkit-mask: ${SHIELD}; mask: ${SHIELD};
  background: linear-gradient(to top, #2f86e6 0, #9ad6ff calc(var(--s, 100) * 1%), rgba(42,34,56,.18) calc(var(--s, 100) * 1%)); }
.hm-ui .hm-hearts .shield-low .hm-pips i.shield::before { animation: hmBlink .3s ease-in-out infinite alternate; }
.hm-ui .hm-hearts .me { background: var(--p-warm); box-shadow: 0 0 0 2px var(--pk), 0 3px 0 2px var(--pk), 0 0 0 5px rgba(227,167,58,.35); }
.hm-ui .hm-hearts .me .hm-hero-tag b::after { content: ' 你'; font: 700 11px/1 var(--hm-body); color: var(--pac); letter-spacing: 0; }
.hm-ui .hm-hearts .down { background: linear-gradient(#e6decd, #cfc4ad); color: var(--pk2); }
.hm-ui .hm-hearts .down .hm-medal b { filter: grayscale(1) brightness(.85); }
.hm-ui .hm-hearts .down .hm-medal::after { content: '倒'; position: absolute; inset: 0; display: grid; place-items: center; font: 400 22px/1 var(--hm-hand);
  color: #c23a2a; transform: rotate(-16deg); -webkit-text-stroke: 3px var(--pp1); paint-order: stroke fill; }
.hm-ui .hm-hearts .ult .hm-medal { animation: hmMedalGlow .9s ease-in-out infinite alternate; }
@keyframes hmMedalGlow { to { box-shadow: 0 0 0 2px var(--pk), 0 0 12px 4px rgba(255,200,80,.9); } }
.hm-ui .hm-hearts .low:not(.down) .hm-pips i.on::before { animation: hmBlink .45s ease-in-out infinite alternate; }
.hm-ui .hm-hearts .hurt { animation: hmHurtPaper .42s ease-out; }
@keyframes hmHurtPaper { 0% { background: #ffb3a8; } 20% { transform: translateX(-4px); } 45% { transform: translateX(4px); } 70% { transform: translateX(-2px); } 100% { transform: none; } }

/* ---------- 波次横幅：纸丝带 + 两条折角尾巴（墨线用一组 drop-shadow 描出整体轮廓） ---------- */
.hm-ui .hm-wave-status { position: relative; display: grid; justify-items: center; gap: 2px; margin: 10px 16px 0; padding: 5px 10px 6px;
  border-radius: 2px; background: var(--p-paper); color: var(--pk); box-shadow: none;
  filter: var(--p-outline) drop-shadow(0 3px 0 rgba(42,34,56,.6)); }
.hm-ui .hm-wave-status::before, .hm-ui .hm-wave-status::after { content: ''; position: absolute; top: 7px; bottom: -6px; width: 16px; background: var(--pp3); }
.hm-ui .hm-wave-status::before { left: -16px; clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, 45% 50%); }
.hm-ui .hm-wave-status::after { right: -16px; clip-path: polygon(0 0, 100% 0, 55% 50%, 100% 100%, 0 100%); }
.hm-ui .hm-wave-status b { font: 400 19px/1 var(--hm-hand); color: var(--pac); letter-spacing: 2px; }
.hm-ui .hm-wave-status small { font: 700 12px/1.2 var(--hm-body); color: var(--pk); font-variant-numeric: tabular-nums; }

/* ---------- 开波大横幅 ---------- */
.hm-ui .hm-wave { padding: 10px 34px 11px; border-radius: 3px; background: var(--p-paper); color: var(--pk); box-shadow: none;
  filter: var(--p-outline) drop-shadow(0 4px 0 rgba(42,34,56,.6)); }
.hm-ui .hm-wave::before, .hm-ui .hm-wave::after { content: ''; position: absolute; top: 10px; bottom: -8px; width: 24px; background: var(--pac); }
.hm-ui .hm-wave::before { left: -24px; clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, 42% 50%); }
.hm-ui .hm-wave::after { right: -24px; clip-path: polygon(0 0, 100% 0, 58% 50%, 100% 100%, 0 100%); }
.hm-ui .hm-wave b { font-family: var(--hm-hand); font-weight: 400; font-size: 30px; color: var(--pac); letter-spacing: 3px; -webkit-text-stroke: 0; }
.hm-ui .hm-wave small { font: 700 14px/1.3 var(--hm-body); color: var(--pk); }

/* ---------- Boss 条、救援提示 ---------- */
.hm-ui .hm-bossbar { border-radius: 6px 12px 6px 12px; background: var(--p-paper); color: var(--pk); box-shadow: 0 0 0 2px var(--pk), 0 4px 0 2px var(--pk); }
.hm-ui .hm-bossbar b { font: 400 18px/1.1 var(--hm-hand); color: #8f2630; letter-spacing: 3px; }
.hm-ui .hm-bossbar [role="meter"] { background: #3b2b33; border-color: var(--pk); }
.hm-ui .hm-bossbar i { background: repeating-linear-gradient(90deg, transparent 0 9px, rgba(0,0,0,.2) 9px 10px), linear-gradient(180deg, #ea5566, #a8203a); }
.hm-ui .hm-bossbar small { font: 700 11px/1.3 var(--hm-body); color: var(--pk2); }
.hm-ui .hm-revive { border-radius: 8px 14px 8px 14px; background: linear-gradient(#fff3c4, #f2d679); color: var(--pk);
  box-shadow: 0 0 0 2px var(--pk), 0 4px 0 2px var(--pk), 0 0 18px rgba(255,215,94,.5); }
.hm-ui .hm-revive b { font: 700 15px/1.3 var(--hm-body); color: var(--pk); }
.hm-ui .hm-revive-progress { background: rgba(42,34,56,.15); box-shadow: inset 0 0 0 1.5px var(--pk); }
.hm-ui .hm-revive-progress i { background: linear-gradient(90deg, var(--pac), var(--pgold)); }

.hm-cast-hint,.hm-cast-sparks { position:fixed;left:0;top:0;z-index:13;transform:translateX(-50%);display:flex;align-items:center;gap:4px;height:44px;pointer-events:none; }
.hm-cast-hint { filter:drop-shadow(0 2px #30213f) drop-shadow(0 -2px #30213f) drop-shadow(2px 0 #30213f) drop-shadow(-2px 0 #30213f) drop-shadow(0 3px 2px #30213f66); }
.hm-cast-hint:before { content:'';position:absolute;inset:28% 10%;background:linear-gradient(#fffbda,#ffda58);z-index:-1; }
.hm-rune,.hm-cast-face { position:relative;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:linear-gradient(#fffbe1 5%,color-mix(in srgb,var(--element) 40%,#fff1ae));box-shadow:inset 0 0 0 3px #ffe178,inset 0 3px 0 3px #fffef5;animation:hmCastIn .26s ease-out; }
.hm-cast-face { width:44px;height:44px;z-index:1; }
@keyframes hmCastIn { from { transform:scale(.48,1.25) rotate(-14deg) } 65% { transform:scale(1.14,.87) } }
@keyframes hmCastShake { from { transform:translateX(calc(-50% - 3px)) rotate(-4deg) } to { transform:translateX(calc(-50% + 3px)) rotate(4deg) } }
.hm-ui .hm-cast-face .hm-spell-icon { width:38px;height:38px; }
.hm-ui .hm-rune .hm-spell-icon { width:26px;height:26px; }
.hm-rune b { position:absolute;bottom:-5px;left:-3px;font:900 11px/14px Arial,sans-serif;min-width:15px;max-width:34px;text-align:center;color:#30213f;background:#fffade;border-radius:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
.hm-rune:nth-last-child(2) b { left:auto;right:-3px; }
.hm-rune.empty { background:#fff4ca;color:#a27a5b;font:900 18px/1 Arial; }
.hm-cast-hint strong { display:none; }
.hm-cast-hint.overload { animation:hmCastShake .07s infinite alternate; }
.hm-cast-hint.overload strong { display:block;position:absolute;z-index:3;left:50%;transform:translateX(-50%) rotate(-6deg);padding:3px 6px;background:#cf3654;color:#fff8b3;border-radius:1em;font:900 15px var(--hm-hand);white-space:nowrap; }
.hm-cast-sparks i { position:absolute;opacity:0;color:#ffe459;font:bold 18px/1 sans-serif;-webkit-text-stroke:1px #30213f;--dx:-46px;--dy:-26px; }
.hm-cast-sparks i:nth-child(2){--dx:45px;--dy:24px}.hm-cast-sparks i:nth-child(3){--dx:4px;--dy:34px}.hm-cast-sparks i:nth-child(4){--dx:-51px;--dy:18px}.hm-cast-sparks i:nth-child(5){--dx:42px;--dy:-20px}
@media(prefers-reduced-motion:reduce){.hm-cast-hint.overload,.hm-rune,.hm-cast-face{animation:none}.hm-cast-sparks{display:none}}
.hm-ui .hm-ult { background: conic-gradient(var(--pgold) calc(var(--p, 0) * 1%), rgba(42,34,56,.16) 0); box-shadow: 0 0 0 1.8px var(--pk); }
.hm-ui .hm-ult i { background: radial-gradient(circle at 40% 35%, #fffaf0, var(--pp2)); box-shadow: 0 0 0 1px var(--pk); }
.hm-ui .hm-ult b { font: 800 14px/1 Arial, sans-serif; color: var(--pk); max-width: 28px; overflow: hidden; text-overflow: ellipsis; }
.hm-ui .hm-ult::after { font: 400 10px/12px var(--hm-body); color: var(--pk); background: var(--pp2); box-shadow: 0 0 0 1.5px var(--pk); }
.hm-ui .hm-ult.ready { animation: hmUltPulsePaper .9s ease-in-out infinite alternate; }
.hm-ui .hm-ult.ready i { background: radial-gradient(circle at 40% 35%, #fff3b8, #f2b640); }
.hm-ui .hm-ult.ready::after { background: var(--pgold); }
@keyframes hmUltPulsePaper { from { box-shadow: 0 0 0 2.5px var(--pk), 0 3px 0 2.5px var(--pk), 0 0 0 0 rgba(255,200,80,0); }
  to { box-shadow: 0 0 0 2.5px var(--pk), 0 3px 0 2.5px var(--pk), 0 0 14px 5px rgba(255,200,80,.85); } }

/* ---------- 开局操作提示：纸便签，到时间慢慢淡出（按 H 随时叫回） ---------- */
.hm-ui .hm-keys { border-radius: 6px 12px 8px 14px; background: var(--p-paper); color: var(--pk); font-family: var(--hm-body);
  box-shadow: 0 0 0 2px var(--pk), 0 4px 0 2px var(--pk); transition: opacity .6s ease, visibility 0s linear .6s; }
.hm-ui .hm-keys:not(.off) { transition: opacity .25s ease; }
.hm-ui .hm-keys .hm-dim { color: var(--pk2); }
.hm-ui .hm-keys kbd { background: #fffaf0; }
.hm-ui .hm-keys kbd.el { background: var(--c); }
.hm-keys kbd.el + span { display: inline-flex; align-items: center; gap: 1px; }
.hm-keys .hm-spell-icon { width: 19px; height: 19px; }

/* ---------- 宽屏：波次横幅挂到顶部正中，Boss 条和开波横幅往下让 ---------- */
@media (min-width: 821px) and (min-height: 461px) {
  .hm-ui .hm-wave-status { position: absolute; top: -4px; left: calc(50vw - 14px); transform: translateX(-50%); width: max-content; min-width: 150px;
    margin: 0; padding: 6px 26px 7px; }
  .hm-ui .hm-wave-status b { font-size: 22px; }
  .hm-ui .hm-wave-status small { font-size: 13px; }
  .hm-ui .hm-bossbar { top: 72px; }
  .hm-ui.hm-has-boss .hm-wave { top: 142px; }
}
/* ---------- 窄屏 / 矮屏：队伍栏缩小，开波横幅避开它 ---------- */
@media (max-width: 820px), (max-height: 460px) {
  .hm-drop-copy text { font-size: 18px; }
  .hm-ui .hm-vitals { width: 136px; }
  .hm-ui .hm-hearts { gap: 5px; }
  .hm-ui .hm-hearts [data-hero] { gap: 5px; padding: 2px 8px 2px 2px; }
  .hm-ui .hm-medal { flex-basis: 30px; width: 30px; height: 30px; padding: 2.5px; }
  .hm-ui .hm-medal b { font-size: 15px; }
  .hm-ui .hm-hearts .down .hm-medal::after { font-size: 18px; }
  .hm-ui .hm-hero-tag { gap: 3px; }
  .hm-ui .hm-hero-tag b { font-size: 13px; }
  .hm-ui .hm-pips i { width: 11px; height: 10px; }
  .hm-ui .hm-pips i::before { inset: 1.6px; }
  .hm-ui .hm-wave-status b { font-size: 16px; }
  .hm-ui .hm-ult b { font-size: 12px; max-width: 22px; }
  .hm-ui .hm-ult::after { font-size: 9px; line-height: 10px; }
}
@media (max-width: 820px) and (min-height: 461px) { .hm-ui .hm-wave { top: 234px; } }
@media (max-width: 620px), (max-height: 460px) {
  .hm-ui .hm-wave { padding: 8px 16px; }
  .hm-ui .hm-wave b { font-size: 21px; letter-spacing: 1px; }
  .hm-ui .hm-wave::before, .hm-ui .hm-wave::after { display: none; }
}
.hm-ui .hm-campaign-status { color: #155f63; margin: 0; font: 700 13px/1.3 var(--hm-body); text-align: center; font-variant-numeric: tabular-nums; }
.hm-ui .hm-campaign-status.warning { color: #ad261b; }
.hm-ui .hm-hero-tag { flex: 1; grid-template-columns: minmax(0,1fr); }
.hm-ui .hm-pips { gap: 1px; }
.hm-ui .hm-pips i { flex-shrink: 1; }
.hm-ui .hm-pips i.shield { margin-left: 1px; }
@media (min-width: 821px) and (min-height: 461px) {
  .hm-ui .hm-vitals { width: 185px; }
  .hm-ui .hm-bossbar { top: 92px; }
  .hm-ui.hm-has-boss .hm-wave { top: 168px; }
}
@media (min-width: 630px) and (max-width: 820px) and (min-height: 461px) {
  .hm-ui .hm-wave-status { position: absolute; top: -4px; left: calc(50vw - 14px); transform: translateX(-50%); width: max-content; margin: 0; padding-inline: 18px; }
  .hm-ui .hm-bossbar { top: 84px; left: 50%; width: min(300px, calc(100% - 340px)); }
  .hm-ui .hm-wave { top: 94px; max-width: calc(100% - 340px); }
  .hm-ui.hm-has-boss .hm-wave { top: 162px; }
}
@media (max-width: 629px), (max-height: 460px) {
  .hm-ui .hm-wave-status { margin-inline: 5px; padding-inline: 4px; }
  .hm-ui .hm-wave-status b { font-size: 14px; letter-spacing: 0; text-align: center; }
  .hm-ui .hm-campaign-status { font-size: 11px; }
}
.hm-banter { position: absolute; z-index: 10; top: 60px; right: 17px; display: grid; justify-items: end; gap: 9px;
  width: max-content; max-width: min(280px, 31vw); color: var(--pk); pointer-events: none; }
.hm-banter [data-seat="boss"] { --seat: #e0acff; }
.hm-banter [data-seat] { position: relative; display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 2px 7px;
  padding: 6px 12px 7px 8px; background: #fff8e6; border: 2px solid var(--pk); border-radius: 18px 14px 18px 15px;
  box-shadow: 0 3px #39254388, inset 0 -3px 0 #f4dfb4; font: 400 16px/1.4 'HM Maiyuan', sans-serif; }
.hm-banter svg { grid-row: span 2; width: 33px; height: 33px; transform: rotate(-8deg); border: 1.8px solid var(--pk); border-radius: 50%;
  stroke-linecap: round; stroke-linejoin: round; background: var(--seat); }
.hm-banter b { width: fit-content; font: 400 15px/1.1 var(--hm-hand); background: linear-gradient(transparent 54%, var(--seat) 54%); }
.hm-banter [data-seat]:not(:last-child) { transform: rotate(-1deg); opacity: .9; margin-right: 19px; padding: 6px 10px; font-size: 15px; font-weight: 400; }
.hm-banter [data-seat]:not(:last-child) svg { display: none; }
@media (prefers-reduced-motion: no-preference) {
  .hm-banter [data-seat]:last-child { animation: hmBanterIn .19s ease-out; transform-origin: right top; }
  @keyframes hmBanterIn { from { opacity: 0; transform: scale(.84) rotate(3deg); } 75% { transform: scale(1.03); } }
}
@media (max-width: 1100px) { .hm-has-boss .hm-banter { top: 168px; } }
@media (max-width: 820px), (max-height: 460px) {
  .hm-ui .hm-banter { top: 132px; right: 10px; max-width: min(255px, calc(100vw - 170px)); }
  .hm-banter [data-seat] { gap: 2px 7px; padding: 6px 9px; font-size: 14px; }
  .hm-banter svg { width: 32px; height: 32px; }
  .hm-banter [data-seat]:not(:last-child) { display: none; }
}
@media (max-height: 460px) { .hm-ui .hm-banter { top: 91px; } }
.hm-ui .hm-banter.near { inset: 0 auto auto 0; }
.hm-ui .hm-banter.fused { clip-path: inset(50%); }
.hm-banter.near [data-seat]:not(:last-child) { display: none; }
.hm-banter.near [data-seat]:last-child::after { content: ''; position: absolute; width: 13px; height: 13px; background: inherit;
  border-right: 2px solid var(--pk); border-bottom: 2px solid var(--pk); }
.hm-banter.near[data-side="right"] [data-seat]:last-child { transform-origin: left center; }
.hm-banter.near[data-side="left"] [data-seat]:last-child { transform-origin: right center; }
.hm-banter.near[data-side="above"] [data-seat]:last-child { transform-origin: center bottom; }
.hm-banter[data-side="right"] [data-seat]::after { left: -2px; top: var(--tip); transform: translate(-40%,-50%) rotate(135deg); }
.hm-banter[data-side="left"] [data-seat]::after { right: -2px; top: var(--tip); transform: translate(40%,-50%) rotate(-45deg); }
.hm-banter[data-side="above"] [data-seat]::after { left: var(--tip); bottom: -2px; transform: translate(-50%,40%) rotate(45deg); }
@media (prefers-reduced-motion: reduce) { .hm-ui .hm-hearts [data-hero] { transform: none; } }
`;
