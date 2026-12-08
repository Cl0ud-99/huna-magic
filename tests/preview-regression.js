// Run in the real Vite preview: import('/tests/preview-regression.js').then(m => m.runPreviewRegression()).
// This deliberately controls the existing debug harness. Reload the page after the run.
import { ISLAND } from '../src/config.js';
import { assertMuteControl } from './browser-helpers.js';

export function runPreviewRegression(h = window.__huna) {
  if (!h) throw new Error('Game did not initialize');
  const results = [];
  const check = (name, fn) => {
    try { if (fn() === false) throw new Error('Assertion failed'); results.push({ name, pass: true }); }
    catch (error) { results.push({ name, pass: false, error: error.message }); }
  };
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const key = (code, down = true, extra = {}) => {
    (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {
      code, key: code === 'Tab' ? 'Tab' : code === 'Escape' ? 'Escape' : code.replace('Key', '').toLowerCase(),
      bubbles: true, cancelable: true, ...extra,
    }));
  };
  const canvas = document.querySelector('canvas');
  // Mouse buttons are handled through mousedown / mouseup, so the fixtures use the same events.
  const mouse = (type, button, fx = 0.6, fy = 0.55) => {
    const r = canvas.getBoundingClientRect();
    (type === 'mousedown' ? canvas : window).dispatchEvent(new MouseEvent(type, {
      bubbles: true, cancelable: true, button, clientX: r.left + r.width * fx, clientY: r.top + r.height * fy,
    }));
  };
  const frozen = () => JSON.stringify({
    time: h.physics.time, elapsed: h.stats.elapsed, hp: h.player.hp, wave: h.battle?.wave,
    bodies: h.physics.bodies.map(b => [b.id, ...b.pos.toArray(), ...b.vel.toArray()]),
  });
  window.requestAnimationFrame = () => 0;
  h.resetSandbox();
  const muteControl = document.querySelector('[data-act="mute"]');
  check('Mute control exists on first load and toggles real audio exactly once', () => {
    assertMuteControl(h, '.hm-menu', muteControl);
    canvas.focus();
  });
  check('Menu ignores element, movement, debug and mouse input', () => {
    key('KeyQ'); key('KeyF'); key('KeyE'); key('KeyR'); key('KeyW'); key('KeyT');
    mouse('mousedown', 0); mouse('mousedown', 1); mouse('mousedown', 2);
    window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: 700, clientY: 300 }));
    h.tick(0.1);
    mouse('mouseup', 1); mouse('mouseup', 2); key('KeyW', false);
    assert(h.state === 'MENU' && h.input.slots.list.length === 0, 'Menu accepted a gameplay key');
    assert(h.player.body.statuses.squashed <= 0, 'Menu accepted squash');
    assert(!h.input.dragHeld && h.input.turnDelta === 0, 'Menu accepted a camera drag');
    assert(h.player.moveDir.lengthSq() === 0, 'Menu accepted walking');
  });
  check('Menu book action opens the topmost named modal', () => {
    document.querySelector('[data-act="book"]').click();
    const book = document.querySelector('.hm-book');
    const close = book.querySelector('button');
    assert(h.ui.book.open && !book.hidden && !book.inert, 'Book did not open');
    assert(book.getAttribute('role') === 'dialog', 'Missing dialog role');
    const r = close.getBoundingClientRect();
    assert(close.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)), 'Close button is covered');
    assert(book.contains(document.activeElement), 'Focus is outside dialog');
    key('Escape');
    assert(!h.ui.book.open && book.hidden, 'Escape did not close book');
  });
  check('Zoomed menu role card shows real stats and stays on screen', () => {
    const card = document.querySelector('.hm-role-card');
    h.ui.roleCard('ayan', 200, 200);
    assert(card.classList.contains('show'), 'Role card did not show');
    assert(card.textContent.includes('火系伤害 +2') && card.textContent.includes('烈焰环'), 'Role card is missing perk / ultimate');
    assert(card.querySelectorAll('.hm-rc-hp i').length === 6 && card.querySelectorAll('.hm-rc-hp i.on').length === 4, 'Role card hp bar should light 4 of 6');
    const inside = (r) => r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
    assert(inside(card.getBoundingClientRect()), 'Role card overflows the viewport');
    h.ui.roleCard('ahdai', 200, 200);
    assert(card.textContent.includes('救人速度 +25%'), 'Role card is missing ahdai revive perk');
    h.ui.roleCard('ayuan', innerWidth - 4, innerHeight - 4);
    assert(card.textContent.includes('冷却 −20%'), 'Role card did not switch roles');
    assert(inside(card.getBoundingClientRect()), 'Role card overflows near the corner');
    h.ui.menuZoom(0);
    assert(!card.classList.contains('show'), 'Role card stayed after zooming out');
  });
  document.querySelector('[data-act="start"]').click();
  check('Starting a match activates gameplay only', () => {
    assert(h.state === 'PLAYING' && h.input.enabled, 'Match did not start');
    assert(document.querySelector('.hm-menu').inert, 'Hidden menu is not inert');
    const button = document.querySelector('[data-act="start"]');
    const r = button.getBoundingClientRect();
    assert(!button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)), 'Invisible start intercepts clicks');
    assertMuteControl(h, '.hm-debug', muteControl);
  });
  canvas.focus();
  key('KeyQ');
  check('Gameplay element key loads a slot', () => assert(h.input.slots.list[0]?.id === 'fire', 'Q did not load fire'));
  key('KeyW');
  key('Tab');
  check('Combat book freezes all simulation and clears held movement', () => {
    assert(h.ui.book.open && !h.input.enabled, 'Gameplay was not disabled');
    assert(!h.input.pressed(['KeyW']) && h.player.moveDir.lengthSq() === 0, 'Held W leaked into the modal');
    const before = frozen();
    key('KeyF'); key('KeyE'); key('KeyD'); key('KeyT'); key('Backspace'); h.tick(3);
    assert(frozen() === before, 'Simulation advanced while reading');
    assert(h.input.slots.list.length === 1 && h.input.slots.list[0].id === 'fire', 'Modal changed loaded recipe');
    assert(h.input.keys.size === 0 && h.input.moveDir.lengthSq() === 0, 'Held movement leaked');
    assert(h.state === 'PLAYING', 'Modal reset the match');
    key('KeyW', false); key('KeyD', false); // released while the modal is open
  });
  check('Dialog traps Tab and Escape restores canvas focus', () => {
    const book = document.querySelector('.hm-book');
    key('Tab'); key('Tab', true, { shiftKey: true });
    assert(book.contains(document.activeElement), 'Tab escaped dialog');
    key('Escape');
    assert(!h.ui.book.open && h.input.enabled, 'Gameplay did not resume');
    assert(document.activeElement === canvas, 'Canvas focus was not restored');
    h.tick(1 / 60);
    assert(h.input.keys.size === 0 && h.input.moveDir.lengthSq() === 0, 'Movement stayed held after the modal');
    key('KeyW', true, { repeat: true });
    assert(!h.input.pressed(['KeyW']), 'Old key repeat was accepted without a fresh press');
    key('KeyW', false);
  });
  check('Wave banner expires instead of covering the arena', () => {
    h.tick(2.4);
    assert(!document.querySelector('.hm-wave').classList.contains('show'), 'Wave banner did not expire');
  });
  h.input.slots.clear();
  key('KeyQ');
  check('Left button casting consumes the loaded element', () => {
    mouse('mousedown', 0);
    assert(h.input.slots.list.length === 0, 'Cast did not consume recipe');
  });
  check('Click immediately after a modal close uses the new raycast and elevation', () => {
    h.startMatch(); h.tick(1 / 60);
    h.ui.book.set(true); h.ui.book.set(false);
    const r = canvas.getBoundingClientRect(), x = r.left + r.width * 0.72, y = r.top + r.height * 0.57;
    const ray = new h.input.raycaster.constructor();
    // MouseEvent coordinates are integers, so the expected point is derived from the same
    // rounded position the game will receive instead of the fractional fixture position.
    const rx = Math.floor(x), ry = Math.floor(y);
    ray.setFromCamera(h.input.ndc.clone().set((rx / r.width) * 2 - 1, -(ry / r.height) * 2 + 1), h.camera);
    const expected = ray.ray.intersectPlane(h.input.plane, h.input.aimPoint.clone());
    assert(expected && expected.distanceTo(h.player.aimPoint) > 0.5, 'Fixture did not change aim');
    const direction = expected.clone().sub(h.player.body.pos).setY(0).normalize();
    const ground = h.world.groundAt(expected.x, expected.z), before = h.physics.time;
    const originalCast = h.player.tryCast;
    let atCast = null;
    h.player.tryCast = function (mode) {
      atCast = { point: this.aimPoint.clone(), elevation: this.aimY, mode, result: originalCast.call(this, mode), direction: this.aimDir.clone() };
      return atCast.result;
    };
    try {
      key('KeyE');
      canvas.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0, clientX: x, clientY: y }));
    } finally { h.player.tryCast = originalCast; }
    assert(h.physics.time === before, 'Test accidentally advanced the simulation');
    assert(atCast?.mode === 'bolt' && atCast.result, 'Spell was not actually cast');
    assert(atCast.point.distanceTo(expected) < 1e-6, 'Cast entered with a stale aim point');
    assert(atCast.direction.distanceTo(direction) < 1e-6, 'Spell direction missed the new click');
    assert(atCast.elevation === (ground === -Infinity ? 0 : Math.max(ground, ISLAND.waterY)), 'Cast entered with stale target elevation');
    assert(h.input.slots.list.length === 0, 'Recipe was not consumed');
  });
  check('Escape pauses the match, resumes, and can return to the menu', () => {
    h.startMatch(); h.tick(1 / 60);
    canvas.focus();
    key('Escape');
    const pause = document.querySelector('.hm-pause');
    assert(pause && !pause.hidden && h.ui.paused && !h.input.enabled, 'Escape did not pause');
    assert(pause.contains(document.activeElement), 'Focus is outside the pause dialog');
    const before = frozen(); h.tick(1);
    assert(frozen() === before, 'Simulation advanced while paused');
    key('Escape');
    assert(pause.hidden && h.input.enabled && h.state === 'PLAYING', 'Escape did not resume');
    assert(document.activeElement === canvas, 'Canvas focus was not restored');
    key('Escape');
    pause.querySelector('[data-pause="exit"]').click();
    assert(h.state === 'MENU' && pause.hidden && !h.input.enabled, 'Exit did not return to the menu');
    assert(!document.querySelector('.hm-menu').inert, 'Menu stayed inert after exit');
  });
  h.resetSandbox();
  check('Reset returns to a clean inactive menu', () => {
    assert(h.state === 'MENU' && !h.ui.book.open && !h.input.enabled, 'Reset left gameplay active');
    assert(h.input.slots.list.length === 0 && h.input.keys.size === 0, 'Reset left input state');
    assert(!h.input.dragHeld && h.input.turnDelta === 0, 'Reset left the mouse engaged');
    assert(!document.querySelector('.hm-menu').inert, 'Menu remained inert');
    assertMuteControl(h, '.hm-menu', muteControl);
  });
  return { passed: results.filter(r => r.pass).length, total: results.length, results, reloadRequired: true };
}
