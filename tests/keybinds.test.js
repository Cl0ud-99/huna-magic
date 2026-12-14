// 改键逻辑：默认键、冲突互换、系统按键拒绝、左右 Shift、存取 localStorage、元素键名同步
import test from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const kb = await import('../src/keybinds.js');
const { ELEMENTS } = await import('../src/config.js');
const STORE = 'huna-magic.keys';

test('旧按键配置中空格已用于冲刺时，保留冲刺并分配空闲跳跃键',()=>{
  const previous={...kb.DEFAULT_BINDS,dash:'Space'};
  delete previous.jump;
  mem.set(STORE,JSON.stringify(previous));kb.loadBinds();
  assert.equal(kb.codeOf('dash'),'Space');assert.equal(kb.codeOf('jump'),'ShiftLeft');
  kb.resetBinds();
});

test('defaults: WASD, Shift dash, Q/F/E/R elements, G ultimate', () => {
  kb.resetBinds();
  assert.equal(kb.label('move'), 'WASD');
  assert.equal(kb.label('dash'), 'Shift');
  assert.equal(kb.codeOf('ult'), 'KeyG');
  assert.deepEqual(['fire', 'water', 'lightning', 'rock'].map((id) => ELEMENTS[id].key), ['Q', 'F', 'E', 'R']);
  assert.equal(kb.elementFor('KeyQ'), ELEMENTS.fire);
  assert.equal(kb.elementFor('KeyG'), null);
});

test('binding a key another action already uses swaps the two', () => {
  kb.resetBinds();
  const r = kb.setBinding('ult', 'KeyQ');
  assert.deepEqual(r, { ok: true, swapped: 'fire' });
  assert.equal(kb.codeOf('ult'), 'KeyQ');
  assert.equal(kb.codeOf('fire'), 'KeyG');
  assert.equal(ELEMENTS.fire.key, 'G');
  assert.equal(ELEMENTS.fire.code, 'KeyG');
  assert.equal(kb.elementFor('KeyG'), ELEMENTS.fire);
  assert.ok(kb.matches('ult', 'KeyQ') && !kb.matches('ult', 'KeyG'));
  const codes = Object.values(kb.getBinds());
  assert.equal(new Set(codes).size, codes.length, 'no two actions share a key');
});

test('system keys are rejected and nothing changes', () => {
  kb.resetBinds();
  const before = kb.getBinds();
  for (const code of ['Escape', 'Tab', 'Backspace', 'Backquote', 'KeyH', 'KeyT', 'ArrowUp', 'ControlLeft', 'AltRight', 'MetaLeft', 'F5', 'F12', '']) {
    assert.equal(kb.setBinding('fire', code).ok, false, code);
  }
  assert.equal(kb.setBinding('nope', 'KeyZ').ok, false);
  assert.deepEqual(kb.getBinds(), before);
});

test('either Shift works when Shift is bound; arrows always move', () => {
  kb.resetBinds();
  assert.ok(kb.matches('dash', 'ShiftLeft') && kb.matches('dash', 'ShiftRight'));
  kb.setBinding('dash', 'Space');
  assert.ok(kb.matches('dash', 'Space') && !kb.matches('dash', 'ShiftRight'));
  kb.setBinding('up', 'ShiftRight');
  assert.equal(kb.codeOf('up'), 'ShiftLeft');
  assert.ok(kb.isMoveCode('ShiftRight') && kb.moveCodes('up').includes('ArrowUp'));
  for (const c of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) assert.ok(kb.isMoveCode(c), c);
});

test('move label joins single letters, otherwise uses slashes', () => {
  kb.resetBinds();
  kb.setBinding('up', 'KeyI');
  assert.equal(kb.label('move'), 'IASD');
  kb.setBinding('up', 'Space');
  assert.equal(kb.label('move'), '空格/A/S/D');
  assert.equal(kb.keyLabel('Digit3'), '3');
  assert.equal(kb.keyLabel('Numpad5'), '小键盘5');
});

test('changes are saved; corrupted or duplicate saves fall back to defaults', () => {
  kb.resetBinds();
  kb.setBinding('rock', 'KeyZ');
  assert.equal(JSON.parse(mem.get(STORE)).rock, 'KeyZ');
  kb.loadBinds();
  assert.equal(kb.codeOf('rock'), 'KeyZ');
  mem.set(STORE, '{oops');
  kb.loadBinds();
  assert.deepEqual(kb.getBinds(), { ...kb.DEFAULT_BINDS });
  mem.set(STORE, JSON.stringify({ ...kb.DEFAULT_BINDS, ult: 'KeyQ' })); // 和火重复
  kb.loadBinds();
  assert.equal(kb.codeOf('ult'), 'KeyG');
  mem.set(STORE, JSON.stringify({ ...kb.DEFAULT_BINDS, ult: 'Escape' }));
  kb.loadBinds();
  assert.equal(kb.codeOf('ult'), 'KeyG');
});

test('change listeners fire and reset restores everything', () => {
  kb.resetBinds();
  let calls = 0;
  const off = kb.onBindsChange(() => calls++);
  kb.setBinding('water', 'KeyV');
  kb.setBinding('water', 'KeyV'); // 没变化不通知
  kb.resetBinds();
  off();
  kb.setBinding('water', 'KeyV');
  assert.equal(calls, 2);
  kb.resetBinds();
  assert.equal(ELEMENTS.water.key, 'F');
});
