import test from 'node:test';
import assert from 'node:assert/strict';
import { RELEASED } from '../src/roles.js';
import { signatures } from '../src/studio/signatures.js';
import { ultIcon } from '../src/ui/ultIcons.js';

test('每位可选同学和签名皮肤都有全班点名风格的独立大招徽章且未知入参回到兜底图标', () => {
  const fallback = ultIcon();
  assert.match(fallback, /^<svg class="hm-ult-svg" data-ult="fallback"/);
  assert.match(fallback, /<circle cx="18" cy="18" r="17\.5" fill="#/);
  assert.equal(ultIcon('constructor'), fallback);
  assert.equal(ultIcon('unknown'), fallback);
  assert.equal(ultIcon(''), fallback);
  assert.equal(ultIcon(undefined), fallback);

  const releasedShapes = new Set();
  for (const look of RELEASED) {
    const svg = ultIcon(look);
    assert.notEqual(svg, fallback, look);
    assert.match(svg, new RegExp(`data-ult="${look}"`));
    assert.match(svg, /<circle cx="18" cy="18" r="17\.5" fill="#/);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
    const shape = svg.match(/<g transform="translate\(2 2\)">(.*)<\/g>/)[1].replaceAll(/#[\da-f]+/gi, '');
    assert.ok(!releasedShapes.has(shape), `${look} 的大招图案与已有角色重复`);
    releasedShapes.add(shape);
  }
  assert.equal(releasedShapes.size, RELEASED.length);

  for (const key of Object.keys(signatures)) {
    const svg = ultIcon(key);
    assert.notEqual(svg, fallback, key);
    assert.match(svg, /<circle cx="18" cy="18" r="17\.5" fill="#/);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
  }
});
