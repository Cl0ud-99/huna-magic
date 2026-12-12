// 在真实游戏页面走键鼠输入，验证波间施法及原有状态限制；运行后刷新恢复动画。
import { projectiles } from '/src/spells/projectile.js';
import { codeOf } from '/src/keybinds.js';
import { ULT } from '/src/config.js';

export function runWaveBreakRegression(h = window.__huna) {
  window.requestAnimationFrame = () => 0;
  const results = [], canvas = h.renderer.domElement;
  const assert = (ok, message) => { if (!ok) throw Error(message); };
  const check = (name, fn) => { try { fn(); results.push({ name, pass: true }); } catch (e) { results.push({ name, pass: false, error: e.message }); } };
  const key = action => {
    const code = codeOf(action); canvas.focus();
    for (const type of ['keydown', 'keyup']) canvas.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
  };
  const click = button => {
    const r = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new MouseEvent('mousedown', { button, clientX: r.x + r.width * .6, clientY: r.y + r.height * .5, bubbles: true, cancelable: true }));
    window.dispatchEvent(new MouseEvent('mouseup', { button, bubbles: true }));
  };
  try {
    for (const mode of ['trial', 'exam']) {
      h.resetSandbox(); h.ui.pickRole('master'); h.startMatch(mode);
      for (const a of h.teammates) a.makeDecision = () => {};
      for (const e of [...h.battle.enemies]) e.remove();
      h.tick(1 / 60); h.tick(.15);
      const p = h.player; p.reset();
      check(`${mode} 清场进入三秒等待且输入可用`, () => assert(h.state === 'WAVE_CLEAR' && h.input.enabled && h.battle.wave === 1, '未进入可操作等待'));
      check(`${mode} 等待中左键实际发射石弹`, () => {
        key('rock'); assert(p.slots.list.length === 1, '元素装填失败'); click(0);
        assert(p.slots.list.length === 0 && [...projectiles].some(s => s.o.caster === p.body), '等待状态拦截了左键施法');
        assert(p.cooldowns.rock > h.physics.time, '未设置正常冷却');
      });
      check(`${mode} 等待中仍遵守法术冷却`, () => {
        const count = projectiles.size; key('rock'); click(0);
        assert(p.slots.list.length === 1 && projectiles.size === count && p.cooldowns.rock > h.physics.time, '冷却期间重复施法'); p.slots.clear();
      });
      check(`${mode} 等待中右键浇水能灭火`, () => {
        p.body.statuses.burn = 1; key('water'); click(2);
        assert(p.slots.list.length === 0 && p.body.statuses.wet > 0 && p.body.statuses.burn === 0, '等待状态拦截了右键自放');
      });
      check(`${mode} 等待中能释放已攒满的大招`, () => {
        p.energy = ULT.max; key('ult'); assert(p.energy === 0 && p.ultLock > 0, '等待状态拦截了大招');
      });
      check(`${mode} 等待中被控仍不能施法`, () => {
        p.body.statuses.shock = 1; key('fire'); click(0);
        assert(p.slots.list.length === 1 && !p.cooldowns.fire, '被控仍成功施法'); p.body.statuses.shock = 0; p.slots.clear();
      });
      check(`${mode} 等待中倒地仍不能施法`, () => {
        p.state = 'downed'; key('fire'); click(0);
        assert(p.slots.list.length === 1 && !p.cooldowns.fire, '倒地仍成功施法'); p.state = 'alive'; p.slots.clear();
      });
      check(`${mode} 暂停阻止输入和波间计时`, () => {
        h.ui.pause.open(); const time = h.physics.time; key('rock'); click(0); h.tick(1);
        assert(!h.input.enabled && p.slots.list.length === 0 && h.physics.time === time && h.battle.wave === 1, '暂停期间输入或计时继续'); h.ui.pause.close();
      });
      check(`${mode} 施法后仍正常进入第二波`, () => {
        h.clearSpells(); p.reset(); h.tick(3.2);
        assert(h.state === 'PLAYING' && h.battle.wave === 2 && h.battle.enemies.length > 0, '波间施法破坏了下一波刷新');
      });
      h.resetSandbox();
      check(`${mode} 菜单仍不允许装填或施法`, () => {
        key('rock'); click(0); assert(!h.input.enabled && p.slots.list.length === 0 && projectiles.size === 0, '菜单错误启用了施法');
      });
    }
  } finally { h.resetSandbox(); }
  return { passed: results.filter(r => r.pass).length, total: results.length, results };
}
