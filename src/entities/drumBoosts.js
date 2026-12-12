// 每名同伴可有多个鼓声来源，但只取一次 25% 加速；不修改共享敌人配置。
const sources = new WeakMap();
export function addDrumBoost(enemy, priest) {
  if (!sources.has(enemy)) sources.set(enemy, new Set());
  sources.get(enemy).add(priest);
}
export function removeDrumBoost(enemy, priest) { sources.get(enemy)?.delete(priest); }
export function normalEnemySpeed(enemy) {
  const active = sources.get(enemy);
  if (!active) return enemy.cfg.speed;
  for (const priest of [...active]) priest.keepBoost(enemy);
  return enemy.cfg.speed * (active.size ? 1.25 : 1);
}
