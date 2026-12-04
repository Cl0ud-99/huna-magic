// Controlled fixtures inside the real running game; pass window.__huna and reload afterwards.
export function runRescueRegression(h = window.__huna) {
  if (!h) throw new Error('Game did not initialize');
  window.requestAnimationFrame = () => 0;
  const results = [];
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const check = (name, fn) => {
    try { fn(); results.push({ name, pass: true }); }
    catch (error) { results.push({ name, pass: false, error: error.message }); }
  };
  const key = (down) => document.querySelector('canvas').dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {
    code: 'Space', key: ' ', bubbles: true, cancelable: true,
  }));
  const label = () => document.querySelector('.hm-revive b').textContent;
  const setup = () => {
    h.startMatch();
    for (const e of h.battle.enemies) { e.control = () => {}; e.body.drive.set(0, 0, 0); }
    h.player.placeAt(4, 0, 4);
    h.apprentice.placeAt(5.5, 0, 4);
    h.apprentice.makeDecision = () => {};
    return h.apprentice;
  };
  const ai = setup();
  const originalControl = ai.control;
  const baseControl = Object.getPrototypeOf(Object.getPrototypeOf(ai)).control;
  ai.control = function (dt, t) { baseControl.call(this, dt, t); };
  check('Far downed apprentice asks the player to approach', () => {
    h.player.placeAt(-4, 0, 4); ai.goDown(); h.tick(1 / 60);
    assert(label() === '靠近阿呆', label());
  });
  check('Nearby downed apprentice asks for Space, not fake progress', () => {
    h.player.placeAt(4, 0, 4); h.tick(1 / 60);
    assert(label() === '按住空格拉起阿呆' && ai.reviveProgress === 0, label());
  });
  check('Holding Space advances real rescue and semantic progress', () => {
    key(true); h.tick(0.4);
    assert(ai.reviveProgress > 0.2 && ai.reviveProgress < 0.5, `progress ${ai.reviveProgress}`);
    assert(label() === '正在拉起阿呆', label());
    assert(Number(document.querySelector('.hm-revive [role="progressbar"]').getAttribute('aria-valuenow')) > 20, 'HUD progress missing');
  });
  check('Releasing Space interrupts progress on the next tick', () => {
    key(false); h.tick(1 / 60);
    assert(ai.reviveProgress === 0 && label() === '按住空格拉起阿呆', label());
  });
  check('Controlled helper cannot rescue', () => {
    h.player.body.statuses.shock = 0.8; key(true); h.tick(0.1);
    assert(ai.reviveProgress === 0 && label() === '暂时无法救援', label());
    key(false); h.player.body.statuses.shock = 0;
  });
  check('Full 3D distance rejects a misleading horizontal near miss', () => {
    h.player.placeAt(4, 0, 4); ai.placeAt(6, 2, 4); ai.goDown();
    assert(!ai.canRevive(h.player), 'High target unexpectedly within reach');
    assert(!ai.reviveTick(h.player, 0.1) && ai.reviveProgress === 0, 'High target rescued');
  });
  check('A complete 1.4 second rescue restores three hearts', () => {
    ai.placeAt(5.5, 0, 4); ai.goDown(); key(true); h.tick(1.45); key(false);
    assert(!ai.downed && ai.hp === 3, `state ${ai.state}, HP ${ai.hp}`);
    assert(document.querySelector('[data-hero="ahdai"]').getAttribute('aria-valuenow') === '3', 'Health meter not refreshed');
  });
  check('Downed master waits for AI without asking for Space', () => {
    ai.control = originalControl; ai.placeAt(-4, 0, 4); h.player.goDown(); h.tick(1 / 60);
    assert(label() === '等待阿呆靠近' && !label().includes('空格'), label());
  });
  check('AI automatic rescue advances without any player input', () => {
    ai.placeAt(5.5, 0, 4); ai.cool = 100; h.tick(0.4);
    assert(h.player.reviveProgress > 0 && label() === '阿呆正在救你', label());
    h.tick(1.1);
    assert(!h.player.downed && h.player.hp === 3, `Master ${h.player.state}, ${h.player.hp} HP`);
  });
  h.resetSandbox();
  return { passed: results.filter(r => r.pass).length, total: results.length, results, reloadRequired: true };
}
