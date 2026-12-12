import assert from 'node:assert/strict';
import test from 'node:test';
import { Scene, Vector3 } from 'three';
import { PhysicsWorld, createBody } from '../src/physics.js';
import { ctx, hit } from '../src/spells/core.js';
import { Enemy } from '../src/entities/enemy.js';
import { TrialEnemy } from '../src/entities/trainingEnemies.js';
import { ShieldSoldier, Goblin } from '../src/entities/enemies.js';
import { Alchemist, Hooker, RuneWarden, createCampaignEnemy } from '../src/entities/campaignEnemies.js';

// 缺失/错配后两层资料会让 content 无法建立敌人表；不加载任何渲染模块。
test('纯数据 profiles 可独立供 content 使用，三种普通敌人资料完整', async () => {
  const { CAMPAIGN_ENEMIES } = await import('../src/campaign/enemyProfiles.js').catch(() => ({ CAMPAIGN_ENEMIES: {} }));
  assert.deepEqual(Object.keys(CAMPAIGN_ENEMIES).sort(), ['alchemist', 'hooker', 'warden']);
  for (const [kind, hp, speed] of [['alchemist', 4, 2.6], ['hooker', 4, 3.2], ['warden', 5, 2.3]]) {
    const cfg = CAMPAIGN_ENEMIES[kind];
    assert.equal(cfg.hp, hp); assert.equal(cfg.speed, speed); assert.equal(cfg.dmg, 1);
    assert.equal(typeof cfg.name, 'string');
    for (const key of ['radius', 'height', 'mass', 'reach', 'attackCd', 'windup']) assert.ok(cfg[key] > 0, `${kind}.${key}`);
    assert.doesNotThrow(() => JSON.parse(JSON.stringify(cfg)));
  }
});

// 仅展示输出为空实现；Enemy、控制顺序、PhysicsWorld、碰撞与 hit 均走生产实现。
function arena(t) {
  const physics = new PhysicsWorld(), scene = new Scene(), particles = { emit() {} }, heroes = [], events = [];
  const previous = { ...ctx };
  Object.assign(ctx, { physics, scene, particles, say() {}, sfx() {}, arcs: { zap() {}, burst() {} }, events: { emit(type, data) { events.push({ type, ...data }); } } });
  const env = { physics, scene, particles, enemies: [] };
  const a = {
    env, physics, scene, heroes, events,
    enemy(Type, x = 0, z = 6) {
      const e = new Type(env, x, z); e.body.pos.y = 0; e.body.grounded = true; e.attackT = 0; env.enemies.push(e); return e;
    },
    hero(x = 7, z = 6, y = 0) {
      const h = { state: 'alive', team: 'player', hp: 20, onHit(h) { this.hp -= h.dmg; } };
      h.body = physics.add(createBody({ x, y, z, radius: .42, height: 1.35, mass: 1, userData: { actor: h } }));
      h.body.grounded = y === 0; heroes.push(h); return h;
    },
    step(seconds, physical = false) {
      for (let elapsed = 0; elapsed < seconds - 1e-7; elapsed += 1 / 120) {
        const dt = Math.min(1 / 120, seconds - elapsed);
        for (const e of [...env.enemies]) e.control(dt, heroes);
        if (physical) physics.fixedStep(dt); else physics.time += dt;
      }
    },
    wall(x, z0 = 3, z1 = 9) { return physics.addSegment({ ax: x, az: z0, bx: x, bz: z1, thickness: .15, height: 2 }); },
  };
  t.after(() => { for (const e of env.enemies) e.remove(); Object.assign(ctx, previous); });
  return a;
}
const listeners = physics => [...physics.listeners.values()].reduce((n, list) => n + list.length, 0);
function protectedPair(t, Type = Goblin) {
  const a = arena(t), w = a.enemy(RuneWarden), ally = a.enemy(Type, 2); a.hero(10);
  a.step(.02); assert.equal(w.mode, 'runeWind'); a.step(1.01);
  return { a, w, ally };
}

