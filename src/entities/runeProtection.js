// 受益者只保存弱引用键；多来源共用一次护符，既不叠减伤也不积存额外次数。
const sources = new WeakMap();
export function addRuneProtection(enemy, warden) {
  if (!sources.has(enemy)) sources.set(enemy, new Set());
  sources.get(enemy).add(warden);
}
export function removeRuneProtection(enemy, warden) {
  const active = sources.get(enemy);
  active?.delete(warden);
  if (active?.size === 0) sources.delete(enemy);
}
// 在 Enemy.onHit 的子类 modifyDamage 之后调用，不拦截 hit 的元素、控制、冲量流程。
export function modifyRuneDamage(enemy, hit, dmg) {
  if (!Number.isFinite(dmg) || dmg <= 0) return dmg;
  const active = sources.get(enemy);
  if (!active) return dmg;
  // 即使受益者比来源先行动，也必须即时剔除受控、死亡、离圈或到期来源。
  for (const warden of [...active]) warden.keepProtection(enemy);
  if (!active.size) return dmg;
  for (const warden of [...active]) warden.dropProtection(enemy);
  return Math.min(dmg, Math.max(1, dmg - 1));
}
