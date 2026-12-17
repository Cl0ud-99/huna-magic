import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { COMBAT } from '../src/config.js';
import { createCombatHUD, compactArenaStatus } from '../src/ui/combatHud.js';
import { createCampaignPanel } from '../src/ui/campaignPanel.js';

class MockElement extends EventTarget {
  constructor(tag = 'div') {
    super();
    this.tagName = tag;
    this.children = [];
    this.nodes = new Map();
    this.dataset = {};
    this.style = {};
    this.classes = new Set();
    this.hidden = false;
    this.textContent = '';
    this.attrs = new Map();
    const self = this;
    this.classList = {
      contains(name) { return self.classes.has(name); },
      toggle(name, force) {
        const on = force === undefined ? !self.classes.has(name) : !!force;
        if (on) self.classes.add(name);
        else self.classes.delete(name);
        return on;
      },
    };
  }
  appendChild(el) { this.children.push(el); return el; }
  append(...els) { this.children.push(...els); }
  replaceChildren(...els) { this.children = els; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.get(k); }
  focus() {}
  querySelector(selector) {
    if (!this.nodes.has(selector)) this.nodes.set(selector, new MockElement());
    return this.nodes.get(selector);
  }
  querySelectorAll() {
    return this.children.flatMap((e) => [e, ...e.querySelectorAll()]);
  }
}

test('战斗栏区分预告援军和实际剩余数，首领出手或中断后收回蓄力提示',()=>{
  const hud = new MockElement();
  const combat=createCombatHUD(hud,new MockElement());
  const badge=hud.querySelector('.hm-wave-status');
  const bar=hud.querySelector('.hm-bossbar');
  bar.style.setProperty=(key,value)=>{bar.style[key]=value;};
  combat.state('PLAYING');
  combat.updateHUD({enemyCount:2,pendingCount:4,incoming:3});
  assert.ok(badge.classes.has('incoming'));
  assert.equal(badge.querySelector('small').textContent,'援军 +3 · 剩 6 只');
  const active={skill:{name:'冰锥齐射'},time:.5,duration:1};
  const boss={hp:47,maxHp:97,name:'雪王·冰冠君临',techniques:{active},enraged:true};
  combat.updateHUD({enemyCount:1,boss});
  assert.equal(badge.classes.has('incoming'),false);
  assert.ok(bar.classes.has('casting'));
  assert.equal(bar.querySelector('b').textContent,'雪王 · 冰锥齐射');
  assert.equal(bar.style['--charge'],'50%');
  active.released=true;
  combat.updateHUD({enemyCount:1,boss});
  assert.equal(bar.classes.has('casting'),false);
  assert.equal(bar.style['--charge'],'0%');
  boss.techniques.active=null;
  combat.updateHUD({enemyCount:1,boss});
  assert.equal(bar.querySelector('b').textContent,'雪王·冰冠君临 · 狂怒');
});

test('波间缓冲配置为 3 秒且兼容检查点四秒推进断言', () => {
  assert.equal(COMBAT.waveBreak, 3);
});

