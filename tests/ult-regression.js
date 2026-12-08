// Ultimates + key rebinding inside the real running game; pass window.__huna and reload afterwards.
// Energy: damage to enemies fills it, friendly fire does not, casting empties it and locks gain briefly.
// Each of the four roles casts its ultimate; the rebinding panel changes keys and every label follows.
import { ULT, ELEMENTS } from '/src/config.js';
import { tryUlt, ultReady } from '/src/ultimates.js';
import { hit } from '/src/spells.js';
import * as kb from '/src/keybinds.js';

export function runUltRegression(h = window.__huna) {
  if (!h) throw new Error('Game did not initialize');
  window.requestAnimationFrame = () => 0;
  const results = [];
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const check = (name, fn) => {
    try { fn(); results.push({ name, pass: true }); }
    catch (error) { results.push({ name, pass: false, error: error.message }); }
  };
  const key = (code, target = document.activeElement ?? document.body) => {
    for (const type of ['keydown', 'keyup']) target.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
  };
  const fresh = () => {
    h.resetSandbox(); h.startMatch();
    for (const e of h.battle.enemies) { e.control = () => {}; e.body.drive.set(0, 0, 0); }
    for (const ai of h.teammates) { ai.makeDecision = () => {}; ai.tryAiUlt = () => false; }
    h.tick(1 / 60);
  };
  const heroOf = (id) => [h.player, ...h.teammates].find((x) => x.statsId === id);
  const huddle = (hero) => h.battle.enemies.forEach((e, i) =>
    h.physics.teleport(e.body, hero.body.pos.x + 2.2 + (i % 3) * 0.9, 0, hero.body.pos.z + Math.floor(i / 3) * 0.9 - 0.9));
  const foeHp = () => h.battle.enemies.reduce((n, e) => n + Math.max(0, e.hp), 0) + (h.battle.enemies.length === 0 ? 0 : 0);

  check('Rebinding panel opens from the menu and relabels the hints', () => {
    h.resetSandbox();
    kb.resetBinds();
    const btn = document.querySelector('.hm-menu-options [data-act="keys"]');
    assert(btn, 'No rebinding button in the menu');
    btn.click();
    const panel = document.querySelector('.hm-kb');
    assert(panel && !panel.hidden, 'Panel did not open');
    panel.querySelector('[data-kb="fire"]').click();
    key('KeyY');
    assert(ELEMENTS.fire.key === 'Y', `fire key ${ELEMENTS.fire.key}`);
    assert(document.querySelector('.hm-menu-hint [data-bind="fire"]').textContent === 'Y', 'Menu hint not relabelled');
    panel.querySelector('[data-kb="water"]').click();
    key('Escape'); // cancels capture only
    assert(!panel.hidden && ELEMENTS.water.key === 'F', 'Escape while capturing should only cancel');
    panel.querySelector('[data-kb="rock"]').click();
    key('Tab');
    assert(ELEMENTS.rock.key === 'R' && /系统按键/.test(panel.querySelector('.hm-kb-msg').textContent), 'Reserved key was accepted');
    key('Escape'); key('Escape');
    assert(panel.hidden, 'Panel did not close');
    kb.resetBinds();
    assert(document.querySelector('.hm-menu-hint [data-bind="fire"]').textContent === 'Q', 'Reset did not relabel');
  });

  check('Enemy damage fills energy, friendly fire does not', () => {
    fresh();
    const p = h.player, e = h.battle.enemies[0], ally = h.teammates[0];
    p.energy = 0;
    hit(e.body, { by: p.body, dmg: 1, spell: 'test' });
    assert(p.energy >= ULT.perDamage, `energy ${p.energy} after hitting an enemy`);
    const before = p.energy;
    hit(ally.body, { by: p.body, dmg: 1, spell: 'test' });
    assert(p.energy === before, `friendly fire changed energy ${before} -> ${p.energy}`);
  });

  check('Not enough energy: no cast, energy kept', () => {
    fresh();
    h.player.energy = ULT.max - 1;
    assert(!tryUlt(h.player) && h.player.energy === ULT.max - 1, 'Ultimate fired without full energy');
  });

  for (const id of ['master', 'ayan', 'ayuan']) {
    check(`${id} ultimate damages huddled enemies and empties energy`, () => {
      fresh();
      const hero = heroOf(id);
      huddle(hero);
      h.tick(1 / 60);
      hero.aimPoint.copy(h.battle.enemies[1].body.pos);
      const hp = foeHp();
      hero.energy = ULT.max;
      assert(ultReady(hero) && tryUlt(hero), 'Ultimate did not fire');
      assert(hero.energy === 0, `energy ${hero.energy}`);
      h.tick(2.2);
      assert(foeHp() < hp, `enemy HP ${hp} -> ${foeHp()}`);
      assert(hero.energy === 0 || hero.ultLock === 0, 'Energy refilled during lockout');
    });
  }

  check('ahdai ultimate revives downed allies and heals the team', () => {
    fresh();
    const hero = heroOf('ahdai');
    const [downed, hurt] = [h.player, ...h.teammates].filter((x) => x !== hero);
    downed.goDown();
    hurt.hp = 1;
    hero.energy = ULT.max;
    assert(tryUlt(hero), 'Ultimate did not fire');
    h.tick(1 / 60);
    assert(downed.state === 'alive', `downed ally is ${downed.state}`);
    assert(hurt.hp === Math.min(hurt.maxHp, 1 + ULT.heal), `hurt ally hp ${hurt.hp}`);
  });

  check('Rebound ultimate key casts in game and the HUD shows it', () => {
    fresh();
    kb.setBinding('ult', 'KeyZ');
    try {
      assert(document.querySelector('.hm-combo .hm-ult b')?.textContent === 'Z', 'Skill bar label not updated');
      h.player.energy = ULT.max;
      h.tick(1 / 60);
      assert(document.querySelector('.hm-combo .hm-ult')?.classList.contains('ready'), 'Ready ring not lit');
      key('KeyG', h.renderer.domElement);
      assert(h.player.energy === ULT.max, 'Old key still casts');
      key('KeyZ', h.renderer.domElement);
      assert(h.player.energy === 0, 'New key did not cast');
    } finally { kb.resetBinds(); }
  });

  h.resetSandbox();
  kb.resetBinds();
  return { passed: results.filter((r) => r.pass).length, total: results.length, results, reloadRequired: true };
}
