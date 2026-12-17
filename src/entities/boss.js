// 老院长：边走边打，和最近的英雄保持 4.5 米左右并绕着走；每 2 秒放一招（铁砧 / 保龄火球 / 激光 / 冰面 / 流星雨）；有人贴脸就跺脚震开；
// 开场 3 秒后召第一波勤杂工，之后每 9 秒一次（哥布林 / 史莱姆，狂怒后换野猪）；四个护卫不占召唤上限（summonCap 只数召来的小怪）。
// 半血狂怒：各项更快，每招后紧跟第二招，定期污染离自己最近的元素石（被污染的石头停止充能，我方任意法术打一下就净化）；手滑变巨羊 3 秒（5%）。
// 不可小视（champion.js）：出场从天而降，脚下法阵光环；击退只吃 30%，蓄力 / 跺脚 / 引导激光时霸体；被推出岛外不会摔死，浮空飘回。
// 闪现：冷却 5 秒，好了也不乱用，只在被围攻（身边 2 个英雄，或 2 秒内挨 4 下）或被推出岛外时传到岛上随机一处
import * as THREE from 'three';
import { ENEMIES, ELEMENTS } from '../config.js';
import { createBody, octagonExtent, APOTHEM } from '../physics.js';
import { BossTechniques } from './bossTechniques.js';
import { WizardVisual } from './wizard.js';
import { BOSS_SCALE } from '../cast.js';
import { fitBattleModel } from './battleSize.js';
import { sheepDrive } from './sheep.js';
import { spellCtx as ctx, castSpell, hit } from '../spells.js';
import { explode } from '../spells/core.js';
import { STONE_POWER, corruptStone, purifyStone } from '../spells/stonePower.js';
import { edgeSafe } from './enemy.js';
import { groundTarget } from '../spells/aim.js';
import { warningRing } from '../spells/models.js';
import { createAura, updateIntro, endIntro, hover } from './champion.js';
import { buildBossMeteor, clearBossSkillFx, disposeFxTree, spawnBossSpellModel, spawnBossStompModel, spawnMeteorImpact } from './bossSkillModels.js';