// 工厂返回真正 Enemy；错误键必须留给 Battle 的其它工厂。
test('工厂实例继承真实 Enemy / TrialEnemy，未知 kind 返回 null', t => {
  const a = arena(t);
  for (const kind of ['alchemist', 'hooker', 'warden']) {
    const e = createCampaignEnemy(kind, a.env, 0, 6);
    assert.ok(e instanceof Enemy); assert.ok(e instanceof TrialEnemy); a.env.enemies.push(e);
    assert.equal(e.kind, kind); assert.equal(e.hp, kind === 'warden' ? 5 : 4);
  }
  assert.equal(createCampaignEnemy('goblin', a.env, 0, 6), null);
  assert.equal(createCampaignEnemy('toString', a.env, 0, 6), null);
  assert.equal(createCampaignEnemy('__proto__', a.env, 0, 6), null);
});

test('炼金 0.9 秒前摇，最后 0.3 秒锁点，落地仅一次水伤且真实冰面有限时', t => {
  const a = arena(t), e = a.enemy(Alchemist), h = a.hero(7);
  a.step(.02); assert.equal(e.mode, 'waterWind'); assert.equal(e.warning.visible, true);
  a.step(.3); h.body.pos.x = 8; a.step(.29);
  assert.ok(Math.abs(e.aimPoint.x - 8) < .01); const locked = e.aimPoint.clone();
  h.body.pos.x = 10; a.step(.25); assert.deepEqual(e.aimPoint.toArray(), locked.toArray());
  assert.equal(a.physics.zones.length, 0); assert.equal(h.hp, 20);
  h.body.pos.x = locked.x; a.step(.08);
  assert.equal(h.hp, 19); assert.ok(h.body.statuses.wet > 0);
  assert.equal(a.physics.zones.length, 1); assert.equal(a.physics.zones[0].radius, 1.9); assert.equal(e.pendingDanger, true);
  e.body.statuses.shock = 5; a.step(.2, true); assert.equal(h.body.onIce, true); assert.equal(a.physics.zones.length, 1);
  a.step(3.4, true); assert.equal(h.hp, 19); assert.equal(a.physics.zones.length, 0); assert.equal(e.pendingDanger, false);
});

test('炼金冲击不能穿场心到英雄之间的墙，冰面不额外造成伤害', t => {
  const a = arena(t), e = a.enemy(Alchemist), h = a.hero(7), behind = a.hero(8.3);
  a.wall(7.65); a.step(.94); assert.equal(h.hp, 19); assert.equal(behind.hp, 20);
  assert.equal(a.physics.zones.length, 1); e.body.statuses.sheep = 5; a.step(1, true);
  assert.equal(behind.hp, 20); assert.equal(h.hp, 19);
});

test('炼金起手 CD 六秒且场最多两块，死亡即清 zone 和模型', t => {
  const a = arena(t), e = a.enemy(Alchemist); a.hero(); a.step(.94);
  const first = e.skillReadyAt; a.step(4.9); assert.notEqual(e.mode, 'waterWind'); a.step(.2); assert.equal(e.mode, 'waterWind');
  assert.ok(e.skillReadyAt >= first + 6 - .02); a.step(.92); assert.ok(a.physics.zones.length <= 2);
  const groundMarks = a.scene.children.filter(o => o !== e.visualRoot && o !== e.warning);
  hit(e.body, { dmg: 4, spell: 'rock' }); assert.ok(e.pendingDeath); assert.equal(a.physics.zones.length, 0);
  assert.equal(e.pendingDanger, false); for (const mark of groundMarks) assert.equal(mark.parent, null);
  e.control(.01, a.heroes); assert.equal(e.dead, true); assert.equal(a.env.enemyAttacks.tokens.size, 0);
});

