import { ULT } from '../config.js';
import { ratingNames } from '../studentProfiles.js';
import { label } from '../keybinds.js';
import { sticker } from './stickers.js';
import { ultIcon } from './ultIcons.js';

export const studentTabs = [['stats','属性','heart'],['talent','天赋','star'],['ultimate','大招','haste']];

const words = typeof Intl.Segmenter==='function' ? new Intl.Segmenter('zh-CN',{granularity:'word'}) : null;
export function balancedCopy(text) {
  return text.split(/(\d+(?:\.\d+)?\s*(?:%|米|秒|心|名|层|个|点|块))/g).map((part,index)=>{
    if (index%2) return `<span>${part}</span>`;
    if (!words) return part;
    return Array.from(words.segment(part),({segment})=>segment.length>1 ? `<span>${segment}</span>` : segment).join('');
  }).join('');
}

export function hearts(hp) {
  return `<span class="student-hearts" aria-label="生命 ${hp} 心">${sticker('heart').repeat(hp)}</span>`;
}

function stats(role) {
  const {hp,speed,perks,card}=role;
  const bonus = perks.fireBonus ? `火伤 +${perks.fireBonus}` :
    perks.reviveMul ? `救人 +${Math.round(100*(perks.reviveMul-1))}%` :
    perks.cdMul ? `冷却 −${Math.round(100*(1-perks.cdMul))}%` : role.staff;
  const bars=card.rates.map((value,index)=>{
    const stars=Array.from({length:5},(_,step)=>`<i class="${step<value?'filled':''}">${sticker('star')}</i>`).join('');
    return `<div aria-label="${ratingNames[index]} ${value} 星">${ratingNames[index]}<span>${stars}</span></div>`;
  });
  return `<div class="student-facts">${hearts(hp)}<b>${speed} 米/秒</b><em>${bonus}</em></div>
    <div class="student-ratings">${bars.join('')}</div>`;
}

export function studentNotes(role,tab) {
  if (tab==='stats') return stats(role);
  if (tab==='talent') return `<div class="student-note-title">${sticker('star')}${role.trait}<small>被动</small></div>
    <p>${balancedCopy(role.talent.detail)}</p><small class="student-advice">${balancedCopy(role.card.habit)}</small>`;
  return `<div class="student-note-title">${ultIcon(role.look)}${role.ult.name}<kbd>${label('ult')}</kbd></div>
    <p>${balancedCopy(role.ult.desc)}</p><small class="student-advice"><span>攒满 ${ULT.max} 点释放</span> · <span>每点伤害 +${ULT.perDamage}</span> · <span>救起队友 +${ULT.perRevive}</span></small>`;
}
