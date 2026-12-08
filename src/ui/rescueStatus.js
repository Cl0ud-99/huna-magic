// Read after finishReviveFrame: reviveHeld has already been cleared, progress has not.
// allies: AI 队友列表（阿呆、阿焰）。师父倒地时提示谁在救 / 等谁；队友倒地时提示师父去拉最近的那位。
const short = (hero) => hero?.shortName ?? '队友';
const clamp01 = (v) => Math.min(1, Math.max(0, v ?? 0));
function nearest(to, list) {
  let best = null, bd = Infinity;
  for (const hero of list) {
    const d = to?.body && hero?.body ? hero.body.pos.distanceTo(to.body.pos) : 0;
    if (d < bd) { bd = d; best = hero; }
  }
  return best;
}

export function rescueStatus(player, allies = []) {
  const team = allies.filter(Boolean);
  if (!player || [player, ...team].every((hero) => hero.downed)) return null; // defeat, not an available rescue
  if (player.downed) {
    const progress = clamp01(player.reviveProgress);
    if (progress > 0) return { label: `${short(player.reviveBy)}正在救你`, progress };
    const helpers = team.filter((hero) => !hero.downed && hero.canAct?.());
    if (!helpers.length) return { label: '暂时无法救援', progress };
    return { label: `等待${short(nearest(player, helpers))}靠近`, progress };
  }
  const downed = team.filter((hero) => hero.downed);
  if (!downed.length) return null;
  const target = nearest(player, downed), name = short(target);
  const progress = clamp01(target.reviveProgress);
  if (progress > 0) {
    const by = target.reviveBy;
    return { label: !by || by === player ? `正在拉起${name}` : `${short(by)}正在拉起${name}`, progress };
  }
  if (!player.canAct?.()) return { label: '暂时无法救援', progress };
  return { label: `靠近${name}即可拉起`, progress };
}
