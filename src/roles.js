import { ISLAND } from './config.js';
import { studentProfiles } from './studentProfiles.js';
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
    voice:'player', spawn:ISLAND.spawn,
    range:11, follow:3.4, engage:3.8, extinguish:false,
  },
  ahdai: {
    voice:'ahdai', spawn:spawn(-2.1,1.6),
    range:11.5, follow:3.6, engage:3.2, extinguish:true, rescueNear:7,
  },
  ayan: {
    voice:'ayan', spawn:spawn(2.4,-2.2),
    range:10, follow:3, engage:1.9, extinguish:false,
  },
  ayuan: {
    voice:'ayuan', spawn:spawn(-2.6,-2.4),
    range:12, follow:4.2, engage:5.2, extinguish:false,
  },
};

export function studioRole(id, look) {
  if (!RELEASED.includes(look) || !ROLE_ORDER.includes(id)) throw new RangeError('未开放的角色或位置');
  const [name, staff, ultimate, desc, color] = signatures[look];
  const profile = studentProfiles[look];
  return { ...seats[id], ...profile, perks:{...profile.perks}, id, statsId:id, name, shortName:studentName(look,name), color, look, visual:{look},
    staff, blurb:`${staff} · ${profile.trait} · ${ultimate}`, ult:{name:ultimate,desc},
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
