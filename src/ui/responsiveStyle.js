// 场景尽量露出来：只有菜单 / 图鉴会滚动。技能栏固定在底部正中，开局操作提示叠在它上方。
export const RESPONSIVE_CSS = `
@media (max-width: 1100px) {
  .hm-ui.hm-has-boss .hm-debug { top: 86px; }
  .hm-wave { top: 124px; }
}
@media (max-width: 820px) {
  .hm-debug, .hm-ui.hm-has-boss .hm-debug { top: 88px; right: 12px; max-width: calc(100% - 196px); flex-wrap: wrap; justify-content: flex-end; }
  .hm-bossbar { left: calc(50% + 84px); width: min(360px, calc(100% - 196px)); padding-inline: 8px; }
  .hm-wave { top: 184px; }
}
@media (max-width: 620px) {
  .hm-menu-card { padding: 22px 14px; border-radius: 24px; }
  .hm-menu h1 { letter-spacing: 4px; }
  .hm-menu p { font-size: 14px; letter-spacing: 1px; margin-bottom: 18px; }
  .hm-menu-buttons { gap: 10px; }
  .hm-menu-buttons button { padding: 12px 18px; font-size: 15px; }
  .hm-menu small { font-size: 12px; }
  .hm-menu-island { letter-spacing: 1px; font-size: 12px; }
  .hm-award-grid, .hm-book-grid { grid-template-columns: minmax(0, 1fr); }
  .hm-award-card { padding: 16px 14px; }
  .hm-award-head small { letter-spacing: 1px; }
  .hm-book-card { padding: 12px 10px; }
  .hm-book-head { flex-wrap: wrap; align-items: center; gap: 8px; }
  .hm-book-head b { flex: 1; font-size: 18px; }
  .hm-book-head span { order: 2; flex-basis: 100%; }
  .hm-spell { gap: 7px; padding: 8px; }
  .hm-spell-b small { margin-left: 0; }
  .hm-vitals { top: 10px; left: 10px; width: 132px; }
  .hm-hearts [data-hero] { padding: 3px 8px; }
  .hm-wave-status { padding: 5px 8px; }
  .hm-debug, .hm-ui.hm-has-boss .hm-debug { right: 10px; max-width: calc(100% - 190px); gap: 4px; }
  .hm-debug button { min-height: 24px; padding: 4px 7px; }
  .hm-debug button kbd { display: none; }
  .hm-bossbar { left: calc(50% + 82px); width: min(340px, calc(100% - 184px)); top: 10px; }
  .hm-wave { max-width: calc(100% - 20px); padding: 9px 14px; }
  .hm-wave b { font-size: 18px; letter-spacing: 1px; }
  .hm-keys { padding: 6px 8px; gap: 5px; max-width: calc(100% - 16px); font-size: 11px; }
  .hm-keys span { margin-right: 5px; margin-left: 1px; }
  .hm-ui kbd { min-width: 17px; padding-inline: 3px; }
  .hm-combo { gap: 6px; padding: 0 12px 0 8px; max-width: calc(100% - 16px); }
  .hm-slot { flex-basis: 44px; width: 44px; height: 44px; }
  .hm-spell-now b { font-size: 16px; }
  .hm-spell-now small { font-size: 11px; }
}
@media (max-height: 460px) {
  .hm-menu-card { padding: 14px 18px; }
  .hm-menu-spark { display: none; }
  .hm-menu h1 { font-size: 38px; }
  .hm-menu p { margin: 6px 0 12px; font-size: 14px; }
  .hm-menu-buttons { margin-bottom: 12px; }
  .hm-menu-buttons button { padding-block: 10px; }
  .hm-menu-island { margin-top: 8px; }
  .hm-award-card { padding: 14px; }
  .hm-combo { bottom: 8px; height: 60px; }
  .hm-slot { flex-basis: 42px; width: 42px; height: 42px; }
  .hm-keys, .hm-revive { bottom: 80px; }
}
@media (max-height: 460px) and (min-width: 480px) {
  .hm-vitals { top: 10px; left: 10px; width: 132px; }
  .hm-hearts [data-hero] { padding: 3px 8px; }
  .hm-wave-status { padding: 5px 8px; }
  .hm-debug, .hm-ui.hm-has-boss .hm-debug { top: auto; right: auto; bottom: 8px; left: 10px; max-width: 154px;
    flex-wrap: wrap; justify-content: flex-start; gap: 4px; }
  .hm-debug button kbd { display: none; }
  .hm-wave { top: 82px; left: calc(50% + 84px); max-width: calc(100% - 196px); padding: 7px 10px; }
  .hm-wave b { font-size: 16px; letter-spacing: 1px; }
  .hm-keys, .hm-combo { left: calc(50% + 84px); max-width: calc(100% - 196px); }
  /* 横屏矮视口：左上已被血量 + 波次占满，救援卡片放左下、声音按钮上方 */
  .hm-revive, .hm-revive.progressing { left: 10px; top: auto; bottom: 42px; max-width: 154px; padding: 7px 8px; transform: none; animation: none; }
}
.hm-ui button:focus-visible, .hm-ui [tabindex]:focus-visible { outline: 3px solid var(--hm-robe); outline-offset: 3px; }
.hm-ui [hidden] { display: none !important; }
@media (prefers-reduced-motion: reduce) {
  .hm-ui *, .hm-ui *::before, .hm-ui *::after { animation: none !important; transition: none !important; }
  .hm-menu-card, .hm-book-card, .hm-book.open .hm-book-card { transform: none; }
  .hm-ui button:hover, .hm-ui button:active { transform: none; }
  .hm-vignette.low { opacity: .35; }
}
`;