for (const Type of [Alchemist, Hooker, RuneWarden]) for (const status of ['shock', 'squashed', 'sheep', 'stun']) {
  test(`${Type.name} 的 ${status} 真实控制打断前摇、隐藏预警并释放 Director`, t => {
    const a = arena(t), e = a.enemy(Type); a.hero(); if (Type === RuneWarden) a.enemy(Goblin, 2);
    a.step(.02); assert.ok(e.mode.endsWith('Wind'));
    hit(e.body, { dmg: 0, ...(status === 'shock' ? { shock: true } : status === 'stun' ? { impulse: new Vector3(.01, 0, 0), stun: 2 } : {}) });
    if (status === 'squashed' || status === 'sheep') e.body.statuses[status] = 2;
    a.step(1.1); assert.equal(e.warning.visible, false); assert.equal(a.env.enemyAttacks.tokens.size, 0);
    assert.equal(a.physics.zones.length, 0); assert.equal(a.heroes[0].hp, 20);
    if (Type === RuneWarden) assert.equal(e.protections.size, 0);
  });
}

test('钩索跟踪五成秒后锁向，横移可躲、CD 五点五秒且恢复一秒', t => {
  const a = arena(t), e = a.enemy(Hooker), h = a.hero(6);
  a.step(.02); assert.equal(e.mode, 'hookWind'); a.step(.25); h.body.pos.z = 7; a.step(.26);
  assert.ok(e.attackDir.z > 0); const direction = e.attackDir.clone(); h.body.pos.z = 10;
  a.step(.22); assert.deepEqual(e.attackDir.toArray(), direction.toArray()); assert.equal(h.hp, 20);
  a.step(.08); assert.equal(h.hp, 20); assert.equal(e.mode, 'recover'); assert.ok(e.modeT > .9);
  assert.ok(Math.abs(e.skillReadyAt - 5.5) < .03); assert.equal(a.env.enemyAttacks.tokens.size, 0);
});

test('钩索仅首个有效英雄受击，水平有限拉力不瞬移', t => {
  const a = arena(t), e = a.enemy(Hooker), far = a.hero(7), near = a.hero(4);
  a.step(.83); assert.equal(near.hp, 19); assert.equal(far.hp, 20);
  assert.equal(near.body.pos.x, 4); assert.equal(near.body.vel.y, 0); assert.ok(near.body.vel.x < 0 && near.body.vel.x >= -16);
  a.step(.5, true); assert.ok(near.body.pos.x < 4 && near.body.pos.x > 0);
  assert.equal(near.hp, 19);
});

test('钩索墙实际截断，不能穿墙伤人或拉人', t => {
  const a = arena(t), e = a.enemy(Hooker), h = a.hero(6); a.wall(3); a.step(.84, true);
  assert.equal(h.hp, 20); assert.equal(h.body.vel.x, 0); assert.equal(e.mode, 'recover');
});

test('钩索首位倒地或高差超 1.2 的英雄不挡住后方有效英雄', t => {
  const a = arena(t); a.enemy(Hooker); const down = a.hero(3), high = a.hero(4, 6, 1.3), valid = a.hero(6);
  down.state = 'downed'; a.step(.83); assert.equal(down.hp, 20); assert.equal(high.hp, 20); assert.equal(valid.hp, 19);
});

test('三种新敌人近身都正常慢速近战，不无限逃跑', t => {
  for (const Type of [Alchemist, Hooker, RuneWarden]) {
    const a = arena(t), e = a.enemy(Type), h = a.hero(.9); a.step(.02);
    assert.equal(e.mode, 'meleeWind'); a.step(.5); assert.equal(h.hp, 20); a.step(.2); assert.equal(h.hp, 19);
    assert.ok(e.attackT > 1.7);
  }
});

test('卫士一秒前摇保护最近最多两名落地普通近战，排除精英/卫士/远程/空中', t => {
  const a = arena(t), w = a.enemy(RuneWarden), g = a.enemy(Goblin, 1.5), s = a.enemy(ShieldSoldier, 2), third = a.enemy(Hooker, 3);
  const elite = a.enemy(Goblin, 1); elite.elite = true;
  const air = a.enemy(Goblin, .7); air.body.grounded = false; air.body.pos.y = 2;
  const other = a.enemy(RuneWarden, -1); other.skillReadyAt = Infinity;
  a.enemy(Alchemist, -2); a.hero(10);
  a.step(.02); assert.equal(w.mode, 'runeWind'); assert.equal(w.protections.size, 0);
  a.step(.95); assert.equal(w.protections.size, 0); a.step(.07);
  assert.equal(w.protections.size, 2); assert.deepEqual([...w.protections.keys()], [g, s]);
  assert.ok(!w.protections.has(third)); assert.ok(!w.protections.has(w));
});

