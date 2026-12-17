export const SUGAR_CSS = `
@keyframes handout{from{opacity:0;transform:translateY(-28px) perspective(700px) rotateY(88deg)}70%{transform:translateY(3px) perspective(700px) rotateY(-8deg)}to{opacity:1;transform:none}}
@keyframes stamp{0%{opacity:0;scale:2.4}72%{scale:.86}100%{scale:1}}
@keyframes reward-jump{50%{translate:0 -5px;rotate:7deg}}
@keyframes hmAvatarSway{0%,100%{transform:rotate(-3.2deg) translateY(0)}50%{transform:rotate(3.2deg) translateY(-1.5px)}}
@keyframes hmWaveInA{0%{opacity:0;transform:translate(-50%,-50%) scale(.72) rotate(-3deg)}65%{opacity:1;transform:translate(-50%,-50%) scale(1.06) rotate(1deg)}100%{opacity:1;transform:translate(-50%,-50%)}}
@keyframes hmWaveInB{0%{opacity:0;transform:translate(-50%,-50%) scale(.72) rotate(-3deg)}65%{opacity:1;transform:translate(-50%,-50%) scale(1.06) rotate(1deg)}100%{opacity:1;transform:translate(-50%,-50%)}}
@keyframes hmWaveOut{to{opacity:0;transform:translate(-50%,-50%) translateY(-18px) scale(.9)}}
@keyframes hmTitlePop{0%{opacity:0;transform:scale(1.85) rotate(-6deg)}58%{opacity:1;transform:scale(.94) rotate(1.5deg)}100%{opacity:1;transform:none}}
@keyframes hmCartTickA{0%{transform:rotate(var(--tilt,-5deg)) scale(1.7,.68) translateY(-6px)}42%{transform:rotate(calc(var(--tilt,-5deg) * -.55)) scale(.86,1.18) translateY(3px)}72%{transform:rotate(var(--tilt,-5deg)) scale(1.08,.95)}100%{transform:rotate(var(--tilt,-5deg)) scale(1)}}
@keyframes hmCartTickB{0%{transform:rotate(var(--tilt,-5deg)) scale(1.7,.68) translateY(-6px)}42%{transform:rotate(calc(var(--tilt,-5deg) * -.55)) scale(.86,1.18) translateY(3px)}72%{transform:rotate(var(--tilt,-5deg)) scale(1.08,.95)}100%{transform:rotate(var(--tilt,-5deg)) scale(1)}}
@keyframes hmCountSparkA{0%{opacity:0;transform:translate(0,0) scale(.25) rotate(0deg)}35%{opacity:1;transform:translate(var(--sx,-88px),var(--sy,-54px)) scale(1.25) rotate(24deg)}100%{opacity:0;transform:translate(calc(var(--sx,-88px)*1.38),calc(var(--sy,-54px)*1.38)) scale(.45) rotate(48deg)}}
@keyframes hmCountSparkB{0%{opacity:0;transform:translate(0,0) scale(.25) rotate(0deg)}35%{opacity:1;transform:translate(var(--sx,-88px),var(--sy,-54px)) scale(1.25) rotate(24deg)}100%{opacity:0;transform:translate(calc(var(--sx,-88px)*1.38),calc(var(--sy,-54px)*1.38)) scale(.45) rotate(48deg)}}
@keyframes hmUrgentPulse{to{transform:rotate(var(--tilt,-6deg)) scale(1.07);filter:drop-shadow(0 10px 0 #2b1f3d) drop-shadow(0 0 24px rgba(255,64,98,.72))}}
@keyframes hmStarPop{0%{scale:1;rotate:0deg}45%{scale:1.58;rotate:18deg;filter:drop-shadow(0 0 6px #ffbb22)}100%{scale:1.15;rotate:6deg}}
@keyframes hmCampBackdrop{from{opacity:0}to{opacity:1}}
@keyframes hmCampCardIn{0%{opacity:0;transform:translateY(26px) scale(.92)}70%{opacity:1;transform:translateY(-3px) scale(1.015)}100%{opacity:1;transform:none}}
@keyframes hmBossHurt{0%{transform:translateX(-50%) translateY(0)}30%{transform:translateX(calc(-50% - 3px)) translateY(-2px)}65%{transform:translateX(calc(-50% + 3px)) translateY(1px)}100%{transform:translateX(-50%)}}
@keyframes hmBossRageFace{to{transform:rotate(5deg) scale(1.08);filter:drop-shadow(0 0 10px rgba(255,78,98,.85))}}
@keyframes hmDockHurt{0%{transform:translateX(0)}22%{transform:translateX(-4px)}50%{transform:translateX(4px)}78%{transform:translateX(-2px)}100%{transform:none}}
@keyframes hmDockOverload{from{transform:translateX(-3px) rotate(-3deg)}to{transform:translateX(3px) rotate(3deg)}}
.hm-ui{--pk:#38223d;--pgold:#ffcf43;--pac:#9a3d49;--cream:linear-gradient(174deg,#fffef4 5%,#fff5d9 75%,#ffe8bd);--rim:inset 0 -3px #f0ce98,0 0 0 2px var(--pk),0 3px 0 2px var(--pk),0 6px 10px #37204632;--hud-gap:16px;--hud-side:174px;--dock-size:62px;--dock-base:21px}
.hm-ui .hm-vitals{top:var(--hud-gap);left:var(--hud-gap);width:var(--hud-side)}
.hm-ui .hm-hearts{gap:10px}
.hm-ui .hm-hearts [data-hero]{border-radius:24px 16px 16px 24px;background:var(--cream);box-shadow:var(--rim);padding:4px 12px 5px 4px;gap:9px}
.hm-ui .hm-hearts [data-hero].me{display:none}
.hm-ui .hm-hearts [data-hero].down{background:linear-gradient(#efe5de,#e1d1c6);box-shadow:inset 0 -3px #b8a5a3,0 0 0 2px var(--pk),0 3px 0 2px var(--pk)}
.hm-ui .hm-medal{background:conic-gradient(#ffbf27 calc(var(--e,0)*1%),var(--seat) 0)}
.hm-ui .hm-medal span{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;background:#fff9e6;overflow:visible;filter:none}
.hm-ui .hm-medal svg.hm-badge{display:block;width:100%;height:100%;filter:none}
.hm-ui .hm-medal img.hm-badge{display:block;width:117%;height:117%;object-fit:contain;filter:none}
.hm-ui .hm-medal b{position:absolute;right:-3px;bottom:-3px;z-index:2;width:14px;height:14px;font:900 10px/1 system-ui;background:var(--seat);color:var(--pk)}
.hm-ui .hm-hero-tag b{font-size:15px;letter-spacing:.3px}
.hm-ui .hm-hearts .ult .hm-hero-tag b::after{content:'✦';margin-left:6px;color:#ffb800;-webkit-text-stroke:2px #763c27;paint-order:stroke fill}
.hm-ui .down .hm-medal span{filter:grayscale(1)}
.hm-ui .hm-hearts .down .hm-medal::after{z-index:3}
.hm-ui img.hm-avatar-head{transform-origin:50% 66%;animation:hmAvatarSway var(--sway-t,2.9s) ease-in-out var(--sway-d,0s) infinite}
.hm-ui .down .hm-medal img.hm-avatar-head,.hm-ui .hm-dock-hero.down .hm-dock-avatar img.hm-avatar-head{animation:none}
.hm-ui .hm-wave-status{position:absolute;left:calc(50vw - var(--hud-gap));top:0;transform:translateX(-50%);width:max-content;min-width:0;max-width:calc(100vw - 2 * var(--hud-side) - 60px);margin:0;display:flex;align-items:center;justify-content:center;gap:12px;padding:7px 10px 9px 14px;border-radius:22px;filter:none;background:var(--cream);box-shadow:var(--rim)}
.hm-ui .hm-wave-status.is-break{background:linear-gradient(#fff7d4,#ffe59a)}
.hm-ui .hm-wave-status:before,.hm-ui .hm-wave-status:after{display:none}
.hm-ui .hm-wave-status b{font-size:17px;line-height:1.15;letter-spacing:.5px;color:var(--pk);white-space:nowrap;background:linear-gradient(transparent 64%,#ffe298 64%);rotate:-1deg}
.hm-ui .hm-wave-meta,.hm-ui .hm-stages,.hm-ui .hm-count{display:flex;align-items:center;justify-content:center}
.hm-ui .hm-wave-meta{gap:12px}
.hm-ui .hm-wave-status small{font-size:13px;line-height:1.2;color:#64304a;white-space:nowrap}
.hm-ui .hm-count{gap:4px;padding:3px 8px 3px 5px;background:#ffdbd3;border-radius:14px;box-shadow:inset 0 -2px #f2ac9c}
.hm-ui .hm-count .hm-sticker{width:18px;height:18px;rotate:-10deg}
.hm-ui .incoming .hm-count{background:#ffce64;animation:hmStarPop .35s ease-out}
.hm-ui .is-break .hm-count{background:#a9f2db;box-shadow:inset 0 -2px #70c9ac;padding-inline:8px}
.hm-ui .is-break .hm-count svg{display:none}
.hm-ui .hm-stages{gap:2px}
.hm-ui .hm-stages .hm-sticker{width:18px;height:18px;filter:none}
.hm-ui .hm-stages .hm-sticker.ahead{opacity:.5;filter:grayscale(.8);scale:.77}
.hm-ui .hm-stages .hm-sticker.now{scale:1.23;rotate:9deg;filter:drop-shadow(0 1px 1px #fa922d)}
.hm-ui .hm-stages .hm-sticker.just-cleared{animation:hmStarPop .58s cubic-bezier(.2,1.5,.4,1) both}
.hm-ui .hm-campaign-status{position:absolute;top:calc(100% + 5px);background:#dcfff1;border:2px solid var(--pk);box-shadow:0 2px var(--pk);color:#18575b;font:700 13px/1.25 var(--hm-body);border-radius:15px;padding:3px 13px;margin:0;max-width:none;white-space:nowrap}
.hm-ui .hm-campaign-status.warning{background:#ffdad0;color:#a32028}
.hm-ui .hm-bossbar{left:50%;top:calc(var(--hud-gap) + 56px);width:min(490px,calc(100% - 2 * var(--hud-side) - 72px));gap:4px 7px;background:none;padding:0;box-shadow:none}
.hm-ui .hm-combat-hud:has(.hm-campaign-status:not([hidden])) .hm-bossbar{margin-top:29px}
.hm-ui .hm-bossbar.is-hurt{animation:hmBossHurt .22s ease-out}
.hm-ui .hm-bossbar b,.hm-ui .hm-bossbar small{letter-spacing:.5px;font-size:18px;color:#fff9dc;filter:drop-shadow(0 1px 0 #32203b);-webkit-text-stroke:3.5px #32203b;paint-order:stroke fill;padding:2px 3px;line-height:1.15}
.hm-ui .hm-bossbar small{font-size:15px;-webkit-text-stroke-width:3px}
.hm-ui .hm-bossbar.is-rage b,.hm-ui .hm-bossbar.casting b{color:#ffe485}
.hm-ui .hm-boss-face{position:relative;left:auto;top:auto;translate:none;width:65px;height:65px;overflow:visible;border-radius:0;border:0;background:none;display:grid;place-items:center;box-shadow:none;margin:-15px 0 -11px -10px;transform:rotate(-7deg);transition:transform .18s cubic-bezier(.22,1.6,.4,1)}
.hm-ui .hm-boss-face svg{width:64%;height:64%;filter:drop-shadow(0 3px 0 #2b1f3d)}
.hm-ui .hm-boss-face img.hm-boss-portrait{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;filter:drop-shadow(0 3px 4px #36162545)}
.hm-ui .hm-boss-face[data-mood=shock]{transform:rotate(-13deg) scale(1.08)}
.hm-ui .hm-bossbar.is-rage .hm-boss-face{animation:hmBossRageFace .48s ease-in-out infinite alternate}
.hm-ui .hm-bossbar [role="meter"]{background:#65475c;border:2px solid var(--pk);height:14px;margin:0;box-shadow:0 2px var(--pk),0 4px 5px #30163a38}
.hm-ui .hm-bossbar [role="meter"]::after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 2px),#52234455 calc(10% - 2px) 10%),linear-gradient(90deg,transparent 49.6%,#fff8dc 49.6% 50.4%,transparent 50.4%)}
.hm-ui .hm-bossbar i{background:linear-gradient(#ffabb2,#ff5678 48%,#e1354f);box-shadow:inset 0 2px #ffffff70}
.hm-ui .hm-bossbar.is-hurt i{filter:brightness(1.18)}
.hm-ui .hm-bossbar.is-rage i{background:linear-gradient(#ffe07d,#ff743d 48%,#d91c3e)}
.hm-ui .hm-bossbar.casting b{background:linear-gradient(#ffd74e,#ffd74e) left bottom/var(--charge,0%) 2px no-repeat}
.hm-ui .hm-bossbar.casting b:before{content:'!';display:inline-block;padding:0 .35em;background:#da364d;color:#fff8da;border-radius:50%;margin-right:.3em;rotate:-10deg;font:bold .88em/1.1 system-ui;-webkit-text-stroke:0;box-shadow:0 0 0 1.5px var(--pk)}
.hm-ui.hm-in-game .hm-debug{inset:var(--hud-gap) var(--hud-gap) auto auto;gap:9px;max-width:calc(100vw - 36px);flex-wrap:wrap;justify-content:flex-end}
.hm-ui.hm-in-game .hm-debug button,.hm-ui.hm-in-game .hm-debug button.mute{border-radius:50%;padding:0;width:37px;height:37px;justify-content:center;box-shadow:var(--rim);background:var(--cream)}
.hm-ui.hm-in-game .hm-debug button:hover{background:#ffe69d;transform:translateY(-2px) rotate(5deg)}
.hm-ui.hm-in-game .hm-debug button:active{transform:translateY(2px)}
.hm-ui.hm-in-game .hm-debug button svg{width:23px;height:23px;filter:none}
.hm-ui .hm-debug [data-act=help]{display:none}
.hm-ui.hm-in-game .hm-debug :is([data-act=help],[data-act=reset],[data-act=squash]){display:flex;width:auto;min-width:37px;gap:6px;padding:0 10px;font:400 14px/1 var(--hm-body);border-radius:25px}
.hm-ui.hm-in-game .hm-debug [aria-expanded=true]{background:#ffe590}
.hm-ui.hm-in-game .hm-debug [data-act=help] kbd{display:grid;box-shadow:none;border:1.5px solid var(--pk);background:#fffaf0}
.hm-ui .hm-keys,.hm-ui .hm-revive{border-radius:18px;background:var(--cream);box-shadow:var(--rim);bottom:calc(var(--dock-size) + var(--dock-base) + 32px);padding:8px 14px 11px}
.hm-ui .hm-keys div{justify-content:center;gap:8px 13px}
.hm-ui .hm-keys span{margin:0;display:flex;align-items:center;gap:5px}
.hm-ui .hm-keys kbd{font-size:12px;font-family:var(--hm-body);min-width:20px;padding:0 5px}
.hm-ui .hm-revive,.hm-ui .hm-revive.progressing{left:50%;top:auto;max-width:calc(100% - 32px);transform:translateX(-50%)}
.hm-ui .hm-revive-progress i{background:linear-gradient(90deg,#ffab40,#23c99a)}
.hm-ui .hm-dock{display:none;position:absolute;left:50%;transform:translateX(-50%);bottom:var(--dock-base);height:calc(var(--dock-size) + 5px);z-index:12;align-items:center;gap:17px;padding:0 2px 2px 7px;border-radius:50px;background:var(--cream);box-shadow:inset 0 2px white,inset 0 -4px #edc389,0 0 0 2.5px var(--pk),0 4px 0 2.5px var(--pk),0 9px 16px #30163a44;color:var(--pk);pointer-events:none}
.hm-ui.hm-in-game .hm-dock{display:flex}
.hm-ui .hm-dock-hero{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:7px 10px;width:213px}
.hm-ui .hm-dock-hero.hurt{animation:hmDockHurt .34s ease-out}
.hm-ui .hm-dock-avatar{grid-row:1/3;display:grid;place-items:center;width:73px;height:73px;margin:-22px 0 -6px -7px;rotate:-6deg;filter:drop-shadow(0 3px 2px #5f2a4d50)}
.hm-ui .hm-dock-avatar .hm-badge{width:100%;height:100%;object-fit:contain;display:block}
.hm-ui .hm-dock-meta{display:flex;align-items:center;justify-content:space-between;gap:4px;white-space:nowrap}
.hm-ui .hm-dock-name{font:400 18px/1.2 var(--hm-hand);text-overflow:ellipsis;overflow:hidden}
.hm-ui .hm-dock-hpnum{font:900 15px/1 Arial,var(--hm-body);font-variant-numeric:tabular-nums}
.hm-ui .hm-dock-shield{position:absolute;right:0;bottom:calc(100% + 10px);border-radius:16px;background:linear-gradient(90deg,#7ee6ff var(--s),#fffdf4 var(--s));font:700 12px var(--hm-body);padding:1px 8px;box-shadow:0 0 0 2px var(--pk),0 2px 0 2px var(--pk)}
.hm-ui .hm-dock-hpbar{position:relative;overflow:hidden;height:15px;border:2px solid var(--pk);border-radius:10px;background:#684c64;box-shadow:0 1px var(--pk)}
.hm-ui .hm-dock-hpbar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(#acffda,#45dfad 48%,#18b887);transition:width .16s ease-out}
.hm-ui .hm-dock-hpbar::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(100%/var(--n,6) - 2px),#38223d96 calc(100%/var(--n,6) - 2px) calc(100%/var(--n,6)))}
.hm-ui .hm-dock-hero.low:not(.down) .hm-dock-hpbar i{background:linear-gradient(#ffb899,#ff6355 50%,#d42a3a)}
.hm-ui .hm-dock-hero.low .hm-dock-hpnum,.hm-ui .hm-dock-hero.down .hm-dock-hpnum{color:#b42846}
.hm-ui .hm-dock-hero.down .hm-dock-avatar{filter:grayscale(1)}
.hm-ui .hm-dock-hero.shielded .hm-dock-hpbar{box-shadow:0 0 0 2px #6cd0ff,0 0 8px #59bbff}
.hm-ui .hm-dock .hm-ult{width:var(--dock-size);height:var(--dock-size);background:conic-gradient(#ffbf24 calc(var(--p,0)*1%),#dbc9ad 0);box-shadow:0 0 0 2.5px var(--pk),0 3px 0 2.5px var(--pk)}
.hm-ui .hm-dock .hm-ult i{inset:5px;box-shadow:0 0 0 2px var(--pk)}
.hm-ui .hm-dock .hm-ult-icon{position:absolute;inset:5px;border-radius:50%;overflow:hidden;display:grid}
.hm-ui .hm-dock .hm-ult-icon svg{width:100%;height:100%}
.hm-ui .hm-dock .hm-ult b{position:absolute;bottom:-3px;right:-5px;min-width:22px;height:22px;padding:0 4px;display:grid;place-items:center;max-width:42px;transform:none;border-radius:7px;background:#fffaf0;color:var(--pk);border:2px solid var(--pk);box-shadow:0 1px var(--pk);font:900 14px/1 Consolas,monospace}
.hm-ui .hm-dock .hm-ult:not(.cd):not(.ready)::after{display:none}
.hm-ui .hm-dock .hm-ult:is(.ready,.cd)::after{bottom:calc(100% + 4px);background:#ffe15f;padding:2px 7px;font:700 12px/1.1 var(--hm-body);box-shadow:0 0 0 2px var(--pk)}
.hm-ui .hm-dock .hm-ult.ready{background:#ffd23a}
.hm-ui .hm-dock .hm-ult.ready b{background:#81f2c8}
.hm-ui .hm-dock .hm-ult.cd .hm-ult-icon{filter:grayscale(.8)}
.hm-ui .hm-dock .hm-ult.cd::after{background:#ffd3bd}
.hm-ui .hm-dock-els,.hm-ui .hm-dock-slots{display:flex;align-items:center;gap:9px}
.hm-ui .hm-dock-els{padding-left:16px;border-left:2px solid #ad8b634c}
.hm-ui .hm-dock-el{position:relative;display:grid;place-items:center;width:48px;height:46px;border:2px solid var(--pk);border-radius:13px;background:linear-gradient(#fff9,transparent),color-mix(in srgb,var(--c) 69%,#fff3db);box-shadow:0 3px var(--pk),inset 0 2px #fffc,inset 0 -3px #44254933;transition:box-shadow .15s,translate .15s}
.hm-ui .hm-dock-el kbd{position:absolute;bottom:-5px;right:-4px;z-index:1;min-width:21px;height:21px;padding:0 3px;border-radius:7px;border:2px solid var(--pk);box-shadow:0 1px var(--pk);background:#fffdf4;color:var(--pk);font:900 14px/1 Consolas,monospace}
.hm-ui .hm-dock .hm-dock-el kbd.long-key,.hm-ui .hm-dock .hm-ult b.long-key{font-size:10px;max-width:52px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-ui .hm-dock-el .hm-spell-icon{width:32px;height:32px;display:block;translate:-2px -2px;filter:drop-shadow(0 1px 0 white)}
.hm-ui .hm-dock-el span{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
.hm-ui .hm-dock-el.loaded{translate:0 -4px;box-shadow:0 3px var(--pk),0 0 0 3px #ffcf3d,0 3px 10px #ffac36}
.hm-ui .hm-dock-el.loaded kbd{background:#ffe476}
.hm-ui .hm-dock .hm-ult.ready:before{content:'✦';position:absolute;left:-10px;top:0;color:#ffda43;font:900 19px/1 system-ui;-webkit-text-stroke:3px var(--pk);paint-order:stroke fill;rotate:-12deg}
.hm-ui .hm-hpbar.ally:not(.down,.low) .hm-hpbar-track i{background:linear-gradient(#92ffdc,#1dc594)}
.hm-ui .hm-hpbar.foe .hm-hpbar-track i{background:linear-gradient(#ff92a3,#ed3454)}
.hm-ui .hm-hpbar b{font-size:12px;letter-spacing:.25px;color:#fff9e6}
.hm-ui .hm-hpbar.casting b{color:var(--seat)}
.hm-ui .hm-dock-el.double::after{content:'×2';position:absolute;right:-3px;top:-6px;padding:0 4px;border-radius:9px;background:#ffdf5d;box-shadow:0 0 0 1.5px var(--pk);font:900 10px/1.3 system-ui}
.hm-ui .hm-dock-slots{gap:4px;border-radius:24px;background:#ead1a55c;padding:5px 6px;color:#906342;font:900 14px/1 Arial,sans-serif}
.hm-ui .hm-dock-slot{width:29px;height:29px;border:2px dashed #a3815c;border-radius:50%;display:grid;place-items:center;background:#d9b58554}
.hm-ui .hm-dock-slot.filled{background:color-mix(in srgb,var(--c) 20%,white);border:2px solid var(--pk);box-shadow:0 1px var(--pk)}
.hm-ui .hm-dock-slot .hm-spell-icon{width:23px;height:23px}
.hm-ui .hm-dock-slots.overload{animation:hmDockOverload .09s ease-in-out infinite alternate}
.hm-ui .hm-dock-slots.overload .hm-dock-slot{border-color:#ba2543;background:#ffa899}
@media(prefers-reduced-motion:no-preference){
 .hm-ui .hm-dock-slot.filled .hm-spell-icon{animation:hmCastIn .22s ease-out}
 :root:not([data-no-flash=true]) .hm-ui .hm-dock-hero.shield-low .hm-dock-shield{animation:hmBlink .42s ease-in-out infinite alternate}
}
.hm-ui .hm-wave{top:50%;left:50%;transform:translate(-50%,-50%);padding:0;border:0;border-radius:0;background:none;color:#2b1f3d;filter:none;box-shadow:none;gap:0}
.hm-ui.hm-has-boss .hm-wave{top:52%}
.hm-ui .hm-wave::before,.hm-ui .hm-wave::after{display:none}
.hm-ui .hm-wave.enter-a{animation:hmWaveInA .38s cubic-bezier(.22,1.35,.36,1) both}
.hm-ui .hm-wave.enter-b{animation:hmWaveInB .38s cubic-bezier(.22,1.35,.36,1) both}
.hm-ui .hm-wave.leaving{animation:hmWaveOut .32s ease-in forwards!important}
.hm-ui .hm-wave-kicker{order:1;display:inline-flex;align-items:center;justify-content:center;padding:8px 28px;margin-bottom:8px;border-radius:17px;border:3.5px solid #2b1f3d;background:#64e5ca;color:#2b1f3d;white-space:nowrap;font:700 clamp(22px,3.6vh,32px)/1.05 var(--hm-hand);letter-spacing:2px;text-indent:2px;box-shadow:0 5px 0 #2b1f3d}
.hm-ui .hm-wave.is-reinforce .hm-wave-kicker{background:#c99dff}
.hm-ui .hm-wave.is-clear:not(.has-next) .hm-wave-kicker{background:#ffe066;font-size:clamp(24px,4vh,36px);padding:9px 32px}
.hm-ui .hm-wave.has-next .hm-wave-kicker{display:none}
.hm-ui .hm-wave:is(.is-boss,.is-boss-next) .hm-wave-kicker{background:#ff4865;color:#fff8cc}
.hm-ui .hm-wave.has-next b{order:3;display:inline-block;margin:6px 0 12px;padding:5px 24px;border-radius:12px;background:#2b1f3d;color:#fff8e6;white-space:nowrap;font:700 clamp(18px,2.7vh,24px)/1.2 var(--hm-body);letter-spacing:2px;text-indent:2px;-webkit-text-stroke:0;filter:none;box-shadow:0 4px 0 rgba(20,10,36,.48)}
.hm-ui .hm-wave.show.has-next b{animation:none}
.hm-ui .hm-wave:not(.has-next) b{order:2;display:inline-flex;align-items:center;justify-content:center;margin:6px 0 12px;padding:0 14px;white-space:nowrap;font:400 clamp(28px,min(10vh,7.6vw),88px)/1.08 var(--hm-hand);color:#ffe15a;letter-spacing:3px;text-indent:3px;-webkit-text-stroke:clamp(6px,1.1vw,12px) #2b1f3d;paint-order:stroke fill;filter:drop-shadow(0 8px 0 #2b1f3d) drop-shadow(0 16px 26px rgba(24,10,44,.38))}
.hm-ui .hm-wave.show:not(.has-next) b{animation:hmTitlePop .44s cubic-bezier(.2,1.55,.36,1) both}
.hm-ui .hm-wave.is-boss:not(.has-next) b{color:#ff5268;font-size:clamp(22px,min(8.6vh,5.4vw),76px);letter-spacing:2px;text-indent:2px;-webkit-text-stroke:clamp(5px,.95vw,11px) #2b1f3d}
.hm-ui .hm-wave.is-reinforce:not(.has-next) b{color:#8ce8ff}
.hm-ui .hm-wave.is-clear:not(.has-next) b{color:#ffe666;font-size:clamp(36px,min(16vh,12vw),144px);letter-spacing:3px;text-indent:3px;-webkit-text-stroke:clamp(7px,1.45vw,17px) #2b1f3d;filter:drop-shadow(0 10px 0 #2b1f3d) drop-shadow(0 18px 30px rgba(24,10,44,.42))}
.hm-ui .hm-wave-next:not([hidden]){display:contents}
.hm-ui .hm-wave-next-tag{order:4;display:block;width:min(420px,90vw);background:#fffaf0;border:3.5px solid #2b1f3d;border-bottom:0;border-radius:16px 16px 0 0;padding:10px 20px 3px;color:#c82b3f;font:700 clamp(18px,min(2.9vh,3.6vw),26px)/1.28 var(--hm-hand);letter-spacing:1px;text-indent:1px;white-space:nowrap}
.hm-ui .hm-wave-next-tag.boss-next{background:#ffeae6;color:#b31932}
.hm-ui .hm-wave.has-next small{order:5;display:block;width:min(420px,90vw);margin:0;background:#fffaf0;border:3.5px solid #2b1f3d;border-top:0;border-radius:0 0 16px 16px;padding:2px 20px 10px;color:#3c2b48;font:700 clamp(14px,min(2.1vh,2.8vw),19px)/1.35 var(--hm-body);white-space:nowrap;box-shadow:0 5px 0 #2b1f3d}
.hm-ui .hm-wave.is-boss-next small{background:#ffeae6;color:#5a1929}
.hm-ui .hm-wave small:empty{display:none}
.hm-ui .hm-wave.has-next:has(> small:empty) .hm-wave-next-tag{border-bottom:3.5px solid #2b1f3d;border-radius:16px;padding-bottom:10px;box-shadow:0 5px 0 #2b1f3d}
.hm-ui .hm-wave:not(.has-next) small{order:3;display:inline-flex;align-items:center;justify-content:center;margin-top:6px;padding:7px 24px;border-radius:14px;border:3px solid #2b1f3d;background:#fffaf0;color:#2b1f3d;white-space:nowrap;font:700 clamp(14px,min(2.4vh,2.2vw),21px)/1.1 var(--hm-body);box-shadow:0 4px 0 #2b1f3d;max-width:min(760px,calc(100vw - 32px))}
.hm-ui .hm-wave.is-clear:not(.has-next) small{font-size:clamp(16px,min(2.7vh,2.4vw),24px);padding:8px 28px}
.hm-ui .hm-wave-count{order:2;position:relative;flex:none;width:auto;height:auto;min-width:150px;padding:0 18px;display:grid;place-items:center;border:none;border-radius:0;background:none;box-shadow:none;color:#5ce0ff;font:400 clamp(132px,24vh,210px)/.88 var(--hm-hand);-webkit-text-stroke:16px #2b1f3d;paint-order:stroke fill;filter:drop-shadow(0 10px 0 #2b1f3d) drop-shadow(0 18px 28px rgba(24,10,44,.4));transform:rotate(var(--tilt,-5deg));transition:color .2s ease}
.hm-ui .hm-wave-count::before,.hm-ui .hm-wave-count::after{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;font:900 28px/1 sans-serif;-webkit-text-stroke:2.5px #2b1f3d;paint-order:stroke fill;opacity:0}
.hm-ui .hm-wave-count::before{content:'✦';color:#ffe866;--sx:-88px;--sy:-54px}
.hm-ui .hm-wave-count::after{content:'★';color:#8cf2ff;--sx:88px;--sy:44px}
.hm-ui .hm-wave-count.step-3{--tilt:-5deg;color:#5ce0ff}
.hm-ui .hm-wave-count.step-2{--tilt:4deg;color:#ff766c}
.hm-ui .hm-wave-count.step-1{--tilt:-6deg;color:#ff4765}
.hm-ui .hm-wave-count.tick-a{animation:hmCartTickA .38s cubic-bezier(.22,1.5,.36,1) both}
.hm-ui .hm-wave-count.tick-b{animation:hmCartTickB .38s cubic-bezier(.22,1.5,.36,1) both}
.hm-ui .hm-wave-count.step-1.tick-a{animation:hmCartTickA .38s cubic-bezier(.22,1.5,.36,1) both,hmUrgentPulse .45s .25s ease-in-out infinite alternate}
.hm-ui .hm-wave-count.step-1.tick-b{animation:hmCartTickB .38s cubic-bezier(.22,1.5,.36,1) both,hmUrgentPulse .45s .25s ease-in-out infinite alternate}
.hm-ui .hm-wave-count.tick-a::before,.hm-ui .hm-wave-count.tick-a::after{animation:hmCountSparkA .46s ease-out both}
.hm-ui .hm-wave-count.tick-b::before,.hm-ui .hm-wave-count.tick-b::after{animation:hmCountSparkB .46s ease-out both}
.hm-ui .hm-wave-bar{order:6;width:min(220px,56vw);height:7px;margin-top:9px;border-radius:999px;border:2px solid #2b1f3d;background:rgba(43,31,61,.28);box-shadow:none}
.hm-ui .hm-wave-bar i{border-radius:inherit;transition:width .09s linear,background .25s ease}
.hm-ui .hm-wave-bar.step-3 i{background:linear-gradient(90deg,#1a8ce6,#5ce0ff)}
.hm-ui .hm-wave-bar.step-2 i{background:linear-gradient(90deg,#eb5348,#ff9d6e)}
.hm-ui .hm-wave-bar.step-1 i{background:linear-gradient(90deg,#c41230,#ff4765)}
.hm-ui .hm-pause,.hm-ui .hm-campaign,.hm-ui .hm-awards{background:#1b112c91;backdrop-filter:blur(4px)}
.hm-ui .hm-campaign:not([hidden]){animation:hmCampBackdrop .26s ease-out both}
.hm-ui .hm-campaign-card{animation:hmCampCardIn .34s .04s cubic-bezier(.2,1.25,.36,1) both}
.hm-ui .hm-campaign-clear-ribbon{display:inline-flex;align-items:center;justify-content:center;gap:6px;margin:0 auto 14px;padding:7px 26px;border-radius:999px;border:3px solid #30213f;background:linear-gradient(#ffe680,#ffc13b);color:#30213f;font:400 clamp(22px,3.2vw,30px)/1.2 var(--hm-hand);letter-spacing:2px;text-indent:2px;white-space:nowrap;box-shadow:0 4px 0 #30213f;animation:stamp .34s .11s cubic-bezier(.2,1.5,.4,1) both}
.hm-ui .hm-campaign-clear-ribbon.is-boss-clear{padding:8px 34px 8px 26px;font-size:clamp(26px,3.8vw,36px);background:linear-gradient(#fff08a,#ffba2e);box-shadow:0 5px 0 #30213f,0 0 18px rgba(255,198,56,.45)}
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
.hm-ui .hm-campaign-card h2{font:400 38px/1.1 var(--hm-hand);letter-spacing:4px;text-indent:4px}
.hm-ui .hm-campaign-card>p{color:#784260;font-size:15px}
.hm-ui .hm-campaign-card>small{color:#754d62}
.hm-ui .hm-reward-list{gap:20px;perspective:950px}
.hm-ui .hm-reward-list button{position:relative;text-align:center;padding:24px 13px;min-height:0;border:3px solid #30213f;border-radius:23px;background:linear-gradient(164deg,var(--soda) 0 47%,#fffdf0 47.3%);box-shadow:inset 0 0 0 4px #fff9da,0 5px #30213f;transition:translate .14s,scale .14s;animation:handout .34s .17s backwards;--soda:#ffb4af;rotate:-2deg;color:#30213f}
.hm-ui .hm-reward-list button:nth-child(2){--soda:#a6efdf;rotate:1deg;animation-delay:.235s}
.hm-ui .hm-reward-list button:nth-child(3){--soda:#ffde75;rotate:3deg;animation-delay:.285s}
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
.hm-ui .hm-award-grid article div img.hm-badge{width:46px;height:46px;object-fit:contain;display:block}
.hm-ui .hm-award-grid article strong{color:#8f314d}
.hm-ui .hm-award-grid article small{color:#553655;font-size:13px;clear:both}
.hm-ui .hm-award-grid details{font:700 12px/1.4 var(--hm-body);margin-top:6px;color:#76586f}
.hm-ui .hm-award-grid summary{cursor:pointer;width:max-content}
@media(max-width:820px),(max-height:560px){
 .hm-ui .hm-wave{top:50%}
 .hm-ui .hm-wave-kicker{font-size:clamp(18px,3.2vh,24px);padding:4px 20px;margin-bottom:5px}
 .hm-ui .hm-wave.has-next b{font-size:16px;padding:4px 16px;margin:3px 0 8px}
 .hm-ui .hm-wave-count{font-size:clamp(92px,20vh,148px);-webkit-text-stroke:12px #2b1f3d}
 .hm-ui .hm-wave-next-tag{width:min(340px,90vw);font-size:18px;padding:8px 16px 2px}
 .hm-ui .hm-wave.has-next small{width:min(340px,90vw);font-size:14px;padding:1px 16px 8px}
}
.hm-ui .hm-wave.has-next .hm-wave-count{font-size:clamp(68px,15vh,114px);-webkit-text-stroke-width:9px;filter:drop-shadow(0 5px #2b1f3d)}
.hm-ui .hm-wave.has-next b{font-size:16px;padding:4px 15px;rotate:-2deg}
.hm-ui .hm-wave.has-next .hm-wave-next-tag,.hm-ui .hm-wave.has-next small{width:min(308px,86vw);padding-inline:12px;background:var(--cream)}
.hm-ui .hm-wave.has-next .hm-wave-next-tag{font-size:20px}
.hm-ui .hm-wave.has-next small{font-size:15px;background:#ffecca}
.hm-ui .hm-wave:is(.is-start,.is-boss):not(.has-next){top:36%}
.hm-ui .hm-wave:is(.is-start,.is-boss):not(.has-next) b{font-size:clamp(21px,min(6vh,4.6vw),52px);letter-spacing:1px;margin:3px 0 6px;-webkit-text-stroke-width:5px;filter:drop-shadow(0 4px #2b1f3d)}
.hm-ui .hm-wave:is(.is-start,.is-boss) .hm-wave-kicker{font-size:clamp(14px,2.5vh,22px);padding:5px 17px;rotate:-4deg}
.hm-ui .hm-wave:is(.is-start,.is-boss):not(.has-next) small{font-size:clamp(13px,2vh,17px);padding:5px 14px;background:var(--cream)}
@media(max-width:1000px){
 .hm-ui.hm-in-game .hm-debug [data-act=help] span{display:none}
 .hm-ui.hm-in-game .hm-debug [data-act=help]{padding:0}
 .hm-ui .hm-wave-status.incoming .hm-stages{display:none}
}
@media(max-width:870px),(max-height:530px){
 .hm-ui{--hud-side:133px;--hud-gap:10px;--dock-size:46px;--dock-base:13px}
 .hm-ui .hm-dock{gap:12px;padding-right:2px}
 .hm-ui .hm-dock-hero{width:164px;gap:4px 5px}
 .hm-ui .hm-dock-avatar{width:53px;height:53px}
 .hm-ui .hm-dock-name{font-size:14px}
 .hm-ui .hm-dock-hpnum{font-size:13px}
 .hm-ui .hm-dock-hpbar{height:11px}
 .hm-ui .hm-dock-el .hm-spell-icon{width:26px;height:26px}
 .hm-ui .hm-dock-els{padding-left:11px;gap:8px}
 .hm-ui .hm-dock-el{width:37px;height:36px;border-radius:10px}
 .hm-ui .hm-dock-el kbd{font-size:12px;min-width:17px;height:17px;padding:0 2px;border-radius:6px}
 .hm-ui .hm-dock-slot{width:23px;height:23px}
 .hm-ui .hm-dock-slot .hm-spell-icon{width:19px;height:19px}
 .hm-ui .hm-dock-slots{gap:3px;padding:4px;font-size:12px}
 .hm-ui .hm-dock .hm-ult b{min-width:18px;height:18px;font-size:12px}
 .hm-ui .hm-dock .hm-ult i,.hm-ui .hm-dock .hm-ult-icon{inset:4px}
 .hm-ui .hm-hearts{gap:8px}
 .hm-ui .hm-hearts [data-hero]{padding:2px 8px 4px 2px;gap:6px}
 .hm-ui .hm-hero-tag b{font-size:13px}
 .hm-ui .hm-medal{flex-basis:30px;width:30px;height:30px}
 .hm-ui .hm-wave-status{gap:7px;padding:5px 7px 7px 10px}
 .hm-ui .hm-wave-status b{font-size:15px}
 .hm-ui .hm-wave-meta{gap:6px}
 .hm-ui .hm-stages{gap:0}
 .hm-ui .hm-stages .hm-sticker{width:14px;height:14px}
 .hm-ui .hm-count .hm-sticker{width:15px;height:15px}
 .hm-ui .hm-wave-status small,.hm-ui .hm-campaign-status{font-size:11px}
 .hm-ui .hm-bossbar{top:54px;gap:3px 6px}
 .hm-ui .hm-bossbar b{font-size:15px}
 .hm-ui .hm-bossbar small{font-size:12px}
 .hm-ui .hm-bossbar [role="meter"]{height:11px}
 .hm-ui .hm-boss-face{width:47px;height:47px;margin:-10px 0 -7px -6px}
 .hm-ui.hm-in-game .hm-debug{gap:7px}
 .hm-ui.hm-in-game .hm-debug button,.hm-ui.hm-in-game .hm-debug button.mute{width:30px;height:30px;min-width:0}
 .hm-ui.hm-in-game .hm-debug button svg{width:19px;height:19px}
 .hm-ui.hm-in-game .hm-debug [data-act=help]{padding:0;min-width:30px}
 .hm-ui.hm-in-game .hm-debug [data-act=help] kbd{padding:0;box-shadow:none;background:none;border:0;font-size:15px}
 .hm-ui .hm-keys div{gap:7px}
 .hm-ui .hm-dock-shield{bottom:calc(100% + 8px)}
 .hm-ui .hm-wave.has-next .hm-wave-next-tag{font-size:16px}
 .hm-ui .hm-wave.has-next small{font-size:13px}
 .hm-ui .hm-wave:is(.is-start,.is-boss):not(.has-next){top:46%}
 .hm-ui .hm-keys kbd{font-size:11px;height:17px;min-width:17px}
}
@media(max-width:720px){
 .hm-ui .hm-wave-status{flex-flow:column;gap:3px;max-width:calc(100vw - 314px)}
 .hm-ui .hm-bossbar{top:73px;width:calc(100% - 315px)}
 .hm-ui .hm-debug [data-act=help]{font-size:0}
 .hm-ui .hm-dock{gap:10px}
 .hm-ui .hm-dock-els{gap:6px}
}
@media(max-width:555px){
 .hm-ui{--hud-side:102px;--dock-size:40px}
 .hm-ui .hm-wave-status{left:0;transform:none;max-width:calc(100vw - 175px);align-items:flex-start;border-radius:16px}
 .hm-ui .hm-wave-status b{font-size:14px}
 .hm-ui .hm-wave-status .hm-count{gap:2px;padding:2px 6px}
 .hm-ui .hm-campaign-status{left:calc(100% + 9px);top:calc(100% - 16px);font-size:10px;padding:2px 6px}
 .hm-ui .hm-bossbar{width:calc(100% - 143px);left:calc(50% + 52px);top:79px}
 .hm-ui .hm-combat-hud:has(.hm-campaign-status:not([hidden])) .hm-bossbar{margin-top:0}
 .hm-ui .hm-hearts{margin-top:66px}
 .hm-ui .hm-hearts [data-hero]{gap:5px}
 .hm-ui .hm-hero-tag b{font-size:11px;letter-spacing:0}
 .hm-ui .hm-hero-tag{gap:2px}
 .hm-ui .hm-pips{gap:0;flex-wrap:wrap}
 .hm-ui .hm-pips i{width:10px;height:9px}
 .hm-ui .hm-medal{width:25px;height:25px;flex-basis:25px}
 .hm-ui .hm-medal b{width:12px;height:12px;font-size:9px}
 .hm-ui .hm-dock{height:auto;width:min(340px,calc(100% - 26px));display:none;padding:5px 13px 9px;gap:7px 11px;justify-content:center;flex-wrap:wrap;border-radius:26px}
 .hm-ui .hm-dock-hero{width:calc(100% - 70px)}
 .hm-ui .hm-dock .hm-combo{order:1}
 .hm-ui .hm-dock-els,.hm-ui .hm-dock-slots{order:2}
 .hm-ui .hm-dock-name{font-size:15px}
 .hm-ui .hm-dock-avatar{width:54px;height:54px;margin:-20px 0 0 -6px}
 .hm-ui .hm-dock-els{gap:10px;border:0;padding:0}
 .hm-ui .hm-keys,.hm-ui .hm-revive{bottom:148px}
 .hm-ui .hm-keys div{gap:8px}
 .hm-ui .hm-keys span{font-size:11px}
 .hm-ui .hm-wave-status.is-break .hm-stages{display:none}
 .hm-ui .hm-bossbar b{white-space:normal;text-wrap:balance;font-size:13px;line-height:1.25}
 .hm-ui .hm-bossbar small{font-size:11px;letter-spacing:0}
 .hm-ui .hm-boss-face{width:41px;height:41px;margin:-8px 0 -6px -6px}
}
@media(max-width:360px){
 .hm-ui .hm-dock-els{gap:6px}
 .hm-ui .hm-dock-el .hm-spell-icon{width:22px;height:22px}
 .hm-ui .hm-dock-el{width:34px}
 .hm-ui .hm-bossbar b{font-size:12px}
 .hm-ui .hm-bossbar{gap:3px 4px}
 .hm-ui .hm-bossbar small{font-size:10px}
 .hm-ui .hm-wave-status .hm-sticker{width:12px;height:12px}
 .hm-ui .hm-wave-status .hm-count svg{display:none}
}
@media(prefers-reduced-motion:reduce){
 .hm-ui .hm-dock *,.hm-ui .hm-hearts [data-hero],.hm-ui .hm-revive,.hm-ui .hm-count{animation:none!important;transition:none!important}
}
@media(max-width:820px),(max-height:530px){
 .hm-ui .hm-award-card{padding:18px}.hm-ui .hm-stamp{font-size:14px;width:56px;height:56px;right:0}
}
@media(max-width:620px),(max-height:460px){
 .hm-ui .hm-wave{top:50%}
 .hm-ui .hm-wave-kicker{font-size:16px;padding:4px 16px;border-width:3px}
 .hm-ui .hm-wave-count{font-size:clamp(72px,17vh,118px);-webkit-text-stroke:9.5px #2b1f3d}
 .hm-ui .hm-wave-bar{width:min(170px,48vw);height:6px;margin-top:7px}
}
@media(max-width:620px){
 .hm-ui .hm-wave:not(.has-next) small{white-space:normal;text-wrap:balance;font-size:13.5px;padding:5px 14px}
 .hm-ui .hm-wave-next-tag,.hm-ui .hm-wave.has-next small{width:min(320px,calc(100vw - 28px));white-space:normal;text-wrap:balance}
 .hm-ui .hm-wave-next-tag{font-size:16px;border-width:3px 3px 0}
 .hm-ui .hm-wave.has-next small{font-size:13px;border-width:0 3px 3px}
 .hm-ui .hm-wave.has-next:has(> small:empty) .hm-wave-next-tag{border-bottom-width:3px}
 .hm-ui .hm-campaign-clear-ribbon{font-size:18px;padding:5px 18px;margin-bottom:10px}
 .hm-ui .hm-campaign-clear-ribbon.is-boss-clear{font-size:21px;padding:6px 22px}
 .hm-ui .hm-campaign-card{padding:18px}.hm-ui .hm-reward-list{gap:13px}.hm-ui .hm-reward-list button{padding:12px 10px;background:linear-gradient(115deg,var(--soda) 0 28%,#fffdf0 28.5%);text-align:left;rotate:0!important}
 .hm-ui .hm-reward-icon{float:left;margin:0 15px 0 0}.hm-ui .hm-reward-icon svg.hm-sticker{width:17vw;height:17vw;max-width:76px;max-height:76px}
 .hm-ui .hm-reward-list button b{display:inline-block;margin:0 9px 0 0;font-size:19px}.hm-ui .hm-reward-list small{font-size:11px;padding:1px 6px}.hm-ui .hm-reward-list p{font-size:12px}
 .hm-ui .hm-award-head h2{font-size:23px;max-width:70%;margin:7px auto}.hm-ui .hm-earned{gap:5px}.hm-ui .hm-earned span{font-size:12px}
 .hm-ui .hm-award-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hm-ui .hm-award-grid article{padding:10px;text-align:center}.hm-ui .hm-award-grid article div{float:none;margin:0}.hm-ui .hm-award-grid article small{font-size:11px}.hm-ui .hm-award-grid summary{margin:auto}
}
@media(max-height:460px){
 .hm-ui .hm-wave-status.incoming .hm-stages{display:none}
 .hm-ui .hm-wave.has-next .hm-wave-next-tag,.hm-ui .hm-wave.has-next small{padding:4px 10px;line-height:1.1}
 .hm-ui .hm-wave.has-next b{margin:3px 0 6px;font-size:13px}
 .hm-ui .hm-wave.has-next .hm-wave-count{font-size:50px;min-width:0;-webkit-text-stroke-width:6px}
 .hm-ui .hm-wave.has-next .hm-wave-bar{margin-top:6px;height:5px}
}
@media(prefers-reduced-motion:reduce){.hm-ui .hm-stamp,.hm-ui .hm-reward-list button,.hm-ui .hm-reward-list button:hover .hm-sticker,.hm-ui .hm-wave,.hm-ui .hm-wave-count,.hm-ui .hm-wave-count::before,.hm-ui .hm-wave-count::after,.hm-ui .hm-stages .hm-sticker.just-cleared,.hm-ui .hm-campaign:not([hidden]),.hm-ui .hm-campaign-card,.hm-ui .hm-campaign-clear-ribbon,.hm-ui .hm-bossbar.is-hurt,.hm-ui .hm-bossbar.is-rage .hm-boss-face,.hm-ui .hm-dock-hero.hurt,.hm-ui .hm-dock-slots.overload,.hm-ui img.hm-avatar-head{animation:none!important;transition:none!important}}
`;
