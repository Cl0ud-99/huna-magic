// Run after preview_resize; this inspects source-rendered layouts without changing DOM styles.
export function runLayoutRegression(h = window.__huna) {
  if (!h) throw new Error('Game did not initialize');
  window.requestAnimationFrame = () => 0;
  const results = [];
  const check = (name, ok, detail) => results.push({ name, pass: !!ok, ...(ok ? {} : { detail }) });
  const rect = selector => document.querySelector(selector).getBoundingClientRect();
  const shown = selector => {
    const el = document.querySelector(selector), s = getComputedStyle(el);
    return !el.hidden && s.display !== 'none' && s.visibility !== 'hidden' && el.style.opacity !== '0';
  };
  const inside = r => r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5;
  const overlaps = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
  const panels = ['.hm-vitals', '.hm-wave-status', '.hm-title', '.hm-debug', '.hm-bossbar', '.hm-wave', '.hm-combo', '.hm-keys'];
  // 波次横幅在窄屏时排在队伍栏里面（父子关系且落在父框内）就不算重叠；宽屏挂到顶部正中时照常检查
  const within = (a, b) => a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
  const nested = (a, b) => {
    const x = document.querySelector(a), y = document.querySelector(b);
    return (x.contains(y) && within(rect(b), rect(a))) || (y.contains(x) && within(rect(a), rect(b)));
  };
  function inspect(mode) {
    for (const selector of panels.filter(shown)) check(`${mode} ${selector} fits`, inside(rect(selector)), [...Object.values(rect(selector).toJSON())]);
    for (let i = 0; i < panels.length; i++) {
      for (let j = i + 1; j < panels.length; j++) {
        const a = panels[i], b = panels[j];
        if (shown(a) && shown(b) && !nested(a, b)) check(`${mode} ${a} / ${b} no overlap`, !overlaps(rect(a), rect(b)), { a: rect(a).toJSON(), b: rect(b).toJSON() });
      }
    }
  }
  h.resetSandbox();
  check('Menu fits viewport', inside(rect('.hm-menu-card')), rect('.hm-menu-card').toJSON());
  document.querySelector('[data-act="book"]').click();
  check('Book fits viewport', inside(rect('.hm-book-card')), rect('.hm-book-card').toJSON());
  check('All fourteen spell entries exist', document.querySelectorAll('.hm-spell:not(.hm-hero)').length === 14);
  check('All four hero entries exist', document.querySelectorAll('.hm-hero').length === 4);
  h.ui.book.set(false);
  h.startMatch();
  for (const e of h.battle.enemies) e.control = () => {};
  h.apprentice.makeDecision = () => {};
  h.sister.makeDecision = () => {};
  h.input.slots.push({ id: 'fire', key: 'W', color: '#ff5a2a' });
  h.input.slots.push({ id: 'water', key: 'A', color: '#29c7ff' });
  h.tick(1 / 60);
  inspect('Combat');
  h.battle.spawnEnemy('boss', 0, -8);
  h.tick(1 / 60);
  inspect('Boss');
  const output = { viewport: [innerWidth, innerHeight], passed: results.filter(r => r.pass).length,
    total: results.length, failures: results.filter(r => !r.pass), reloadRequired: true };
  h.resetSandbox();
  return output;
}