test('过关横幅呈现 3→2→1 蓝到红倒计时与无缝下一关重播和淡出', () => {
  const hud = new MockElement();
  const root = new MockElement();
  const stages = hud.querySelector('.hm-wave-status').querySelector('.hm-stages');
  stages.children = Array.from({ length: 6 }, () => new MockElement('svg'));
  const combat = createCombatHUD(hud, root);

  const wave = hud.querySelector('.hm-wave');
  const badge = hud.querySelector('.hm-wave-status');
  const count = wave.querySelector('.hm-wave-next').querySelector('.hm-wave-count');
  const nextTag = wave.querySelector('.hm-wave-next').querySelector('.hm-wave-next-tag');
  const bar = wave.querySelector('.hm-wave-bar');
  const barFill = bar.querySelector('i');

  combat.state('WAVE_CLEAR');
  combat.banner('1-5 清场！', '首领前整备', {
    kind: 'clear',
    kicker: '⚡ 首领前整备',
    nextTitle: '1-6 暴躁院长',
    bossNext: true,
    breakTotal: 3,
  });

  assert.equal(wave.hidden, false);
  assert.ok(wave.classes.has('is-clear'));
  assert.ok(badge.classes.has('is-break'));
  assert.match(nextTag.textContent, /1-6 暴躁院长/);
  assert.ok(nextTag.classes.has('boss-next'));
  assert.equal(count.textContent, '3');
  assert.ok(count.classes.has('step-3'));
  assert.ok(bar.classes.has('step-3'));
  assert.equal(barFill.style.width, '100%');

  const campaign = { localWave: 5, floor: 1, practice: false };
  combat.updateHUD({ allies: [], wave: 5, enemyCount: 0, waveBreakT: 2.7, waveBreakTotal: 3, campaign });
  assert.ok(stages.children[4].classes.has('just-cleared'));
  assert.equal(count.textContent, '3');
  assert.ok(count.classes.has('step-3'));

  const tickBefore = count.classes.has('tick-a') ? 'tick-a' : 'tick-b';
  combat.updateHUD({ allies: [], wave: 5, enemyCount: 0, waveBreakT: 1.8, waveBreakTotal: 3, campaign });
  assert.equal(count.textContent, '2');
  assert.ok(count.classes.has('step-2'));
  assert.ok(bar.classes.has('step-2'));
  assert.equal(count.classes.has(tickBefore), false);
  assert.equal(barFill.style.width, '60%');

  combat.updateHUD({ allies: [], wave: 5, enemyCount: 0, waveBreakT: 0.75, waveBreakTotal: 3, campaign });
  assert.equal(count.textContent, '1');
  assert.ok(count.classes.has('step-1'));
  assert.ok(bar.classes.has('step-1'));
  assert.equal(barFill.style.width, '25%');

  const enterWasA = wave.classes.has('enter-a');
  combat.state('PLAYING');
  assert.equal(stages.children[4].classes.has('just-cleared'), false);
  combat.banner('1-6 暴躁院长', '小心重砸', { kind: 'boss', kicker: '👑 首领战' });
  assert.ok(wave.classes.has('is-boss'));
  assert.equal(wave.classes.has('enter-a'), !enterWasA);
  assert.equal(wave.classes.has('enter-b'), enterWasA);

  combat.update(2.55);
  assert.equal(wave.hidden, false);
  assert.ok(wave.classes.has('leaving'));
  combat.update(0.35);
  assert.equal(wave.hidden, true);
});

test('抽卡弹窗在三关与六关显示对应清场缎带', (t) => {
  const oldDoc = globalThis.document;
  const oldWin = globalThis.window;
  globalThis.document = { createElement: (tag) => new MockElement(tag), activeElement: null };
  globalThis.window = new EventTarget();
  t.after(() => {
    globalThis.document = oldDoc;
    globalThis.window = oldWin;
  });

  const root = new MockElement('div');
  const panel = createCampaignPanel(root);
  const card = root.children[0].children[0];

  panel.showReward([{ id: 'haste', name: '快速默念', desc: '冷却', level: 1 }], () => {}, { floor: 1, stage: 3 });
  assert.match(card.children[0].textContent, /1-3 清场过关/);

  panel.showReward([{ id: 'fire', name: '元素笔记', desc: '火伤', level: 1 }], () => {}, { floor: 1, stage: 6, floorEnd: true });
  assert.match(card.children[0].textContent, /1-6 首领击破/);

  panel.showReward([{ id: 'vitality', name: '厚实课本', desc: '生命', level: 1 }], () => {}, { floor: 6, stage: 6, floorEnd: true, final: true });
  assert.match(card.children[0].textContent, /6-6 终极首领击破/);
  panel.close();
});

test('WAVE_CLEAR 帧循环在 2 秒和 1 秒触发滴答音效并在归零时开打下一波', () => {
  const source = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const start = source.indexOf("if (state === 'WAVE_CLEAR') {");
  const end = source.indexOf('stats.elapsed += h;', start);
  const plays = [];
  const banners = [];
  const warps = [];
  const voiceStarts = [];
  const ctx = vm.createContext({
    state: 'WAVE_CLEAR',
    waveBreakT: 3,
    h: 0.1,
    campaign: null,
    battle: {
      wave: 1,
      waves: [{ title: '第 1 波' }, { title: '第 2 波', sub: '注意走位' }],
    },
    enterWave(next) { ctx.battle.wave = next; ctx.state = 'PLAYING'; },
    speakWaveStart() { voiceStarts.push(ctx.battle.wave); },
    ui: {
      banner(title, sub, opts) { banners.push({ title, sub, opts }); },
      warp(kind) { warps.push(kind); },
    },
    audio: { play(id) { plays.push(id); } },
  });
  vm.runInContext(`function step() { ${source.slice(start, end)} }`, ctx);

  for (let i = 0; i < 35; i++) {
    if (ctx.state === 'WAVE_CLEAR') ctx.step();
  }
  assert.deepEqual(plays, ['count', 'count', 'go']);
  assert.deepEqual(voiceStarts, [2]);
  assert.equal(ctx.battle.wave, 2);
  assert.deepEqual(warps, ['start']);
  assert.equal(banners[0].opts.kind, 'start');
});

