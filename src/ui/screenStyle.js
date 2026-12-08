// Modal surfaces retain the original clay/glass art direction, within viewport gutters.
export const SCREEN_CSS = `
.hm-screens { position: absolute; inset: 0; z-index: 30; pointer-events: none; }
.hm-menu, .hm-awards { position: absolute; inset: 0; display: grid; place-items: center; padding: 12px;
  pointer-events: auto; background: radial-gradient(ellipse at center, rgba(26,31,70,.12), rgba(16,20,48,.38)); }
.hm-menu.hide, .hm-awards:not(.show) { visibility: hidden; opacity: 0; pointer-events: none; }
.hm-menu.hide *, .hm-awards:not(.show) * { pointer-events: none !important; }
.hm-menu-card, .hm-award-card, .hm-book-card { min-width: 0; max-width: 100%; max-height: calc(100vh - 24px);
  max-height: calc(100dvh - 24px); overflow: auto; overscroll-behavior: contain; scrollbar-gutter: stable; }
.hm-menu-card { width: min(620px, 100%); padding: 28px 30px 24px; text-align: center; border-radius: 32px;
  background: linear-gradient(160deg, #fff6e3, #efe4ff); border: 1px solid #fff6e3;
  box-shadow: 0 0 0 3px var(--hm-ink), 0 9px 0 3px var(--hm-ink), 0 24px 60px rgba(19,17,50,.35); }
.hm-menu-spark { color: #8c681b; letter-spacing: 12px; font-size: 16px; text-shadow: 0 2px #fffdf6; }
.hm-menu h1 { margin: 4px 0; color: var(--hm-robe); font: 1000 clamp(40px, 8vw, 72px)/1.1 "PingFang SC", "Microsoft YaHei", sans-serif;
  letter-spacing: 7px; text-shadow: 0 4px 0 #d8cdef, 0 8px 12px rgba(63,45,111,.3); }
.hm-menu p { margin: 10px 0 22px; color: #635275; font-weight: 700; font-size: 16px; letter-spacing: 2px; }
.hm-menu-buttons { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin-bottom: 21px; }
.hm-menu-buttons button, .hm-restart { border: 0; border-radius: 999px; padding: 13px 25px; min-height: 44px; cursor: pointer;
  font: 900 16px/1.2 "PingFang SC", "Microsoft YaHei", sans-serif; color: var(--hm-ink); background: linear-gradient(145deg, #ffb05b, #f18854);
  box-shadow: 0 0 0 2.5px var(--hm-ink), 0 5px 0 2.5px var(--hm-ink); transition: transform .12s, box-shadow .12s; }
.hm-menu-buttons button:hover, .hm-restart:hover { transform: translateY(-2px) scale(1.03); }
.hm-menu-buttons button:active, .hm-restart:active { transform: translateY(3px); box-shadow: 0 0 0 2.5px var(--hm-ink), 0 2px 0 2.5px var(--hm-ink); }
.hm-menu-buttons button + button { color: var(--hm-robe); background: linear-gradient(145deg, #fffdf6, #e9e1ff);
  box-shadow: 0 0 0 2.5px var(--hm-ink), 0 5px 0 2.5px var(--hm-ink); }
.hm-menu-options { display: flex; justify-content: center; margin: -7px 0 14px; }
.hm-menu-options .hm-btn { min-height: 32px; padding: 6px 14px; background: #fffdf6; }
.hm-menu small { display: block; color: var(--hm-muted); font-size: 12px; line-height: 1.9; overflow-wrap: anywhere; }
.hm-menu-island { margin-top: 20px; color: #71592b; font-weight: 800; letter-spacing: 3px; }
.hm-awards { background: rgba(22,18,43,.56); }
.hm-award-card { width: min(850px, 100%); padding: 20px 22px; border-radius: 26px; text-align: center;
  background: linear-gradient(135deg, #fff6e3, #f5e9d4); box-shadow: 0 0 0 3px var(--hm-ink), 0 8px 0 3px var(--hm-ink), 0 22px 70px rgba(10,8,30,.5); }
.hm-award-head small { color: #795422; font-weight: 900; letter-spacing: 3px; }
.hm-award-head h2 { margin: 4px 0; font-size: clamp(26px, 5vw, 42px); color: var(--hm-robe); text-shadow: 0 2px #dacbf3; }
.hm-award-head p { margin: 5px; color: #655742; }
.hm-award-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 14px 0; }
.hm-award-grid article { min-width: 0; padding: 12px 14px; border-radius: 16px; text-align: left;
  background: #fff; box-shadow: 0 0 0 2px var(--hm-ink), 0 3px 0 2px var(--hm-ink); overflow-wrap: anywhere; }
.hm-award-grid article div { float: left; margin-right: 9px; font-size: 24px; }
.hm-award-grid article b { display: block; color: var(--hm-robe); font-size: 15px; }
.hm-award-grid article strong { display: inline-block; margin-top: 5px; color: #8d4327; }
.hm-award-grid article small { display: block; margin-top: 7px; color: #655a49; }
.hm-award-grid article p { clear: both; margin: 8px 0 0; color: #675d50; font-size: 12px; }
.hm-restart { margin-top: 3px; padding-inline: 38px; }
.hm-book { position: absolute; inset: 0; z-index: 50; display: grid; place-items: center; padding: 12px;
  background: rgba(30,30,60,.25); visibility: hidden; opacity: 0; pointer-events: none; transition: opacity .18s; }
.hm-book:not(.open) * { pointer-events: none !important; }
.hm-book.open { visibility: visible; opacity: 1; pointer-events: auto; }
.hm-book-card { width: min(980px, 100%); padding: 16px 18px; border-radius: 22px; background: #fff6e3;
  box-shadow: 0 0 0 3px var(--hm-ink), 0 7px 0 3px var(--hm-ink), 0 18px 50px rgba(40,30,80,.35); transform: scale(.96); transition: transform .18s; }
.hm-book.open .hm-book-card { transform: scale(1); }
.hm-book-head { display: flex; align-items: baseline; gap: 12px; }
.hm-book-head b { font-size: 20px; color: var(--hm-robe); }
.hm-book-head span { flex: 1; color: var(--hm-muted); }
.hm-book-head button { flex-shrink: 0; border: 1px solid var(--hm-stone); background: #fffdf6; border-radius: 50%; width: 32px;
  height: 32px; cursor: pointer; font-weight: 800; color: var(--hm-ink); }
.hm-book h4 { margin: 12px 0 6px; font-size: 12px; letter-spacing: 2px; color: #755628; }
.hm-book-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(290px, 100%), 1fr)); gap: 8px; }
.hm-spell { display: flex; gap: 10px; min-width: 0; padding: 8px 10px; border-radius: 14px; background: #fff;
  border-left: 5px solid var(--sc); box-shadow: 0 0 0 2px var(--hm-ink), 0 3px 0 2px var(--hm-ink); }
.hm-spell-k { display: flex; align-items: center; gap: 2px; min-width: 52px; }
.hm-spell-k i { font-style: normal; color: var(--hm-muted); font-size: 10px; }
.hm-spell-b { min-width: 0; overflow-wrap: anywhere; }
.hm-spell-b b { font-size: 14px; color: var(--hm-ink); }
.hm-spell-b small { display: inline-block; margin-left: 6px; color: var(--hm-muted); font-size: 11px; opacity: 1; }
.hm-spell-b p { margin: 2px 0 0; font-size: 12px; color: #494252; }
.hm-spell-b em { font-style: normal; font-weight: 700; font-size: 11px; padding: 0 5px; margin-right: 4px; border-radius: 4px;
  background: #f1ead9; color: #725322; }
.hm-book-foot { margin-top: 10px; font-size: 12px; color: var(--hm-muted); }
`;
