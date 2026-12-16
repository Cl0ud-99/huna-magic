import { ELEMENTS } from '../config.js';
import { Headmaster } from './boss.js';
import { ctx } from '../spells/core.js';
import { groundTarget } from '../spells/aim.js';
import { BOSS_PROFILES } from '../campaign/bossProfiles.js';

export { BOSS_PROFILES };

function runtimeProfile(profile) {
  const resolve = (spells) => spells.map((spell) => ({...spell, el: spell.el.map((id) => ELEMENTS[id])}));
  const appearance = { ...profile.appearance, regalia: profile.id, beard: false, stars: false, hatScale: 1, hatTilt: 0 };
  return {...profile, appearance, spells: resolve(profile.spells), rageSpells: resolve(profile.rageSpells)};
}

class CampaignBoss extends Headmaster {
  constructor(env, x, z, profile) {
    super(env, x, z, runtimeProfile(profile));
    this.lastRageSpell = null;
    this.channelCast = null;
  }

  spellCaster(spell) {
    if (!spell.channel) return this;
    if (this.channelCast) this.channelCast.dead = true;
    // spells 的 active 生命周期认 caster.dead。用每次引导独立的取消句柄，
    // 不伪造玩家控制状态，也不修改 spells.js；伤害归属仍为真实 body.actor。
    const boss = this;
    const caster = {
      body: this.body, team: this.team, kind: this.kind, profileId: this.profileId, dead: false,
      aimDir: this.aimDir, aimPoint: this.aimPoint, cooldowns: this.cooldowns,
      get downed() { return boss.downed; },
    };
    this.channelCast = caster;
    return caster;
  }

  control(dt, heroes) {
    super.control(dt, heroes);
    if (this.overloaded && !this.deadlineAnnounced) {
      this.deadlineAnnounced = true;
      ctx.sfx('deadline', this.body.pos);
    }
    if (this.channelCast && this.channelT <= 0) {
      this.channelCast.dead = true;
      this.channelCast = null;
    }
  }

  summon() {
    if (this.downed) return;
    super.summon();
  }

  get overloaded() {
    return this.profileId==='archmage' && this.enraged && this.hp>0 && this.hp<=this.maxHp*.2;
  }

  mul(key) {
    return super.mul(key)*(key==='cast' && this.overloaded ? .85 : 1);
  }

  chooseSpell(previous = null) {
    if (this.profileId !== 'alchemist' || !this.enraged) return super.chooseSpell(previous);
    // 第二阶段始终水电、冰面轮换，双连结束后的下一轮也不能重抽同剂。
    const last = previous?.id ?? this.lastRageSpell;
    return this.rageSpells.find((spell) => spell.id !== last) ?? this.rageSpells[0];
  }

  startWind(spell, delay, chain = false) {
    if (chain && spell.lockTarget) this.aim(this.heroes ?? []);
    super.startWind(spell, delay, chain);
    if (this.profileId === 'archmage' && spell.id === 'anvil') ctx.sfx('judge', this.body.pos);
    if (!spell.lockTarget) return;
    // 预警一出现即固定落点：英雄有完整 .9 秒离圈，而不是被追踪圈逼中。
    this.wind.target = groundTarget(this, spell.range);
    this.warning.position.copy(this.wind.target).setY(this.wind.target.y + .06);
    this.warning.scale.setScalar(spell.radius);
    this.warning.visible = true;
    if (this.profileId === 'alchemist') ctx.sfx('crownLock', this.wind.target);
  }

  enrage() {
    if (this.enraged) return;
    const summonT = this.summonT;
    super.enrage();
    this.summonT = summonT; // 新首领不沿用院长半血 .8 秒突发增援。
    this.cancelWind();
    this.cancelStomp();
    this.channelT = 0;
    if (this.channelCast) { this.channelCast.dead = true; this.channelCast = null; }
    this.castT = Math.max(this.castT, this.telegraph + .1);
    this.lastRageSpell = null;
    if (this.visual.m.regalia) this.visual.m.mats.trim.color.set(this.auraColors.rageInner);
  }

  cast(spell) {
    const target = this.wind?.target;
    const aim = this.aimPoint.clone();
    if (target) this.aimPoint.copy(target);
    let result;
    try { result = super.cast(spell); }
    finally { this.aimPoint.copy(aim); }
    if (result) {
      if (this.profileId === 'alchemist') {
        const sfxId = ({ iceRink: 'crownIce', shockPuddle: 'crownZap', anvil: 'crownDrop' })[spell.id];
        if (sfxId) ctx.sfx(sfxId, target ?? this.body.pos);
      } else if (this.profileId === 'archmage' && spell.id === 'laser') {
        ctx.sfx('verdict', this.body.pos);
      }
      if (this.enraged) this.lastRageSpell = spell.id;
    }
    // castSpell 的湿身反噬返回 true；不能误当成功施法继续连招。
    const s = this.body.statuses;
    if (this.downed || s.shock > 0 || s.sheep > 0 || s.squashed > 0 || this.body.stun > 0) {
      this.cancelWind();
      this.channelT = 0;
    }
    // 双连算完留出完整恢复窗，不能让耗尽的 castT 立刻接第三招。
    if (this.enraged && !this.wind) this.castT = Math.max(this.castT, this.cfg.castEvery * this.mul('cast') - this.telegraph);
    return result;
  }

  update(dt, time) {
    const target = this.wind?.target;
    const aim = this.aimPoint.clone();
    if (target) this.aimPoint.copy(target);
    try {
      super.update(dt, time);
      if (!this.dead && this.visual.m.regalia) {
        const speed = this.wind || this.channelT > 0 ? 3.6 : this.enraged ? 1.1 : .4;
        this.visual.m.regalia.rotation.z += dt * speed * (this.profileId === 'alchemist' ? -1 : 1);
      }
      if (target && !this.dead) this.warning.position.copy(target).setY(target.y + .06);
    } finally { this.aimPoint.copy(aim); }
  }

  remove() {
    if (this.channelCast) { this.channelCast.dead = true; this.channelCast = null; }
    super.remove();
    // 场景清理仍交给现有 zoneFx；只标记本首领区域，不碰玩家/其他首领的场。
    for (const zone of this.env.physics.zones) if (zone.by === this.body) zone.dead = true;
  }
}

export function createCampaignBoss(env, x, z, id, mapBoss) {
  if (!Object.hasOwn(BOSS_PROFILES, id)) throw new RangeError(`未知战役首领：${id}`);
  return new CampaignBoss(env, x, z, {...BOSS_PROFILES[id], mapBoss});
}
