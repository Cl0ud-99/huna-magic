// Current control scheme: W/A/S/D (or arrows) move relative to the camera, the mouse only aims,
// left button casts forward, right button casts on self, hold the middle button and drag to turn the camera,
// Shift dashes along the movement (toward the crosshair when standing still), Q/F/E/R load elements.
// Run in the Vite page and reload afterwards to restore requestAnimationFrame.
export function runControlsRegression(h = window.__huna) {
  if (!h) throw new Error('Game did not initialize');
  window.requestAnimationFrame = () => 0;
  const results = [];
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const check = (name, fn) => {
    try { fn(); results.push({ name, pass: true }); }
    catch (error) { results.push({ name, pass: false, error: error.message }); }
  };
  const canvas = document.querySelector('canvas');
  const V3 = h.camera.position.constructor;
  const UP = new V3(0, 1, 0);
  // The crosshair sits below the screen centre, i.e. on open floor between the player and the camera ("behind").
  const CROSS = { x: 0.5, y: 0.62 };
  const at = (fx, fy) => { const r = canvas.getBoundingClientRect(); return { clientX: r.left + r.width * fx, clientY: r.top + r.height * fy }; };
  const move = (fx, fy) => window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, ...at(fx, fy) }));
  const mouse = (type, button, fx = CROSS.x, fy = CROSS.y) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button, ...at(fx, fy) });
    (type === 'mousedown' ? canvas : window).dispatchEvent(event);
    return event;
  };
  const key = (type, code) => {
    const event = new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true });
    window.dispatchEvent(event);
    return event;
  };
  const tap = (code) => { key('keydown', code); key('keyup', code); };
  const hold = (codes, seconds) => {
    for (const c of codes) key('keydown', c);
    try { h.tick(seconds); } finally { for (const c of codes) key('keyup', c); }
  };
  const camYaw = () => { const d = h.camera.getWorldDirection(new V3()); return Math.atan2(d.x, d.z); };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const flat = (v) => v.clone().setY(0);
  const forward = () => h.camera.getWorldDirection(new V3()).setY(0).normalize();
  const right = () => new V3().crossVectors(forward(), UP).normalize();
  const dirOf = (from) => flat(h.player.body.pos.clone().sub(from));
  const idle = () => {
    h.resetSandbox(); h.startMatch();
    for (const e of h.battle.enemies) { e.control = () => {}; e.body.drive.set(0, 0, 0); }
    h.apprentice.makeDecision = () => {};
    h.sister.makeDecision = () => {};
    h.player.placeAt(4, 0, 4);
    move(CROSS.x, CROSS.y); h.tick(0.2);
  };
  const spy = () => {
    const original = h.player.tryCast, log = [];
    h.player.tryCast = function (mode) { const ok = original.call(this, mode); log.push({ mode, ok }); return ok; };
    return { log, restore() { h.player.tryCast = original; } };
  };
  idle();
  const initialYaw = camYaw();

  check('Canvas is sized to the viewport', () => {
    assert(canvas.clientWidth === innerWidth && canvas.clientHeight === innerHeight,
      `canvas ${canvas.clientWidth}x${canvas.clientHeight} vs ${innerWidth}x${innerHeight}`);
  });
  check('Q/F/E/R load fire/water/lightning/rock', () => {
    for (const [code, id] of [['KeyQ', 'fire'], ['KeyF', 'water'], ['KeyE', 'lightning'], ['KeyR', 'rock']]) {
      h.input.slots.clear(); tap(code);
      assert(h.input.slots.list.length === 1 && h.input.slots.list[0].id === id, `${code} did not load ${id}`);
    }
    h.input.slots.clear();
  });
  check('Movement keys never load elements', () => {
    h.input.slots.clear();
    for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']) tap(code);
    assert(h.input.slots.list.length === 0 && !h.input.slots.locked, 'A movement key loaded an element');
    assert(key('keydown', 'ArrowDown').defaultPrevented, 'Arrow key would still scroll the page');
    key('keyup', 'ArrowDown');
  });
  check('Cast hint tracks the actual load order, closes on cast and shares icons with the book', () => {
    idle();
    const hint = document.querySelector('.hm-cast-hint');
    assert(hint.hidden, 'Empty slots should not cover the arena');
    tap('KeyE'); h.tick(1 / 60);
    assert(!hint.hidden && hint.querySelector('.hm-rune.empty'), 'Missing free slot');
    tap('KeyQ'); h.tick(1 / 60);
    const icon = hint.querySelector('.hm-cast-face svg');
    assert(icon.dataset.spell === 'fire+lightning', 'Incorrect combo');
    assert([...hint.querySelectorAll('[data-bind]')].map(element => element.textContent).join('') === 'EQ', 'Load order changed');
    assert(document.querySelector(`.hm-book [data-spell="${icon.dataset.spell}"]`)?.isEqualNode(icon), 'Book icon mismatch');
    mouse('mousedown', 0); mouse('mouseup', 0);
    assert(hint.hidden, 'Cast hint stayed visible after firing');
  });
  check('W/A/S/D move along the camera axes and releasing stops', () => {
    for (const [code, axis] of [['KeyW', () => forward()], ['KeyS', () => forward().negate()],
      ['KeyD', () => right()], ['KeyA', () => right().negate()], ['ArrowUp', () => forward()]]) {
      idle();
      const from = h.player.body.pos.clone(), expected = axis();
      hold([code], 0.5);
      const moved = dirOf(from);
      assert(moved.length() > 1.5, `${code} only moved ${moved.length().toFixed(2)} m`);
      assert(moved.normalize().dot(expected) > 0.99, `${code} moved off the camera axis`);
      h.tick(0.4);
      assert(h.player.moveDir.lengthSq() === 0, `${code} release did not clear movement`);
      assert(Math.hypot(h.player.body.vel.x, h.player.body.vel.z) < 0.5, `${code} kept sliding after release`);
    }
  });
  check('Diagonal movement is not faster than straight movement', () => {
    idle();
    key('keydown', 'KeyW'); key('keydown', 'KeyD'); h.tick(1 / 60);
    const len = h.player.moveDir.length(), d = h.player.moveDir.clone().normalize();
    key('keyup', 'KeyW'); key('keyup', 'KeyD');
    assert(Math.abs(len - 1) < 1e-6, `diagonal moveDir length ${len.toFixed(3)}`);
    assert(d.dot(forward().add(right()).normalize()) > 0.999, 'Diagonal is not between forward and right');
    key('keydown', 'KeyW'); key('keydown', 'KeyS'); h.tick(1 / 60);
    const cancel = h.player.moveDir.lengthSq();
    key('keyup', 'KeyW'); key('keyup', 'KeyS');
    assert(cancel === 0, 'Opposite keys did not cancel out');
  });
  check('Movement is independent of the crosshair: walk away while still facing the aim', () => {
    idle();
    const from = h.player.body.pos.clone();
    hold(['KeyW'], 0.5);
    const moved = dirOf(from).normalize();
    const toAim = flat(h.input.aimPoint.clone().sub(h.player.body.pos)).normalize();
    assert(moved.dot(toAim) < -0.9, 'Fixture crosshair is not behind the walking direction');
    assert(h.player.aimDir.dot(toAim) > 0.99, 'Player stopped facing the crosshair while walking away');
  });
  check('Mouse movement alone never moves the player or turns the camera', () => {
    idle();
    const from = h.player.body.pos.clone(), yaw = camYaw();
    move(0.98, CROSS.y); h.tick(0.5);
    move(0.02, 0.1); h.tick(0.5);
    assert(dirOf(from).length() < 0.05 && h.player.moveDir.lengthSq() === 0, 'Pointer moved the player');
    assert(Math.abs(wrap(camYaw() - yaw)) < 1e-9, 'Cursor at the screen edge turned the camera');
  });
  check('Left button casts forward and right button casts on self', () => {
    idle();
    tap('KeyQ'); tap('KeyR');
    const first = spy();
    try { mouse('mousedown', 0); } finally { first.restore(); }
    assert(first.log.length === 1 && first.log[0].mode === 'bolt' && first.log[0].ok, 'Left button did not cast forward');
    assert(h.input.slots.list.length === 0, 'Forward cast did not consume the recipe');
    h.tick(1.0);
    tap('KeyE');
    const second = spy();
    let down;
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    try { down = mouse('mousedown', 2); canvas.dispatchEvent(menu); mouse('mouseup', 2); } finally { second.restore(); }
    assert(second.log.length === 1 && second.log[0].mode === 'nova' && second.log[0].ok, 'Right button did not cast on self');
    assert(down.defaultPrevented && menu.defaultPrevented, 'Browser context menu was not suppressed');
    assert(h.input.slots.list.length === 0, 'Self cast did not consume the recipe');
  });
  check('Middle button never casts and suppresses autoscroll', () => {
    idle();
    tap('KeyQ');
    const s = spy();
    let down;
    try { down = mouse('mousedown', 1); mouse('mouseup', 1); } finally { s.restore(); }
    assert(s.log.length === 0 && h.input.slots.list.length === 1, 'Middle button cast a spell');
    assert(down.defaultPrevented, 'Middle button default (autoscroll) was not suppressed');
    h.input.slots.clear();
  });
  check('Casting while walking keeps walking', () => {
    idle();
    tap('KeyQ');
    key('keydown', 'KeyD');
    const s = spy();
    let walking = false;
    try { h.tick(0.1); mouse('mousedown', 0); h.tick(0.3); walking = h.player.moveDir.lengthSq() > 0; }
    finally { s.restore(); key('keyup', 'KeyD'); }
    assert(s.log.length === 1 && s.log[0].ok, 'Left button was ignored while walking');
    assert(walking, 'Walking stopped when casting');
  });
  check('Losing window focus stops walking and camera drags', () => {
    idle();
    key('keydown', 'KeyW'); mouse('mousedown', 1); h.tick(0.1);
    assert(h.player.moveDir.lengthSq() > 0 && h.input.dragHeld, 'Fixture did not start walking and dragging');
    window.dispatchEvent(new Event('blur'));
    h.tick(1 / 60);
    assert(!h.input.dragHeld && h.input.keys.size === 0 && h.input.moveDir.lengthSq() === 0, 'Focus loss did not release input');
    key('keyup', 'KeyW'); mouse('mouseup', 1);
  });
  check('Shift dashes along the movement direction, even away from the crosshair', () => {
    idle();
    const from = h.player.body.pos.clone(), expected = right();
    key('keydown', 'KeyD');
    try { tap('ShiftLeft'); assert(h.player.dashT > 0, 'Dash did not start'); h.tick(0.25); }
    finally { key('keyup', 'KeyD'); }
    const moved = dirOf(from);
    assert(moved.length() > 1.8, `dash covered ${moved.length().toFixed(2)} m`);
    assert(moved.normalize().dot(expected) > 0.98, 'Dash ignored the movement direction');
  });
  check('Shift dashes toward the crosshair when standing still, once per cooldown', () => {
    idle();
    const from = h.player.body.pos.clone(), aim = h.input.aimPoint.clone();
    tap('ShiftLeft');
    assert(h.player.dashT > 0, 'Dash did not start');
    h.tick(0.25);
    const moved = dirOf(from);
    assert(moved.length() > 1.8 && moved.length() < 3.2, `dash covered ${moved.length().toFixed(2)} m`);
    assert(moved.normalize().dot(flat(aim.sub(from)).normalize()) > 0.99, 'Dash direction missed the crosshair');
    const cooldown = h.player.dashT;
    tap('ShiftRight');
    assert(h.player.dashT === cooldown, 'Dash restarted during cooldown');
    h.tick(1.0);
    assert(h.player.dashT === 0, 'Cooldown did not expire');
  });
  check('Dash is refused while the player cannot act', () => {
    idle();
    h.player.body.statuses.shock = 0.5;
    tap('ShiftLeft');
    assert(h.player.dashT === 0, 'Stunned player dashed');
    h.player.body.statuses.shock = 0;
  });
  check('Holding the middle button and dragging turns the camera; releasing stops', () => {
    idle();
    const yaw = camYaw(), r = canvas.getBoundingClientRect();
    mouse('mousedown', 1, 0.5, CROSS.y);
    move(0.7, CROSS.y); h.tick(1 / 60);
    const dragged = wrap(camYaw() - yaw), expected = -0.2 * r.width * 0.005;
    assert(Math.abs(dragged - expected) < 0.02, `drag turned ${dragged.toFixed(3)} rad, expected ${expected.toFixed(3)}`);
    move(0.5, CROSS.y); h.tick(1 / 60);
    assert(Math.abs(wrap(camYaw() - yaw)) < 0.02, 'Dragging back did not turn back');
    mouse('mouseup', 1, 0.5, CROSS.y);
    const released = camYaw();
    move(0.9, CROSS.y); h.tick(0.3);
    assert(Math.abs(wrap(camYaw() - released)) < 1e-9, 'Camera kept turning after release');
  });
  check('After turning, W follows the new camera forward and the crosshair matches the cursor', () => {
    idle();
    // 拖到 95% 宽度：320px 竖屏上也能转过 0.5 rad（0.45 × 320 × 0.005 ≈ 0.72），宽屏不超过 π。
    mouse('mousedown', 1, 0.5, CROSS.y); move(0.95, CROSS.y); h.tick(1 / 60); mouse('mouseup', 1, 0.95, CROSS.y);
    assert(Math.abs(wrap(camYaw() - initialYaw)) > 0.5, 'Fixture did not rotate the view');
    const from = h.player.body.pos.clone(), expected = forward();
    hold(['KeyW'], 0.5);
    assert(dirOf(from).normalize().dot(expected) > 0.99, 'W did not follow the turned camera');
    move(0.6, CROSS.y); h.tick(1 / 60);
    const ray = new h.input.raycaster.constructor();
    ray.setFromCamera(h.input.ndc.clone(), h.camera);
    const expectedAim = ray.ray.intersectPlane(h.input.plane, new V3());
    h.input.update(h.player.body.pos, 0);
    assert(expectedAim && expectedAim.distanceTo(h.input.aimPoint) < 1e-6, 'Crosshair no longer matches the cursor ray');
  });
  check('A new match starts from the initial camera yaw', () => {
    idle();
    mouse('mousedown', 1, 0.5, CROSS.y); move(0.95, CROSS.y); h.tick(1 / 60); mouse('mouseup', 1, 0.95, CROSS.y);
    assert(Math.abs(wrap(camYaw() - initialYaw)) > 0.5, 'Fixture did not turn the camera');
    h.startMatch(); h.tick(1 / 60);
    assert(Math.abs(wrap(camYaw() - initialYaw)) < 1e-6, 'New match did not reset the camera');
  });
  h.resetSandbox();
  return { passed: results.filter(r => r.pass).length, total: results.length, results, reloadRequired: true };
}
