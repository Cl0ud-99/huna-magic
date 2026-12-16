// 结算颁奖：四位角色各自统计，奖项从中挑人；玩家操控的那位名字后标“（你）”。
import { ROLES, ROLE_ORDER } from '../roles.js';
import { GAME_TITLE } from '../config.js';
import { REWARDS } from '../campaign/content.js';
import { sticker } from './stickers.js';
import { badgeIcon } from './playerMarker.js';
import { playUiSound } from '../soundBank.js';

export const AWARD_SFX = {
  头号内鬼: 'traitor',
  自爆卡车: 'bomber',
  物理学圣剑: 'physics',
  人类高质量薄饼: 'pancake',
  全职救火队员: 'lifesaver',
};

const TRAITOR_QUOTES = {
  master: '口口声声说失手，其实早就想清理门户了吧。',
  ahdai: '好心浇水十次，九次把队友冲下悬崖。',
  ayan: '她管这叫“火力支援”，大家管这叫纵火。',
  ayuan: '手速快，误伤也快，一秒连电全队。',
};
const who = (id, me) => `${ROLES[id]?.shortName ?? '队员'}${id && id === me ? '（你）' : ''}`;
const value = (n) => Math.round(n * 10) / 10;

function awards(stats) {
  const sides = stats.solo ? [stats.playerRole] : ROLE_ORDER.filter((side) => stats[side]);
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
    { icon: '🧲', title: '物理学圣剑', winner: physics, data: `${stats[physics].cliffKills} 次悬崖击杀 · ${stats[physics].barrelKills} 次水晶炸杀`, quote: '牛顿看了都要鼓掌的悬崖推土机。' },
    last,
  ];
}

export function renderAwards(card, result, stats, onRestart, onRetry, muted = false) {
  const m = Math.floor(stats.elapsed / 60), s = Math.floor(stats.elapsed % 60);
  const me = stats.playerRole;
  const campaign=stats.mode==='campaign';
  const graduation=stats.tripTotal ? `${stats.tripTotal} 关，毕业啦！` : stats.station?'三十六关，全员毕业！':'十八关，全员毕业！';
  const title=result==='VICTORY'?(campaign?(stats.practice?'本层演练通过！':graduation):'勉强及格！'):stats.solo?'你变成纸片了！':'全员变成纸片！';
  const journey=stats.tripTotal ? `已挑战 ${stats.wave} / ${stats.tripTotal} 关` : stats.station?'六站战役':'三层完整战役';
  const progress=campaign?`${stats.station??stats.floor}-${stats.localWave} · ${stats.practice?'单层演练（非完整战役）':journey}`:`第 ${stats.wave} 波`;
  const won = result==='VICTORY';
  const rewards = [...new Set(stats.build || [])];
  card.innerHTML = `
    <div class="hm-award-head"><small>${GAME_TITLE} · ${won ? '成绩单' : '检讨书'}</small><h2>${title}</h2><p>${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')} · ${progress}</p>
      <span class="hm-stamp ${won?'pass':'fail'}">${sticker(won?'trophy':'enemy')}${won?'合格':'重写'}</span></div>
    ${campaign && rewards.length ? `<div class="hm-earned">${rewards.map(id=>`<span title="${REWARDS[id].name}">${sticker(id)}×${stats.build.filter(key=>key===id).length}</span>`).join('')}</div>` : ''}
    <div class="hm-award-grid">${awards(stats).map(award=>`<article><div>${badgeIcon(ROLES[award.winner]?.look)}</div><b>${award.title}</b><strong>${who(award.winner,me)}</strong><small>${award.data}</small><details data-sfx="${AWARD_SFX[award.title] || ''}"><summary>评语</summary><p>${award.quote}</p></details></article>`).join('')}</div>
    ${campaign && stats.linear && !stats.practice && won ? '<p>自由挑战已解锁！</p>' : ''}
    ${campaign && !stats.practice && result === 'DEFEAT' && onRetry ? '<button type="button" class="hm-restart" data-act="retry">重试本关</button>' : ''}
    <button type="button" class="hm-restart" data-act="restart">${stats.tripTotal ? '回教室' : campaign && !stats.practice ? '从头开始' : '再来一局'}</button>`;
  const isMuted = () => (typeof muted === 'function' ? muted() : !!muted);
  playUiSound('score', isMuted());
  const medalTimer = setTimeout(() => {
    if (card.isConnected && !card.closest('[hidden]')) playUiSound('medal', isMuted());
  }, 260);
  medalTimer.unref?.();
  for (const d of card.querySelectorAll('details[data-sfx]')) {
    d.addEventListener('toggle', () => {
      if (d.open && d.dataset.sfx) playUiSound(d.dataset.sfx, isMuted());
    });
  }
  card.querySelector('[data-act="retry"]')?.addEventListener('click', () => { playUiSound('retry', isMuted()); onRetry(); });
  card.querySelector('[data-act="restart"]').addEventListener('click', () => { playUiSound('retry', isMuted()); onRestart?.(); });
  if(campaign && !stats.tripTotal && stats.canPractice!==false){
    const retry=document.createElement('button');retry.type='button';retry.className='hm-restart';retry.dataset.act='retry-floor';
    retry.textContent=`第 ${stats.station??stats.floor} 站重新演练`;
    retry.addEventListener('click',()=>{ playUiSound('retry', isMuted()); onRestart?.({floor:stats.floor,practice:true}); });card.appendChild(retry);
    const note=document.createElement('p');note.textContent='演练使用固定成长，不影响战役存档。';card.appendChild(note);
  }
}
