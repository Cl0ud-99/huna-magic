import { ISLAND, COMBAT } from './config.js';
import { signatures } from './studio/signatures.js';
import { DEFAULT_LOOKS, isStudentLook, restoreStudentLooks, studentName } from './cast.js';

export const ROLE_ORDER = ['master', 'ahdai', 'ayan', 'ayuan'];
export const MENU_ORDER = ['ahdai', 'master', 'ayan', 'ayuan'];
export { DEFAULT_LOOKS };
export const RELEASED = [
  'taffy','taffy_cat','spring','armor','dario','dario_xmas','gugugaga','maodie','maodie_maid',
  'anon','anon_school','doubao','nailong','nailong_baby','xuewang','xuewang_ball','lubi','zhuzhuxia','laoda',
  'fizz','postcoon','melon','berry','chili','leopard','snowbell',
].filter(isStudentLook);
const storageKey = 'huna-magic.studio.v1';
const spawn = (x,z) => ({ x:x*ISLAND.scale, z:z*ISLAND.scale });
const seats = {
  master: {
    voice:'player', trait:'均衡全能', hp:6, perks:{}, spawn:ISLAND.spawn,
    card:{role:'全能', rates:[3,3,2,3], habit:'近身用石头开路，偶尔尝试三连装填'},
    range:11, follow:3.4, engage:3.8, extinguish:false,
  },
  ahdai: {
    voice:'ahdai', trait:'救人 +25%', hp:COMBAT.heroHp, perks:{reviveMul:1.25}, spawn:spawn(-2.1,1.6),
    card:{role:'救援', rates:[2,3,5,3], habit:'队友着火就冲上去浇水，倒地优先拉起'},
    range:11.5, follow:3.6, engage:3.2, extinguish:true, rescueNear:7,
  },
  ayan: {
    voice:'ayan', trait:'火伤 +2', hp:4, perks:{fireBonus:2}, spawn:spawn(2.4,-2.2),
    card:{role:'近身', rates:[5,2,1,3], habit:'贴脸猛攻，注意躲开火球'},
    range:10, follow:3, engage:1.9, extinguish:false,
  },
  ayuan: {
    voice:'ayuan', trait:'冷却 −20%', hp:COMBAT.heroHp, perks:{cdMul:.8}, spawn:spawn(-2.6,-2.4),
    card:{role:'远程', rates:[3,4,2,5], habit:'站得最远，先打湿再通电'},
    range:12, follow:4.2, engage:5.2, extinguish:false,
  },
};

export function studioRole(id, look) {
  if (!RELEASED.includes(look) || !ROLE_ORDER.includes(id)) throw new RangeError('未开放的角色或位置');
  const [name, staff, ultimate, desc, color] = signatures[look];
  const seat = seats[id];
  return { ...seat, id, statsId:id, name, shortName:studentName(look,name), color, look, visual:{look},
    blurb:`${staff} · ${seat.trait} · ${ultimate}`, ult:{name:ultimate,desc},
    lines:{friendly:['{p}，小心！','这算工伤吗？'],fell:'拉我一把——',squashed:'我变成薄饼了！',hurt:['哎哟！','还能打！']},
    menuLines:[`${staff}准备好了！`, `看我的${ultimate}！`],
  };
}

export function validLineup(looks) {
  return Array.isArray(looks) && looks.length === ROLE_ORDER.length && new Set(looks).size === looks.length &&
    looks.every(look => RELEASED.includes(look));
}

export const ROLES = {};
export function setLineup(looks, save = false) {
  if (!validLineup(looks)) return false;
  ROLE_ORDER.forEach((id,index) => { ROLES[id] = studioRole(id, looks[index]); });
  if (save) {
    try { localStorage.setItem(storageKey,JSON.stringify(looks)); } catch {}
  }
  return true;
}

let saved;
try { saved = restoreStudentLooks(JSON.parse(localStorage.getItem(storageKey))); } catch {}
setLineup(validLineup(saved) ? saved : DEFAULT_LOOKS);
