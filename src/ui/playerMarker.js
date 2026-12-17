import { moodFace } from './moodFace.js';
import { dropShell } from './liquidBubble.js';
import { getStudentPortrait } from './bossPortrait.js';

export const MARKER_HEIGHT = 39;
export const MARKER_GAP = 5;
export const MARKER_LIFT = MARKER_HEIGHT + MARKER_GAP;

const ink = '#30213f';
const cream = '#fff9de';
const paint = (color, path) => `<path fill="${color}" stroke="none" d="${path}"/>`;
const outline = (color, path) => `<path fill="${color}" d="${path}"/>`;
const line = (path, color=ink, width=2) => `<path fill="none" stroke="${color}" stroke-width="${width}" d="${path}"/>`;
const dot = (east, south, radius, color, edge=ink) => `<circle cx="${east}" cy="${south}" r="${radius}" fill="${color}" stroke="${edge}"/>`;
const shine = (east,south) => dot(east,south,1.6,'white','none');

const designs = {
  taffy: ['#ffc6df',
    outline('#f5769f','M2 12H30V19H2Z') +
    outline('#ffb442','M3 16C3 9 8 6 16 10C24 6 29 9 29 16C29 24 20 27 16 20C12 27 3 24 3 16Z') +
    dot(10,16,4.6,'#43ccf4') + dot(22,16,4.6,'#43ccf4') + shine(9,15) + shine(21,15)],
  spring: ['#e4cbff',
    outline('#ffb339','M8 26L7 20Q1 16 4 12Q6 10 10 14V6Q10 2 14 4L16 9V4Q19 0 22 5V9Q25 5 27 9L26 19L23 23L24 27L9 29Z') +
    line('M16 9V12M22 9V12M8 23L23 22') +
    outline('#d76bee','M13 17L18 12L23 17L18 22Z') + shine(17,16)],
  gugugaga: ['#bbf6f7',
    outline('#ffb532','M10 10Q12 3 20 5L18 11M20 16L28 9Q32 15 28 23Z') +
    outline('#40bde8','M2 16C7 5 20 5 24 16C19 27 7 27 2 16Z') +
    paint(cream,'M5 18Q14 21 22 16Q16 28 5 18') + dot(9,15,2,ink,'none') + line('M16 12Q20 16 16 20')],
  maodie: ['#ffdc8d',
    dot(6,13,3.7,'#ff878a') + dot(15,8,4,'#ff878a') + dot(25,12,3.8,'#ff878a') +
    outline('#ff728d','M7 22Q14 8 23 19Q31 30 17 26Q3 31 7 22Z') + shine(13,20)],
  anon_school: ['#fcd8ff',
    outline('#ff578e','M19 19Q23 24 17 24C15 32 4 29 3 22Q2 16 8 16Q8 10 14 13L23 3L29 5L25 11L22 11L17 17Z') +
    line('M12 20L24 7') + outline(cream,'M8 19L14 25L18 21L12 15Z') + line('M7 22L10 25') +
    paint('#7842b9','M3 8L6 7L7 3L9 6L13 6L10 9L10 12L7 10L4 12L5 9Z')],
  doubao: ['#bbdfff',
    outline('#f7fcff','M3 15Q3 5 16 5T29 15Q29 25 15 24L7 28L8 22Q3 20 3 15Z') +
    dot(10,15,2.1,'#3d6bf3','none') + dot(16,15,2.1,'#3d6bf3','none') + dot(22,15,2.1,'#3d6bf3','none')],
  nailong: ['#ffea88',
    outline('#ffc371','M17 18L12 16L21 4Q24 1 27 5L27 8Z') +
    outline('#ff5344','M4 16Q10 7 19 14Q25 18 22 27Z') +
    outline('#ff8457','M3 16Q3 13 6 14L24 24Q26 27 22 29L3 19Z') + line('M11 14L14 14','white',2.4)],
  xuewang_ball: ['#9df8f4',
    outline('#f85952','M8 11L6 4L12 7L16 2L20 7L26 4L24 11Z') +
    outline('#f4ffff','M6 12H26L23 27Q16 30 9 27Z') + line('M5 12H27') +
    dot(16,20,5.3,'#ffde41') + line('M13 19L16 20L18 17M16 20L17 23','#fffde6',1.7)],
  lubi: ['#ffcde4',
    outline('#ff6c93','M3 12Q0 3 12 4L10 11ZM20 4Q31 2 29 12L22 11Z') +
    line('M10 25L8 28M22 25L24 28',ink,3) + dot(16,17,10.7,cream) + line('M16 10V22',ink,2.8) + dot(16,17,2.2,'#ff5781','none')],
  zhuzhuxia: ['#ffdf97',
    outline(cream,'M15 19L19 16L28 25Q29 29 25 29Z') + dot(13,13,10.7,'#ff4d54') +
    line('M14 13Q10 10 9 15C8 21 20 20 20 12C20 6 13 4 8 8',cream,2.9)],
  laoda: ['#ceb6ff',
    dot(16,16,12.6,'#ff862b') + line('M8 6L24 26M6 24L26 8M4 13Q17 16 19 28M13 4Q15 16 28 19',ink,1.8) + shine(9,10)],
  postcoon: ['#b0f4db',
    outline('#ffdd73','M20 11H28Q31 22 21 23H19V19Q26 20 25 15H20Z') +
    outline('#ffad25','M6 11H23V26Q14 30 6 26Z') + line('M11 16V23M17 16V23','#fff7aa',2.4) +
    outline(cream,'M5 13Q0 8 7 6Q10 1 15 5Q23 1 24 8Q28 13 20 13Q14 10 13 16Q9 19 8 13Z')],
  berry: ['#ffdeea',
    outline('#ffb55e','M4 14L28 11V25L4 27Z') + line('M5 21L27 19','#e84767',3) +
    outline(cream,'M3 13L19 8L28 11V16Q26 20 22 16Q19 13 16 17Q12 21 9 17Q5 15 3 18Z') +
    dot(17,8,5.3,'#ff4156') + line('M15 3L18 5L22 3','#37804b',2.8) + shine(15,8)],
  chili: ['#ffe09a',
    outline('#ff4934','M3 24Q14 23 16 9Q26 5 28 14C26 24 13 31 3 24Z') +
    outline('#72d34e','M14 10Q15 6 21 6L22 2L26 3L25 7Q30 9 28 15L22 11L20 14L19 10Z') + line('M18 16L15 20','#ffce6d',2.6)],
  leopard: ['#a1e0ff',
    dot(8,9,5,'#cbd5ea') + dot(24,9,5,'#cbd5ea') +
    outline('#f1fbff','M4 18C5 3 27 3 28 18C31 31 1 31 4 18Z') +
    line('M11 10L12 12M16 8V10M21 10L20 12M5 19L7 20M27 19L25 20','#687196',2.7) +
    dot(11,17,1.9,ink,'none') + dot(21,17,1.9,ink,'none') + outline('#ffa5ae','M14 21H18L16 23Z')],
  snowbell: ['#acf7ee',
    outline('#762e4e','M6 14Q2 7 6 2Q11 3 12 10H20Q22 3 27 2Q30 8 26 14Q31 28 16 29Q1 28 6 14Z') +
    outline('#ffe0bd','M6 18L13 11Q17 17 26 16Q28 27 16 28Q5 27 6 18Z') +
    line('M11 20V21M21 20V21') + line('M13 8L17 13','#60ecd9',3) + dot(7,11,3,'#ffd44d')],
};

