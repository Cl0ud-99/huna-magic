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
.hm-ui{--pk:#30213f;--pgold:#ffcf43;--pac:#9a3d49}
.hm-ui .hm-hearts [data-hero]{border-radius:26px;background:linear-gradient(#fffcf2,#fff2cf);box-shadow:0 0 0 2px #30213f,0 3px 0 2px #30213f,inset 0 -3px #e7c498}
.hm-ui .hm-hearts [data-hero].me{display:none}
.hm-ui .hm-medal{background:conic-gradient(#ffc923 calc(var(--e,0)*1%),#685976 0)}
.hm-ui .hm-medal span{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;background:#fff9e6;overflow:visible;filter:none}
.hm-ui .hm-medal svg.hm-badge{display:block;width:100%;height:100%;filter:none}
.hm-ui .hm-medal img.hm-badge{display:block;width:118%;height:118%;object-fit:contain;filter:none}
.hm-ui .hm-medal b{position:absolute;right:-2px;bottom:-2px;z-index:2;width:14px;height:14px;font:900 10px/1 system-ui;background:var(--seat);color:#30213f}
.hm-ui .down .hm-medal span{filter:grayscale(1)}
.hm-ui .hm-hearts .down .hm-medal::after{z-index:3}
.hm-ui img.hm-avatar-head{transform-origin:50% 66%;animation:hmAvatarSway var(--sway-t,2.9s) ease-in-out var(--sway-d,0s) infinite}
.hm-ui .down .hm-medal img.hm-avatar-head,.hm-ui .hm-dock-hero.down .hm-dock-avatar img.hm-avatar-head{animation:none}
.hm-ui .hm-wave-status{background:linear-gradient(#fffef3,#ffefc8);box-shadow:0 0 0 2px #30213f,0 3px 0 2px #30213f;border-radius:20px;gap:4px;padding:6px 18px 7px}
.hm-ui .hm-wave-status.is-break{background:linear-gradient(#fff9d1,#ffe18f);box-shadow:0 0 0 2px #30213f,0 3px 0 2px #30213f,0 0 0 5px rgba(255,209,79,.32)}
.hm-ui .hm-wave-status:before,.hm-ui .hm-wave-status:after{display:none}
.hm-ui .hm-wave-status b{font-size:18px;line-height:1.15;letter-spacing:.5px;color:#30213f}
.hm-ui .hm-wave-meta{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 8px}
.hm-ui .hm-wave-status small{display:inline-flex;align-items:center;font-size:12.5px;line-height:1.2;color:#563a62;white-space:nowrap}
.hm-ui .hm-stages:not([hidden])+small::before{content:'·';margin-right:7px;opacity:.45;font-weight:900}
.hm-ui .hm-stages{display:inline-flex;align-items:center;justify-content:center;gap:1px}
.hm-ui .hm-stages .hm-sticker{width:17px;height:17px;filter:none}
.hm-ui .hm-stages .hm-sticker.ahead{opacity:.56;filter:grayscale(1);scale:.8}
.hm-ui .hm-stages .hm-sticker.now{scale:1.2;rotate:9deg;filter:drop-shadow(0 1px 1px #f98e32)}
.hm-ui .hm-stages .hm-sticker.just-cleared{animation:hmStarPop .58s cubic-bezier(.2,1.5,.4,1) both}
.hm-ui .hm-campaign-status{display:inline-flex;align-items:center;max-width:none;margin:0;padding:1px 8px;border-radius:999px;background:rgba(21,95,99,.11);border:1.5px solid rgba(21,95,99,.24);color:#155f63;font:700 11.5px/1.35 var(--hm-body);white-space:nowrap}
.hm-ui .hm-campaign-status[hidden]{display:none}
.hm-ui .hm-campaign-status.warning{background:#ffe1dc;border-color:#d64538;color:#ad261b}
.hm-ui .hm-bossbar{border-radius:0;background:none;padding:0;min-height:0;box-shadow:none}
.hm-ui .hm-bossbar.is-hurt{animation:hmBossHurt .22s ease-out}
.hm-ui .hm-bossbar b{letter-spacing:1.5px;font-size:22px;color:#fff8de}
.hm-ui .hm-bossbar.is-rage b{color:#ffe066}
.hm-ui .hm-boss-face{position:relative;left:auto;top:auto;translate:none;width:82px;height:82px;overflow:visible;border-radius:0;border:0;background:none;display:grid;place-items:center;box-shadow:none;margin:-6px -4px -10px -6px;transform:rotate(-7deg);transition:transform .18s cubic-bezier(.22,1.6,.4,1),filter .18s}
.hm-ui .hm-boss-face svg{width:64%;height:64%;filter:drop-shadow(0 3px 0 #2b1f3d)}
.hm-ui .hm-boss-face img.hm-boss-portrait{width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;filter:drop-shadow(0 4px 8px rgba(24,10,44,.22))}
.hm-ui .hm-boss-face[data-mood=shock]{transform:rotate(-16deg) scale(1.14)}
.hm-ui .hm-bossbar.is-rage .hm-boss-face{background:none;animation:hmBossRageFace .48s ease-in-out infinite alternate}
.hm-ui .hm-bossbar [role="meter"]{background:#34233f;border:3px solid #2b1f3d;box-shadow:0 4px 0 #2b1f3d,0 10px 18px rgba(24,10,44,.24),inset 0 3px 0 rgba(0,0,0,.32)}
.hm-ui .hm-bossbar [role="meter"]::after{content:'';position:absolute;left:50%;top:0;bottom:0;width:2px;background:rgba(255,248,222,.5);pointer-events:none;z-index:2}
.hm-ui .hm-bossbar i{position:relative;background:linear-gradient(180deg,#ff9eab 0%,#ff5570 42%,#d8264e 100%);box-shadow:inset 0 3px 0 rgba(255,255,255,.45),inset 0 -3px 0 rgba(90,10,32,.35)}
.hm-ui .hm-bossbar.is-hurt i{filter:brightness(1.22)}
.hm-ui .hm-bossbar.is-rage i{background:linear-gradient(180deg,#ffe07d 0%,#ff6b3d 42%,#d91c3e 100%)}
.hm-ui .hm-debug button,.hm-ui .hm-keys{border-radius:22px}
.hm-ui .hm-dock{display:none;position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:12;align-items:center;gap:11px;padding:9px 16px 10px 12px;border-radius:26px;border:3px solid #30213f;background:linear-gradient(180deg,#fffdf4 0%,#fff2cc 72%,#f7dfa9 100%);box-shadow:0 5px 0 #30213f,0 12px 24px rgba(28,14,46,.28),inset 0 2px 0 #fffef9,inset 0 -4px 0 #e6bd7c;max-width:calc(100vw - 20px);pointer-events:none}
.hm-ui.hm-in-game .hm-dock{display:flex}
.hm-ui .hm-dock-els{display:flex;align-items:center;gap:7px;flex:none}
.hm-ui .hm-dock-el{position:relative;width:52px;height:54px;border-radius:15px;border:2.5px solid #30213f;background:linear-gradient(180deg,color-mix(in srgb,var(--c) 38%,#fffef5) 0%,color-mix(in srgb,var(--c) 76%,#fff8dc) 100%);box-shadow:0 3px 0 #30213f,inset 0 2px 0 rgba(255,255,255,.78),inset 0 -3px 0 rgba(48,33,63,.16);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding-top:11px;transition:transform .14s ease,box-shadow .14s ease}
.hm-ui .hm-dock-el kbd{position:absolute;top:-7px;left:50%;transform:translateX(-50%);min-width:21px;height:18px;padding:0 5px;border-radius:7px;background:#fffdf4;color:#30213f;border:2px solid #30213f;box-shadow:0 2px 0 #30213f;font:900 11px/1 ui-monospace,Consolas,monospace}
.hm-ui .hm-dock-el .hm-spell-icon{width:22px;height:22px;display:block;filter:drop-shadow(0 1px 0 rgba(48,33,63,.35))}
.hm-ui .hm-dock-el span{font:700 12px/1 var(--hm-body);color:#30213f}
.hm-ui .hm-dock-el.loaded{transform:translateY(-3px);box-shadow:0 5px 0 #30213f,0 0 0 3px #ffe26a,0 0 12px color-mix(in srgb,var(--c) 70%,transparent)}
.hm-ui .hm-dock-el.double::after{content:'×2';position:absolute;right:-5px;bottom:-5px;padding:1px 4px;border-radius:99px;background:#ffdf5d;color:#30213f;border:1.8px solid #30213f;font:900 10px/1 Arial,sans-serif}
.hm-ui .hm-dock-sep{display:block;width:2.5px;height:38px;border-radius:99px;background:rgba(48,33,63,.22);flex:none}
.hm-ui .hm-dock-slots{display:flex;align-items:center;gap:7px;flex:none}
.hm-ui .hm-dock-slot{position:relative;width:28px;height:48px;border-radius:14px;border:2.5px solid #30213f;background:linear-gradient(180deg,#3c2b4f 0%,#2a1d3a 100%);box-shadow:inset 0 3px 4px rgba(0,0,0,.38),0 2px 0 rgba(255,255,255,.55);display:grid;place-items:center;transition:transform .14s ease,background .16s ease}
.hm-ui .hm-dock-slot::before{content:'';position:absolute;left:5px;top:8px;bottom:8px;width:4px;border-radius:99px;background:linear-gradient(180deg,rgba(255,255,255,.52),rgba(255,255,255,.08))}
.hm-ui .hm-dock-slot.filled{background:linear-gradient(180deg,color-mix(in srgb,var(--c) 45%,#fffef8),var(--c));box-shadow:0 2px 0 #30213f,inset 0 2px 0 rgba(255,255,255,.72),0 0 10px color-mix(in srgb,var(--c) 55%,transparent);transform:translateY(-1px)}
.hm-ui .hm-dock-slot.filled::before{display:none}
.hm-ui .hm-dock-slot .hm-spell-icon{width:21px;height:21px;display:block}
.hm-ui .hm-dock-slots.overload{animation:hmDockOverload .08s ease-in-out infinite alternate}
.hm-ui .hm-dock-slots.overload .hm-dock-slot{border-color:#d12946;box-shadow:0 0 0 2px #ff5470,0 0 12px rgba(255,64,98,.75)}
.hm-ui .hm-dock-ult{display:flex;align-items:center;justify-content:center;padding:0 2px;flex:none}
.hm-ui .hm-dock .hm-ult{width:54px;height:54px;margin-top:0;background:conic-gradient(#ffbe2e calc(var(--p,0)*1%),#d9c8a6 0);box-shadow:0 0 0 2.5px #30213f,0 3px 0 2.5px #30213f}
.hm-ui .hm-dock .hm-ult i{inset:5px;background:#fffaf0;box-shadow:0 0 0 2.2px #30213f}
.hm-ui .hm-dock .hm-ult-icon{position:absolute;inset:5px;z-index:1;border-radius:50%;overflow:hidden;display:grid;place-items:center;opacity:.92;transition:transform .16s ease,opacity .16s ease,filter .16s ease,box-shadow .16s ease}
.hm-ui .hm-dock .hm-ult-icon svg{width:100%;height:100%;display:block}
.hm-ui .hm-dock .hm-ult b{position:absolute;top:-4px;right:-4px;z-index:2;transform:none;min-width:19px;height:19px;padding:0 4px;display:grid;place-items:center;border-radius:7px;background:#fffdf4;color:#30213f;border:2px solid #30213f;box-shadow:0 1.5px 0 #30213f;font:900 11px/1 ui-monospace,Consolas,monospace;max-width:34px;overflow:hidden;text-overflow:ellipsis}
.hm-ui .hm-dock .hm-ult::after{z-index:2;bottom:-6px;font:700 10px/13px var(--hm-body);color:#30213f;background:#fff4ce;box-shadow:0 0 0 1.8px #30213f;padding:0 6px}
.hm-ui .hm-dock .hm-ult.ready{background:conic-gradient(#3ce0a8 100%,#3ce0a8 0)}
.hm-ui .hm-dock .hm-ult.ready i{background:#ffe169}
.hm-ui .hm-dock .hm-ult.ready .hm-ult-icon{opacity:1;box-shadow:inset 0 0 0 2.5px #ffe566;filter:saturate(1.1)}
.hm-ui .hm-dock .hm-ult.ready::after{background:#5ef0bd;color:#193b32}
.hm-ui .hm-dock .hm-ult.cd .hm-ult-icon{opacity:.52;filter:grayscale(.78)}
.hm-ui .hm-dock .hm-ult.cd::after{background:#ffd2c2;color:#7a2232}
.hm-ui .hm-dock-hero{display:flex;flex-direction:column;justify-content:center;gap:6px;min-width:204px;flex:1 1 204px;padding-left:2px}
.hm-ui .hm-dock-hero.hurt{animation:hmDockHurt .34s ease-out}
.hm-ui .hm-dock-meta{display:flex;align-items:center;gap:6px}
.hm-ui .hm-dock-avatar{width:34px;height:34px;border-radius:0;border:0;background:none;box-shadow:none;overflow:visible;margin:-6px -1px -5px -2px;flex:none;display:grid;place-items:center}
.hm-ui .hm-dock-avatar svg,.hm-ui .hm-dock-avatar img.hm-badge{width:100%;height:100%;object-fit:contain;display:block}
.hm-ui .hm-dock-name{font:400 17px/1 var(--hm-hand);color:#30213f;letter-spacing:.5px;white-space:nowrap}
.hm-ui .hm-dock-shield{font:700 11px/1 var(--hm-body);font-style:normal;padding:2px 7px;border-radius:99px;border:1.8px solid #30213f;background:linear-gradient(180deg,#b8eeff,#62c4ff);color:#193152;box-shadow:0 1.5px 0 #30213f;white-space:nowrap}
.hm-ui .hm-dock-hpnum{margin-left:auto;font:900 15px/1 var(--hm-body);color:#30213f;font-variant-numeric:tabular-nums;white-space:nowrap}
.hm-ui .hm-dock-hpbar{position:relative;width:100%;height:16px;border-radius:999px;border:2.5px solid #30213f;background:#362545;box-shadow:inset 0 2.5px 0 rgba(0,0,0,.35),0 2px 0 #30213f;overflow:hidden}
.hm-ui .hm-dock-hpbar i{display:block;height:100%;width:100%;border-radius:inherit;background:linear-gradient(180deg,#98ffd0 0%,#44dd9a 48%,#22b878 100%);box-shadow:inset 0 2.5px 0 rgba(255,255,255,.52),inset 0 -2.5px 0 rgba(14,82,58,.28);transition:width .18s cubic-bezier(.22,1,.36,1)}
.hm-ui .hm-dock-hpbar::after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(90deg,transparent 0 calc(100%/var(--n,6) - 2px),rgba(48,33,63,.55) calc(100%/var(--n,6) - 2px) calc(100%/var(--n,6)))}
.hm-ui .hm-dock-hero.low:not(.down) .hm-dock-hpbar i{background:linear-gradient(180deg,#ffb899 0%,#ff6355 50%,#d42a3a 100%);animation:hmBlink .45s ease-in-out infinite alternate}
.hm-ui .hm-dock-hero.down .hm-dock-hpbar i{background:#7b728c}
.hm-ui .hm-dock-hero.down .hm-dock-hpbar::after{display:none}
.hm-ui .hm-dock-hero.down .hm-dock-avatar{filter:grayscale(1) brightness(.85)}
.hm-ui .hm-dock-hero.shielded .hm-dock-hpbar{box-shadow:inset 0 2.5px 0 rgba(0,0,0,.35),0 0 0 2.5px #6cd0ff,0 0 12px rgba(108,208,255,.75)}
.hm-ui .hm-dock-hero.shield-low .hm-dock-shield{animation:hmBlink .3s ease-in-out infinite alternate}
.hm-ui .hm-wave{top:50%;left:50%;transform:translate(-50%,-50%);padding:0;border:0;border-radius:0;background:none;color:#2b1f3d;filter:none;box-shadow:none;gap:0}
.hm-ui.hm-has-boss .hm-wave{top:52%}
.hm-ui .hm-wave::before,.hm-ui .hm-wave::after{display:none}
.hm-ui .hm-wave.enter-a{animation:hmWaveInA .38s cubic-bezier(.22,1.35,.36,1) both}
.hm-ui .hm-wave.enter-b{animation:hmWaveInB .38s cubic-bezier(.22,1.35,.36,1) both}
.hm-ui .hm-wave.leaving{animation:hmWaveOut .32s ease-in forwards!important}
.hm-ui .hm-wave-kicker{order:1;display:inline-flex;align-items:center;justify-content:center;padding:8px 28px;margin-bottom:8px;border-radius:17px;border:3.5px solid #2b1f3d;background:#64e5ca;color:#2b1f3d;white-space:nowrap;font:700 clamp(22px,3.6vh,32px)/1.05 var(--hm-hand);letter-spacing:2px;text-indent:2px;box-shadow:0 5px 0 #2b1f3d}
.hm-ui .hm-wave.is-reinforce .hm-wave-kicker{background:#c99dff}
.hm-ui .hm-wave.is-clear:not(.has-next) .hm-wave-kicker{background:#ffe066;font-size:clamp(24px,4vh,36px);padding:9px 32px}
.hm-ui .hm-wave.has-next .hm-wave-kicker{background:#64e5ca}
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
@media(max-width:820px),(max-height:530px){
 .hm-ui .hm-stages .hm-sticker{width:14px;height:14px}.hm-ui .hm-wave-status{padding:4px 10px;gap:2px}.hm-ui .hm-wave-status b{font-size:14px}.hm-ui .hm-wave-meta{gap:2px 6px}.hm-ui .hm-campaign-status{font-size:10.5px;padding:1px 6px}
 .hm-ui .hm-hero-tag b{font-size:13px}.hm-ui .hm-bossbar{row-gap:2px}.hm-ui .hm-bossbar b{font-size:clamp(12px,3.2vw,15px);-webkit-text-stroke-width:3.5px;padding-left:6px}.hm-ui .hm-bossbar small{font-size:12px;-webkit-text-stroke-width:3px}.hm-ui .hm-bossbar [role="meter"]{height:14px;border-width:2.5px;margin-left:-12px;box-shadow:0 3px 0 #2b1f3d,inset 0 2px 0 rgba(0,0,0,.32)}.hm-ui .hm-boss-face{width:54px;height:54px;border:0;box-shadow:none;margin:-4px -3px -6px -4px}
 .hm-ui .hm-dock{bottom:10px;gap:8px;padding:7px 11px 8px 9px;border-radius:20px;border-width:2.5px}.hm-ui .hm-dock-els{gap:5px}.hm-ui .hm-dock-el{width:40px;height:42px;border-radius:12px;padding-top:9px}.hm-ui .hm-dock-el kbd{min-width:17px;height:15px;font-size:10px;top:-6px}.hm-ui .hm-dock-el .hm-spell-icon{width:18px;height:18px}.hm-ui .hm-dock-el span{font-size:10px}.hm-ui .hm-dock-slot{width:22px;height:38px;border-radius:11px}.hm-ui .hm-dock-slot .hm-spell-icon{width:17px;height:17px}.hm-ui .hm-dock-sep{height:30px}.hm-ui .hm-dock .hm-ult{width:44px;height:44px}.hm-ui .hm-dock .hm-ult i,.hm-ui .hm-dock .hm-ult-icon{inset:4px}.hm-ui .hm-dock .hm-ult b{min-width:16px;height:16px;font-size:9.5px;border-width:1.8px;max-width:28px}.hm-ui .hm-dock-hero{min-width:146px;gap:4px}.hm-ui .hm-dock-avatar{width:28px;height:28px;margin:-4px 0 -3px -1px}.hm-ui .hm-dock-name{font-size:14px}.hm-ui .hm-dock-hpnum{font-size:13px}.hm-ui .hm-dock-hpbar{height:13px}.hm-ui .hm-keys{bottom:92px}.hm-ui .hm-revive{bottom:94px}
 .hm-ui .hm-award-card{padding:18px}.hm-ui .hm-stamp{font-size:14px;width:56px;height:56px;right:0}
}
@media(max-width:620px),(max-height:460px){
 .hm-ui .hm-wave{top:50%}
 .hm-ui .hm-wave-kicker{font-size:16px;padding:4px 16px;border-width:3px}
 .hm-ui .hm-wave-count{font-size:clamp(72px,17vh,118px);-webkit-text-stroke:9.5px #2b1f3d}
 .hm-ui .hm-wave-bar{width:min(170px,48vw);height:6px;margin-top:7px}
}
@media(max-width:620px){
 .hm-ui .hm-dock{flex-wrap:wrap;justify-content:center;row-gap:9px;column-gap:7px;width:min(368px,calc(100vw - 14px));padding:8px 10px 9px}
 .hm-ui .hm-dock-hero{order:-1;flex:1 0 100%;min-width:0}
 .hm-ui .hm-dock-els{gap:5px}
 .hm-ui .hm-dock-el{width:42px;height:44px}
 .hm-ui .hm-dock-sep{height:28px}
 .hm-ui .hm-dock .hm-ult{width:44px;height:44px}
 .hm-ui .hm-keys{bottom:134px;border-radius:16px}
 .hm-ui .hm-revive{bottom:136px}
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
@media(max-width:629px),(max-height:460px){.hm-ui .hm-stages:not([hidden])+small::before{display:none}.hm-ui .hm-campaign-status{white-space:normal}}
@media(prefers-reduced-motion:reduce){.hm-ui .hm-stamp,.hm-ui .hm-reward-list button,.hm-ui .hm-reward-list button:hover .hm-sticker,.hm-ui .hm-wave,.hm-ui .hm-wave-count,.hm-ui .hm-wave-count::before,.hm-ui .hm-wave-count::after,.hm-ui .hm-stages .hm-sticker.just-cleared,.hm-ui .hm-campaign:not([hidden]),.hm-ui .hm-campaign-card,.hm-ui .hm-campaign-clear-ribbon,.hm-ui .hm-bossbar.is-hurt,.hm-ui .hm-bossbar.is-rage .hm-boss-face,.hm-ui .hm-dock-hero.hurt,.hm-ui .hm-dock-slots.overload,.hm-ui img.hm-avatar-head{animation:none!important;transition:none!important}}
`;