test('延迟抽卡等待清场庆祝结束再展开，并在取消时清理定时器', async (t) => {
  const oldDoc = globalThis.document;
  const oldWin = globalThis.window;
  globalThis.document = { createElement: (tag) => new MockElement(tag), activeElement: null };
  globalThis.window = new EventTarget();
  t.after(() => {
    globalThis.document = oldDoc;
    globalThis.window = oldWin;
  });

  const root = new MockElement('div');
  const changes = [];
  let revealed = 0;
  const panel = createCampaignPanel(root, { onChange: (v) => changes.push(v) });
  panel.showReward([{ id: 'haste', name: '快速默念', desc: '冷却', level: 1 }], () => {}, {
    floor: 1,
    stage: 3,
    delayMs: 35,
    onReveal: () => { revealed++; },
  });
  assert.equal(panel.isOpen, false);
  assert.equal(revealed, 0);
  assert.deepEqual(changes, []);

  await new Promise((r) => setTimeout(r, 65));
  assert.equal(panel.isOpen, true);
  assert.equal(revealed, 1);
  assert.deepEqual(changes, [true]);
  panel.close();
  assert.deepEqual(changes, [true, false]);

  panel.showReward([{ id: 'haste', name: '快速默念', desc: '冷却', level: 1 }], () => {}, {
    floor: 1,
    stage: 3,
    delayMs: 35,
    onReveal: () => { revealed++; },
  });
  panel.close();
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(panel.isOpen, false);
  assert.equal(revealed, 1);
  assert.deepEqual(changes, [true, false]);
});

test('奖励关清场庆祝横幅在 CAMP_REWARD 期间动画推进与淡出且不跑物理或局内计时', () => {
  const hud = new MockElement();
  const root = new MockElement();
  const stages = hud.querySelector('.hm-wave-status').querySelector('.hm-stages');
  stages.children = Array.from({ length: 6 }, () => new MockElement('svg'));
  stages.dataset.wave = '3';
  const combat = createCombatHUD(hud, root);
  const wave = hud.querySelector('.hm-wave');

  combat.state('CAMP_REWARD');
  assert.ok(stages.children[2].classes.has('just-cleared'));
  combat.banner('1-3 清场过关！', '课间抽卡马上开始…', { kind: 'celebrate', kicker: '✨ 阶段清场', duration: 1.2 });
  assert.equal(wave.hidden, false);
  assert.ok(wave.classes.has('is-clear'));
  assert.equal(wave.querySelector('.hm-wave-next').hidden, true);
  combat.update(0.95);
  assert.ok(wave.classes.has('leaving'));
  combat.update(0.3);
  assert.equal(wave.hidden, true);

  const source = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const start = source.indexOf('function tick(dt)');
  const end = source.indexOf('\nconst timer =', start);
  const updates = [];
  const scope = vm.createContext({
    ui: { modalOpen: false, update() { updates.push('ui'); } },
    speech: { update() {} },
    world: { update() { updates.push('world'); } },
    particles: { update() { updates.push('particles'); } },
    battleHeroes: [{ update() { updates.push('hero'); } }],
    updateCamera() { updates.push('cam'); },
    camera: {},
    simTime: 7,
    waveBreakT: 0,
    stats: { elapsed: 12 },
    state: 'CAMP_REWARD',
    physics: { step() { updates.push('physics'); } },
  });
  vm.runInContext(source.slice(start, end) + '\ntick(.05);', scope);
  assert.deepEqual(updates, ['hero', 'world', 'particles', 'cam', 'ui']);
  assert.equal(scope.stats.elapsed, 12);
});

