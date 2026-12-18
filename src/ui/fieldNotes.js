import { fieldCard } from '../campaign/fieldGuide.js';
import { encounterStats } from './encounters.js';
import { balancedCopy } from './studentNotes.js';
import { sticker } from './stickers.js';

const sections=[
  ['info','档案','book'],['moves','招式','haste'],['counter','破招','guide'],['record','战绩','trophy'],
];
const heading=(title,icon)=>`<div class="student-note-title">${sticker(icon)}${title}</div>`;
const hint=text=>`<small class="student-advice">${balancedCopy(text)}</small>`;
const paragraph=text=>`<p>${balancedCopy(text)}</p>`;
const fact=(icon,text)=>`<span>${sticker(icon)}${text}</span>`;

export function fieldTabs() {
  return `<div class="student-file field-file">
    <div class="student-tabs" role="group" aria-label="敌人资料">
      ${sections.map(([id,name,icon])=>`<button data-field="${id}">${sticker(icon)}${name}</button>`).join('')}
    </div>
    <div class="student-notes" aria-live="polite"></div>
  </div>`;
}

export function fieldNotes(entry,section,index) {
  const card=fieldCard(entry);
  const boss=!!entry.look;
  if (section==='record') {
    const {seen,defeated,best}=encounterStats(entry);
    const score=best ? `${(best/1000).toFixed(2)} 秒`:'待挑战';
    return `${heading(boss?'首领挑战簿':'小队讨伐簿','trophy')}
      <div class="field-counts">遭遇 <b>${seen}</b> 次　击败 <b>${defeated}</b> 次</div>
      ${boss?paragraph('最快清场　'+score):paragraph(card.location)}
      ${hint(boss?'计时从首领登场到本关清场，含演练。':'按每只入场的怪物计数，含援军和召唤物。')}`;
  }
  if (section==='counter') {
    return heading(boss?'反击时机':'躲招笔记','guide')+paragraph(card.counter)+hint(boss?entry.hint:card.location);
  }
  if (section==='moves') {
    const move=card.moves[index];
    const multi=card.moves.length>1;
    const title=`<b>${move.name}</b>`;
    const info=move.skill?'普通 1 点 · 狂怒 2 点':boss?'主招':card.damage?`伤害 ${card.damage} 点`:'辅助招式';
    return `<div class="field-move">
      ${multi?'<button data-cycle="-1" aria-label="上一招">‹</button>':''}
      ${title}${multi?`<small>${index+1} / ${card.moves.length}</small><button data-cycle="1" aria-label="下一招">›</button>`:''}
    </div>${paragraph(move.detail)}${hint([move.wind?`蓄力 ${Number(move.wind.toFixed(2))} 秒`:'',info].filter(Boolean).join(' · '))}`;
  }
  const facts=boss?[fact('heart',`单人 ${card.hp}`),fact('group',`四人 ${card.teamHp}`)]:
    [fact('heart',card.hp),fact('mobility',`${card.speed} 米/秒`),fact('haste',card.damage?`出招 ${card.damage} 点`:'辅助')];
  return `<div class="field-facts">${facts.join('')}</div>
    ${paragraph(card.trait)}
    <div class="field-footer"><span class="field-danger" aria-label="危险度 ${card.danger} 星">${sticker('star').repeat(card.danger)}</span>
    ${hint(card.location)}</div>`;
}
