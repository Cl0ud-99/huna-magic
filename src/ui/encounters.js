import { campaignProgress } from '../campaign/checkpoint.js';
import { tripProgress } from '../classroom/trip.js';
import { STATION_BOSSES } from '../cast.js';

const storageKey = 'huna.encounters.v1';
const recorded = new WeakSet();
const unlocked = new Set();
try {
  const entries = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(entries)) for (const entry of entries) unlocked.add(entry);
} catch {}
const key = entry=>entry.look || `${entry.floor}.${entry.slot}`;

export function encountered(entry) {
  const cleared = Math.max(campaignProgress.read(),tripProgress.solo.read(),tripProgress.squad.read());
  return unlocked.has(key(entry)) || !!entry.look && STATION_BOSSES.slice(0,cleared).includes(entry);
}

export function recordEnemies(enemies,boss) {
  const count = unlocked.size;
  for (const enemy of enemies || []) {
    if (recorded.has(enemy)) continue;
    const entry = enemy.kind==='boss' ? boss : enemy.monster;
    if (!entry) continue;
    recorded.add(enemy);
    unlocked.add(key(entry));
  }
  if (unlocked.size===count) return false;
  try { localStorage.setItem(storageKey,JSON.stringify([...unlocked])); } catch {}
  return true;
}
