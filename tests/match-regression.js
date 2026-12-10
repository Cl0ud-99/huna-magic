// Controlled wave removals exercise the real match state machine, not a natural combat playthrough.
// Run in the Vite page and reload afterwards to restore requestAnimationFrame.
import { assertMuteControl } from './browser-helpers.js';
import { WAVES, ENEMIES } from '/src/config.js';

const waveSize = (i) => WAVES[i].list.reduce((n, [, c]) => n + c, 0); // 跟着配置走，调平衡不用改测试

export function runMatchRegression(h = window.__huna) {
  if (!h) throw new Error('Game did not initialize');
  window.requestAnimationFrame = () => 0;
  const results = [];
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const check = (name, fn) => {
    try { fn(); results.push({ name, pass: true }); }
    catch (error) { results.push({ name, pass: false, error: error.message }); }
  };
  const badge = () => document.querySelector('.hm-wave-status small').textContent;
  const clearWave = () => {
    for (const enemy of [...h.battle.enemies]) enemy.remove();
    h.tick(1 / 60);
  };
  // Movement is "hold W": camera-relative and independent of the crosshair.
  const canvas = h.renderer.domElement;
  const aim = () => {
    const r = canvas.getBoundingClientRect();
    window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: r.left + r.width * 0.5, clientY: r.top + r.height * 0.62 }));
  };
  const moveKey = (down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {
    code: 'KeyW', key: 'w', bubbles: true, cancelable: true,
  }));
  const assertHeldMovement = () => {
    assert(h.input.enabled && h.input.pressed(['KeyW']), 'Wave transition dropped the held W key');
    assert(h.player.moveDir.lengthSq() > 0, 'Wave transition stopped movement');
  };
  h.resetSandbox(); h.startMatch();
  const muteControl = document.querySelector('[data-act="mute"]');
  for (const ai of h.teammates) ai.makeDecision = () => {};
  check('Held movement continues from the fight into intermission', () => {
    aim(); h.tick(1 / 60);
    moveKey(true);
    try {
      clearWave();
      assert(h.state === 'WAVE_CLEAR', h.state);
      h.tick(1 / 60);
      assertHeldMovement();
    } finally { moveKey(false); }
  });
  check('Clearing a wave shows a live countdown without stale banner seconds', () => {
    assert(h.state === 'WAVE_CLEAR', h.state);
    assert(badge() === '3 秒后下一波', badge());
    assert(document.querySelector('.hm-wave small').textContent === '先喘口气再误伤队友', 'Banner contains a fixed countdown');
  });
  check('Spellbook freezes the inter-wave countdown too', () => {
    const before = badge(), time = h.physics.time, elapsed = h.stats.elapsed;
    h.ui.book.set(true); h.tick(5);
    assert(h.state === 'WAVE_CLEAR' && badge() === before, 'Next wave started behind modal');
    assert(h.physics.time === time && h.stats.elapsed === elapsed, 'Paused clocks advanced');
    h.ui.book.set(false);
  });
  check('Countdown continues after the spellbook closes', () => {
    h.tick(1.1);
    assert(badge() === '2 秒后下一波', badge());
  });
  check('Held movement continues when the next wave starts', () => {
    h.tick(1.8);
    assert(h.state === 'WAVE_CLEAR', h.state);
    moveKey(true);
    try {
      h.tick(0.2);
      assert(h.state === 'PLAYING' && h.battle.wave === 2, `state ${h.state}, wave ${h.battle.wave}`);
      assert(h.battle.enemies.length === waveSize(1), `enemies ${h.battle.enemies.length}, expected ${waveSize(1)}`);
      h.tick(1 / 60);
      assertHeldMovement();
    } finally { moveKey(false); }
  });
  check('Third wave brings an elite on the top meter', () => {
    clearWave(); h.tick(3.1);
    assert(h.state === 'PLAYING' && h.battle.wave === 3, `state ${h.state}, wave ${h.battle.wave}`);
    const elite = h.battle.enemies.find((e) => e.elite);
    assert(elite && h.battle.champion === elite, 'Elite missing on wave 3');
    h.tick(1 / 60);
    const bar = document.querySelector('.hm-bossbar');
    assert(!bar.hidden && bar.querySelector('b').textContent === elite.name, `Elite meter missing (${bar.querySelector('b').textContent})`);
  });
  check('Fifth wave enemies are tougher', () => {
    clearWave(); h.tick(3.1); clearWave(); h.tick(3.1);
    assert(h.state === 'PLAYING' && h.battle.wave === 5, `state ${h.state}, wave ${h.battle.wave}`);
    const soft = h.battle.enemies.filter((e) => e.maxHp !== ENEMIES[e.kind].hp + WAVES[4].hpUp);
    assert(h.battle.enemies.length > 0 && soft.length === 0, `${soft.length} enemies without the hp bonus`);
  });
  check('Final wave shows the actual boss meter', () => {
    clearWave(); h.tick(3.1);
    assert(h.state === 'PLAYING' && h.battle.wave === WAVES.length && h.battle.boss, 'Boss wave did not start');
    const meter = document.querySelector('.hm-bossbar [role="meter"]');
    const max = String(h.battle.boss.maxHp);
    assert(!document.querySelector('.hm-bossbar').hidden && meter.getAttribute('aria-valuenow') === max, `Boss meter missing (now ${meter.getAttribute('aria-valuenow')}, expected ${max})`);
  });
  check('Boss walks, summons, stomps neighbours and enrages', () => {
    const boss = h.battle.boss;
    for (let i = 0; i < 240 && boss.intro; i++) h.tick(1 / 60); // 等它从天而降落地
    assert(!boss.intro, 'Boss never landed');
    boss.blinkCd = 99; // 闪现另测，免得贴脸跺脚时闪走
    const start = boss.body.pos.clone();
    h.tick(0.8);
    assert(boss.body.pos.distanceTo(start) > 0.3, `Boss did not move (${boss.body.pos.distanceTo(start).toFixed(2)} m)`);
    const before = h.battle.enemies.length;
    boss.summonT = 0; h.tick(1 / 60);
    assert(h.battle.enemies.length > before, 'Boss did not summon minions');
    boss.cancelWind(); boss.channelT = 0; boss.castT = 99; boss.stompCd = 0;
    h.player.placeAt(boss.body.pos.x + 1.25, 0, boss.body.pos.z);
    h.tick(1 / 60);
    assert(boss.stomp, 'Boss did not start a stomp next to a hero');
    h.tick(0.7);
    assert(!boss.stomp && boss.stompCd > 0, 'Stomp did not resolve');
    boss.hp = Math.floor(boss.maxHp * 0.5); h.tick(1 / 60);
    assert(boss.enraged, 'Boss did not enrage at half health');
  });
  check('Victory dispatches once and renders the fallback award branch', () => {
    const showAwards = h.ui.showAwards, play = h.audio.play;
    let renders = 0, cues = 0;
    h.ui.showAwards = function (...args) { renders++; return showAwards.apply(this, args); };
    h.audio.play = function (name, ...args) { if (name === 'victory') cues++; return play.call(this, name, ...args); };
    try { clearWave(); } finally { h.ui.showAwards = showAwards; h.audio.play = play; }
    assert(renders === 1 && cues === 1, `Victory rendered ${renders} times with ${cues} audio cues`);
    assert(h.state === 'VICTORY' && !h.input.enabled, 'Victory did not disable gameplay');
    const awards = document.querySelector('.hm-awards');
    assert(!awards.hidden && !awards.inert && awards.querySelectorAll('article').length === 4, 'Victory awards missing');
    assert(awards.textContent.includes('人类高质量薄饼'), 'Fallback award did not render');
    assert(document.querySelector('.hm-combat-hud').hidden, 'Combat HUD remains active');
  });
  check('Restart returns to wave one without duplicate controls', () => {
    document.querySelector('[data-act="restart"]').click();
    assert(h.state === 'PLAYING' && h.battle.wave === 1 && h.input.enabled, 'Restart failed');
    assert(document.querySelector('.hm-awards').hidden && document.querySelector('.hm-awards').inert, 'Hidden awards still interactive');
    assertMuteControl(h, '.hm-debug', muteControl);
  });
  check('Whole team down triggers defeat and the rescue award branch', () => {
    h.stats.master.revives = 2;
    for (const hero of [h.player, ...h.teammates]) hero.goDown();
    h.tick(1 / 60);
    const awards = document.querySelector('.hm-awards');
    assert(h.state === 'DEFEAT' && !h.input.enabled, 'Defeat did not disable gameplay');
    assert(!awards.hidden && awards.textContent.includes('全员变成纸片！'), 'Defeat awards missing');
    assert(awards.textContent.includes('全职救火队员'), 'Rescue award did not render');
  });
  h.resetSandbox();
  return { passed: results.filter(r => r.pass).length, total: results.length, results, reloadRequired: true };
}
