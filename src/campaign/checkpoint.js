import { COMBAT, ULT } from '../config.js';
import { ROLES, ROLE_ORDER, validLineup } from '../roles.js';
import { CampaignRun } from './run.js';

const KEY = 'huna-magic.campaign';
const VERSION = 1;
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

function decode(raw) {
  if (!raw) return null;
  let data;
  try { data = JSON.parse(raw); } catch { return null; }
  if (data?.version !== VERSION || !ROLE_ORDER.includes(data.playerRole)) return null;
  if (data.looks !== undefined && !validLineup(data.looks)) return null;
  const run = CampaignRun.fromSnapshot(data.run);
  const stats = copyStats(data.stats);
  if (!run || !stats) return null;
  const bonus = run.build.filter(id => id === 'vitality').length;
  const heroes = {};
  for (const id of ROLE_ORDER) {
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
  return { run, playerRole: data.playerRole, heroes, stats, looks:data.looks };
}

// 本页重试固定使用本局入场副本。菜单重新读取本地档，写入失败时优先保留本页进度。
export function createCheckpoints(getStorage = () => globalThis.localStorage) {
  let entry = null, saved = null, cleared = null;

  function save(run, team, stats) {
    if (!run || run.practice || run.cleared || run.finished || run.pendingReward) return false;
    if (run.index === 0) saved = null; // 明确从头开始才可替换其他战役
    const heroes = Object.fromEntries(team.map(hero => [hero.role.id, {
      // 波间仍可误伤，倒地者重建为可行动的最低血量。
      hp: Math.max(1, hero.hp), energy: hero.energy,
      snapCooldown: hero.snapCooldown || undefined,
    }]));
    const looks = ROLE_ORDER.map(id => team.find(hero => hero.role.id === id)?.role.look ?? ROLES[id].look);
    entry = JSON.stringify({ version: VERSION, run: run.snapshot(), playerRole: team[0].role.id,
      heroes, looks, stats: copyStats(stats), stamp: globalThis.crypto?.randomUUID?.() ?? Date.now() });
    try {
      const storage = getStorage();
      if (saved && storage.getItem(KEY) !== saved) return false;
      storage.setItem(KEY, entry);
      saved = entry;
      return true;
    } catch { return false; }
  }

  function read() {
    try {
      const raw = getStorage().getItem(KEY);
      if (entry && entry !== saved && (!saved || raw === saved)) return entry;
      return raw === cleared ? null : raw;
    } catch { return entry; }
  }

  function resume() {
    const raw = read();
    const point = decode(raw);
    if (point && raw !== entry) entry = saved = raw;
    return point;
  }

  function clear() {
    cleared = saved;
    entry = saved = null;
    if (!cleared) return;
    try {
      const storage = getStorage();
      if (storage.getItem(KEY) === cleared) storage.removeItem(KEY);
    } catch { /* 即使无法删除，本页也不再显示已通关的档。 */ }
  }

  function peek() {
    const raw = read();
    const point = decode(raw);
    if (point) point.localOnly = raw === entry && entry !== saved;
    return point;
  }

  return { save, peek, resume, retry: () => decode(entry), clear };
}
