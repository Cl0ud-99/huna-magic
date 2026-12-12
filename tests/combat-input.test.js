import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

// main.js 启动依赖 DOM/WebGL；只加载真实输入注册块，验证状态门是否把请求交给施法器。
// 改回只接受 PLAYING，或去掉 input.enabled 检查，会分别使放行/拦截测试失败。
const source = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const phaseRule = source.slice(source.indexOf('const inGame ='), source.indexOf('\n', source.indexOf('const inGame =')));
const registrations = source.slice(source.indexOf("input.on('ult',"), source.indexOf('\nfunction updatePlayerInput()'));
function setup(state, enabled = true) {
  const handlers = new Map(), requests = [];
  runInNewContext(phaseRule + '\n' + registrations, {
    state, input: { enabled, on(name, fn) { handlers.set(name, fn); } },
    updatePlayerInput() { requests.push('aim'); },
    player: { tryCast(mode) { requests.push(mode); } },
    tryUlt() { requests.push('ult'); },
  });
  return { handlers, requests };
}

for (const state of ['PLAYING', 'WAVE_CLEAR']) {
  for (const mode of ['bolt', 'nova']) {
    test(`${state} dispatches ${mode} with refreshed aim`, () => {
      const { handlers, requests } = setup(state);
      handlers.get('cast')({ mode }); assert.deepEqual(requests, ['aim', mode]);
    });
  }
  test(`${state} dispatches ultimate with refreshed aim`, () => {
    const { handlers, requests } = setup(state);
    handlers.get('ult')(); assert.deepEqual(requests, ['aim', 'ult']);
  });
  test(`${state} rejects casting when modal input is disabled`, () => {
    const { handlers, requests } = setup(state, false);
    handlers.get('cast')({ mode: 'bolt' }); handlers.get('cast')({ mode: 'nova' }); handlers.get('ult')();
    assert.deepEqual(requests, []);
  });
}
for (const state of ['MENU', 'VICTORY', 'DEFEAT']) {
  test(`${state} rejects all spell input even if input is enabled`, () => {
    const { handlers, requests } = setup(state);
    handlers.get('cast')({ mode: 'bolt' }); handlers.get('cast')({ mode: 'nova' }); handlers.get('ult')();
    assert.deepEqual(requests, []);
  });
}
