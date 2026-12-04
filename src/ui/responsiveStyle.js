// Keep the scene exposed; only the menus/books scroll, never the entire game viewport.
export const RESPONSIVE_CSS = `
@media (max-width: 1100px) {
  .hm-ui.hm-has-boss .hm-debug { top: 86px; }
  .hm-wave { top: 124px; }
}
@media (max-width: 820px) {
  .hm-title { left: 184px; right: 12px; width: max-content; max-width: calc(100% - 196px); transform: none; }
  .hm-title i { display: none; }
  .hm-title b { font-size: 12px; letter-spacing: 1px; }
  .hm-debug, .hm-ui.hm-has-boss .hm-debug { top: 88px; right: 12px; max-width: calc(100% - 196px); flex-wrap: wrap; justify-content: flex-end; }
  .hm-bossbar { left: calc(50% + 84px); width: min(360px, calc(100% - 196px)); padding-inline: 8px; }
  .hm-wave { top: 184px; }
  .hm-keys { left: 50%; bottom: 10px; transform: translateX(-50%); width: max-content; max-width: calc(100% - 20px); }
  .hm-combo { bottom: 112px; max-width: calc(100% - 24px); white-space: normal; text-align: center; }
  .hm-combo small { display: block; margin-left: 0; }
  .hm-revive { bottom: 172px; }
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
  .hm-vitals { top: 10px; left: 10px; width: 154px; }
  .hm-hearts [data-hero] { padding: 6px 8px; }
  .hm-wave-status { padding: 5px 8px; }
  .hm-title { left: 180px; right: 10px; max-width: calc(100% - 190px); padding: 5px 8px; }
  .hm-title .hm-badge { display: none; }
  .hm-debug, .hm-ui.hm-has-boss .hm-debug { right: 10px; max-width: calc(100% - 190px); gap: 4px; }
  .hm-debug button { min-height: 24px; padding: 4px 7px; }
  .hm-debug button kbd { display: none; }
  .hm-bossbar { left: calc(50% + 82px); width: min(340px, calc(100% - 184px)); top: 10px; }
  .hm-wave { max-width: calc(100% - 20px); padding: 9px 14px; }
  .hm-wave b { font-size: 18px; letter-spacing: 1px; }
  .hm-keys { bottom: 8px; padding: 6px 8px; gap: 4px; max-width: calc(100% - 16px); font-size: 11px; }
  .hm-keys div { gap: 2px; flex-wrap: wrap; }
  .hm-keys span { margin-right: 5px; margin-left: 1px; }
  .hm-ui kbd { min-width: 16px; padding-inline: 3px; }
  .hm-combo { bottom: 112px; font-size: 13px; padding: 6px 10px; }
  .hm-revive { bottom: 180px; padding: 8px 12px; }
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
}
@media (max-height: 460px) and (min-width: 480px) {
  .hm-vitals { top: 10px; left: 10px; width: 154px; }
  .hm-hearts [data-hero] { padding: 6px 8px; }
  .hm-wave-status { padding: 5px 8px; }
  .hm-debug, .hm-ui.hm-has-boss .hm-debug { top: auto; right: auto; bottom: 8px; left: 10px; max-width: 154px;
    flex-wrap: wrap; justify-content: flex-start; gap: 4px; }
  .hm-debug button kbd { display: none; }
  .hm-wave { top: 82px; left: calc(50% + 84px); max-width: calc(100% - 196px); padding: 7px 10px; }
  .hm-wave b { font-size: 16px; letter-spacing: 1px; }
  .hm-keys { left: calc(50% + 84px); bottom: 8px; transform: translateX(-50%); max-width: calc(100% - 196px); }
  .hm-keys div { flex-wrap: wrap; }
  .hm-combo { left: calc(50% + 84px); bottom: 90px; max-width: calc(100% - 196px); white-space: normal; text-align: center; }
  .hm-combo small { display: block; margin-left: 0; }
  .hm-revive { left: 10px; top: 148px; bottom: auto; max-width: 154px; padding: 7px 8px; transform: none; animation: none; }
}
.hm-ui button:focus-visible, .hm-ui [tabindex]:focus-visible { outline: 3px solid var(--hm-robe); outline-offset: 3px; }
.hm-ui [hidden] { display: none !important; }
@media (prefers-reduced-motion: reduce) {
  .hm-ui *, .hm-ui *::before, .hm-ui *::after { animation: none !important; transition: none !important; }
  .hm-menu-card, .hm-book-card, .hm-book.open .hm-book-card { transform: none; }
  .hm-ui button:hover, .hm-ui button:active { transform: none; }
}
`;
