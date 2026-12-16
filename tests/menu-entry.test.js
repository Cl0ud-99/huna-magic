import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const menuSrc = readFileSync(new URL('../src/classroom/menu/main.js', import.meta.url), 'utf8');
const fnStart = menuSrc.indexOf('export function modeBadge(');
const fnEnd = menuSrc.indexOf('\nfunction el(');
const context = vm.createContext({});
vm.runInContext(menuSrc.slice(fnStart, fnEnd).replace('export function modeBadge', 'function modeBadge'), context);
const modeBadge = (state) => {
  const res = context.modeBadge(state);
  return res ? { ...res } : null;
};

test('modeBadge 按主线/自由存档与通关站数返回正确徽标', () => {
  assert.equal(modeBadge(null), null);
  assert.equal(modeBadge({ completed: 0, story: null, free: null }), null);

  assert.deepEqual(
    modeBadge({ completed: 1, story: { station: 1, stage: 6 }, free: null }),
    { text: '续 1-6', kind: 'resume', label: '有主线进度 第 1 站 第 6 关' },
  );

  assert.deepEqual(
    modeBadge({ completed: 6, story: null, free: { station: 2, stage: 3 } }),
    { text: '续 自由 2-3', kind: 'resume', label: '有自由挑战进度 第 2 站 第 3 关' },
  );

  assert.deepEqual(
    modeBadge({ completed: 2, story: null, free: null }),
    { text: '2/6 站', kind: 'progress', label: '已通关 2/6 站' },
  );

  assert.deepEqual(
    modeBadge({ completed: 6, story: null, free: null }),
    { text: '已毕业', kind: 'progress', label: '已通关全部 6 站' },
  );
});
