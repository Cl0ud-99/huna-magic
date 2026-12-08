// Existing end-of-exam awards, kept separate from per-frame combat HUD work.
const NAMES = { master: '师父', ahdai: '学徒阿呆', ayan: '师姐阿焰' };
const TRAITOR_QUOTES = {
  master: '口口声声说失手，其实早就想清理门户了吧。',
  ahdai: '好心浇水十次，九次把师父冲下悬崖。',
  ayan: '她管这叫“火力支援”，大家管这叫纵火。',
};
const who = (id) => NAMES[id] ?? '师父';
const value = (n) => Math.round(n * 10) / 10;

function awards(stats) {
  const sides = Object.keys(NAMES).filter((side) => stats[side]);
  const maxBy = (fn) => sides.slice().sort((a, b) => fn(stats[b]) - fn(stats[a]))[0];
  const most = (fn) => Math.max(...sides.map((side) => fn(stats[side])));
  const traitor = maxBy((s) => s.friendlyHits * 2 + s.friendlyDamage);
  const bomb = maxBy((s) => s.selfHarmCount);
  const physics = maxBy((s) => s.cliffKills + s.barrelKills);
  const combined = (side) => side.anvilSquashes + side.sheepCount;
  const rescues = sides.reduce((n, side) => n + stats[side].revives, 0);
  const last = rescues >= 2
    ? { icon: '🧯', title: '全职救火队员', winner: maxBy((s) => s.revives), data: `${most((s) => s.revives)} 次成功拉人`, quote: '你不是来考试的，你是来上夜班的。' }
    : { icon: '🥞', title: '人类高质量薄饼', winner: maxBy(combined), data: `${most(combined)} 次压扁 / 变羊`, quote: '形状很稳定，建议直接铺在走廊。' };
  return [
    { icon: '🔪', title: '头号内鬼', winner: traitor, data: `${stats[traitor].friendlyHits} 次误伤 · ${value(stats[traitor].friendlyDamage)} 点友伤`, quote: TRAITOR_QUOTES[traitor] ?? TRAITOR_QUOTES.master },
    { icon: '💥', title: '自爆卡车', winner: bomb, data: `${stats[bomb].selfHarmCount} 次自残 / 自爆 / 自电 / 自摔`, quote: '敌方还没出手，自己已经炸成烟花。' },
    { icon: '🧲', title: '物理学圣剑', winner: physics, data: `${stats[physics].cliffKills} 次悬崖击杀 · ${stats[physics].barrelKills} 次油桶炸杀`, quote: '牛顿看了都要鼓掌的悬崖推土机。' },
    last,
  ];
}

export function renderAwards(card, result, stats, onRestart) {
  const m = Math.floor(stats.elapsed / 60), s = Math.floor(stats.elapsed % 60);
  card.innerHTML = `
    <div class="hm-award-head"><small>⚜　魔法学院考核背锅大会　⚜</small><h2>${result === 'VICTORY' ? '勉强及格！' : '全员变成纸片！'}</h2><p>本局耗时 ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}　·　第 ${stats.wave} 波</p></div>
    <div class="hm-award-grid">${awards(stats).map((a) => `<article><div>${a.icon}</div><b>${a.title}</b><strong>${who(a.winner)}</strong><small>${a.data}</small><p>“${a.quote}”</p></article>`).join('')}</div>
    <button type="button" class="hm-restart" data-act="restart">再来一局</button>`;
  card.querySelector('[data-act="restart"]').addEventListener('click', onRestart);
}
