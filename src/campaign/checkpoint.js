import { COMBAT, ULT } from '../config.js';
import { ROLES, ROLE_ORDER, validLineup } from '../roles.js';
import { CampaignRun } from './run.js';
import { CAMPAIGN_ORDER } from './route.js';
import { restoreStudentLooks } from '../cast.js';

const KEY = 'huna-magic.campaign';
const VERSION = 1;
const PROGRESS_KEY = 'huna-magic.stations.v1';

export function createProgress(getStorage = () => globalThis.localStorage) {
  let completed = 0;
  function read() {
    try {
      const saved = Number(getStorage().getItem(PROGRESS_KEY));
      if (Number.isInteger(saved) && saved >= 0 && saved <= CAMPAIGN_ORDER.length) completed = Math.max(completed,saved);
    } catch {}
    return completed;
  }
  function record(run) {
    if (!run.linear || run.practice || !run.cleared || run.pendingReward || !run.current.boss) return;
    completed = Math.max(read(),run.current.station);
    try { getStorage().setItem(PROGRESS_KEY,String(completed)); } catch {}
  }
  return {read,record};
}

export const campaignProgress = createProgress();
const totals = ['elapsed', 'friendlyFireCount', 'cliffKills', 'selfDeaths', 'reviveCount', 'overloadCount', 'barrelKills'];
const counters = ['friendlyHits', 'friendlyDamage', 'selfHarmCount', 'cliffKills', 'barrelKills',
  'anvilSquashes', 'sheepCount', 'overloadCount', 'revives', 'selfDeaths'];

// 存取只复制计数，不替换订阅事件的 stats 对象，也不从存档载入方法、属性或关卡配置。
function numbers(source, keys) {
  const result = {};
  for (const key of keys) {
    const n = source?.[key];
    if (!Number.isFinite(n) || n < 0 || n > Number.MAX_SAFE_INTEGER ||
        (key !== 'elapsed' && key !== 'friendlyDamage' && !Number.isInteger(n))) return null;
    result[key] = n;
  }
  return result;
}

function copyStats(source) {
  const stats = numbers(source, totals);
  if (!stats) return null;
  for (const id of ROLE_ORDER) {
    stats[id] = numbers(source[id], counters);
    if (!stats[id]) return null;
  }
  return stats;
}

function accepts(slot,run) {
  if (slot==='story') return run.linear;
  if (slot==='free') return !!run.route && !run.linear;
  return true;
}

function decode(raw,slot) {
  if (!raw) return null;
  let data;
  try { data = JSON.parse(raw); } catch { return null; }
  if (data?.version !== VERSION || !ROLE_ORDER.includes(data.playerRole)) return null;
  data.looks = restoreStudentLooks(data.looks);
  if (data.looks !== undefined && !validLineup(data.looks)) return null;
  const run = CampaignRun.fromSnapshot(data.run);
  const stats = copyStats(data.stats);
  if (!run || !stats || !accepts(slot,run)) return null;
  if (slot!=='classic' && (!data.looks || data.playerRole!=='master')) return null;
  const solo = data.solo === true, boost = data.boost === true;
  if ((solo && (slot==='classic' || Object.keys(data.heroes ?? {}).length!==1)) || (boost && !solo)) return null;
  const bonus = run.build.filter(id => id === 'vitality').length + Number(boost);
  const heroes = {};
  for (const id of solo ? ['master'] : ROLE_ORDER) {
    const { hp, energy } = data.heroes?.[id] ?? {};
    if (!Number.isFinite(hp) || hp <= 0 || hp > (ROLES[id].hp ?? COMBAT.heroHp) + bonus ||
        !Number.isFinite(energy) || energy < 0 || energy > ULT.max) return null;
    heroes[id] = { hp, energy };
    const cooldown = data.heroes[id].snapCooldown;
    if (cooldown !== undefined) {
      if (!Number.isFinite(cooldown) || cooldown < 0 || cooldown > 45) return null;
      heroes[id].snapCooldown = cooldown;
    }
  }
  return { run, playerRole: data.playerRole, heroes, stats, looks:data.looks, solo, boost };
}

// 本页重试固定使用本局入场副本。菜单重新读取本地档，写入失败时优先保留本页进度。
export function createCheckpoints(getStorage = () => globalThis.localStorage, slot = 'classic') {
  const key = slot==='classic' ? KEY : `${KEY}.${slot}`;
  let entry = null, saved = null, cleared = null;

  function save(run, team, stats) {
    if (!run || run.practice || !accepts(slot,run) || run.cleared || run.finished || run.pendingReward) return false;
    const solo = team.length===1;
    const boost = solo && team[0].role.hp===ROLES.master.hp+1;
    if (run.index === 0) saved = null; // 明确从头开始才可替换其他战役
    const heroes = Object.fromEntries(team.map(hero => [hero.role.id, {
      // 波间仍可误伤，倒地者重建为可行动的最低血量。
      hp: Math.max(1, hero.hp), energy: hero.energy,
      snapCooldown: hero.snapCooldown || undefined,
    }]));
    const looks = ROLE_ORDER.map(id => team.find(hero => hero.role.id === id)?.role.look ?? ROLES[id].look);
    entry = JSON.stringify({ version: VERSION, run: run.snapshot(), playerRole: team[0].role.id,
      heroes, looks, solo, boost, stats: copyStats(stats), stamp: globalThis.crypto?.randomUUID?.() ?? Date.now() });
    try {
      const storage = getStorage();
      if (saved && storage.getItem(key) !== saved) return false;
      storage.setItem(key, entry);
      saved = entry;
      return true;
    } catch { return false; }
  }

  function read() {
    try {
      const raw = getStorage().getItem(key);
      if (entry && entry !== saved && (!saved || raw === saved)) return entry;
      return raw === cleared ? null : raw;
    } catch { return entry; }
  }

  function resume() {
    const raw = read();
    const point = decode(raw,slot);
    if (point && raw !== entry) entry = saved = raw;
    return point;
  }

  function clear() {
    cleared = saved;
    entry = saved = null;
    if (!cleared) return;
    try {
      const storage = getStorage();
      if (storage.getItem(key) === cleared) storage.removeItem(key);
    } catch { /* 即使无法删除，本页也不再显示已通关的档。 */ }
  }

  function peek() {
    const raw = read();
    const point = decode(raw,slot);
    if (point) point.localOnly = raw === entry && entry !== saved;
    return point;
  }

  return { save, peek, resume, retry: () => decode(entry,slot), clear };
}