test('首领关前后 full 整备保留存活在场角色位置，只拉回倒地或落海角色', () => {
  const source = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const start = source.indexOf('function prepareCampaignWave(');
  const end = source.indexOf('\nfunction makeBattle()', start);
  const makeHero = (id, x, z, opts = {}) => {
    const hero = {
      id,
      state: opts.state ?? 'alive',
      spawn: { x: 1, z: 2 },
      movedTo: null,
      renderCopied: false,
      body: {
        pos: { x, y: 0, z },
        fallen: !!opts.fallen,
        offIsland: !!opts.offIsland,
        restitution: 0.4,
        inWater: true,
        padCooldown: 1.5,
      },
      renderPos: {
        copy(pos) { hero.renderCopied = { ...pos }; },
      },
      placeAt(nx, ny, nz) {
        hero.movedTo = [nx, ny, nz];
        hero.body.pos = { x: nx, y: ny, z: nz };
      },
    };
    return hero;
  };
  const aliveHero = makeHero('master', 6.5, -4.2);
  const downedHero = makeHero('ahdai', 3.1, 2.4, { state: 'downed' });
  const fallenHero = makeHero('ayan', -9.0, 7.5, { fallen: true });
  const offHero = makeHero('ayuan', 14.0, 0.5, { offIsland: true });
  const settled = [];
  const ctx = vm.createContext({
    battleHeroes: [aliveHero, downedHero, fallenHero, offHero],
    world: { arena: { spawn: (h) => ({ x: h.spawn.x, z: h.spawn.z }) } },
    clearTransientEffects() {},
    clearSpells() {},
    physics: { clearZones() {} },
    settleWave(heroes, full) { settled.push({ count: heroes.length, full }); },
  });
  vm.runInContext(source.slice(start, end) + '\nprepareCampaignWave(true);', ctx);

  assert.equal(aliveHero.movedTo, null);
  assert.deepEqual(aliveHero.body.pos, { x: 6.5, y: 0, z: -4.2 });
  assert.deepEqual(downedHero.movedTo, [1, 0, 2]);
  assert.deepEqual(fallenHero.movedTo, [1, 0, 2]);
  assert.deepEqual(offHero.movedTo, [1, 0, 2]);
  assert.deepEqual(settled, [{ count: 4, full: true }]);
});

test('第四站（双桥工坊 floor=2）仅初次切入地图时落位，同图波间不再强制位移英雄或重置镜头', () => {
  const source = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const start = source.indexOf('function enterWave(');
  const end = source.indexOf('\nfunction beginMatch(', start);
  const heroPos = { x: 13.4, y: 0, z: -2.8 };
  const placements = [];
  let camSnaps = 0, spellClears = 0;
  const makeHero = () => ({
    state: 'alive',
    body: { pos: { ...heroPos }, drive: { set() {} }, inWater: false, wetShockUntil: 0, restitution: 0 },
    renderPos: { copy(p) { this.last = { ...p }; } },
    placeAt(x, y, z) {
      placements.push([x, y, z]);
      this.body.pos = { x, y, z };
    },
  });
  const hero = makeHero();
  const arena = { floor: 6, spawn: () => ({ x: -11, z: 1.7 }) };
  const ctx = vm.createContext({
    world: { arena },
    battle: {
      waves: [{ floor: 2, stage: 1 }, { floor: 2, stage: 2 }],
      boss: null,
      startWave(w) { arena.floor = this.waves[w - 1].floor; },
    },
    clearSpells() { spellClears += 1; },
    physics: { clearZones() {} },
    particles: { clear() {} },
    clearTransientEffects() {},
    battleHeroes: [hero],
    camTarget: { set() { camSnaps += 1; } },
    player: hero,
    stats: {},
    campaign: { current: { floor: 2, stage: 1 }, practice: true },
    audio: { play() {}, scene: { enterWave() {} } },
    checkpoints: { save() { return false; } },
    setGameState() {},
  });
  vm.runInContext(source.slice(start, end), ctx);

  // 从上一站(floor=6)初入工坊(floor=2)：执行落位与镜头定焦
  ctx.enterWave(1);
  assert.equal(placements.length, 1);
  assert.equal(camSnaps, 1);
  assert.equal(spellClears, 1);

  // 同图第 1->2 关推进：玩家留在原地，不强制传送也不重置镜头/法术
  hero.body.pos = { x: 16.2, y: 0, z: 3.1 };
  ctx.campaign.current.stage = 2;
  ctx.enterWave(2);
  assert.equal(placements.length, 1);
  assert.equal(camSnaps, 1);
  assert.equal(spellClears, 1);
  assert.deepEqual(hero.body.pos, { x: 16.2, y: 0, z: 3.1 });
});

