export const SUGAR_CSS = `
@keyframes handout{from{opacity:0;transform:translateY(-28px) perspective(700px) rotateY(88deg)}70%{transform:translateY(3px) perspective(700px) rotateY(-8deg)}to{opacity:1;transform:none}}
@keyframes stamp{0%{opacity:0;scale:2.4}72%{scale:.86}100%{scale:1}}
@keyframes reward-jump{50%{translate:0 -5px;rotate:7deg}}
.hm-ui{--pk:#30213f;--pgold:#ffcf43;--pac:#9a3d49}
.hm-ui .hm-hearts [data-hero]{border-radius:26px;background:linear-gradient(#fffcf2,#fff2cf);box-shadow:0 0 0 2px #30213f,0 3px 0 2px #30213f,inset 0 -3px #e7c498}
.hm-ui .hm-hearts [data-hero].me{background:linear-gradient(#fff7bb,#ffdc67);box-shadow:0 0 0 2px #30213f,0 3px 0 2px #30213f,inset 0 -3px #eba14c}
.hm-ui .hm-medal{background:conic-gradient(#ffc923 calc(var(--e,0)*1%),#685976 0)}
.hm-ui .hm-medal span,.hm-ui .hm-medal svg.hm-badge{display:block;width:100%;height:100%;filter:none}
.hm-ui .hm-medal b{position:absolute;right:-2px;bottom:-2px;width:14px;height:14px;font:900 10px/1 system-ui;background:var(--seat);color:#30213f}
.hm-ui .down .hm-medal span{filter:grayscale(1)}
.hm-ui .hm-wave-status{background:linear-gradient(#fffef3,#ffefc8);box-shadow:0 0 0 2px #30213f,0 3px 0 2px #30213f;border-radius:22px;gap:3px;padding:7px 16px}
.hm-ui .hm-wave-status:before,.hm-ui .hm-wave-status:after{display:none}
.hm-ui .hm-wave-status b{font-size:18px;letter-spacing:.5px;color:#30213f}
.hm-ui .hm-stages{display:flex;align-items:center;justify-content:center;gap:2px}
.hm-ui .hm-stages .hm-sticker{width:19px;height:19px;filter:none}
.hm-ui .hm-stages .hm-sticker.ahead{opacity:.56;filter:grayscale(1);scale:.8}
.hm-ui .hm-stages .hm-sticker.now{scale:1.2;rotate:9deg;filter:drop-shadow(0 1px 1px #f98e32)}
.hm-ui .hm-bossbar{border-radius:24px;background:#fff7d6;padding-left:52px;min-height:50px}
.hm-ui .hm-bossbar b{letter-spacing:1px}
.hm-ui .hm-boss-face{position:absolute;left:5px;top:50%;translate:0 -50%;width:39px;height:39px;border-radius:50%;border:2px solid #30213f;background:#ff8b82;display:grid;place-items:center;box-shadow:0 2px #30213f}
.hm-ui .hm-boss-face svg{width:100%;height:100%}
.hm-ui .hm-boss-face[data-mood=shock]{rotate:-12deg;scale:1.1}
.hm-ui .hm-bossbar i{background:linear-gradient(#ffadb0,#ff6172 50%,#d84165)}
.hm-ui .hm-wave,.hm-ui .hm-debug button,.hm-ui .hm-keys{border-radius:22px}
.hm-ui .hm-wave{background:#fff6cded;color:#30213f}
.hm-ui .hm-pause,.hm-ui .hm-campaign,.hm-ui .hm-awards{background:#1b112c91;backdrop-filter:blur(4px)}
.hm-ui .hm-pause-card,.hm-ui .hm-campaign-card,.hm-ui .hm-award-card{position:relative;background:radial-gradient(#f5deb5 1.4px,transparent 1.7px) 0 0/19px 19px,#fff9de;color:#30213f;border:3px solid #30213f;border-radius:32px;box-shadow:inset 0 -7px #f1d59c,0 6px #30213f,0 15px 50px #1b0d306e;max-height:calc(100dvh - 32px);overflow:auto;scrollbar-width:thin}
.hm-ui .hm-pause-card{width:min(370px,94vw);padding:28px 28px 22px;rotate:-1deg}
.hm-ui .hm-pause-card h2{display:flex;align-items:center;justify-content:center;gap:.3em;rotate:-3deg;font-size:36px;margin-bottom:.22em}
.hm-ui .hm-pause-card h2 svg{rotate:12deg}
.hm-ui .hm-pause-card p,.hm-ui .hm-pause small{color:#725471}
.hm-ui .hm-pause-card .hm-follow{display:flex;justify-content:center;align-items:center;gap:6px;padding:8px;border-radius:22px;background:#f3dfb9}
.hm-ui .hm-follow button{border-radius:18px;border:0;padding:6px 12px;font-size:14px;color:#30213f;background:#fff9de}
.hm-ui .hm-follow button[aria-pressed=true]{background:#89e3d5;box-shadow:0 0 0 2px #30213f,0 2px 0 2px #30213f}
.hm-ui .hm-pause-btns button,.hm-ui .hm-award-card .hm-restart{border-radius:2em;background:linear-gradient(#fffdfa,#ffedbd);color:#30213f;box-shadow:0 0 0 2px #30213f,inset 0 -4px #c9945544,0 4px 0 2px #30213f}
.hm-ui .hm-pause-btns button.primary,.hm-ui .hm-award-card .hm-restart:first-of-type{background:linear-gradient(#ffed9c,#ffbc39)}
.hm-ui .hm-campaign-card{padding:clamp(16px,4vh,38px) clamp(16px,3vw,42px);font:700 16px/1.3 var(--hm-body);text-align:center;width:min(92vw,840px)}
.hm-ui .hm-campaign-card h2{font:400 38px/1.1 var(--hm-hand);letter-spacing:4px;rotate:-2deg}
.hm-ui .hm-campaign-card>p{color:#784260;font-size:15px}
.hm-ui .hm-campaign-card>small{color:#754d62}
.hm-ui .hm-reward-list{gap:20px;perspective:950px}
.hm-ui .hm-reward-list button{position:relative;text-align:center;padding:24px 13px;min-height:0;border:3px solid #30213f;border-radius:23px;background:linear-gradient(164deg,var(--soda) 0 47%,#fffdf0 47.3%);box-shadow:inset 0 0 0 4px #fff9da,0 5px #30213f;transition:translate .14s,scale .14s;animation:handout .36s backwards;--soda:#ffb4af;rotate:-2deg;color:#30213f}
.hm-ui .hm-reward-list button:nth-child(2){--soda:#a6efdf;rotate:1deg;animation-delay:.055s}
.hm-ui .hm-reward-list button:nth-child(3){--soda:#ffde75;rotate:3deg;animation-delay:.09s}
.hm-ui .hm-reward-list button:hover,.hm-ui .hm-reward-list button:focus-visible{translate:0 -7px;scale:1.035;outline:3px solid #ffb831;outline-offset:3px}
.hm-ui .hm-reward-icon{display:block;margin:0 auto;float:none}
.hm-ui .hm-reward-icon svg.hm-sticker{width:min(10vw,15vh,108px);height:min(10vw,15vh,108px);filter:drop-shadow(2px 2px white) drop-shadow(-2px -2px white) drop-shadow(0 5px #30213f45)}
.hm-ui .hm-reward-list button:hover .hm-sticker{animation:reward-jump .42s}
.hm-ui .hm-reward-list button b{font:400 23px/1.2 var(--hm-hand);letter-spacing:1px}
.hm-ui .hm-reward-list small{padding:1px 10px;border-radius:2em;background:var(--soda);color:#30213f}
.hm-ui .hm-reward-list p{font-size:14px;line-height:1.4;color:#66425d}
.hm-ui .hm-award-card{width:min(94vw,800px);padding:23px 30px}
.hm-ui .hm-award-head{position:relative}
.hm-ui .hm-award-head h2{font:400 clamp(27px,4vw,42px)/1.12 var(--hm-hand);color:#ffda60;paint-order:stroke fill;-webkit-text-stroke:4px #30213f;rotate:-2deg}
.hm-ui .hm-stamp{position:absolute;right:3%;top:0;display:flex;flex-direction:column;align-items:center;justify-content:center;width:82px;height:82px;border:5px double currentColor;border-radius:50%;color:#b52e4b;background:#fff5cf;font:700 20px/1.1 var(--hm-hand);rotate:14deg;animation:stamp .32s ease-out}
.hm-ui .hm-stamp.fail{color:#914078;rotate:-15deg;background:#ffe4ed}
.hm-ui .hm-earned,.hm-ui .hm-earned span{display:flex;align-items:center;justify-content:center;gap:3px;flex-wrap:wrap}
.hm-ui .hm-earned{gap:12px;font:700 13px var(--hm-body);margin-top:12px}
.hm-ui .hm-award-grid article{padding:12px 16px;background:#ffefb6;position:relative}
.hm-ui .hm-award-grid article:nth-child(2){background:#ffcdc2}.hm-ui .hm-award-grid article:nth-child(3){background:#c1f6e3}.hm-ui .hm-award-grid article:nth-child(4){background:#e6d6fc}
.hm-ui .hm-award-grid article div{margin-right:14px}
.hm-ui .hm-award-grid article strong{color:#8f314d}
.hm-ui .hm-award-grid article small{color:#553655;font-size:13px;clear:both}
.hm-ui .hm-award-grid details{font:700 12px/1.4 var(--hm-body);margin-top:6px;color:#76586f}
.hm-ui .hm-award-grid summary{cursor:pointer;width:max-content}
@media(max-width:820px),(max-height:530px){
 .hm-ui .hm-stages .hm-sticker{width:15px;height:15px}.hm-ui .hm-wave-status{padding:4px 7px;gap:1px}.hm-ui .hm-wave-status b{font-size:14px}
 .hm-ui .hm-hero-tag b{font-size:13px}.hm-ui .hm-bossbar b{font-size:14px}.hm-ui .hm-bossbar{min-height:42px;padding-left:40px}.hm-ui .hm-boss-face{width:29px;height:29px}
 .hm-ui .hm-award-card{padding:18px}.hm-ui .hm-stamp{font-size:14px;width:56px;height:56px;right:0}
}
@media(max-width:620px){
 .hm-ui .hm-campaign-card{padding:18px}.hm-ui .hm-reward-list{gap:13px}.hm-ui .hm-reward-list button{padding:12px 10px;background:linear-gradient(115deg,var(--soda) 0 28%,#fffdf0 28.5%);text-align:left;rotate:0!important}
 .hm-ui .hm-reward-icon{float:left;margin:0 15px 0 0}.hm-ui .hm-reward-icon svg.hm-sticker{width:17vw;height:17vw;max-width:76px;max-height:76px}
 .hm-ui .hm-reward-list button b{display:inline-block;margin:0 9px 0 0;font-size:19px}.hm-ui .hm-reward-list small{font-size:11px;padding:1px 6px}.hm-ui .hm-reward-list p{font-size:12px}
 .hm-ui .hm-award-head h2{font-size:23px;max-width:70%;margin:7px auto}.hm-ui .hm-earned{gap:5px}.hm-ui .hm-earned span{font-size:12px}
 .hm-ui .hm-award-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hm-ui .hm-award-grid article{padding:10px;text-align:center}.hm-ui .hm-award-grid article div{float:none;margin:0}.hm-ui .hm-award-grid article small{font-size:11px}.hm-ui .hm-award-grid summary{margin:auto}
}
@media(prefers-reduced-motion:reduce){.hm-ui .hm-stamp,.hm-ui .hm-reward-list button,.hm-ui .hm-reward-list button:hover .hm-sticker{animation:none}}
`;
