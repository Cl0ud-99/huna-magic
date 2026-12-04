// Current control scheme: screen edges turn the camera, hold the right button to walk toward the crosshair,
// left button casts forward, middle button casts on self, Shift dashes, W/A/S/D load elements (Q/F/E/R still work).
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
  const at = (fx, fy) => { const r = canvas.getBoundingClientRect(); return { clientX: r.left + r.width * fx, clientY: r.top + r.height * fy }; };
  const move = (fx, fy) => window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, ...at(fx, fy) }));
  const mouse = (type, button, fx = CROSS.x, fy = CROSS.y) => (type === 'mousedown' ? canvas : window)
    .dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button, ...at(fx, fy) }));
  const key = (type, code, extra = {}) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true, ...extra }));
  const tap = (code) => { key('keydown', code); key('keyup', code); };
  const camYaw = () => { const d = h.camera.getWorldDirection(h.camera.position.clone()); return Math.atan2(d.x, d.z); };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const flat = (v) => v.clone().setY(0);
  // The crosshair sits below the screen centre, i.e. on open floor between the player and the camera.
  const CROSS = { x: 0.5, y: 0.62 };
  const idle = () => {
    h.resetSandbox(); h.startMatch();
    for (const e of h.battle.enemies) { e.control = () => {}; e.body.drive.set(0, 0, 0); }
    h.apprentice.makeDecision = () => {};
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
  check('W/A/S/D load fire/water/lightning/rock', () => {
    for (const [code, id] of [['KeyW', 'fire'], ['KeyA', 'water'], ['KeyS', 'lightning'], ['KeyD', 'rock']]) {
      h.input.slots.clear(); tap(code);
      assert(h.input.slots.list.length === 1 && h.input.slots.list[0].id === id, `${code} did not load ${id}`);
    }
    h.input.slots.clear();
  });
  check('Q/F/E/R and the arrow keys still load the same elements', () => {
    for (const [code, id] of [['KeyQ', 'fire'], ['KeyF', 'water'], ['KeyE', 'lightning'], ['KeyR', 'rock'],
      ['ArrowUp', 'fire'], ['ArrowLeft', 'water'], ['ArrowDown', 'lightning'], ['ArrowRight', 'rock']]) {
      h.input.slots.clear(); tap(code);
      assert(h.input.slots.list.length === 1 && h.input.slots.list[0].id === id, `${code} did not load ${id}`);
    }
    h.input.slots.clear();
  });
  check('WASD no longer move the player', () => {
    idle();
    const from = h.player.body.pos.clone();
    for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) key('keydown', code);
    h.tick(0.3);
    for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) key('keyup', code);
    assert(h.player.body.pos.distanceTo(from) < 0.05 && h.player.moveDir.lengthSq() === 0, 'Element keys moved the player');
    h.input.slots.clear();
  });
  check('Holding the right button walks toward the crosshair and releasing stops', () => {
    idle();
    const from = h.player.body.pos.clone(), aim = h.input.aimPoint.clone();
    mouse('mousedown', 2);
    h.tick(0.5);
    const moved = flat(h.player.body.pos.clone().sub(from));
    assert(h.input.walkHeld, 'Right button was not registered as held');
    assert(moved.length() > 1.5, `only moved ${moved.length().toFixed(2)} m`);
    assert(moved.clone().normalize().dot(flat(aim.clone().sub(from)).normalize()) > 0.99, 'Walk direction missed the crosshair');
    mouse('mouseup', 2); h.tick(0.4);
    assert(!h.input.walkHeld && h.player.moveDir.lengthSq() === 0, 'Releasing the right button did not stop');
    assert(Math.hypot(h.player.body.vel.x, h.player.body.vel.z) < 0.5, 'Player kept sliding after release');
  });
  check('Right button only walks: no cast and no browser menu', () => {
    idle();
    tap('KeyW');
    const s = spy(), menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    try { mouse('mousedown', 2); canvas.dispatchEvent(menu); } finally { s.restore(); mouse('mouseup', 2); }
    assert(s.log.length === 0 && h.input.slots.list.length === 1, 'Right button cast a spell');
    assert(menu.defaultPrevented, 'Browser context menu was not suppressed');
  });
  check('Losing window focus while walking stops the player', () => {
    idle();
    mouse('mousedown', 2); h.tick(0.1);
    assert(h.input.walkHeld, 'Fixture did not start walking');
    window.dispatchEvent(new Event('blur'));
    assert(!h.input.walkHeld && h.input.moveDir.lengthSq() === 0, 'Focus loss did not release the walk');
  });
  check('Left button casts forward and middle button casts on self', () => {
    idle();
    tap('KeyW'); tap('KeyD');
    const first = spy();
    try { mouse('mousedown', 0); } finally { first.restore(); }
    assert(first.log.length === 1 && first.log[0].mode === 'bolt' && first.log[0].ok, 'Left button did not cast forward');
    assert(h.input.slots.list.length === 0, 'Forward cast did not consume the recipe');
    h.tick(1.0);
    tap('KeyS');
    const second = spy();
    const middle = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 1, ...at(CROSS.x, CROSS.y) });
    try { canvas.dispatchEvent(middle); } finally { second.restore(); }
    assert(second.log.length === 1 && second.log[0].mode === 'nova' && second.log[0].ok, 'Middle button did not cast on self');
    assert(middle.defaultPrevented, 'Middle button default (autoscroll) was not suppressed');
    assert(h.input.slots.list.length === 0, 'Self cast did not consume the recipe');
  });
  check('Casting while the right button is held keeps walking', () => {
    idle();
    tap('KeyW');
    mouse('mousedown', 2);
    const s = spy();
    let walking = false;
    try { mouse('mousedown', 0); h.tick(0.3); walking = h.input.walkHeld && h.player.moveDir.lengthSq() > 0; }
    finally { s.restore(); mouse('mouseup', 2); }
    assert(s.log.length === 1 && s.log[0].ok, 'Left button was ignored while walking');
    assert(walking, 'Walking stopped when casting');
  });
  check('Shift dashes toward the crosshair once per cooldown', () => {
    idle();
    const from = h.player.body.pos.clone(), aim = h.input.aimPoint.clone();
    tap('ShiftLeft');
    assert(h.player.dashT > 0, 'Dash did not start');
    h.tick(0.25);
    const moved = flat(h.player.body.pos.clone().sub(from));
    assert(moved.length() > 1.8 && moved.length() < 3.2, `dash covered ${moved.length().toFixed(2)} m`);
    assert(moved.clone().normalize().dot(flat(aim.clone().sub(from)).normalize()) > 0.99, 'Dash direction missed the crosshair');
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
  check('Screen edges turn the camera; the centre and HUD buttons do not', () => {
    idle();
    h.tick(0.3);
    // 镜头目标点仍在阻尼收敛，角度会有 1e-16 量级的浮点尾差，不能用精确相等。
    assert(h.input.turnRate === 0 && Math.abs(wrap(camYaw() - initialYaw)) < 1e-9, 'Centre of the screen turned the camera');
    move(0.98, CROSS.y); h.tick(0.5);
    const right = wrap(camYaw() - initialYaw);
    assert(h.input.turnRate < 0 && right < -0.5 && right > -1.4, `right edge turned ${right.toFixed(3)} rad`);
    move(0.02, CROSS.y); h.tick(0.5);
    assert(h.input.turnRate > 0, 'Left edge did not turn the other way');
    assert(Math.abs(wrap(camYaw() - initialYaw)) < 0.2, 'Left edge did not turn back');
    move(CROSS.x, CROSS.y); h.tick(0.1);
    assert(h.input.turnRate === 0, 'Camera kept turning at the centre');
    const button = document.querySelector('[data-act="reset"]'), r = button.getBoundingClientRect();
    button.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
    h.tick(0.2);
    assert(h.input.overControl && h.input.turnRate === 0, 'Camera turned while the cursor was on a HUD button');
  });
  check('Turning keeps the crosshair on the ground point under the cursor', () => {
    idle();
    move(0.6, CROSS.y); h.tick(0.05);
    const before = h.input.aimPoint.clone();
    move(0.98, CROSS.y); h.tick(0.5);
    move(0.6, CROSS.y); h.tick(0.05);
    assert(h.input.aimPoint.distanceTo(before) > 1, 'Fixture did not rotate the view');
    const ray = new h.input.raycaster.constructor();
    ray.setFromCamera(h.input.ndc.clone(), h.camera);
    const expected = ray.ray.intersectPlane(h.input.plane, before.clone());
    h.input.update(h.player.body.pos, 0);
    assert(expected && expected.distanceTo(h.input.aimPoint) < 1e-6, 'Crosshair no longer matches the cursor ray');
  });
  check('A new match starts from the initial camera yaw', () => {
    idle();
    move(0.98, CROSS.y); h.tick(0.6);
    assert(Math.abs(wrap(camYaw() - initialYaw)) > 0.5, 'Fixture did not turn the camera');
    move(CROSS.x, CROSS.y); // back to the centre so the first frame does not legitimately turn
    h.startMatch(); h.tick(1 / 60);
    assert(Math.abs(wrap(camYaw() - initialYaw)) < 1e-6, 'New match did not reset the camera');
  });
  h.resetSandbox();
  return { passed: results.filter(r => r.pass).length, total: results.length, results, reloadRequired: true };
}
