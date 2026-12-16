import { text, attr, flag, visible, width } from './hudDom.js';
import { rescueStatus } from './rescueStatus.js';
import { ROLES, ROLE_ORDER } from '../roles.js';
import { ULT } from '../config.js';
import { badgeIcon } from './playerMarker.js';
import { moodFace } from './moodFace.js';
import { sticker } from './stickers.js';

// 四人队伍栏：圆章（外圈是大招能量环）+ 名字 + 一排心形血格。玩家操控的那位排第一并高亮（.me），其余按角色表顺序
const heartRow = (id) => {
  const r = ROLES[id];
  return `<div data-hero="${id}" role="meter" aria-label="${r.shortName}生命值" aria-valuemin="0">`
    + '<i class="hm-medal" aria-hidden="true"><span></span><b></b></i>'
    + `<div class="hm-hero-tag" aria-hidden="true"><b>${r.shortName}</b><em class="hm-pips"></em></div></div>`;
};

export const COMBAT_HUD = `
  <div class="hm-vitals">
    <div class="hm-hearts">${ROLE_ORDER.map(heartRow).join('')}</div>
    <div class="hm-wave-status"><b></b><span class="hm-stages" aria-hidden="true">${sticker('star').repeat(5)}${sticker('enemy')}</span><small role="status" aria-live="polite"></small><div class="hm-campaign-status" hidden></div></div>
  </div>
  <div class="hm-wave" role="status" aria-live="polite" aria-atomic="true" hidden><b></b><small></small></div>
  <div class="hm-bossbar" hidden>
    <span class="hm-boss-face" aria-hidden="true"></span><b>老院长</b><div role="meter" aria-label="老院长生命值" aria-valuemin="0"><i></i></div><small aria-hidden="true"></small>
  </div>
  <div class="hm-revive" role="status" aria-live="polite" aria-atomic="true" hidden>
    <b></b><div class="hm-revive-progress" role="progressbar" aria-label="救援进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
  </div>`;

function health(row, hero) {
  visible(row, !!hero);
  if (!hero) return;
  const max = Math.max(0, hero.maxHp), hp = Math.min(max, Math.max(0, hero.hp));
  const filled = Math.ceil(hp);
  // 石甲护盾：心形后面多一格盾牌，盾里的填充随剩余时间往下掉（--s）
  const sh = !hero.downed && (hero.shield ?? 0) > 0 ? 1 : 0;
  const total = Math.ceil(max), pips = row.querySelector('.hm-pips'), key = `${filled}/${total}/${sh}`;
  if (pips.dataset.k !== key) {
    pips.dataset.k = key;
    pips.innerHTML = '<i class="on"></i>'.repeat(filled) + '<i></i>'.repeat(Math.max(0, total - filled)) + (sh ? '<i class="shield"></i>' : '');
  }
  const s = sh ? String(Math.round(Math.min(1, Math.max(0, (hero.shieldT ?? 0) / (hero.shieldDur || 1))) * 100)) : '';
  if (row.style.getPropertyValue('--s') !== s) row.style.setProperty('--s', s);
  flag(row, 'shield-low', sh === 1 && (hero.shieldT ?? 0) < 1.5);
  const e = String(Math.round(Math.min(1, Math.max(0, (hero.energy ?? 0) / ULT.max)) * 100));
  if (row.style.getPropertyValue('--e') !== e) row.style.setProperty('--e', e);
  flag(row, 'down', hero.downed);
  attr(row, 'aria-valuemax', max);
  attr(row, 'aria-valuenow', hp);
  attr(row, 'aria-valuetext', `${hp} / ${max}${sh ? '，石甲护盾 1 格' : ''}${hero.downed ? '，倒地，等待救援' : ''}`);
}

