import assert from 'node:assert/strict';
import test from 'node:test';
import { ELEMENT_LIST, SPELL_BOOK } from '../src/config.js';
import { comboKey } from '../src/spells/core.js';
import { hintPosition } from '../src/ui/castHint.js';
import { spellIcon } from '../src/ui/spellIcons.js';

test('四个单元素与十个组合各有图标，反序装填保持同一图标', () => {
  const drawings = new Set();
  for (const first of ELEMENT_LIST) {
    for (const second of [null, ...ELEMENT_LIST]) {
      const list = second ? [first, second] : [first];
      const key = comboKey(list);
      const icon = spellIcon(key);
      assert.ok(SPELL_BOOK[key] && icon.includes('<path '), key);
      assert.equal(spellIcon(comboKey(list.reverse())), icon);
      drawings.add(icon.slice(icon.indexOf('<path ')));
    }
  }
  assert.equal(drawings.size, Object.keys(SPELL_BOOK).length);
});

test('人物模式跟随脚下，光标模式为瞄准点留出空隙', () => {
  const hero = { x: 480, y: 340 }, pointer = { x: 870, y: 180 };
  const feet = hintPosition(hero, pointer, false, 1280, 720);
  const aim = hintPosition(hero, pointer, true, 1280, 720);
  assert.equal(feet.left, hero.x);
  assert.ok(feet.top >= hero.y + 30);
  assert.equal(aim.left, pointer.x);
  assert.ok(aim.top >= pointer.y + 30);
  const near = hintPosition(hero, { x: hero.x, y: feet.top }, false, 1280, 720);
  assert.ok(near.top >= feet.top + 30);
});

test('横屏、竖屏和小窗口的四角都能看到完整提示', () => {
  for (const [width, height] of [[320, 568], [812, 375], [1440, 900]]) {
    const hero = { x: width / 2, y: height / 2 };
    for (const left of [0, width / 2, width]) {
      for (const top of [0, height / 2, height]) {
        const point = hintPosition(hero, { x: left, y: top }, true, width, height);
        assert.ok(point.left >= 80 && point.left <= width - 80);
        assert.ok(point.top >= 0 && point.top + 48 <= height);
        assert.ok(point.top > top || point.top + 48 < top);
      }
    }
  }
});