const V = () => new THREE.Vector3();
const TAU = Math.PI * 2;
const BOSS_PALETTE = { robe: '#56329a', robeTrim: '#e6bd57', hat: '#38216a', face: '#d8c5ab', glove: '#c9b1e8', staff: '#7a4ca8' };
export const DEFAULT_BOSS_SPELLS = [
  { el: [ELEMENTS.rock, ELEMENTS.rock], name: '天降巨型铁砧', radius: 1.3, range: 12 },
  { el: [ELEMENTS.fire, ELEMENTS.rock], name: '弹跳保龄火球' },
  { el: [ELEMENTS.fire, ELEMENTS.lightning], name: '慢速高压激光', channel: 1.6 },
  { el: [ELEMENTS.water, ELEMENTS.water], name: '零摩擦滑冰场', radius: 3.8, range: 10 },
  { el: [ELEMENTS.fire, ELEMENTS.fire], name: '流星雨', meteor: true }, // 不走 castSpell：圈出 6 个落点，依次砸下来
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const alive = (h) => h?.state === 'alive' && !h.body.fallen && !h.body.offIsland;
const W = new THREE.Vector3(), PUSH = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();

// 移出场景并释放几何体 / 材质
function disposeTree(g) {
  disposeFxTree(g);
}

export class Headmaster {
  constructor(env, x = 0, z = -5, profile = {}) {
    // 必须先合并配置，再构造 HP、刚体和计时器；嵌套参数也不与全局默认共享。
    const overrides = profile.cfg ?? {};
    this.cfg = { ...ENEMIES.boss, ...overrides };
    for (const key of ['enrage', 'meteor', 'blink']) this.cfg[key] = { ...ENEMIES.boss[key], ...overrides[key] };
    const {mapBoss} = profile;
    Object.assign(this, { env, mapBoss: mapBoss ?? null, name: mapBoss?.name ?? profile.name ?? this.cfg.name, profileId: profile.id ?? 'headmaster', kind: 'boss', team: 'enemy', voice: profile.voice ?? 'dean' });
    if (mapBoss) {
      this.techniques = new BossTechniques(this);
      this.cfg.castEvery *= .87;
      this.cfg.stompCd *= .82;
      this.cfg.speed *= 1.16;
      this.cfg.meteor.dmg = 2;
    }
    this.spells = profile.spells?.length ? profile.spells : DEFAULT_BOSS_SPELLS;
    this.rageSpells = profile.rageSpells?.length ? profile.rageSpells : this.spells;
    this.summons = profile.summons?.length ? profile.summons : ['goblin', 'goblin', 'slime'];
    this.rageSummons = profile.rageSummons?.length ? profile.rageSummons : ['goblin', 'boar', 'slime'];
    this.messages = mapBoss?.messages ?? profile.messages ?? {};
    this.auraColors = profile.aura ?? {};
    this.hp = this.maxHp = this.cfg.hp;
    this.dead = false;
    this.sheepScale = this.cfg.sheepScale;
    this.canSheep = true;
    this.body = createBody({ type: 'boss', x, y: 0.2, z, radius: this.cfg.radius, height: this.cfg.height, mass: this.cfg.mass, restitution: 0.15, knock: this.cfg.knock ?? 1, tenacity: this.cfg.tenacity ?? 0, userData: { actor: this } });
    env.physics.add(this.body);
    this.visual = new WizardVisual(env.scene, env.particles, { hatScale: 1.35, hatTilt: -0.12, beard: true, stars: true, look:mapBoss?.look, ...profile.appearance, palette: { ...BOSS_PALETTE, ...profile.palette }, aimRing: false });
    this.visualRoot = this.visual.m.root;
    this.ownFx = true;
    this.visualRoot.scale.setScalar(mapBoss ? BOSS_SCALE : 1.45);
    if (mapBoss) this.labelAnchor = fitBattleModel(this.visual.m);
    this.aimPoint = new THREE.Vector3(0, 0, 2);
    this.aimDir = new THREE.Vector3(0, 0, 1);
    this.renderPos = new THREE.Vector3(x, 0, z);
    this.moveDir = new THREE.Vector3();
    this.cooldowns = {};
    this.telegraph = THREE.MathUtils.clamp(this.cfg.telegraph, 0.1, this.cfg.castEvery);
    this.castT = this.cfg.castEvery - this.telegraph;
    this.summonT = this.cfg.firstSummon ?? this.cfg.summonEvery;
    this.stomp = null;
    this.stompCd = 1.5;
    this.enraged = false;
    this.strafe = 1;
    this.strafeT = 0;
    this.wind = null;
    this.channelT = 0;
    this.t = this.burnT = 0;
    this.lastBy = null;
    this.pendingDeath = false;
    this.heroes = [];
    this.hitLog = []; // 最近挨打的时间点：短时间挨太多下 = 被围攻，闪现走
    this.blinkCd = this.cfg.blink?.first ?? 3;
    this.meteors = [];
    this.corruptT = 0;
    this.hovering = null;
    this.intro = null;
    this.warning = warningRing(1);
    for (const part of this.warning.children) env.physics.clipGround?.(part.material);
    this.warningLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(), V()]), new THREE.LineBasicMaterial({ color: '#ff6352', transparent: true, opacity: 0.8, depthWrite: false }));
    this.warning.visible = this.warningLine.visible = false;
    env.scene.add(this.warning, this.warningLine);
    this.stompRing = warningRing(1);
    this.stompRing.visible = false;
    env.scene.add(this.stompRing);
    // 脚下法阵：外圈紫色符文环慢转，内圈金色六芒星反着转；狂怒后都变红、转得更快
    this.aura = createAura(env.scene, [
      { tex: 'outer', size: 4.8, color: this.auraColors.color ?? '#a774ff', rage: this.auraColors.rage ?? '#ff3b2e', spin: 0.35, opacity: 0.85 },
      { tex: 'inner', size: 3.1, color: this.auraColors.inner ?? '#ffcf5a', rage: this.auraColors.rageInner ?? '#ff8a3a', spin: -0.6, opacity: 0.75, y: 0.01 },
    ]);
    ctx.events.emit('bossSpawn', { boss: this });
  }

  get downed() { return this.dead || this.hp <= 0; }

  bubble(text) {
    this.env.ui?.bubble(this.body, text, { style: 'dean', life: 2.2 });
    ctx.say(this.body, text, '#e8d4ff');
    ctx.sfx('gibberish', this.body.pos, { voice: this.voice, n: 4 });
  }

  onHit(h) {
    if (this.dead || this.hp <= 0) return;
    const by = h.by?.userData?.actor;
    if (by && by !== this) this.lastBy = by;
    let dmg = Number.isFinite(h.dmg) ? Math.max(0, h.dmg) : 0;
    if (this.body.statuses.sheep > 0) dmg *= 2;
    if (dmg <= 0) return;
    this.hp = Math.max(0, this.hp - dmg);
    this.hitLog.push(this.env.physics.time);
    this.visual.kick(h.heavy || h.blast ? 'boom' : 'recoil');
    ctx.events.emit('damage', { victim: this, by: h.by ?? null, dmg, spell: h.spell });
    // 区域回调内不改 physics.bodies；下次 control 再结算死亡。
    if (this.hp <= 0) { this.pendingDeath = true; this.cancelWind(); this.body.drive.set(0, 0, 0); }
  }

  syncSheep() {
    this.body.mass = this.body.statuses.sheep > 0 ? THREE.MathUtils.clamp(this.cfg.mass * 0.25, 0.5, 1.5) : this.cfg.mass;
  }

  cancelWind() {
    if (this.wind) this.visual.setSlots([]);
    this.wind = null;
    this.warning.visible = this.warningLine.visible = false;
  }

  control(dt, heroes) {
    if (this.dead) return;
    dt = Number.isFinite(dt) ? THREE.MathUtils.clamp(dt, 0, 0.1) : 0;
    const b = this.body, s = b.statuses;
    this.t += dt;
    this.heroes = heroes ?? [];
    b.drive.set(0, 0, 0);
    if (this.pendingDeath || b.fallen || b.pos.y < -12) { this.die(this.lastBy); return; }
    this.updateMeteors(dt);
    if (updateIntro(this, dt, heroes)) return;
    // 霸体：施法蓄力 / 跺脚 / 引导激光时推不动也打不断；变羊时随便推
    b.knock = s.sheep > 0 ? 1 : this.stomp || this.wind || this.channelT > 0 ? 0 : this.cfg.knock ?? 1;
    this.blinkCd -= dt;
    // 被推出岛外：闪现好了直接闪回岛上，没好就浮空飘回
    if (this.hovering || this.env.physics.groundAt(b.pos.x, b.pos.z) === -Infinity) {
      this.techniques?.cancel();
      if (this.blinkCd <= 0 && this.blink(heroes, '想把我推下去？闪现！')) return;
      if (hover(this, dt)) { this.cancelWind(); this.cancelStomp(); this.channelT = 0; return; }
    }
    if (s.burn > 0) {
      this.burnT += dt;
      if (this.burnT >= 1) { this.burnT -= 1; this.onHit({ by: this.lastBy?.body ?? null, dmg: 1, spell: 'burn' }); }
    } else this.burnT = 0;
    if (this.pendingDeath) { this.die(this.lastBy); return; }
    this.syncSheep();
    if (!this.enraged && this.hp <= this.maxHp * (this.cfg.enrageAt ?? 0)) this.enrage();
    if (s.shock > 0 || s.squashed > 0 || s.sheep > 0 || b.stun > 0) {
      this.cancelWind(); this.cancelStomp(); this.channelT = 0;
      this.techniques?.cancel();
      this.castT = Math.max(this.castT, this.telegraph);
      if (s.sheep > 0 && s.shock <= 0 && s.squashed <= 0 && b.stun <= 0) sheepDrive(b, dt, 3.2);
      return;
    }
    this.summonT -= dt;
    if (this.summonT <= 0) { this.summon(); this.summonT += this.cfg.summonEvery * this.mul('summon'); }
    if (this.enraged && this.cfg.corrupt !== false) {
      this.corruptT -= dt;
      if (this.corruptT <= 0) { this.corruptT = this.cfg.corruptEvery ?? 14; this.corrupt(); }
    }
    this.stompCd -= dt;
    if (this.techniques?.step(dt,heroes,!this.wind && !this.stomp && this.channelT<=0 && !this.meteors.length)) {
      this.castT = Math.max(this.telegraph*.5, this.castT-dt);
      return;
    }
    // 跺脚蓄力中：站定，到点后震开身边的人
    if (this.stomp) {
      this.stomp.t -= dt;
      if (this.stomp.t <= 1e-6) this.doStomp(heroes);
      return;
    }
    if (this.channelT > 0) { this.channelT = Math.max(0, this.channelT - dt); this.aim(heroes, dt * 0.55); }
    // 蓄力也计入施法周期，不能在每次预警后再额外等待一整轮。
    this.castT -= dt;
    if (this.wind) {
      this.wind.t -= dt;
      if (this.wind.t <= 1e-6) this.cast(this.wind.spell);
      return;
    }
    // 被围攻：闪现脱身（好了也只在这时候用）
    if (this.blinkCd <= 0 && this.channelT <= 0 && this.mobbed(heroes) && this.blink(heroes, '想围攻我？闪现！')) return;
    const near = this.nearest(heroes);
    if (near && near.d < this.cfg.stompRadius * 0.85 && this.stompCd <= 0 && this.channelT <= 0) { this.startStomp(); return; }
    if (this.channelT <= 0) this.walk(near, dt, heroes);
    if (this.mapBoss && near?.d>12) {
      this.castT = Math.max(0,this.castT);
      return;
    }
    if (this.channelT > 0 || this.castT > 1e-6 || !this.aim(heroes)) return;
    this.castT += this.cfg.castEvery * this.mul('cast');
    if (Math.random() < this.cfg.backfire) {
      s.sheep = Math.max(s.sheep, this.cfg.sheepTime);
      this.syncSheep();
      this.bubble(this.messages.backfire ?? '哎呀老花眼搓错了！咩！');
      ctx.events.emit('bossSheep', { boss: this }); ctx.shake(0.2);
      return;
    }
    this.startWind(this.chooseSpell(), this.telegraph);
  }

  startWind(spell, delay, chain = false) {
    this.wind = { spell, t: delay, duration:delay, chain };
    this.visual.setSlots(spell.el);
    this.bubble(`${chain ? '连招' : '看招'}：${spell.name}！`);
    if (chain && this.mapBoss?.look === 'armor') ctx.sfx('armorChain', this.body.pos);
  }

  chooseSpell(previous = null) {
    const pool = this.enraged ? this.rageSpells : this.spells;
    const other = pool.filter((spell) => spell !== previous);
    return pick(other.length ? other : pool);
  }

  summon() {
    // 只数召来的小怪：开场的四个护卫不占上限
    const cap = THREE.MathUtils.clamp(Math.floor(this.cfg.summonCap ?? 8), 0, 12);
    const count = this.env.enemies.filter((e) => !e.dead && e.hp > 0 && e.kind !== 'boss' && !e.guard).length;
    const n = Math.min(this.cfg.summonCount, Math.max(0, cap - count));
    const kinds = this.enraged ? this.rageSummons : this.summons;
    const workshopSpawns = this.env.world?.arena?.floor === 2 ? this.env.positions(n,true) : null;
    const face = Math.atan2(this.aimDir.x, this.aimDir.z), limit = APOTHEM - 1.2;
    for (let i = 0; i < n; i++) {
      // 在身前排成一个扇面，朝着英雄冲过去
      const a = face + (i - (n - 1) / 2) * 1.0;
      let x = this.body.pos.x + Math.sin(a) * 2.2, z = this.body.pos.z + Math.cos(a) * 2.2;
      if (workshopSpawns) ({x,z}=workshopSpawns[i]);
      else {
        const extent = octagonExtent(x, z);
        if (extent > limit) { x *= limit / extent; z *= limit / extent; }
      }
      this.env.spawnEnemy(kinds[i % kinds.length], x, z);
      this.env.particles.emit('burst', V().set(x, 0.6, z), { color: '#a55bff', count: 18, size: 0.14 });
    }
    if (n > 0) {
      this.bubble(this.enraged ? (this.messages.rageSummon ?? '全院勤杂工，给我上！') : (this.messages.summon ?? '院长召唤了勤杂工！'));
      ctx.sfx(this.mapBoss?.look === 'armor' ? 'armorGuard' : 'summon', this.body.pos);
      this.visual.kick('nova');
    }
  }

  // 狂怒后的倍率：cast / summon / stomp 乘在间隔上（< 1 更勤），speed 乘在移速上
  mul(key) { return this.enraged ? (this.cfg.enrage?.[key] ?? 1) : 1; }

  nearest(heroes) {
    let h = null, d = Infinity;
    for (const x of heroes) {
      if (x?.state !== 'alive' || x.body.fallen || x.body.offIsland) continue;
      const dd = Math.hypot(x.body.pos.x - this.body.pos.x, x.body.pos.z - this.body.pos.z);
      if (dd < d) { h = x; d = dd; }
    }
    return h ? { h, d } : null;
  }

  // 走位：远了靠近、近了后撤，中间绕着目标横移（每 2～4 秒换个方向）；不走下悬崖
  walk(near, dt, heroes) {
    if (!near) return;
    const b = this.body, c = this.cfg, d = near.d || 1;
    const ux = (near.h.body.pos.x - b.pos.x) / d, uz = (near.h.body.pos.z - b.pos.z) / d;
    const radial = d > c.keep + 1 ? 1 : d < c.keep - 1.2 ? -0.8 : 0;
    if (this.t > this.strafeT) { this.strafeT = this.t + 2 + Math.random() * 2; this.strafe = Math.random() < 0.5 ? -1 : 1; }
    const pursuing = this.mapBoss && d>12;
    const strafe = pursuing ? 0 : this.strafe*.6;
    W.set(ux*radial - uz*strafe, 0, uz*radial + ux*strafe);
    if (W.lengthSq() < 1e-4) return;
    W.normalize();
    if (!this.env.physics.landing) edgeSafe(b.pos, W, 1.6);
    const sp = c.speed * this.mul('speed') * (pursuing ? 1.65 : 1);
    b.drive.set(W.x * sp, 0, W.z * sp);
    this.aim(heroes, dt * 3);
    if (pursuing) this.aimPoint.copy(near.h.body.pos);
  }

  startStomp() {
    this.stomp = { t: this.cfg.stompWindup };
    ctx.say(this.body, '跺脚！', '#ff6352');
    this.visual.kick('recoil');
  }

  cancelStomp() {
    this.stomp = null;
    if (this.stompRing) this.stompRing.visible = false;
  }

  doStomp(heroes) {
    this.cancelStomp();
    this.stompCd = this.cfg.stompCd * this.mul('stomp');
    spawnBossStompModel(this);
    const b = this.body, R = this.cfg.stompRadius;
    for (const h of heroes) {
      if (h?.state !== 'alive' || h.body.fallen) continue;
      const dx = h.body.pos.x - b.pos.x, dz = h.body.pos.z - b.pos.z, d = Math.hypot(dx, dz);
      if (d > R + h.body.radius || Math.abs(h.body.pos.y - b.pos.y) > 1.5) continue;
      const k = 1 / (d || 1);
      hit(h.body, { by: b, dmg: this.mapBoss ? 2 : 1, heavy: true, impulse: PUSH.set(dx * k * 11, 6, dz * k * 11), stun: 0.6, spell: 'boss-stomp' });
    }
    this.env.particles.emit('dust', b.pos);
    this.env.particles.emit('burst', V().set(b.pos.x, b.pos.y + 0.2, b.pos.z), { color: '#c9a36a', count: 30, size: 0.16 });
    this.visual.kick('land', 6);
    ctx.shake(0.5);
    ctx.sfx(this.mapBoss?.look === 'armor' ? 'armorStomp' : 'bonk', b.pos);
  }

  enrage() {
    this.enraged = true;
    this.bubble(this.messages.rage ?? '老夫要动真格了！');
    this.visual.kick('nova');
    ctx.shake(0.4);
    ctx.sfx('bossRage', this.body.pos);
    this.env.particles.emit('burst', V().set(this.body.pos.x, this.body.pos.y + 1.2, this.body.pos.z), { color: '#ff5a4a', count: 40, size: 0.18 });
    this.summonT = Math.min(this.summonT, 0.8); // 一进狂怒马上再召一波
    this.corruptT = 1.6; // 紧接着去抢元素石
  }

  aim(heroes, turn = Infinity) {
    let target = null, distance = Infinity;
    for (const h of heroes) {
      if (h?.state !== 'alive' || h.body.fallen || h.body.offIsland) continue;
      const d = Math.hypot(h.body.pos.x - this.body.pos.x, h.body.pos.z - this.body.pos.z);
      if (d < distance) { target = h; distance = d; }
    }
    if (!target) return false;
    this.aimPoint.copy(target.body.pos);
    const desired = Math.atan2(this.aimPoint.x - this.body.pos.x, this.aimPoint.z - this.body.pos.z);
    const angle = Math.atan2(this.aimDir.x, this.aimDir.z);
    const diff = Math.atan2(Math.sin(desired - angle), Math.cos(desired - angle));
    const yaw = angle + THREE.MathUtils.clamp(diff, -turn, turn);
    this.aimDir.set(Math.sin(yaw), 0, Math.cos(yaw));
    if (Number.isFinite(turn)) this.aimPoint.copy(this.body.pos).addScaledVector(this.aimDir, Math.max(1, distance));
    return true;
  }

  spellCaster() { return this; }

  cast(spell) {
    const chained = !!this.wind?.chain;
    const targetPos = this.wind?.target?.clone?.() ?? (spell.range ? groundTarget(this, spell.range, V()) : this.aimPoint.clone());
    this.cancelWind();
    const s = this.body.statuses;
    if (this.downed || this.body.fallen || this.body.offIsland || s.sheep > 0 || s.shock > 0 || s.squashed > 0 || this.body.stun > 0) return false;
    let result;
    if (spell.meteor) result = this.meteorRain();
    else {
      this.cooldowns = {}; // 出手节奏由 castEvery 管，不吃法术书冷却（狂怒连招会连着放）
      result = castSpell(this.spellCaster(spell), spell.el, 'bolt', this.aimDir);
      if (result) {
        this.channelT = spell.channel ?? 0;
        if (!this.downed && s.shock <= 0 && s.sheep <= 0 && s.squashed <= 0 && this.body.stun <= 0) {
          spawnBossSpellModel(this, spell, targetPos);
        }
      }
    }
    if (result) this.visual.kick('recoil');
    ctx.sfx('gibberish', this.body.pos, { voice: this.voice, n: 4 });
    ctx.events.emit('bossCast', { boss: this, spell: spell.name, result });
    // 狂怒连招：紧跟着换一招再放（激光要等引导完再接）
    if (result && this.enraged && !chained) {
      const next = this.chooseSpell(spell);
      this.startWind(next, Math.max(this.cfg.chainDelay ?? 0.5, this.channelT + 0.2), true);
    }
    return result;
  }

  // 流星雨：先给每个英雄脚下圈一颗，剩下的散在他们周围；红圈亮 0.9 秒后依次砸下（间隔 0.28 秒）
  meteorRain() {
    const c = this.cfg.meteor ?? {}, n = c.count ?? 6, R = c.radius ?? 1.7, ph = this.env.physics;
    const team = this.heroes.filter(alive);
    if (!team.length) return false;
    const pts = [];
    for (let i = 0; i < n * 8 && pts.length < n; i++) {
      const h = team[pts.length % team.length].body.pos;
      const spread = pts.length < team.length ? 0.8 : 3.4;
      const a = Math.random() * TAU, r = Math.random() * spread;
      let x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r;
      if (ph.landing) ({x,z}=ph.landing({x,z},R));
      else if (octagonExtent(x, z) > APOTHEM - 1) continue;
      if (pts.some((p) => Math.hypot(p.x - x, p.z - z) < R * 1.1)) continue;
      pts.push({ x, z });
    }
    pts.forEach((p, i) => {
      const g = ph.groundAt(p.x, p.z), gy = Number.isFinite(g) ? g : 0;
      const ring = warningRing(R);
      ring.position.set(p.x, gy + 0.06, p.z);
      this.env.scene.add(ring);
      const rock = buildBossMeteor(this);
      rock.visible = false;
      this.env.scene.add(rock);
      this.meteors.push({ x: p.x, z: p.z, gy, t: 0, at: (c.warn ?? 0.9) + i * (c.gap ?? 0.28), R, ring, rock });
    });
    if (pts.length) {
      const sfxId = this.profileId === 'archmage' ? 'fourStars' : this.mapBoss?.look === 'armor' ? 'armorRain' : 'warn';
      ctx.sfx(sfxId, this.body.pos);
    }
    return pts.length > 0;
  }

  updateMeteors(dt) {
    const FALL = 0.45, c = this.cfg.meteor ?? {};
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.t += dt;
      const u = m.ring.userData;
      u.mat.opacity = 0.45 + 0.45 * Math.abs(Math.sin(m.t * 14));
      u.fill.opacity = Math.min(0.4, 0.08 + (0.32 * m.t) / m.at);
      u.cross.rotation.y += dt * 4;
      const k = (m.t - (m.at - FALL)) / FALL;
      if (k > 0) {
        m.rock.visible = true;
        const offset = this.mapBoss?.look==='armor' ? 2.12 : 1.05;
        m.rock.position.set(m.x+(1-k)*2.5,m.gy+offset+13*(1-k),m.z-(1-k)*1.5);
        if (m.rock.userData.spin) m.rock.userData.spin(dt, k);
        else m.rock.rotation.x += dt * 9;
      }
      if (m.t < m.at) continue;
      this.meteors.splice(i, 1);
      disposeTree(m.ring); disposeTree(m.rock);
      spawnMeteorImpact(this, m.x, m.gy, m.z, m.R);
      explode(A.set(m.x, m.gy + 0.4, m.z), { by: this.body, radius: m.R, dmg: c.dmg ?? 2, exclude: this.body, shake: 0.22, smoke: 10, light: 12, spell: 'boss-meteor' });
      ctx.sfx('boom', A);
    }
  }

  // 被围攻：身边 mob 个以上英雄，或 hitWindow 秒内挨了 hits 下
  mobbed(heroes) {
    const c = this.cfg.blink ?? {}, b = this.body, now = this.env.physics.time;
    while (this.hitLog.length && now - this.hitLog[0] > (c.hitWindow ?? 2)) this.hitLog.shift();
    if (this.hitLog.length >= (c.hits ?? 4)) return true;
    let n = 0;
    for (const h of heroes ?? []) if (alive(h) && Math.hypot(h.body.pos.x - b.pos.x, h.body.pos.z - b.pos.z) < (c.mobRadius ?? 3.2)) n++;
    return n >= (c.mob ?? 2);
  }

  // 闪现：岛上随机一处平地（离岛边、建筑、喷泉都远一点，离英雄至少 minGap 米），落地后很快出手
  blink(heroes, text) {
    const b = this.body, ph = this.env.physics, c = this.cfg.blink ?? {};
    const team = (heroes ?? []).filter(alive);
    let to = null;
    for (let i = 0; i < 80 && !to; i++) {
      const a = Math.random() * TAU, r = 4 + Math.random() * (APOTHEM - 8);
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (octagonExtent(x, z) > APOTHEM - 3.2 || Math.hypot(x - b.pos.x, z - b.pos.z) < 5) continue;
      const g = ph.groundAt(x, z);
      if (!Number.isFinite(g) || Math.abs(g) > 0.3) continue;
      if (ph.circles.some((o) => Math.hypot(x - o.x, z - o.z) < o.radius + b.radius + 0.6)) continue;
      if (team.some((h) => Math.hypot(x - h.body.pos.x, z - h.body.pos.z) < (c.minGap ?? 5))) continue;
      to = { x, y: g, z };
    }
    if (!to) return false;
    const P = this.env.particles;
    P.emit('burst', A.set(b.pos.x, b.pos.y + 1.2, b.pos.z), { color: '#b98cff', count: 36, size: 0.16 });
    P.emit('smoke', A, { count: 12, size: 0.35, colors: ['#e2d2ff', '#a98ce0'] });
    b.pos.set(to.x, to.y, to.z);
    b.prevPos.copy(b.pos);
    b.vel.set(0, 0, 0);
    b.stun = 0; b.offIsland = false; b.grounded = true;
    this.renderPos.copy(b.pos);
    this.hovering = null;
    this.cancelWind(); this.cancelStomp(); this.channelT = 0;
    this.blinkCd = c.cd ?? 5;
    this.hitLog.length = 0;
    this.castT = Math.min(this.castT, c.castAfter ?? 0.35);
    P.emit('burst', A.set(to.x, to.y + 1.2, to.z), { color: '#b98cff', count: 36, size: 0.16 });
    P.emit('ring', A.set(to.x, to.y + 0.05, to.z), { color: '#c9a2ff' });
    ctx.sfx('portal', b.pos);
    this.bubble(text);
    this.visual.kick('nova');
    ctx.events.emit('bossBlink', { boss: this });
    return true;
  }

  // 狂怒后：污染离自己最近的一块元素石（停止充能，我方任意法术打一下才解除，见 spells/stonePower.js）
  corrupt() {
    if (!STONE_POWER.enabled) return false;
    const b = this.body;
    let st = null, bd = Infinity;
    for (const s of ctx.world?.stones?.stones ?? []) {
      if (s.corrupt) continue;
      const d = Math.hypot(s.x - b.pos.x, s.z - b.pos.z);
      if (d < bd) { bd = d; st = s; }
    }
    if (!st || !corruptStone(st)) return false;
    ctx.arcs?.zap(A.set(b.pos.x, b.pos.y + 2.6, b.pos.z), B.set(st.x, st.pivot.position.y, st.z), { color: '#a24dff', width: 0.08, life: 0.45 });
    this.bubble('这块元素石，归我了！');
    this.visual.kick('nova');
    return true;
  }

  remove() {
    this.dead = true; this.pendingDeath = false; this.channelT = 0;
    this.cancelWind(); this.cancelStomp(); this.body.drive.set(0, 0, 0);
    this.env.physics.remove(this.body);
    this.warning.removeFromParent(); this.warningLine.removeFromParent(); this.stompRing.removeFromParent();
    this.aura.group.removeFromParent();
    endIntro(this);
    this.techniques?.cancel();
    clearBossSkillFx(this);
    for (const m of this.meteors) { disposeTree(m.ring); disposeTree(m.rock); }
    this.meteors.length = 0;
    if (this.disposed) return;
    this.disposed = true;
    this.visual.dispose();
    this.aura.dispose();
    const mats = new Set();
    for (const g of [this.warning, this.stompRing]) g.traverse((o) => { o.geometry?.dispose(); if (o.material) mats.add(o.material); });
    for (const m of mats) m.dispose();
    this.warningLine.geometry.dispose(); this.warningLine.material.dispose();
  }

  die(by = null) {
    if (this.dead) return;
    this.remove();
    for (const st of ctx.world?.stones?.stones ?? []) purifyStone(st, null, true); // 院长倒下：被污染的石头全部恢复
    this.env.particles.emit('burst', V().set(this.body.pos.x, this.body.pos.y + 1, this.body.pos.z), { color: '#d9a8ff', count: 64, size: 0.22 });
    this.env.particles.emit('burst', this.body.pos, { color: '#ffd24a', count: 36, size: 0.15 });
    ctx.shake(0.9); ctx.hitStop(0.06); ctx.sfx('victory', this.body.pos);
    ctx.events.emit('bossKilled', { boss: this, by });
  }

  update(dt, time) {
    if (this.dead) return;
    this.env.physics.interpolate(this.body, this.renderPos);
    const technique = this.techniques?.active;
    const windProgress = technique && !technique.released ? .4*technique.time/technique.duration :
      this.wind?.duration ? .4*(1-this.wind.t/this.wind.duration) : undefined;
    this.visual.update(dt, time, { windProgress, pos: this.renderPos, vel: this.body.vel, grounded: this.body.grounded, aimPoint: this.aimPoint, aimY: 0, statuses: this.body.statuses, falling: false, inWater: this.body.inWater, downed: false });
    const ag = this.env.physics.groundAt(this.renderPos.x, this.renderPos.z);
    this.aura.group.visible = Number.isFinite(ag);
    if (this.aura.group.visible) this.aura.update(dt, this.renderPos.x, this.renderPos.z, ag, this.enraged);
    this.stompRing.visible = !!this.stomp;
    if (this.stomp) {
      const g = this.env.physics.groundAt(this.renderPos.x, this.renderPos.z);
      this.stompRing.position.set(this.renderPos.x, Number.isFinite(g) ? g + 0.06 : 0.06, this.renderPos.z);
      this.stompRing.scale.setScalar(this.cfg.stompRadius);
      this.stompRing.userData.mat.opacity = 0.6 + Math.sin(this.t * 28) * 0.3;
    }
    const spell = this.wind?.spell;
    this.warning.visible = !!spell?.radius;
    this.warningLine.visible = !!spell && !spell.radius && !spell.meteor;
    if (!spell) return;
    const pulse = 0.65 + Math.sin(this.t * 25) * 0.25;
    this.visual.m.crystalLight.color.set('#ff392a');
    this.visual.m.crystalLight.intensity = 2 + Math.sin(this.t * 30);
    if (spell.radius) {
      const p = groundTarget(this, spell.range, V()), g = this.env.physics.groundAt(p.x, p.z);
      this.warning.position.set(p.x, Number.isFinite(g) ? g + 0.06 : 0.06, p.z);
      this.warning.scale.setScalar(spell.radius); this.warning.userData.mat.opacity = pulse;
    } else if (!spell.meteor) {
      const a = this.warningLine.geometry.attributes.position, b = this.body;
      a.setXYZ(0, b.pos.x, b.pos.y + 0.12, b.pos.z);
      a.setXYZ(1, b.pos.x + this.aimDir.x * 14, b.pos.y + 0.12, b.pos.z + this.aimDir.z * 14);
      a.needsUpdate = true; this.warningLine.geometry.computeBoundingSphere(); this.warningLine.material.opacity = pulse;
    }
  }
}