test('护符仅挡一击至多一点且至少掉一血，冲量和控制不被挡', t => {
  const { a, w, ally } = protectedPair(t, Hooker); const hp = ally.hp;
  hit(ally.body, { dmg: 3, shock: true, impulse: new Vector3(2, 1, 0), stun: .4, spell: 'test' });
  assert.equal(ally.hp, hp - 2); assert.ok(ally.body.statuses.shock > 0); assert.ok(ally.body.vel.x > 0);
  assert.equal(w.protections.size, 0); hit(ally.body, { dmg: 1 }); assert.equal(ally.hp, hp - 3);
  const second = a.enemy(Hooker, 2); w.skillReadyAt = 0; w.mode = 'approach'; a.step(1.1);
  hit(second.body, { dmg: 1 }); assert.equal(second.hp, 3); assert.ok(!w.protections.has(second));
});

test('真实盾兵最终电伤翻倍后消费一次护符，格挡不误消费', t => {
  const { w, ally } = protectedPair(t, ShieldSoldier);
  ally.yaw = 0; // 明确从盾面正前方命中，避免随机初始朝向影响格挡夹角。
  hit(ally.body, { dmg: 1, fire: true, impulse: new Vector3(0, 0, -2), spell: 'fire' });
  assert.equal(ally.hp, 4); assert.equal(w.protections.size, 1);
  hit(ally.body, { dmg: 1, shock: true, spell: 'armor' });
  assert.equal(ally.hp, 3); assert.equal(w.protections.size, 0); assert.equal(ally.shieldOn, false);
});

for (const change of ['shock', 'squashed', 'sheep', 'stun', 'death', 'leave', 'remove']) {
  test(`护符来源 ${change} 后下一次真实 hit 立即不减伤`, t => {
    const { a, w, ally } = protectedPair(t, Hooker);
    if (change === 'death') hit(w.body, { dmg: 5 });
    else if (change === 'remove') w.remove();
    else if (change === 'leave') ally.body.pos.x = 5.1;
    else if (change === 'stun') w.body.stun = 1;
    else w.body.statuses[change] = 1;
    hit(ally.body, { dmg: 2 }); assert.equal(ally.hp, 2); assert.equal(w.protections.size, 0);
    a.step(.02); assert.equal(w.warning.visible, false);
  });
}

test('双卫士不叠加/不积存第二次护符，撤去一来源仍保留另一来源，四秒到期', t => {
  const a = arena(t), one = a.enemy(RuneWarden), two = a.enemy(RuneWarden, -.8), ally = a.enemy(Hooker, 2); a.hero(10);
  a.step(2.2); assert.equal(one.protections.size, 1); assert.equal(two.protections.size, 1);
  one.remove(); hit(ally.body, { dmg: 2 }); assert.equal(ally.hp, 3); assert.equal(two.protections.size, 0);
  hit(ally.body, { dmg: 2 }); assert.equal(ally.hp, 1);
});

test('护符四秒到期且两次起手至少八秒，离圈后返回不会重加', t => {
  const { a, w, ally } = protectedPair(t, Hooker), ready = w.skillReadyAt;
  ally.body.pos.x = 6; a.step(.02); assert.equal(w.protections.size, 0); ally.body.pos.x = 2; a.step(.1); assert.equal(w.protections.size, 0);
  a.step(6.8); assert.notEqual(w.mode, 'runeWind'); a.step(.1); assert.equal(w.mode, 'runeWind'); assert.ok(w.skillReadyAt >= ready + 8 - .02);
  a.step(1.1); assert.equal(w.protections.size, 1); a.step(4.01); assert.equal(w.protections.size, 0);
});

