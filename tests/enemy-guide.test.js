import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ENEMIES, WAVES, ENEMY_TRIAL_WAVES } from '../src/config.js';

function loadGuide() {
  const html = readFileSync(new URL('../public/enemy-guide.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script, '图鉴缺少脚本');
  const context = vm.createContext({ document: { addEventListener() {} } });
  vm.runInContext(script.replace(/\nrenderScenario\(\);renderRoster\(\);renderDossier\(\);renderWaves\(\);\s*$/, ''), context);
  return vm.runInContext('({ scenarios, state })', context);
}

test('图鉴脚本可解析，默认显示正式考核波次', () => {
  const { state } = loadGuide();
  assert.equal(state.scenario, 'exam');
  assert.equal(state.page, 'waves');
});

for (const [key, source] of [['trial', ENEMY_TRIAL_WAVES], ['exam', WAVES]]) {
  test(`图鉴 ${key} 的阵容、属性、血量与游戏配置一致`, () => {
    const guide = loadGuide().scenarios[key];
    assert.equal(guide.waves.length, source.length);
    const counts = guide.enemies.map(() => 0);
    source.forEach((wave, i) => {
      const entries = Object.fromEntries(wave.list);
      if (wave.boss) entries.boss = 1;
      let hp = 0, total = 0;
      guide.enemies.forEach((enemy, j) => {
        const n = entries[enemy.id] || 0;
        assert.equal(guide.waves[i].n[j], n, `${key} 第 ${i + 1} 波 ${enemy.id} 数量`);
        counts[j] += n;
        total += n;
        hp += n * (ENEMIES[enemy.id].hp + (wave.hpUp || 0));
        for (const prop of ['hp', 'speed', 'radius', 'height', 'mass']) {
          assert.equal(enemy[prop], ENEMIES[enemy.id][prop], `${key} ${enemy.id} ${prop}`);
        }
        if (key === 'exam' && i === 4 && n) {
          assert.equal(enemy.hp5, ENEMIES[enemy.id].hp + (wave.hpUp || 0));
        }
      });
      assert.equal(total, Object.values(entries).reduce((a, b) => a + b, 0));
      assert.equal(guide.waves[i].hp, hp, `${key} 第 ${i + 1} 波总 HP`);
    });
    guide.enemies.forEach((enemy, j) => {
      assert.equal(enemy.count, counts[j], `${key} ${enemy.id} 总数量`);
      const expectedWaves = source.flatMap((wave, i) =>
        wave.list.some(([kind, n]) => kind === enemy.id && n) || (wave.boss && enemy.id === 'boss') ? [i + 1] : []);
      assert.deepEqual(Array.from(enemy.waves), expectedWaves, `${key} ${enemy.id} 出现波次`);
    });
  });
}