const fallback = ['#ffefa0',outline('#ffab36','M16 3L20 11L29 13L22 20L24 28L16 24L8 28L10 20L3 13L12 11Z')];
function lookHash(look) {
  let h = 2166136261;
  for (let i = 0; i < look.length; i += 1) {
    h ^= look.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function headMotion(key) {
  const hash = lookHash(key);
  const duration = (2.5 + (hash % 9) * 0.1).toFixed(1);
  const delay = (-((hash % 31) * 0.1)).toFixed(1);
  return `--sway-t:${duration}s;--sway-d:${delay}s`;
}

export function enemyBadge({look,floor,slot}) {
  if (look) return badgeIcon(look);
  const sheet = new URL(`./enemyHeads/${floor}.webp`,import.meta.url).href;
  const position = `${slot%7/6*100}% ${Math.floor(slot/7)*100}%`;
  return `<i class="hm-badge hm-avatar-head sugar-enemy-head" aria-hidden="true" style="${headMotion(floor+'.'+slot)};background-image:url('${sheet}');background-position:${position}"></i>`;
}

export function badgeIcon(look) {
  const portrait = look ? getStudentPortrait(look) : null;
  if (portrait) {
    return `<img class="hm-badge hm-avatar-head" data-look="${look}" src="${portrait}" style="${headMotion(look)}" alt="" draggable="false">`;
  }
  const [tint,icon] = Object.hasOwn(designs,look) ? designs[look] : fallback;
  return `<svg class="hm-badge" viewBox="0 0 36 36" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="18" r="16.5" fill="${tint}"/><g transform="translate(2 2)">${icon}</g></svg>`;
}

export function playerMarker(look, mode='neutral') {
  const known = Object.hasOwn(designs,look);
  const [tint,icon] = known ? designs[look] : fallback;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 50" width="60" height="${MARKER_HEIGHT}" fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.25">
    ${dropShell('hm-syrup-'+(known ? look : 'fallback'))}
    <circle cx="21" cy="21" r="16.2" stroke="${cream}" stroke-width="2" fill="${tint}"/>
    <g transform="translate(5 5)">${icon}</g>
    <circle cx="55" cy="21" r="16.2" fill="${cream}" stroke-width="1.8"/>
    <g class="hm-mood" transform="translate(39 5)">${moodFace(mode)}</g>
  </svg>`;
}

export function syncPlayerMarker(marker, actor) {
  const model = actor.visual?.m;
  const look = actor.role?.look ?? model?.face?.look ?? '';
  const mode = model?.face?.mode ?? 'neutral';
  if (marker.dataset.look !== look) {
    marker.dataset.look = look;
    marker.innerHTML = playerMarker(look,mode);
  } else if (marker.dataset.mood !== mode) {
    marker.querySelector('.hm-mood').innerHTML = moodFace(mode);
  }
  if (marker.dataset.mood !== mode) marker.dataset.mood = mode;
  const phase = model?.rig?.state?.blinkPhase;
  marker.classList.toggle('blink', (mode==='neutral' || mode==='talk') && phase>.2 && phase<.8);
}
