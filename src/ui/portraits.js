import { isBossLook } from '../cast.js';
import { RELEASED } from '../roles.js';

const looks = new Set(RELEASED);
const urls = new Map();

export function portraitUrl(look, mood) {
  if (typeof document==='undefined' || (!looks.has(look) && !isBossLook(look))) return null;
  const id = mood ? `${look}-${mood}` : look;
  if (!urls.has(id)) urls.set(id,new URL(`./portraits/${id}.webp`,import.meta.url).href);
  return urls.get(id);
}