test('顶部关卡状态条精简演练/难度/静态引导并合并剩余敌数', () => {
  assert.equal(compactArenaStatus('双桥蒸汽 · 引敌入圈'), '');
  assert.equal(compactArenaStatus('星印 · 亮起后站稳 1 秒'), '');
  assert.equal(compactArenaStatus('星印 · 顺青色箭头占点'), '');
  assert.equal(compactArenaStatus('幸运星 0/6 · 引敌撞菇'), '幸运星 0/6');
  assert.equal(compactArenaStatus('幸运星 3/6 · 撞亮菇 1/2'), '幸运星 3/6 · 撞亮菇 1/2');
  assert.equal(compactArenaStatus('幸运星 · 击退 +50% 6 秒'), '幸运星 6s');
  assert.equal(compactArenaStatus('顺风铃 0/3 · 顺箭头穿过金铃'), '顺风铃 0/3');
  assert.equal(compactArenaStatus('顺风铃 2/3 · 风旗闪动，即将换向'), '顺风铃 2/3 · 即将换向');
  assert.equal(compactArenaStatus('复写笔 1/4 · 亮圈内施法'), '复写笔 1/4');
  assert.equal(compactArenaStatus('复写笔 2/4 · 左页火 · 书脊安全'), '复写笔 2/4 · 左页火');
  assert.equal(compactArenaStatus('翻页 · 右页冰 2 秒'), '翻页 右页冰 2s');
  assert.equal(compactArenaStatus('蒸汽 · 离开红圈 1.2 秒'), '离开红圈 1.2s');
  assert.equal(compactArenaStatus('补给炉 · 上 100%　下 80%'), '补给炉 100%/80%');
  assert.equal(compactArenaStatus('星印蓄能 66%'), '星印 66%');
  assert.equal(compactArenaStatus('离开紫圈 1.5 秒'), '离开紫圈 1.5s');

  const hud = new MockElement();
  const root = new MockElement();
  const badge = hud.querySelector('.hm-wave-status');
  const stages = badge.querySelector('.hm-stages');
  stages.children = Array.from({ length: 6 }, () => new MockElement('svg'));
  const combat = createCombatHUD(hud, root);
  combat.state('PLAYING');

  combat.updateHUD({
    allies: [],
    enemyCount: 6,
    pendingCount: 3,
    arenaStatus: '幸运星 0/6 · 引敌撞菇',
    waveDef: { station: 2, arena: '疯狂弹球乐园', difficulty: '普通' },
    campaign: { floor: 4, localWave: 1, practice: true },
  });

  assert.equal(badge.querySelector('b').textContent, '2-1 疯狂弹球乐园');
  assert.equal(badge.querySelector('small').textContent, '剩 9 只');
  const detail = badge.querySelector('.hm-campaign-status');
  assert.equal(detail.hidden, false);
  assert.equal(detail.textContent, '幸运星 0/6');
  assert.equal(detail.classes.has('warning'), false);

  combat.updateHUD({
    allies: [],
    enemyCount: 2,
    pendingCount: 0,
    arenaStatus: '蒸汽 · 离开红圈 1.2 秒',
    waveDef: { station: 2, arena: '双桥工坊', difficulty: '普通' },
    campaign: { floor: 2, localWave: 2, practice: false },
  });
  assert.equal(badge.querySelector('small').textContent, '剩 2 只');
  assert.equal(detail.textContent, '离开红圈 1.2s');
  assert.equal(detail.classes.has('warning'), true);

  combat.updateHUD({
    allies: [],
    enemyCount: 1,
    pendingCount: 0,
    arenaStatus: '双桥蒸汽 · 引敌入圈',
    waveDef: { station: 2, arena: '双桥工坊' },
    campaign: { floor: 2, localWave: 2, practice: false },
  });
  assert.equal(detail.hidden, true);
  assert.equal(detail.classes.has('warning'), false);
});
