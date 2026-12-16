// 菜单、结算和图鉴的结构与交互状态；外观由各自皮肤定义。
export const SCREEN_CSS = `
.hm-screens { position: absolute; inset: 0; z-index: 30; pointer-events: none; }
.hm-menu, .hm-awards { position: absolute; inset: 0; display: grid; place-items: center; padding: 12px; pointer-events: auto; }
.hm-menu.hide, .hm-awards:not(.show) { visibility: hidden; opacity: 0; pointer-events: none; }
.hm-menu.hide *, .hm-awards:not(.show) * { pointer-events: none !important; }
.hm-menu-card, .hm-award-card, .hm-book-card { min-width: 0; max-width: 100%; max-height: calc(100vh - 24px);
  max-height: calc(100dvh - 24px); overflow: auto; overscroll-behavior: contain; scrollbar-gutter: stable; }
.hm-menu-buttons { display: flex; flex-wrap: wrap; justify-content: center; }
.hm-menu-buttons button, .hm-restart { border: 0; padding: 13px 25px; min-height: 44px; cursor: pointer;
  font: 900 16px/1.2 "HM Maiyuan", "PingFang SC", "Microsoft YaHei", sans-serif; transition: transform .12s, box-shadow .12s; }
.hm-menu-buttons button:hover, .hm-restart:hover { transform: translateY(-2px) scale(1.03); }
.hm-menu-buttons button:active, .hm-restart:active { transform: translateY(3px); }
.hm-menu-options { display: flex; justify-content: center; }
.hm-menu small { display: block; color: var(--hm-muted); font-size: 12px; line-height: 1.9; overflow-wrap: anywhere; }
.hm-award-card { width: min(850px, 100%); padding: 20px 22px; border-radius: 26px; text-align: center; }
.hm-award-head small { font-weight: 900; letter-spacing: 3px; }
.hm-award-head h2 { margin: 4px 0; font-size: clamp(26px, 5vw, 42px); }
.hm-award-head p { margin: 5px; }
.hm-award-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 14px 0; }
.hm-award-grid article { min-width: 0; padding: 12px 14px; border-radius: 16px; text-align: left; overflow-wrap: anywhere; }
.hm-award-grid article div { float: left; margin-right: 9px; font-size: 24px; }
.hm-award-grid article b { display: block; font-size: 15px; }
.hm-award-grid article strong { display: inline-block; margin-top: 5px; }
.hm-award-grid article small { display: block; margin-top: 7px; }
.hm-award-grid article p { clear: both; margin: 8px 0 0; font-size: 12px; }
.hm-restart { margin-top: 3px; padding-inline: 38px; }
.hm-book { position: absolute; inset: 0; z-index: 50; display: grid; place-items: center; padding: 12px;
  visibility: hidden; opacity: 0; pointer-events: none; transition: opacity .18s; }
.hm-book:not(.open) * { pointer-events: none !important; }
.hm-book.open { visibility: visible; opacity: 1; pointer-events: auto; }
.hm-book-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(290px, 100%), 1fr)); }
.hm-spell { display: flex; min-width: 0; }
.hm-spell-k { display: flex; align-items: center; gap: 2px; }
.hm-spell-b { min-width: 0; overflow-wrap: anywhere; }
.hm-spell-b small { display: inline-block; opacity: 1; }
`;