export function createCombatHUD(hud, root) {
  const find = (selector) => hud.querySelector(selector);
  const wave = find('.hm-wave'), waveTitle = wave.querySelector('b'), waveSub = wave.querySelector('small');
  const badge = find('.hm-wave-status'), badgeTitle = badge.querySelector('b'), badgeSub = badge.querySelector('small');
  const boss = find('.hm-bossbar'), bossMeter = boss.querySelector('[role="meter"]');
  const bossFill = boss.querySelector('i'), bossValue = boss.querySelector('small');
  const bossName = boss.querySelector('b');
  const bossFace = boss.querySelector('.hm-boss-face');
  const stages = badge.querySelector('.hm-stages');
  let previousBoss, previousHp, hurtUntil = 0;
  const revive = find('.hm-revive'), reviveText = revive.querySelector('b');
  const progress = revive.querySelector('[role="progressbar"]'), progressFill = progress.querySelector('i');
  const hearts = find('.hm-hearts');
  const rows = Object.fromEntries(ROLE_ORDER.map((id) => [id, find(`[data-hero="${id}"]`)]));
  let me = null;
  let phase = 'MENU', bannerT = 0;

  function show(el, shown) { visible(el, shown); flag(el, 'show', shown); }
  function state(next) {
    if (phase === next && next !== 'MENU') return;
    phase = next;
    bannerT = 0;
    show(wave, false);
    if (next !== 'PLAYING' && next !== 'WAVE_CLEAR') {
      show(boss, false);
      show(revive, false);
      flag(root, 'hm-has-boss', false);
      flag(root, 'hm-has-rescue', false);
    }
    if (next === 'MENU') {
      me = null;
      text(waveTitle, ''); text(waveSub, '');
      text(badgeTitle, ''); text(badgeSub, ''); text(reviveText, '');
      attr(progress, 'aria-valuenow', 0); width(progressFill, 0);
      flag(revive, 'progressing', false);
    }
  }

  function banner(title, sub = '') {
    if (phase !== 'PLAYING' && phase !== 'WAVE_CLEAR') return;
    text(waveTitle, title); text(waveSub, sub);
    bannerT = phase === 'PLAYING' ? 2.2 : 0;
    show(wave, true);
  }

  function update(dt) {
    if (phase !== 'PLAYING' || bannerT <= 0) return;
    bannerT = Math.max(0, bannerT - (Number.isFinite(dt) ? Math.max(0, dt) : 0));
    if (bannerT <= 1e-6) { bannerT = 0; show(wave, false); }
  }

  function updateHUD(d) {
    if (phase !== 'PLAYING' && phase !== 'WAVE_CLEAR') return;
    const allies = d.allies ?? [];
    const heroes = [d.player, ...allies].filter(Boolean);
    const meId = d.player?.statsId ?? 'master';
    if (meId !== me) {
      me = meId;
      for (const { statsId: id, seat, shortName, visual } of heroes) {
        hearts.appendChild(rows[id]);
        flag(rows[id], 'me', id === meId);
        attr(rows[id], 'data-seat', seat);
        text(rows[id].querySelector('.hm-medal b'), seat);
        rows[id].querySelector('.hm-medal span').innerHTML = badgeIcon(visual?.m?.face?.look || ROLES[id].look);
        const name = shortName ?? ROLES[id].shortName;
        text(rows[id].querySelector('.hm-hero-tag b'),name);
        attr(rows[id], 'aria-label', `${seat}号 ${name}${id === meId ? '（你）' : ''}生命值`);
      }
    }
    for (const id of ROLE_ORDER) health(rows[id], heroes.find((h) => h.statsId === id));
    const stage = d.campaign?.localWave;
    if (stages.dataset.wave!==String(stage)) {
      stages.dataset.wave = String(stage);
      visible(stages,!!stage);
      Array.from(stages.children).forEach((icon,index)=>{
        flag(icon,'ahead',index>=stage);
        flag(icon,'now',index===stage-1);
      });
    }
    text(badgeTitle, d.campaign ? `${d.waveDef?.station??d.campaign.floor}-${stage} ${d.waveDef?.arena ?? ''}${d.campaign.practice?' · 演练':''}` : `第 ${d.wave ?? 1} 波`);
    const detail=badge.querySelector('.hm-campaign-status');
    visible(detail,!!d.arenaStatus);
    if(d.arenaStatus){
      text(detail,d.arenaStatus);
      flag(detail,'warning',/离开[红紫]圈|星轨/.test(d.arenaStatus));
    }
    text(badgeSub, phase === 'WAVE_CLEAR'
      ? `${Math.ceil(Math.max(0, d.waveBreakT ?? 0))} 秒后下一波`
      : `剩 ${Math.max(0, Math.trunc(d.enemyCount ?? 0))} 只${d.pendingCount ? ` · 待入场 ${d.pendingCount}` : ''}${d.waveDef?.difficulty ? ' · '+d.waveDef.difficulty : ''}`);
    const hasBoss = !!d.boss;
    show(boss, hasBoss); flag(root, 'hm-has-boss', hasBoss);
    if (hasBoss) {
      const max = Math.max(0, d.boss.maxHp), hp = Math.min(max, Math.max(0, d.boss.hp));
      const now = performance.now();
      if (previousBoss!==d.boss) hurtUntil = 0;
      else if (hp<previousHp) hurtUntil = now+380;
      previousBoss = d.boss;
      previousHp = hp;
      const mood = now<hurtUntil ? 'shock' : d.boss.enraged ? 'rage' : d.boss.m?.studio?.face?.mode || 'angry';
      if (bossFace.dataset.mood!==mood) {
        bossFace.dataset.mood = mood;
        bossFace.innerHTML = `<svg viewBox="0 0 32 32">${moodFace(mood)}</svg>`;
      }
      const name = (d.boss.name ?? '老院长') + (d.boss.enraged ? ' · 狂怒' : ''); // 精英怪也用这条大血条
      text(bossName, name); attr(bossMeter, 'aria-label', `${name}生命值`);
      width(bossFill, max > 0 ? Math.round(hp / max * 10000) / 100 : 0);
      text(bossValue, `${hp} / ${max}`);
      attr(bossMeter, 'aria-valuemax', max); attr(bossMeter, 'aria-valuenow', hp);
      attr(bossMeter, 'aria-valuetext', `${hp} / ${max}`);
    }
    const status = rescueStatus(d.player, allies);
    show(revive, !!status); flag(root, 'hm-has-rescue', !!status);
    if (status) {
      const percent = Math.round(status.progress * 100);
      text(reviveText, status.label);
      attr(progress, 'aria-valuenow', percent);
      width(progressFill, percent);
      flag(revive, 'progressing', status.progress > 0);
    }
  }

  return { state, banner, update, updateHUD };
}
