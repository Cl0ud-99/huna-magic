// Controlled fixtures inside the real running game; pass window.__huna and reload afterwards.
// 救援规则：活着且能行动的队友站在 2.6 米内（完整 3D 距离）自动推进拉人，不需要按键；走开或被控即中断。
import { edgePlacement } from '/src/ui/edgeArrows.js';

export function runRescueRegression(h = window.__huna) {
  if (!h) throw new Error('Game did not initialize');
  window.requestAnimationFrame = () => 0;
  const results = [];
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const check = (name, fn) => {
    try { fn(); results.push({ name, pass: true }); }
    catch (error) { results.push({ name, pass: false, error: error.message }); }
  };
  const label = () => document.querySelector('.hm-revive b').textContent;
  const setup = () => {
    h.startMatch();
    for (const e of h.battle.enemies) { e.control = () => {}; e.body.drive.set(0, 0, 0); }
    h.player.placeAt(4, 0, 4);
    h.apprentice.placeAt(5.5, 0, 4);
    h.apprentice.makeDecision = () => {};
    h.sister.placeAt(0, 0, -14); // 第二位队友停在远处，不参与这些受控救援夹具
    return h.apprentice;
  };
  const ai = setup();
  const originalControl = ai.control;
  const baseControl = Object.getPrototypeOf(Object.getPrototypeOf(ai)).control;
  ai.control = function (dt, t) { baseControl.call(this, dt, t); };
  h.sister.control = function (dt, t) { baseControl.call(this, dt, t); };
  check('Far downed apprentice asks the player to approach', () => {
    h.player.placeAt(-4, 0, 4); ai.goDown(); h.tick(1 / 60);
    assert(label() === '走到阿呆身边就能拉起' && ai.reviveProgress === 0, label());
  });
  check('Standing near a downed apprentice rescues automatically, no key needed', () => {
    h.player.placeAt(4, 0, 4); h.tick(0.4);
    assert(h.input.keys.size === 0, 'Fixture is holding a key');
    assert(ai.reviveProgress > 0.2 && ai.reviveProgress < 0.5, `progress ${ai.reviveProgress}`);
    assert(label() === '正在拉起阿呆', label());
    assert(Number(document.querySelector('.hm-revive [role="progressbar"]').getAttribute('aria-valuenow')) > 20, 'HUD progress missing');
  });
  check('Walking away interrupts progress on the next tick', () => {
    h.player.placeAt(-4, 0, 4); h.tick(1 / 60);
    assert(ai.reviveProgress === 0 && label() === '走到阿呆身边就能拉起', label());
  });
  check('Controlled helper cannot rescue', () => {
    h.player.placeAt(4, 0, 4); h.player.body.statuses.shock = 0.8; h.tick(0.1);
    assert(ai.reviveProgress === 0 && label() === '暂时无法救援', label());
    h.player.body.statuses.shock = 0;
  });
  check('Full 3D distance rejects a misleading horizontal near miss', () => {
    h.player.placeAt(4, 0, 4); ai.placeAt(6, 2, 4); ai.goDown();
    assert(!ai.canRevive(h.player), 'High target unexpectedly within reach');
    assert(!ai.reviveTick(h.player, 0.1) && ai.reviveProgress === 0, 'High target rescued');
  });
  check('A complete 1.4 second rescue restores three hearts', () => {
    ai.placeAt(5.5, 0, 4); ai.goDown(); h.tick(1.45);
    assert(!ai.downed && ai.hp === 3, `state ${ai.state}, HP ${ai.hp}`);
    assert(document.querySelector('[data-hero="ahdai"]').getAttribute('aria-valuenow') === '3', 'Health meter not refreshed');
  });
  check('A rescuer with reviveMul 1.25 finishes in 1.12 seconds instead of 1.4', () => {
    // 直接逐帧调 reviveTick，不跑 h.tick：避免其他 AI 队友走过来一起拉、干扰计时
    const saved = h.player.perks;
    const frames = (perks, n) => {
      h.player.perks = perks;
      h.player.placeAt(4, 0, 4); ai.placeAt(5.5, 0, 4); ai.goDown(); ai.reviveProgress = 0;
      for (let i = 0; i < n && ai.downed; i++) ai.reviveTick(h.player, 1 / 60);
      return { downed: ai.downed, p: ai.reviveProgress };
    };
    try {
      const base = frames(saved, 72); // 默认 1.4 秒：1.2 秒时还没拉起
      assert(base.downed && base.p > 0.8, `baseline: downed ${base.downed}, progress ${base.p}`);
      const fast1 = frames({ ...saved, reviveMul: 1.25 }, 60); // 1.0 秒：快拉完但还没起
      assert(fast1.downed && fast1.p > 0.85, `reviveMul at 1.0 s: downed ${fast1.downed}, progress ${fast1.p}`);
      const fast2 = frames({ ...saved, reviveMul: 1.25 }, 72); // 1.2 秒：已经拉起
      assert(!fast2.downed, `reviveMul still downed after 1.2 s, progress ${fast2.p}`);
    } finally { h.player.perks = saved; }
  });
  check('Off-screen downed teammate gets an edge arrow inside the viewport; it clears after the rescue', () => {
    const V3 = h.camera.position.constructor;
    const arrow = () => [...document.querySelectorAll('.hm-edge')].find((el) => el.style.display === 'block');
    let found = false;
    for (const [px, pz] of [[12, 12], [-12, -12], [12, -12], [-12, 12]]) {
      h.player.placeAt(px, 0, pz); ai.placeAt(-px, 0, -pz); ai.goDown(); h.tick(1.5);
      const p = new V3().copy(ai.body.pos).setY(ai.body.pos.y + ai.body.height * 0.6).project(h.camera);
      const off = edgePlacement(p.x, p.y, p.z > 1, innerWidth, innerHeight);
      const el = arrow();
      assert(!!off === !!el, `arrow ${el ? 'shown' : 'hidden'} while teammate is ${off ? 'off' : 'on'} screen`);
      if (!off) continue;
      found = true;
      const r = el.querySelector('.hm-edge-tag').getBoundingClientRect();
      assert(r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, `arrow outside viewport ${JSON.stringify(r)}`);
      assert(el.textContent.includes('阿呆') && el.textContent.includes('米'), el.textContent);
      break;
    }
    assert(found, 'No fixture put the teammate off screen');
    h.player.placeAt(ai.body.pos.x + 1.2, 0, ai.body.pos.z); h.tick(1.6);
    assert(!ai.downed && !arrow(), `teammate ${ai.state}, arrow ${!!arrow()}`);
    h.player.placeAt(4, 0, 4); ai.placeAt(5.5, 0, 4); h.tick(1 / 60);
  });
  check('Downed master waits for AI without asking for a key', () => {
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