test('两个卫士的同一护符一起消费，第二击不获得积存减伤', t => {
  const a = arena(t), one = a.enemy(RuneWarden), two = a.enemy(RuneWarden, -.8), ally = a.enemy(Hooker, 2); a.hero(10);
  a.step(2.2); assert.equal(one.protections.size, 1); assert.equal(two.protections.size, 1);
  hit(ally.body, { dmg: 2 }); assert.equal(ally.hp, 3);
  assert.equal(one.protections.size, 0); assert.equal(two.protections.size, 0);
  hit(ally.body, { dmg: 2 }); assert.equal(ally.hp, 1);
});

test('单次护符在击飞冲量先结算时仍能减伤，非伤害命中不误消费', t => {
  const { w, ally } = protectedPair(t, Hooker);
  hit(ally.body, { dmg: 0, water: true }); assert.equal(w.protections.size, 1); assert.equal(ally.hp, 4);
  hit(ally.body, { dmg: 2, impulse: new Vector3(0, 3, 0), stun: .5 });
  assert.equal(ally.body.grounded, false); assert.ok(ally.body.vel.y > 0); assert.equal(ally.hp, 3);
  assert.equal(w.protections.size, 0);
});

for (const [name, x, y, z] of [['圆外', 4, 0, 10], ['高差', 2, 1.3, 6]]) test(`受益者${name}离开支援范围时立即撤去`, t => {
  const { w, ally } = protectedPair(t, Hooker);
  ally.body.pos.set(x, y, z); hit(ally.body, { dmg: 2 }); assert.equal(ally.hp, 2); assert.equal(w.protections.size, 0);
});

test('起手边界外不施法，进入精确边界才使用 ranged 名额', t => {
  for (const [Type, outside, inside, mode] of [[Alchemist, 11.1, 11, 'waterWind'], [Hooker, 8.1, 8, 'hookWind']]) {
    const a = arena(t), e = a.enemy(Type), h = a.hero(outside); a.step(.02);
    assert.equal(e.mode, 'approach'); assert.ok(e.body.drive.x > 0); assert.equal(a.env.enemyAttacks.tokens.size, 0);
    h.body.pos.x = inside; a.step(.02); assert.equal(e.mode, mode); assert.equal(e.attackToken.channel, 'ranged');
  }
});

test('预警期间来源死亡或目标失效，不会延迟释放水弹或钩索', t => {
  for (const Type of [Alchemist, Hooker]) for (const change of ['kill', 'down']) {
    const a = arena(t), e = a.enemy(Type), h = a.hero(); a.step(.1);
    if (change === 'kill') hit(e.body, { dmg: 4 }); else h.state = 'downed';
    a.step(1); assert.equal(h.hp, 20); assert.equal(a.physics.zones.length, 0); assert.equal(a.env.enemyAttacks.tokens.size, 0);
  }
});

test('冰场敌我都滑、无友伤、每名最多两场且 remove 不影响别人的冰场', t => {
  const a = arena(t), e = a.enemy(Alchemist), other = a.enemy(Alchemist, -2), h = a.hero(); other.skillReadyAt = Infinity;
  const g = a.enemy(Goblin, 7.5); g.body.statuses.sheep = 5;
  a.step(.94); assert.equal(g.hp, 2); assert.equal(a.physics.zones.length, 1);
  a.physics.fixedStep(1 / 120); assert.equal(g.body.onIce, true);
  // 仅在测试夹具压缩冷却来触达 cap，生产仍为六秒起手间隔。
  for (let i = 0; i < 2; i++) { e.skillReadyAt = 0; e.mode = 'approach'; a.step(.94); }
  assert.equal(e.fields.length, 2); assert.equal(a.physics.zones.length, 2);
  other.skillReadyAt = 0; a.step(.94); assert.equal(a.physics.zones.length, 3);
  e.remove(); assert.equal(a.physics.zones.length, 1); assert.equal(other.pendingDanger, true);
  other.remove(); assert.equal(a.physics.zones.length, 0); assert.ok(h.hp <= 19);
});

