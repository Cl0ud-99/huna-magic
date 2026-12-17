import { text, attr, flag, visible, width } from './hudDom.js';
import { rescueStatus } from './rescueStatus.js';
import { ROLES, ROLE_ORDER } from '../roles.js';
import { ULT } from '../config.js';
import { badgeIcon } from './playerMarker.js';
import { moodFace } from './moodFace.js';
import { sticker } from './stickers.js';
import { getBossPortrait, bossPortraitKey } from './bossPortrait.js';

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
    <div class="hm-wave-status"><b></b><div class="hm-wave-meta"><span class="hm-stages" aria-hidden="true">${sticker('star').repeat(5)}${sticker('enemy')}</span><span class="hm-count">${sticker('enemy')}<small role="status" aria-live="polite"></small></span></div><div class="hm-campaign-status" hidden></div></div>
  </div>
  <div class="hm-wave" role="status" aria-live="polite" aria-atomic="true" hidden><span class="hm-wave-kicker"></span><b></b><small></small><div class="hm-wave-next" hidden><span class="hm-wave-next-tag"></span><span class="hm-wave-count" aria-hidden="true"></span></div><div class="hm-wave-bar" hidden><i></i></div></div>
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

export function compactArenaStatus(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  if (!s) return '';
  if (s === '双桥蒸汽 · 引敌入圈' || s === '星印 · 亮起后站稳 1 秒' || s === '星印 · 顺青色箭头占点') return '';
  if (s.startsWith('蒸汽 · ')) return s.slice(5).replace(/ 秒/g, 's');
  const supply = s.match(/^补给炉 · 上 (\d+%)[　\s]+下 (\d+%)$/);
  if (supply) return `补给炉 ${supply[1]}/${supply[2]}`;
  if (s.startsWith('双炉补给')) return '双炉补给!';
  if (s.startsWith('星印换位')) return '星印换位';
  if (s.startsWith('星印激活')) return '星印激活!';
  const starHold = s.match(/^星印蓄能 (\d+%)$/);
  if (starHold) return `星印 ${starHold[1]}`;
  const starLeft = s.match(/^星印 · 站稳 1 秒（余 (\d+) 秒）$/);
  if (starLeft) return `星印 ${starLeft[1]}s`;
  const pinBoost = s.match(/^幸运星 · 击退 \+50% (\d+) 秒$/);
  if (pinBoost) return `幸运星 ${pinBoost[1]}s`;
  if (s.startsWith('幸运星 ')) return s.replace(/ · 引敌撞菇$/, '');
  if (s.startsWith('顺风铃 · 冲刺刷新')) return '顺风铃激活!';
  if (s.startsWith('顺风铃 ')) {
    return s
      .replace(/ · 顺箭头穿过金铃$/, '')
      .replace(/ · 风旗闪动，即将换向$/, ' · 即将换向');
  }
  if (s.startsWith('翻页 · ')) return s.replace('翻页 · ', '翻页 ').replace(/ 秒/g, 's');
  if (s.startsWith('复写笔 ')) {
    return s.replace(/ · 亮圈内施法$/, '').replace(/ · 书脊安全$/, '');
  }
  return s.replace(/ 秒/g, 's');
}

