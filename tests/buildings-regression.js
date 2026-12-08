// 可破坏建筑：在真实运行的游戏里用受控夹具验证伤害接入点、塌毁、头顶血条与重置。跑完需重载页面。
import { ctx, explode } from '/src/spells/core.js';
import { Projectile } from '/src/spells/projectile.js';

export function runBuildingsRegression(h = window.__huna) {
  if (!h) throw new Error('Game did not initialize');
  window.requestAnimationFrame = () => 0;
  const results = [];
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const check = (name, fn) => {
    try { fn(); results.push({ name, pass: true }); }
    catch (error) { results.push({ name, pass: false, error: error.message }); }
  };
  const V3 = h.camera.position.constructor;
  const B = () => h.world.buildings;
  const byKind = (k) => B().list.find((b) => b.kind === k && !b.dead);
  const fresh = () => {
    h.resetSandbox(); h.startMatch();
    for (const e of h.battle.enemies) { e.control = () => {}; e.body.drive.set(0, 0, 0); }
    for (const ai of h.teammates) ai.makeDecision = () => {};
    h.tick(1 / 60);
    return { shed: byKind('shed'), tower: byKind('tower'), stall: byKind('stall') };
  };
  const shownBars = (cls) => [...document.querySelectorAll(`.hm-hpbar.${cls}`)].filter((el) => el.style.display === 'block').length;
  const seen = [];
  let watch = false;
  ctx.events.on('explode', (e) => { if (watch) seen.push(e.spell); });

  check('Test imports share the running game spell context', () => assert(ctx === h.spellCtx, 'Different module instance'));
  check('Three building types stand with static colliders', () => {
    const { shed, tower, stall } = fresh();
    for (const b of [shed, tower, stall]) {
      assert(b && b.hp === b.maxHp, `${b?.kind} missing or damaged`);
      assert(h.physics.circles.includes(b.collider), `${b.kind} has no collider`);
    }
  });
  check('Bodies cannot walk through a building', () => {
    const { shed } = fresh();
    h.player.placeAt(shed.x + 0.6, 0, shed.z); h.tick(1 / 30);
    const d = Math.hypot(h.player.body.pos.x - shed.x, h.player.body.pos.z - shed.z);
    assert(d >= shed.cfg.radius + h.player.body.radius - 1e-3, `player only ${d.toFixed(2)} m from the shed centre`);
  });
  check('Explosions damage buildings with distance falloff', () => {
    const { shed } = fresh();
    explode(new V3(shed.x + shed.cfg.radius + 0.5, 0.5, shed.z), { by: h.player.body, dmg: 2 });
    assert(shed.hp === shed.maxHp - 2, `near blast left ${shed.hp}`);
    explode(new V3(shed.x + shed.cfg.radius + 4.0, 0.5, shed.z), { by: h.player.body, dmg: 2 });
    assert(shed.hp === shed.maxHp - 3, `far blast left ${shed.hp}`);
    assert(shed.cracked, 'Half-health shed did not crack');
  });
  check('Stone tower shrugs off fire and lightning but a real rock projectile hurts it', () => {
    const { tower } = fresh();
    ctx.events.emit('fireCone', { origin: new V3(tower.x - 2.5, 1, tower.z), dir: new V3(1, 0, 0), range: 4.6, halfAngle: 0.42, by: h.player.body });
    ctx.events.emit('boltWall', { pos: new V3(tower.x - tower.cfg.radius, 0, tower.z), by: h.player.body });
    assert(tower.hp === tower.maxHp && tower.burn === 0, `tower hp ${tower.hp}, burn ${tower.burn}`);
    const p = new Projectile({ pos: new V3(tower.x - 4, 1.2, tower.z), vel: new V3(14, 0, 0), radius: 0.4, gravity: 0, life: 2,
      caster: h.player.body, immune: 0, buildingHit: { dmg: 2, heavy: true } });
    for (let i = 0; i < 60 && !p.done; i++) p.update(1 / 60);
    assert(p.done, 'Projectile never reached the tower');
    assert(tower.hp === tower.maxHp - 2, `rock left tower at ${tower.hp}`);
  });
  check('Fire sets the shed burning, burning costs health, water puts it out', () => {
    const { shed } = fresh();
    ctx.events.emit('fireCone', { origin: new V3(shed.x + 3, 1, shed.z), dir: new V3(-1, 0, 0), range: 4.6, halfAngle: 0.42, by: h.player.body });
    assert(shed.burn > 0 && shed.hp === shed.maxHp, `burn ${shed.burn}, hp ${shed.hp}`);
    h.tick(1.3);
    assert(shed.hp === shed.maxHp - 1, `burning shed at ${shed.hp}`);
    B().hit(shed, { water: true });
    const hp = shed.hp;
    assert(shed.burn === 0, 'Water did not extinguish');
    h.tick(1.5);
    assert(shed.hp === hp, 'Extinguished shed kept burning');
  });
  check('A fast body slamming into a building damages it', () => {
    const { shed } = fresh();
    h.player.placeAt(shed.x + 2.4, 0, shed.z); h.tick(1 / 60);
    h.player.body.vel.set(-14, 0, 0); h.player.body.stun = 0.6;
    h.tick(0.2);
    assert(shed.hp < shed.maxHp, `slam left shed at ${shed.hp}`);
  });
  check('Anvil impact crushes even the stone tower', () => {
    const { tower } = fresh();
    ctx.events.emit('anvilImpact', { pos: new V3(tower.x, 0, tower.z), radius: 1.3, by: h.player.body, dmg: 4 });
    assert(tower.hp === tower.maxHp - 4, `tower at ${tower.hp}`);
  });
  check('Potion stall collapses, drops its collider and goes off in a potion blast', () => {
    const { stall } = fresh();
    seen.length = 0; watch = true;
    try {
      B().hit(stall, { dmg: 99, heavy: true, by: h.player.body });
      assert(stall.dead && !h.physics.circles.includes(stall.collider), 'Stall still standing or still solid');
      h.tick(0.4);
    } finally { watch = false; }
    assert(seen.includes('potion-stall'), `explosions seen: ${seen.join(',')}`);
  });
  check('Building and enemy bars stay hidden until they take damage, then fade', () => {
    const { tower } = fresh();
    h.player.placeAt(tower.x - 3, 0, tower.z + 2.5); h.tick(1.5);
    assert(shownBars('bld') === 0 && shownBars('foe') === 0, `bld ${shownBars('bld')}, foe ${shownBars('foe')} before damage`);
    B().hit(tower, { dmg: 2, heavy: true }); h.tick(1 / 60);
    assert(shownBars('bld') === 1, 'Damaged tower shows no bar');
    h.tick(3.6);
    assert(shownBars('bld') === 0, 'Tower bar did not fade');
  });
  check('Sandbox reset rebuilds every building', () => {
    fresh();
    const n = B().list.length;
    assert(n > 0, 'No buildings spawned');
    B().hit(byKind('shed'), { dmg: 99, heavy: true });
    h.resetSandbox();
    const list = B().list;
    assert(list.length === n && list.every((b) => !b.dead && b.hp === b.maxHp), `Buildings not restored (${list.length}/${n})`);
    assert(h.physics.circles.filter((c) => c.building).length === n, 'Stale or missing colliders');
  });
  h.resetSandbox();
  return { passed: results.filter((r) => r.pass).length, total: results.length, results, reloadRequired: true };
}
