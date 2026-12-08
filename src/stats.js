// 只有正式考核期间计数；友伤次数包含推搡，伤害取实际扣血量（不把无敌帧或重复点火当成伤害）。
import { spellCtx as ctx } from './spells.js';
import { ROLE_ORDER } from './roles.js';

const zero = () => ({ friendlyHits: 0, friendlyDamage: 0, selfHarmCount: 0, cliffKills: 0, barrelKills: 0, anvilSquashes: 0, sheepCount: 0, overloadCount: 0, revives: 0, selfDeaths: 0 });
// 每位角色各记一份（statsId = 角色 id：master / ahdai / ayan / ayuan），不管是玩家还是 AI 在操控
const sideOf = (actor) => actor?.team === 'player' ? actor.statsId ?? 'master' : null;

export function createGameStats(isActive = () => true) {
  const stats = {};
  const reset = () => Object.assign(stats, {
    ...Object.fromEntries(ROLE_ORDER.map((id) => [id, zero()])), elapsed: 0, wave: 0, friendlyFireCount: 0,
    cliffKills: 0, selfDeaths: 0, reviveCount: 0, overloadCount: 0, barrelKills: 0,
  });
  reset();
  Object.defineProperty(stats, 'reset', { value: reset });
  const on = (name, fn) => ctx.events.on(name, (e) => { if (isActive()) fn(e); });
  const lastFriendly = new WeakMap();
  on('hit', (h) => {
    const victim = h.body?.userData?.actor, attacker = h.by?.userData?.actor;
    const vSide = sideOf(victim), aSide = sideOf(attacker);
    if (!vSide || !aSide || vSide === aSide || victim.downed) return;
    if (!(h.dmg > 0 || h.impulse || h.shock || h.squash)) return;
    const recent = lastFriendly.get(h.body);
    // 持续喷火/激光的一帧内接触只算一次事件，避免每帧刷奖。
    if (recent && recent.by === h.by && recent.spell === h.spell && ctx.physics.time - recent.time < 0.3) return;
    lastFriendly.set(h.body, { by: h.by, spell: h.spell, time: ctx.physics.time });
    stats[aSide].friendlyHits++;
    stats.friendlyFireCount++;
  });
  on('damage', ({ victim, by, dmg }) => {
    const attacker = by?.userData?.actor;
    const aSide = sideOf(attacker), vSide = sideOf(victim);
    if (!aSide || !vSide) return;
    if (attacker === victim) stats[vSide].selfHarmCount++;
    else stats[aSide].friendlyDamage += dmg;
  });
  on('enemyKilled', ({ by, cause }) => {
    const side = sideOf(by);
    if (!side) return;
    if (cause === 'cliff') { stats[side].cliffKills++; stats.cliffKills++; }
    if (cause === 'barrel') { stats[side].barrelKills++; stats.barrelKills++; }
  });
  on('heroFell', ({ hero }) => {
    const side = sideOf(hero);
    if (!side) return;
    stats[side].selfHarmCount++; stats[side].selfDeaths++; stats.selfDeaths++;
  });
  on('anvilSquash', ({ body }) => { const side = sideOf(body.userData.actor); if (side) stats[side].anvilSquashes++; });
  on('sheep', ({ body }) => { const side = sideOf(body.userData.actor); if (side) stats[side].sheepCount++; });
  on('overload', ({ caster }) => { const side = sideOf(caster.userData.actor); if (side) { stats[side].overloadCount++; stats.overloadCount++; } });
  on('revive', ({ by }) => { const side = sideOf(by); if (side) { stats[side].revives++; stats.reviveCount++; } });
  return stats;
}
