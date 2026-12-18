const FONT_URL = new URL('../assets/hm-maiyuan.woff2',import.meta.url).href;

export const BOOK_CSS = `
@font-face { font-family:'HM Hand';src:url(${FONT_URL}) format('woff2');font-display:swap }
@font-face { font-family:'HM Book';src:url(${FONT_URL}) format('woff2');font-display:swap }
@keyframes turn-page{from{opacity:.2;transform:perspective(1200px) rotateY(-14deg) scale(.96)}to{opacity:1;transform:none}}
@keyframes cast-across{0%{translate:-32% 10%;scale:.12}24%{translate:-24% -5%;scale:.8}54%,72%{translate:26% 0;scale:1.06}84%,100%{translate:26% 0;scale:.58;opacity:0}}
@keyframes cast-self{0%,100%{scale:.1;opacity:0}28%,69%{opacity:1;scale:1}84%{scale:1.5;opacity:0}}
@keyframes hit-bump{0%,53%,100%{transform:none}65%{transform:rotate(26deg) translate(8%,-32%)}}
@keyframes hmAvatarSway{0%,100%{transform:rotate(-3.2deg) translateY(0)}50%{transform:rotate(3.2deg) translateY(-1.5px)}}
.hm-book.sugar-book{position:fixed;inset:0;z-index:95;display:grid;place-items:center;pointer-events:auto;background:#20133194;backdrop-filter:blur(5px);padding:0;--jam:#30213f;--page:#fff9de;--tab:#ffce59;color:var(--jam);font:700 clamp(12px,min(1.68vw,2.67vh),22px)/1.26 'HM Book','Microsoft YaHei',sans-serif;letter-spacing:0;text-shadow:none}
.hm-book.sugar-book{font-synthesis:none}
.hm-book.sugar-book[hidden]{display:none}
.sugar-book[data-page=enemy]{--tab:#ff9d9e}.sugar-book[data-page=skill]{--tab:#91e6d5}
.sugar-book *{box-sizing:border-box}
.hm-book.sugar-book button{border:none;margin:0;padding:0;cursor:pointer;font:inherit;color:inherit;display:inline-flex;align-items:center;justify-content:center;gap:.32em;background:none;transition:scale .14s,rotate .14s;touch-action:manipulation;outline-offset:3px}
.sugar-book button:hover{scale:1.06;rotate:-3deg}.sugar-book button:active{scale:.92}
.sugar-book button:focus-visible{outline:3px solid #6c55bb}
.sugar-paper{width:min(91vw,146vh,1180px);position:relative;margin-top:2.6em;animation:turn-page .24s ease-out}
.sugar-paper .sugar-tabs{display:flex;align-items:end;position:absolute;bottom:99%;width:100%;padding:0 4%;gap:.65em}
.sugar-paper .sugar-tabs strong{display:flex;align-items:center;gap:.34em;margin-right:auto;margin-bottom:.6em;font:900 1.62em/1 'HM Hand',sans-serif;color:#fff9de;letter-spacing:.06em;text-shadow:0 .12em var(--jam);-webkit-text-stroke:.13em var(--jam);paint-order:stroke fill}
.hm-book.sugar-book .sugar-tabs button{border:3px solid var(--jam);border-radius:1em 1em 0 0;background:#ffe1a2;min-width:6.2em;height:3.2em;padding:.35em .7em .62em;box-shadow:inset 0 .18em #ffffff80;transform-origin:bottom}
.sugar-book .sugar-tabs button[data-tab=enemy]{background:#ffada0}.sugar-book .sugar-tabs button[data-tab=skill]{background:#afefdf}
.sugar-book .sugar-tabs button[aria-pressed=true]{height:3.85em;background:var(--tab);rotate:2deg}
.hm-book.sugar-book .sugar-close{position:absolute;top:-.36em;right:-.4em;z-index:3;width:1.74em;height:1.74em;border-radius:50%;border:3px solid var(--jam);font:900 1.44em/1 sans-serif;background:#ff908b;box-shadow:0 .12em var(--jam),inset 0 .14em #ffc4b1}
.sugar-pages{height:min(75vh,35em);display:grid;grid-template-columns:1fr 1fr;position:relative;border:.43em solid #ee8766;border-radius:1.75em;background:#ee8766;box-shadow:0 0 0 3px var(--jam),0 .52em 0 .12em var(--jam),0 1.25em 3em #1e173967;isolation:isolate}
.sugar-left,.sugar-right{display:flex;flex-flow:column;align-items:center;justify-content:space-evenly;min-width:0;min-height:0;gap:.38em;padding:1.25em 1.7em;border:2px solid var(--jam);border-radius:1.3em 1.1em .85em 1.3em;background:linear-gradient(90deg,transparent 90%,#b8835352),radial-gradient(#f4d9aa 1.3px,transparent 1.55px) 0 0 / 17px 17px,var(--page);box-shadow:inset 0 -.24em #f4d0a2,0 .14em #5c3650}
.sugar-right{border-radius:1.1em 1.3em 1.3em .85em;background:linear-gradient(90deg,#ba854250,transparent 11%),repeating-linear-gradient(0deg,transparent 0 1.59em,#ecdbbc 1.6em calc(1.6em + 1px)),#fffbec}
.sugar-pages:after{content:'';position:absolute;inset:7% auto 7% 50%;width:2.3em;translate:-50%;background:radial-gradient(ellipse 54% 6%,#fffbf2 13%,#ffbc49 52%,var(--jam) 61% 86%,transparent 90%) center top / 100% 20%;filter:drop-shadow(0 .13em 0 #63425666);pointer-events:none}
.sugar-paper h2,.sugar-title{display:flex;justify-content:center;gap:.45em;align-items:center;margin:0;letter-spacing:.04em;font:900 1.48em/1.14 'HM Hand',sans-serif}
.sugar-paper h2 small,.sugar-title small{font:700 .49em/1.3 'HM Book',sans-serif;border-radius:1em;background:var(--tab);padding:.28em .75em;white-space:nowrap}
.sugar-book .sugar-title{font-size:1.4em;position:relative;z-index:1;rotate:-2deg}
.sugar-title:before{content:'';position:absolute;bottom:0;left:-.45em;right:-.45em;height:.56em;background:var(--tone);opacity:.47;z-index:-1;rotate:1.5deg}
.sugar-book .sugar-title svg,.sugar-book .sugar-title .hm-badge{width:1.75em;height:1.75em;object-fit:contain}
.sugar-roll,.sugar-bestiary,.sugar-spells{display:grid;grid-template-columns:repeat(4,1fr);gap:.5em;width:100%;min-height:0;justify-items:center;align-items:center}
.sugar-roll{width:min(100%,21em);grid-template-rows:repeat(4,minmax(0,1fr));height:77%;gap:.52em .64em}
.sugar-roll button{width:100%;height:100%;min-height:0;rotate:-5deg}
.sugar-roll button:nth-child(3n){rotate:7deg}.sugar-roll button:nth-child(4n+2){rotate:3deg}
:is(#school,.hm-ui) .sugar-book .sugar-roll svg.hm-badge{width:95%;height:95%;max-width:4.45em;max-height:4.45em;object-fit:contain;filter:drop-shadow(0 .14em #30213f) drop-shadow(0 0 2px white)}
:is(#school,.hm-ui) .sugar-book .sugar-roll img.hm-badge{width:100%;height:100%;max-width:4.7em;max-height:4.7em}
:is(#school,.hm-ui) .sugar-book :is(.sugar-roll,.sugar-bestiary) .hm-avatar-head{filter:drop-shadow(0 3px 5px rgba(48,33,63,.24))}
.sugar-book .sugar-roll button[aria-pressed=true] svg.hm-badge{filter:drop-shadow(0 0 1px #fff) drop-shadow(2px 2px #ffa319) drop-shadow(-2px -2px #ffbc24) drop-shadow(0 4px #b46342);scale:1.12}
:is(#school,.hm-ui) .sugar-book :is(.sugar-roll,.sugar-bestiary) button[aria-pressed=true] .hm-avatar-head{filter:drop-shadow(0 0 2px #fff) drop-shadow(0 0 7px #ffae20) drop-shadow(0 4px 5px rgba(180,99,66,.44));scale:1.14}
.sugar-pals,.sugar-stations,.sugar-cast,.sugar-recipe,.sugar-elements{display:flex;gap:.55em;align-items:center;justify-content:center}
.sugar-pals{font-size:.85em;min-height:2.42em;color:#78516a}
.sugar-pals button .hm-badge{width:2.45em;height:2.45em;object-fit:contain}
.sugar-book .hm-avatar-head{transform-origin:50% 66%;animation:hmAvatarSway var(--sway-t,2.9s) ease-in-out var(--sway-d,0s) infinite}
.sugar-stage{width:100%;position:relative;flex:1;min-height:0;isolation:isolate;background:radial-gradient(ellipse closest-side,color-mix(in srgb,var(--tone) 53%,#fff) 0 88%,transparent 89%);border-radius:1em}
.sugar-stage:before,.sugar-stage:after{content:'✦';position:absolute;top:18%;left:8%;color:#ffcc43;font:bold 2.6em/1 sans-serif;rotate:14deg;z-index:-1;-webkit-text-stroke:1.5px #382444}
.sugar-stage:after{top:62%;left:82%;rotate:-12deg;font-size:1.65em;color:var(--tone)}
.sugar-preview{position:absolute;inset:0;display:grid;place-items:center}
.sugar-preview:before{content:'';position:absolute;bottom:4%;height:11%;width:54%;background:#67465f32;border-radius:50%;filter:blur(3px)}
.hm-ui .sugar-preview canvas.sugar-figure,#school .sugar-preview canvas.sugar-figure{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none;filter:drop-shadow(0 3px 0 white) drop-shadow(0 -2px 0 white) drop-shadow(0 3px 3px #52356235)}
.hm-ui .sugar-preview canvas:active,#school .sugar-preview canvas:active{cursor:grabbing}
.sugar-preview.silhouette,.sugar-bestiary .unknown{filter:brightness(0) saturate(0) opacity(.72)}
.sugar-book .sugar-stage button,.sugar-book .sugar-cast button,.sugar-book .sugar-stations button{padding:.4em .74em;border:2px solid var(--jam);border-radius:2em;background:var(--page);box-shadow:0 .16em var(--jam),inset 0 -.18em #cf814438;white-space:nowrap;font-size:.88em}
.sugar-book .sugar-stage button{position:absolute;bottom:3%;right:0;rotate:4deg;background:var(--tab)}
.sugar-stage button[data-rival]{right:auto;left:0;rotate:-4deg}
.sugar-book .sugar-stage button[data-preview]{bottom:auto;top:4%;rotate:-4deg;background:#93e8cf}
.sugar-book .sugar-stage button[data-preview][aria-pressed=true]{background:#ffac96}
.sugar-book .sugar-stage button[data-origin]{right:auto;left:0;rotate:-4deg;background:#ffdb76}
.sugar-book .sugar-stage button:disabled{opacity:.54;cursor:default}
.sugar-book .sugar-stage.showing{background:radial-gradient(ellipse closest-side,#fff5bc 0 68%,transparent 100%)}
.sugar-stage.showing .sugar-preview:before,.sugar-stage.showing:before,.sugar-stage.showing:after{display:none}
.sugar-book .sugar-stage.showing button:not([data-preview]){visibility:hidden}
.sugar-book .sugar-stage.showing canvas.sugar-figure{cursor:default;filter:drop-shadow(0 .18em .14em #5634512b)}
.sugar-tip{flex:none;text-align:center;width:100%;min-height:4.3em;display:flex;flex-flow:column;align-items:center;justify-content:center;gap:.42em}
.sugar-tip b{font-size:1.12em;color:#853f56}
.sugar-tip span{font-size:max(12px,.84em);line-height:1.4;color:#66435a}
.sugar-tip kbd,.sugar-elements kbd,.student-notes kbd{padding:.05em .38em;background:#fff2ba;font:700 .83em/1.26 system-ui;border:2px solid var(--jam);border-radius:.42em;box-shadow:0 1px 0 var(--jam)}
.student-file{width:100%;flex:none;position:relative;--paper:#fffdf0}
.student-tabs{display:flex;justify-content:center;align-items:end;gap:.46em}
.hm-book.sugar-book .student-tabs button{background:#ffb7ac;flex:1;max-width:7em;border:2px solid var(--jam);border-bottom:none;border-radius:.84em .84em 0 0;padding:.32em .15em .42em;font-size:.93em;box-shadow:inset 0 .2em #fff7, inset 0 -.28em #72304a22}
.hm-book.sugar-book .student-tabs [data-note=talent]{background:#ffda70}
.hm-book.sugar-book .student-tabs [data-note=ultimate]{background:#9fe6da}
.hm-book.sugar-book .student-tabs [aria-pressed=true]{position:relative;z-index:1;box-shadow:inset 0 .22em #fffa;translate:0 2px;padding-top:.51em}
.sugar-book .student-tabs svg,.student-note-title svg{width:1.42em;height:1.42em;flex:none}
.student-notes{display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:.18em;height:7.5em;border:2px solid var(--jam);border-radius:.88em;padding:.32em .62em;background:var(--paper);box-shadow:0 .15em #563451,inset 0 -.22em #f5dbad;color:#573550;text-align:center}
.student-facts,.student-note-title,.student-ratings div,.student-ratings span,.sugar-book .student-hearts{display:flex;align-items:center;justify-content:center}
.student-facts{justify-content:space-evenly;width:100%;font-size:.85em;gap:.32em;white-space:nowrap}
.student-facts em,.student-note-title small{font-size:.9em;font-style:normal;background:color-mix(in srgb,var(--tone) 25%,white);border-radius:1em;padding:.18em .6em}
.student-note-title small{font-size:.7em}
.sugar-book .student-hearts svg{width:1.28em;height:1.28em;margin-left:-.12em}
.student-ratings{display:grid;grid-template-columns:1fr 1fr;gap:.4em .66em;width:100%;padding-top:.46em;border-top:2px dashed #e8d1b0;font-size:.87em}
.student-ratings div{gap:.45em;white-space:nowrap}
.student-ratings i,.student-ratings svg.hm-sticker{display:block;height:1.24em;width:1.24em}
.student-ratings i:not(.filled) path{fill:#ecdfca;stroke:#beaaa0}
.student-note-title{font-size:1.08em;gap:.5em;color:#8f375a}
.student-notes p,.student-advice,.sugar-tip span{max-width:100%;text-wrap:balance;line-break:strict}
.student-notes :is(p,small) span{white-space:nowrap}
.student-notes p{font-size:max(11px,.84em);line-height:1.36;margin:0}
.student-advice{display:block;font-size:max(10px,.74em);color:#835530}
.sugar-book[data-page=enemy] .sugar-title{font-size:1.22em;letter-spacing:.01em;gap:.32em;text-wrap:balance;text-align:center}
.sugar-book .chief-page .sugar-title small{background:#ffda65}
.sugar-book .chief-page .sugar-title:after{content:'♛';position:absolute;left:-.32em;top:-.45em;font:bold .84em/1 Georgia;color:#ffba1f;rotate:-21deg;-webkit-text-stroke:2px #522d4c;paint-order:stroke fill}
.sugar-book .chief-page .student-notes{background:radial-gradient(ellipse at 84% 0%,#fff2ba,transparent 60%),#fffbdf;box-shadow:0 .15em #603653,inset 0 0 0 .16em #ffd578}
.hm-book.sugar-book .field-file .student-tabs{gap:.3em}
.hm-book.sugar-book .field-file .student-tabs button{font-size:.86em;gap:.17em;max-width:6.5em}
.hm-book.sugar-book .field-file button[data-field=moves]{background:#ffdc7b}
.hm-book.sugar-book .field-file button[data-field=counter]{background:#a7e9d1}
.hm-book.sugar-book .field-file button[data-field=record]{background:#d9c2ff}
.hm-book.sugar-book .chief-page .field-file button[data-field][aria-pressed=true]{background:#ffd666}
.field-move,.field-facts,.field-facts span,.field-footer,.field-danger{display:flex;align-items:center;justify-content:center}
.field-move{gap:.65em;font-size:1.02em;color:#8c3252}
.field-move small{color:#80536d;font-size:.77em;white-space:nowrap}
.hm-book.sugar-book .field-move button{border:2px solid var(--jam);border-radius:50%;background:#ffdc7b;box-shadow:0 2px var(--jam);font:900 1.17em/1 system-ui;color:var(--jam);width:1.55em;height:1.55em;padding-bottom:.17em}
.field-facts{gap:.8em;font-size:.87em;color:#48304d;white-space:nowrap}
.field-facts span{gap:.16em}
.field-facts svg.hm-sticker{height:1.38em;width:1.38em}
.field-footer{gap:.6em;max-width:100%}
.field-danger svg.hm-sticker{height:1.08em;width:1.08em;margin-left:-.09em}
.field-counts{font-size:.96em}
.field-counts b{color:#9e3958;font-size:1.24em}
.field-file .student-notes{overflow:auto;overscroll-behavior:contain;justify-content:safe center;gap:.36em}
.field-file .student-notes>*{flex:none}
.sugar-book .sugar-stage .demo-key{position:absolute;left:0;bottom:4%;padding:.24em .6em;border-radius:1em;background:#fffcdf;font-size:.71em;color:#683a51;pointer-events:none}
.sugar-book .sugar-stage .demo-key:before{content:'';display:inline-block;width:.75em;height:.75em;border-radius:50%;background:#65e7bb;border:2px solid #177f67;vertical-align:-.14em;margin-right:.34em}
.sugar-book .sugar-stage button[hidden]{display:none}
.sugar-book .sugar-stations button{width:2.24em;height:2.24em;padding:0}
.sugar-book .sugar-stations [aria-pressed=true],.sugar-book .sugar-cast [aria-pressed=true]{background:var(--tab)}
.sugar-bestiary{height:72%;grid-template-rows:repeat(4,minmax(0,1fr));gap:.2em}
.sugar-bestiary.chiefs{grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 1fr}
.sugar-book .sugar-bestiary button{display:flex;flex-direction:column;width:100%;height:100%;border-radius:.85em;gap:0;min-height:0}
.sugar-spells button[aria-pressed=true]{background:#ffe08b;box-shadow:0 0 0 2px var(--jam)}
.sugar-bestiary span{height:min(77%,calc(100% - 1em));max-width:90%;aspect-ratio:1;display:grid;place-items:center;position:relative}
.sugar-bestiary button:nth-child(3n) span{rotate:6deg}
.sugar-bestiary button:nth-child(3n+1) span{rotate:-4deg}
:is(#school,.hm-ui) .sugar-bestiary span .hm-badge{width:100%;height:100%;object-fit:contain}
.sugar-enemy-head{display:block;background-size:700% 200%;background-repeat:no-repeat;pointer-events:none}
.sugar-preview>.hm-badge{width:auto;height:72%;aspect-ratio:1}
.sugar-bestiary small{font-size:.74em;line-height:1.25;white-space:nowrap;position:relative;padding:0 .35em;border-radius:1em}
.sugar-bestiary button[aria-pressed=true] small{background:#ffe08b;box-shadow:0 1px 0 1px var(--jam)}
.sugar-elements{gap:1em;min-height:0;width:100%;height:25%}
.sugar-book .sugar-elements button{height:100%;width:20%;min-height:0;flex-direction:column;cursor:grab}
.sugar-book svg.hm-spell-icon{fill:initial;stroke:none;stroke-width:1}
.sugar-book .sugar-elements svg.hm-spell-icon{height:66%;width:100%;pointer-events:none}
.sugar-elements kbd{font-size:.75em}
.sugar-recipe{border:2px dashed #c49757;padding:.68em;border-radius:2em;width:100%;background:#fff1c4;min-height:0;height:24%}
.sugar-book .sugar-recipe svg.hm-spell-icon,.sugar-recipe i{width:22%;height:100%}
.sugar-recipe i{display:grid;place-items:center;border:2px dashed #bc8450;border-radius:45%;font-size:1.2em;color:#bc8450}
.sugar-spells{grid-template-columns:repeat(7,1fr);gap:.29em}
.sugar-book .sugar-spells button{width:100%;aspect-ratio:1;border-radius:50%}
.sugar-book .sugar-spells span,.sugar-book .sugar-spells svg.hm-spell-icon{display:block;width:100%;height:100%}
.sugar-stage.demo{background:linear-gradient(transparent 68%,#8bb173 68% 70%,#c8e396 70% 78%,transparent 78%)}
.demo .sugar-caster,.demo .sugar-target{position:absolute;left:5%;width:26%;bottom:30%}
.demo .sugar-target{left:69%}
:is(#school,.hm-ui) .demo svg.hm-sticker{display:block;width:100%;height:auto}
.demo .sugar-shot{position:absolute;inset:0;display:grid;place-items:center;animation:cast-across 2.3s ease-in-out infinite}
.sugar-book .sugar-shot svg.hm-spell-icon{width:34%;height:auto;filter:drop-shadow(0 0 10px var(--tone))}
.demo.aim .sugar-target{animation:hit-bump 2.3s infinite}
.demo.self .sugar-shot{left:-64%;animation:cast-self 2.3s infinite}
.demo.self .sugar-shot svg.hm-spell-icon{width:24%}
.demo i{position:absolute;left:76%;top:48%;width:14%;aspect-ratio:1;border-radius:50%;box-shadow:0 0 0 .22em var(--tone),0 0 2em var(--tone);animation:cast-self 2.3s .71s infinite}
.demo.self i{left:2%;width:32%;top:34%;animation-delay:.2s}
@media(max-aspect-ratio:1/1){
  .hm-book.sugar-book{font-size:clamp(12px,min(3.42vw,1.85vh),18px)}
  .sugar-paper{width:min(91vw,62vh);margin-top:3em}
  .sugar-paper .sugar-tabs strong{font-size:1.2em}.sugar-tabs strong svg{display:none}
  .sugar-paper .sugar-tabs{padding:0 2%;gap:.36em}
  .hm-book.sugar-book .sugar-tabs button{min-width:0;padding:.22em .54em .42em}
  .sugar-pages{height:82dvh;grid-template-columns:1fr;grid-template-rows:47% 53%;overflow:auto}
  .sugar-pages:after{display:none}
  .sugar-left,.sugar-right{padding:.66em 1.02em;gap:.34em;border-radius:1.08em}
  .sugar-roll{grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(3,minmax(0,1fr));gap:.42em;width:100%}
  .sugar-pals{min-height:1.6em}
  .sugar-bestiary:not(.chiefs){grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(3,minmax(0,1fr))}
  .sugar-title,.sugar-paper h2{font-size:1.24em}
  .sugar-spells{width:min(100%,35vh)}
  .sugar-elements{width:80%}.sugar-recipe{padding:.34em}
  .sugar-tip{min-height:3.3em}.sugar-tip span{font-size:clamp(11px,1.6vh,14px)}
  .sugar-stage.demo{width:min(100%,31vh)}
}
@media(max-height:530px) and (orientation:landscape){
  .hm-book.sugar-book{font-size:clamp(10px,2.9vh,13px)}
  .sugar-pages{height:77vh}.sugar-paper{width:min(90vw,155vh)}
  .sugar-left,.sugar-right{padding:.54em 1.22em}
  .sugar-tip span{font-size:11px}.sugar-tip{gap:.1em}
  .student-notes{height:8.9em;padding:.25em .4em;gap:.08em}
  .student-note-title{font-size:1em}
  .student-notes p{line-height:1.24}
  .student-facts{font-size:.96em}
  .student-ratings{font-size:.97em}
}
@media(max-aspect-ratio:1/1){
  .sugar-book[data-page=student] .sugar-pages{grid-template-rows:42% 58%}
  .sugar-book[data-page=enemy] .sugar-pages{grid-template-rows:44% 56%}
  .student-notes{height:8.4em}
}
@media(max-width:370px),(max-height:370px){
  .sugar-book[data-page=enemy] .sugar-title{font-size:1.08em}
  .hm-book.sugar-book .field-file .student-tabs button{font-size:.91em}
  .field-file .student-tabs svg{display:none}
  .field-facts{gap:.38em}
  .sugar-book .sugar-stage button{padding:.32em .55em}
  .field-file .student-advice{line-height:1.22}
}
@media(prefers-reduced-motion:reduce){.sugar-book *{transition:none!important;animation:none!important}.sugar-shot{translate:16% -3%}.demo.self .sugar-shot{translate:0}}
`;
