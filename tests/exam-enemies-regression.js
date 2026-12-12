// 正式考核接入验证：真实场景刷出六波，人工跳波仅作流程夹具，不代表自然通关。
// 运行后刷新页面，恢复 requestAnimationFrame。
export function runExamEnemiesRegression(h = window.__huna) {
  window.requestAnimationFrame = () => 0;
  const results = [], totals = [];
  const assert = (ok, message) => { if (!ok) throw Error(message); };
  const check = (name, fn) => { try { fn(); results.push({ name, pass: true }); } catch (e) { results.push({ name, pass: false, error: e.message }); } };
  const expected = [
    { goblin: 8, boar: 1 },
    { goblin: 8, thrower: 2, boar: 2, shield: 2 },
    { elite: 1, goblin: 6, thrower: 1, priest: 1, slime: 4 },
    { goblin: 5, thrower: 2, priest: 1, shield: 6, slime: 6, boar: 1 },
    { goblin: 6, thrower: 3, priest: 1, shield: 6, slime: 6, boar: 3 },
    { shield: 4, boss: 1 },
  ];
  const hp = [19, 36, 46, 58, 94, 86];
  try {
    h.resetSandbox();
    document.querySelector('[data-act="start"]').click();
    check('主菜单进入六波考核与四人小队', () => assert(h.mode === 'exam' && h.state === 'PLAYING' && h.battle.waves.length === 6 && h.teammates.length === 3, '考核入口错误'));
    for (let index = 1; index <= 6; index++) {
      if (index > 1) { h.battle.clear(); h.battle.startWave(index); }
      const enemies = h.battle.enemies;
      check(`考核第 ${index} 波实际阵容`, () => {
        const counts = {};
        for (const e of enemies) counts[e.kind] = (counts[e.kind] || 0) + 1;
        assert(Object.keys(counts).length === Object.keys(expected[index - 1]).length && Object.entries(expected[index - 1]).every(([kind, n]) => counts[kind] === n), JSON.stringify(counts));
      });
      const total = enemies.reduce((n, e) => n + e.maxHp, 0);
      totals.push({ count: enemies.length, hp: total });
      check(`考核第 ${index} 波总血量 ${hp[index - 1]}`, () => assert(total === hp[index - 1], `实际 ${total} HP`));
      check(`考核第 ${index} 波新敌人工厂`, () => assert(enemies.every(e => e.kind === 'goblin' ? e.constructor.name === 'TrainingGoblin' : e.kind === 'thrower' ? e.constructor.name === 'GoblinThrower' : e.kind === 'priest' ? e.constructor.name === 'WarDrumPriest' : true), '使用了旧敌人类型'));
      if (index === 3) check('第三波精英仍为20HP', () => assert(h.battle.champion?.kind === 'elite' && h.battle.champion.maxHp === 20, '精英缺失'));
      if (index === 5) check('第五波投掷手和祭司都加到4HP', () => assert(enemies.filter(e => ['thrower', 'priest'].includes(e.kind)).every(e => e.hp === 4 && e.maxHp === 4), '新敌人未加血'));
      if (index === 6) check('Boss70HP及四名盾兵护卫保留', () => assert(h.battle.boss?.maxHp === 70 && enemies.filter(e => e.kind === 'shield' && e.guard).length === 4, 'Boss护卫配置错误'));
    }
    check('固定生成87个339HP', () => assert(totals.reduce((n, t) => n + t.count, 0) === 87 && totals.reduce((n, t) => n + t.hp, 0) === 339, '六波合计错误'));
    h.resetSandbox();
    check('回菜单清理新增物理监听器', () => assert(h.state === 'MENU' && !h.input.enabled && h.physics.listeners.get('beforeContacts').length === 0, '退出残留敌人监听器'));
  } finally { h.resetSandbox(); }
  return { passed: results.filter(r => r.pass).length, total: results.length, totals, results };
}
