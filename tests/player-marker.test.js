import test from 'node:test';
import assert from 'node:assert/strict';
import { RELEASED } from '../src/roles.js';
import { existsSync } from 'node:fs';
import { playerMarker, badgeIcon, enemyBadge } from '../src/ui/playerMarker.js';
import { monsters } from '../src/campaign/monsters.js';
import { getStudentPortrait } from '../src/ui/bossPortrait.js';
import { moodFace } from '../src/ui/moodFace.js';
import { expressions } from '../src/studio/entities/expressions.js';
import { bubbleSpot } from '../src/ui/banterPanel.js';
import { dropPath } from '../src/ui/liquidBubble.js';

test('六图小怪各取自己的头像格，沿用人物贴纸动画',()=>{
  const cells=new Set();
  for(const unit of monsters.flat()){
    const markup=enemyBadge(unit);
    assert.match(markup,/hm-avatar-head/);
    assert.match(markup,/--sway-t:[\d.]+s;--sway-d:-?[\d.]+s/);
    const [,sheet,position]=markup.match(/url\('([^']+)'\);background-position:([^"]+)/);
    assert.ok(existsSync(new URL(sheet)),unit.name);
    assert.ok(sheet.endsWith('/'+unit.floor+'.webp'));
    cells.add(sheet+position);
  }
  assert.equal(cells.size,84);
});

test('每位可选同学的玩家标志都使用独立图形，缺失造型时保留指针', () => {
  const fallback = playerMarker();
  const shapes = new Set();
  for (const look of RELEASED) {
    const marker = playerMarker(look);
    assert.notEqual(marker, fallback, look);
    const shape = marker.match(/<g transform="translate\(5 5\)">(.*)<\/g>/)[1].replaceAll(/#[\da-f]+/gi, '');
    assert.ok(!shapes.has(shape), look);
    shapes.add(shape);
  }
  assert.equal(playerMarker('constructor'), fallback);
  assert.equal(playerMarker('unknown'), fallback);
});

test('工作室的每种表情都有对应的小标，未知表情回到常态', () => {
  const modes = Object.keys(expressions);
  assert.equal(new Set(modes.map(moodFace)).size,modes.length);
  assert.equal(moodFace('unknown'),moodFace('neutral'));
  assert.equal(moodFace('constructor'),moodFace('neutral'));
});

test('水滴从同一指针拉出，动画各帧可逐段插值', () => {
  const commands = path => path.match(/[A-Z]/g);
  for (const shape of [dropPath(0,.49),dropPath(60),dropPath(230,1.035)]) {
    assert.match(shape,/^M38 48L31 40/);
    assert.deepEqual(commands(shape),commands(dropPath(0,0)));
    assert.doesNotMatch(shape,/NaN|Infinity/);
  }
});

test('水滴在边缘和其他人头顶换向，空间不足时收起，普通气泡可以上移', () => {
  const anchor = {x:260,y:330,w:92,hgt:65,actor:{}};
  const drop = {reach:180,height:42,offset:38};
  const left = {x:175,y:300,w:78,hgt:30,actor:{}};
  const right = {...left,x:354};
  const find = (bars,side) => bubbleSpot(anchor,drop,[anchor,...bars],520,640,side);
  assert.equal(find([]).side,'right');
  assert.equal(find([right]).side,'left');
  assert.equal(find([left],'left').side,'right');
  assert.equal(find([left,right]),null);
  assert.equal(bubbleSpot(anchor,{width:176,height:52},[left,right],520,640).side,'above');
  anchor.x = 481;
  assert.equal(find([],'right').side,'left');
  anchor.x = 12;
  assert.equal(find([],'left').side,'right');
  anchor.x = -1;
  assert.equal(find([]),null);
});

test('无 WebGL 环境下 getStudentPortrait 安全返回 null 且 badgeIcon 回退到矢量徽章', () => {
  for (const bad of ['unknown', 'constructor', '', undefined]) {
    assert.equal(getStudentPortrait(bad), null);
    assert.match(badgeIcon(bad), /^<svg class="hm-badge"/);
  }
  for (const look of RELEASED) {
    assert.equal(getStudentPortrait(look), null);
    assert.match(badgeIcon(look), /^<svg class="hm-badge"/);
  }
});