test('钩索在低摩擦冰面上也不会无限滑拉，四米内结束拉力', t => {
  const a = arena(t), e = a.enemy(Hooker), h = a.hero(7);
  a.physics.addZone({ type: 'ice', x: 4, z: 6, radius: 10, life: 8 });
  a.step(.83); assert.equal(h.hp, 19); e.attackT = 99;
  a.step(1.5, true); assert.ok(h.body.pos.x >= 3, `拉动 ${7-h.body.pos.x} 米，不应超过四米`);
  assert.ok(h.body.pos.x < 7); assert.equal(h.hp, 19);
});

test('钩索圆形障碍也能挡，已出手的有限拉力在真实物理墙前停止', t => {
  const a = arena(t), e = a.enemy(Hooker), h = a.hero(6);
  const circle = a.physics.addCircle({ x: 3, z: 6, radius: .6, height: 2 }); a.step(.83); assert.equal(h.hp, 20);
  a.physics.removeCircle(circle); e.skillReadyAt = 0; e.mode = 'approach'; a.step(.83); assert.equal(h.hp, 19);
  const wall = a.wall(4.5); a.step(.7, true); assert.ok(h.body.pos.x > wall.ax + h.body.radius);
  assert.ok(h.body.pos.x > 2, '水平拉动不超过四米');
});

test('control 保留先燃烧死亡再 AI 的顺序，不放出最后一击', t => {
  for (const Type of [Alchemist, Hooker, RuneWarden]) {
    const a = arena(t), e = a.enemy(Type); a.hero(); if (Type === RuneWarden) a.enemy(Goblin, 2);
    a.step(.02); e.hp = 1; e.burnT = .999; e.body.statuses.burn = 1; a.step(.01);
    assert.equal(e.dead, true); assert.equal(e.warning.parent, null); assert.equal(a.physics.zones.length, 0); assert.equal(a.env.enemyAttacks.tokens.size, 0);
    assert.equal(a.heroes[0].hp, 20);
  }
});

for (const change of ['remove', 'shock', 'death']) test(`已命中钩索 ${change} 立即停止拉力，移除无监听泄漏`, t => {
  const a = arena(t), e = a.enemy(Hooker), h = a.hero(6); a.step(.83); assert.ok(h.body.vel.x < 0);
  if (change === 'remove') e.remove(); else hit(e.body, { dmg: change === 'death' ? 4 : 0, shock: change === 'shock' });
  assert.equal(e.pull, null); assert.ok(Math.abs(h.body.vel.x) < 1e-9);
  e.remove(); assert.equal(listeners(a.physics), 0); assert.equal(a.env.enemyAttacks.tokens.size, 0);
});

test('移除已落地冰场与已生效护符会卸载全部独占 scene/zone/订阅', t => {
  for (const Type of [Alchemist, RuneWarden]) {
    const a = arena(t), e = a.enemy(Type); if (Type === RuneWarden) a.enemy(Goblin, 2); a.hero(7); a.step(1.05);
    if (Type === Alchemist) assert.equal(a.physics.zones.length, 1); else assert.equal(e.protections.size, 1);
    e.remove(); e.remove(); for (const other of a.env.enemies) other.remove();
    assert.equal(a.scene.children.length, 0); assert.equal(a.physics.zones.length, 0); assert.equal(listeners(a.physics), 0);
    assert.equal(a.env.enemyAttacks.tokens.size, 0);
  }
});

test('移除三种敌人清除 scene 预警/场/护符、物理订阅和令牌，重复移除安全', t => {
  const a = arena(t), base = a.scene.children.length;
  const es = [a.enemy(Alchemist), a.enemy(Hooker, -2), a.enemy(RuneWarden, -3)]; a.enemy(Goblin, -4); a.hero(); a.step(.05);
  for (const e of es) { e.remove(); e.remove(); assert.equal(e.warning.parent, null); }
  a.env.enemies.at(-1).remove(); assert.equal(a.scene.children.length, base); assert.equal(a.physics.zones.length, 0);
  assert.equal(listeners(a.physics), 0); assert.equal(a.env.enemyAttacks.tokens.size, 0);
});