export function createCombatHUD(hud, root) {
  const find = (selector) => hud.querySelector(selector);
  const wave = find('.hm-wave'), waveKicker = wave.querySelector('.hm-wave-kicker'), waveTitle = wave.querySelector('b'), waveSub = wave.querySelector('small');
  const waveNext = wave.querySelector('.hm-wave-next'), waveNextTag = waveNext.querySelector('.hm-wave-next-tag'), waveCount = waveNext.querySelector('.hm-wave-count');
  const waveBar = wave.querySelector('.hm-wave-bar'), waveBarFill = waveBar.querySelector('i');
  const badge = find('.hm-wave-status'), badgeTitle = badge.querySelector('b'), badgeSub = badge.querySelector('small');
  const boss = find('.hm-bossbar'), bossMeter = boss.querySelector('[role="meter"]');
  const bossFill = boss.querySelector('i'), bossValue = boss.querySelector('small');
  const bossName = boss.querySelector('b');
  const bossFace = boss.querySelector('.hm-boss-face');
  const stages = badge.querySelector('.hm-stages');
  let previousBoss, previousHp, hurtUntil = 0, previousCharge = 0;
  const revive = find('.hm-revive'), reviveText = revive.querySelector('b');
  const progress = revive.querySelector('[role="progressbar"]'), progressFill = progress.querySelector('i');
  const hearts = find('.hm-hearts');
  const rows = Object.fromEntries(ROLE_ORDER.map((id) => [id, find(`[data-hero="${id}"]`)]));
  let me = null;
  let phase = 'MENU', bannerT = 0, breakTotal = 3;
  let enterParity = false, tickParity = false, lastCount = null;
  const BANNER_LEAVE_T = 0.32;

  function show(el, shown) { visible(el, shown); flag(el, 'show', shown); }
  function clearStageStars() {
    for (const icon of stages.children) flag(icon, 'just-cleared', false);
  }
  function state(next) {
    if (phase === next && next !== 'MENU') return;
    phase = next;
    bannerT = 0;
    flag(wave, 'leaving', false);
    show(wave, false);
    const inBreak = next === 'WAVE_CLEAR' || next === 'CAMP_REWARD';
    flag(badge, 'is-break', inBreak);
    if (!inBreak) {
      flag(wave, 'has-next', false);
      flag(wave, 'is-boss-next', false);
      lastCount = null;
      visible(waveNext, false);
      visible(waveBar, false);
      clearStageStars();
    } else if (next === 'CAMP_REWARD') {
      lastCount = null;
      visible(waveNext, false);
      visible(waveBar, false);
      const stageIdx = Number(stages.dataset.wave) - 1;
      clearStageStars();
      if (stageIdx >= 0 && stages.children[stageIdx]) flag(stages.children[stageIdx], 'just-cleared', true);
      text(badgeSub, '即将抽卡');
    }
    if (next !== 'PLAYING' && next !== 'WAVE_CLEAR') {
      show(boss, false);
      show(revive, false);
      flag(root, 'hm-has-boss', false);
      flag(root, 'hm-has-rescue', false);
    }
    if (next === 'MENU') {
      me = null;
      text(waveKicker, ''); text(waveTitle, ''); text(waveSub, '');
      text(waveNextTag, ''); text(waveCount, '');
      text(badgeTitle, ''); text(badgeSub, ''); text(reviveText, '');
      delete bossFace.dataset.key; delete bossFace.dataset.mood;
      attr(progress, 'aria-valuenow', 0); width(progressFill, 0);
      flag(revive, 'progressing', false);
    }
  }

  function setCountdown(step) {
    const n = Math.min(3, Math.max(1, Math.trunc(step) || 3));
    if (n === lastCount) return;
    lastCount = n;
    text(waveCount, String(n));
    for (const target of [waveCount, waveBar]) {
      flag(target, 'step-3', n === 3);
      flag(target, 'step-2', n === 2);
      flag(target, 'step-1', n === 1);
    }
    tickParity = !tickParity;
    flag(waveCount, 'tick-a', tickParity);
    flag(waveCount, 'tick-b', !tickParity);
  }

  function banner(title, sub = '', opts = {}) {
    if (phase !== 'PLAYING' && phase !== 'WAVE_CLEAR' && phase !== 'CAMP_REWARD') return;
    const kind = opts.kind ?? (phase === 'WAVE_CLEAR' ? 'clear' : phase === 'CAMP_REWARD' ? 'celebrate' : 'start');
    flag(wave, 'is-clear', kind === 'clear' || kind === 'celebrate');
    flag(wave, 'is-start', kind === 'start');
    flag(wave, 'is-boss', kind === 'boss');
    flag(wave, 'is-reinforce', kind === 'reinforce');
    flag(wave, 'has-next', kind === 'clear');
    flag(wave, 'is-boss-next', kind === 'clear' && !!opts.bossNext);
    flag(wave, 'leaving', false);
    enterParity = !enterParity;
    flag(wave, 'enter-a', enterParity);
    flag(wave, 'enter-b', !enterParity);
    const fitText = (s) => String(s ?? '').replace(/！$/u, '!');
    const kicker = opts.kicker ?? (kind === 'clear' ? '下一关' : kind === 'celebrate' ? '阶段清场' : kind === 'boss' ? '首领来袭' : kind === 'reinforce' ? '援军' : '开打!');
    text(waveKicker, fitText(kicker));
    text(waveTitle, fitText(title)); text(waveSub, fitText(sub));
    if (kind === 'clear') {
      breakTotal = Number.isFinite(opts.breakTotal) && opts.breakTotal > 0 ? opts.breakTotal : 3;
      visible(waveNext, true);
      visible(waveBar, true);
      width(waveBarFill, 100);
      const nextText = opts.nextTitle ? (opts.bossNext ? `👑 ${opts.nextTitle}` : `⚡ ${opts.nextTitle}`) : '下一关即将开始';
      text(waveNextTag, nextText);
      flag(waveNextTag, 'boss-next', !!opts.bossNext);
      lastCount = null;
      setCountdown(Math.ceil(breakTotal));
      bannerT = 0;
    } else {
      visible(waveNext, false);
      visible(waveBar, false);
      bannerT = Number.isFinite(opts.duration) && opts.duration > 0 ? opts.duration : kind === 'boss' ? 2.8 : kind === 'reinforce' ? 2.0 : 2.35;
    }
    show(wave, true);
  }

  function update(dt) {
    if ((phase !== 'PLAYING' && phase !== 'CAMP_REWARD') || bannerT <= 0) return;
    bannerT = Math.max(0, bannerT - (Number.isFinite(dt) ? Math.max(0, dt) : 0));
    if (bannerT <= BANNER_LEAVE_T) flag(wave, 'leaving', true);
    if (bannerT <= 1e-6) {
      bannerT = 0;
      flag(wave, 'leaving', false);
      show(wave, false);
    }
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
    if (stages.dataset.wave!==String(stage) || (stages.dataset.break ?? '') !== String(phase === 'WAVE_CLEAR')) {
      stages.dataset.wave = String(stage);
      stages.dataset.break = String(phase === 'WAVE_CLEAR');
      visible(stages,!!stage);
      Array.from(stages.children).forEach((icon,index)=>{
        flag(icon,'ahead',index>=stage);
        flag(icon,'now',index===stage-1);
        flag(icon,'just-cleared',phase==='WAVE_CLEAR'&&index===stage-1);
      });
    }
    text(badgeTitle, d.campaign ? `${d.waveDef?.station ?? d.campaign.floor}-${stage}${d.waveDef?.arena ? ' ' + d.waveDef.arena : ''}` : `第 ${d.wave ?? 1} 波`);
    const detail = badge.querySelector('.hm-campaign-status');
    const compact = compactArenaStatus(d.arenaStatus);
    visible(detail, !!compact);
    if (compact) {
      text(detail, compact);
      flag(detail, 'warning', /离开[红紫]圈|星轨|翻页|即将换向/.test(compact));
    } else {
      flag(detail, 'warning', false);
    }
    flag(badge, 'is-break', phase === 'WAVE_CLEAR');
    flag(badge, 'incoming', !!d.incoming && phase==='PLAYING');
    const rem = Math.max(0, d.waveBreakT ?? 0);
    const step = Math.min(3, Math.max(1, Math.ceil(rem)));
    if (phase === 'WAVE_CLEAR') {
      const total = Number.isFinite(d.waveBreakTotal) && d.waveBreakTotal > 0 ? d.waveBreakTotal : breakTotal;
      const pct = Math.max(0, Math.min(100, Math.round((rem / total) * 1000) / 10));
      width(waveBarFill, pct);
      setCountdown(step);
    }
    const leftCount = Math.max(0, Math.trunc(d.enemyCount ?? 0)) + Math.max(0, Math.trunc(d.pendingCount ?? 0));
    text(badgeSub, phase === 'WAVE_CLEAR'
      ? (rem > 0 ? `${step} 秒后下一关` : '即将开战')
      : d.incoming ? `援军 +${d.incoming} · 剩 ${leftCount} 只` : `剩 ${leftCount} 只`);
    const hasBoss = !!d.boss;
    show(boss, hasBoss); flag(root, 'hm-has-boss', hasBoss);
    if (hasBoss) {
      const max = Math.max(0, d.boss.maxHp), hp = Math.min(max, Math.max(0, d.boss.hp));
      const now = performance.now();
      if (previousBoss!==d.boss) hurtUntil = 0;
      else if (hp<previousHp) hurtUntil = now+380;
      previousBoss = d.boss;
      previousHp = hp;
      const hurt = now < hurtUntil;
      const mood = hurt ? 'shock' : d.boss.enraged ? 'rage' : d.boss.m?.studio?.face?.mode || 'angry';
      flag(boss, 'is-hurt', hurt);
      flag(boss, 'is-rage', !!d.boss.enraged);
      const pKey = bossPortraitKey(d.boss, mood) ?? `mood:${mood}`;
      if (bossFace.dataset.key !== pKey) {
        bossFace.dataset.key = pKey;
        const portrait = getBossPortrait(d.boss, mood);
        bossFace.innerHTML = portrait
          ? `<img class="hm-boss-portrait" src="${portrait}" alt="">`
          : `<svg viewBox="0 0 32 32">${moodFace(mood)}</svg>`;
      }
      bossFace.dataset.mood = mood;
      const move = d.boss.techniques?.active;
      flag(boss,'casting',!!move && !move.released);
      const charge = move && !move.released ? Math.min(100,Math.floor(100*move.time/move.duration)) : 0;
      if (charge!==previousCharge) {
        boss.style.setProperty('--charge',charge+'%');
        previousCharge=charge;
      }
      const title = d.boss.name ?? '老院长';
      const name = move ? title.split('·')[0]+' · '+move.skill.name : title+(d.boss.enraged ? ' · 狂怒' : '');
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
