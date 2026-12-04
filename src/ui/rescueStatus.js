// Read after finishReviveFrame: reviveHeld has already been cleared, progress has not.
export function rescueStatus(player, ai) {
  if (player?.downed && ai?.downed) return null; // defeat, not an available rescue
  const target = player?.downed ? player : ai?.downed ? ai : null;
  if (!target) return null;
  const helper = target === player ? ai : player;
  const progress = Math.min(1, Math.max(0, target.reviveProgress ?? 0));
  const canHelp = !!helper?.canAct?.();
  const inReach = !!target.canRevive(helper);
  let label;
  if (!canHelp) label = '暂时无法救援';
  else if (progress > 0) label = target === player ? '阿呆正在救你' : '正在拉起阿呆';
  else if (target === player) label = '等待阿呆靠近';
  else label = inReach ? '按住空格拉起阿呆' : '靠近阿呆';
  return { label, progress };
}
