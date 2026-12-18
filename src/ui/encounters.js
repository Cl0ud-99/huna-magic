import { campaignProgress } from '../campaign/checkpoint.js';
import { tripProgress } from '../classroom/trip.js';
import { STATION_BOSSES } from '../cast.js';

const storageKey = 'huna.encounters.v1';
const historyKey = 'huna.fieldNotes.v1';
const recorded = new WeakMap();
const clearedBoss = new WeakMap();
const records = new Map();
const unlocked = new Set();
const countOf = value=>Number.isSafeInteger(value) && value>0 ? value : 0;
try {
  const saved=JSON.parse(localStorage.getItem(historyKey));
  for (const [id,row] of Object.entries(saved ?? {})) {
    if (!row || typeof row!=='object') continue;
    records.set(id,{seen:countOf(row.seen),defeated:countOf(row.defeated),best:countOf(row.best)});
  }
} catch {}
try {
  const entries = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(entries)) for (const entry of entries) unlocked.add(entry);
} catch {}
const key = entry=>entry.look || `${entry.floor}.${entry.slot}`;

let pending=false;
function saveRecords() {
  if (pending) return;
  pending=true;
  queueMicrotask(()=>{
    pending=false;
    try { localStorage.setItem(historyKey,JSON.stringify(Object.fromEntries(records))); } catch {}
  });
}

export function encounterStats(entry) {
  return records.get(key(entry)) ?? {seen:0,defeated:0,best:0};
}

export function recordDefeat(enemy) {
  const row=recorded.get(enemy);
  if (!row) return;
  recorded.set(enemy,null);
  row.defeated++;
  if (enemy.kind==='boss' && enemy.env) clearedBoss.set(enemy.env,row);
  saveRecords();
}

export function recordBossClear(battle) {
  const row=clearedBoss.get(battle);
  clearedBoss.delete(battle);
  const elapsed=Math.round(battle.waveTime*1000);
  if (!row || !countOf(elapsed) || (row.best && row.best<=elapsed)) return;
  row.best=elapsed;
  saveRecords();
}

export function encountered(entry) {
  if (unlocked.has(key(entry))) return true;
  if (!entry.look) return false;
  const cleared = Math.max(campaignProgress.read(),tripProgress.solo.read(),tripProgress.squad.read());
  return STATION_BOSSES.slice(0,cleared).includes(entry);
}

export function recordEnemies(enemies,boss) {
  const count = unlocked.size;
  for (const enemy of enemies || []) {
    if (recorded.has(enemy)) continue;
    const entry = enemy.kind==='boss' ? boss : enemy.monster;
    if (!entry) continue;
    const row=encounterStats(entry);
    row.seen++;
    recorded.set(enemy,row);
    records.set(key(entry),row);
    unlocked.add(key(entry));
    saveRecords();
  }
  if (unlocked.size===count) return false;
  try { localStorage.setItem(storageKey,JSON.stringify([...unlocked])); } catch {}
  return true;
}
