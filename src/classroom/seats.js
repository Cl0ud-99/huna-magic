import { isStudentLook } from '../cast.js';
import { voiceChoices } from '../studio/voices.js';

export const rows = [
  ['berry', 'maodie', 'taffy', null, 'xuewang_ball', 'chili'],
  ['lubi', 'anon_school', 'fizz', 'gugugaga', null, 'doubao', 'leopard', 'melon', 'zhuzhuxia'],
  [null, 'postcoon', 'dario', 'nailong', 'laoda', 'nailong_baby', 'spring', null, 'snowbell', null],
].map(row => row.map(look => isStudentLook(look) ? look : null));

export const studentSizes = {
  berry:.86, maodie:1.04, taffy:.81, anon_school:.78, xuewang_ball:.87, chili:.84,
  fizz:.91, lubi:.82, gugugaga:.90, leopard:1.34, doubao:.94, nailong:1.22, zhuzhuxia:.78, melon:1.16,
  dario:1.12, nailong_baby:1.45, spring:.94, postcoon:1.13, laoda:1.23, snowbell:1.07,
};

export const restingPoses = {
  berry:       {lean:-.10, turn:.31, drop:.03},
  maodie:      {lean:.24, turn:-.14, drop:.17},
  taffy:       {lean:-.18, turn:-.26, drop:-.025},
  xuewang_ball:{lean:.14, turn:.27, drop:.045},
  chili:       {lean:.06, turn:-.28, drop:.09},
  lubi:        {lean:.18, turn:.09, drop:.12},
  anon_school: {lean:-.15, turn:.33, drop:-.045},
  gugugaga:    {lean:.18, turn:-.25, drop:.09},
  doubao:      {lean:.09, turn:-.21, drop:-.025},
  leopard:     {lean:-.08, turn:-.39, drop:.05},
  zhuzhuxia:   {lean:.19, turn:-.17, drop:.03},
  postcoon:    {lean:-.16, turn:.42, drop:.06},
  nailong:     {lean:.14, turn:.18, drop:.02},
  laoda:       {lean:-.11, turn:-.28, drop:.01},
  spring:      {lean:-.085, turn:-.26, drop:.04},
  snowbell:    {lean:-.12, turn:-.29, drop:.035},
};

export const seats = rows.flatMap((row, level) => row.map((id, column) => ({
  id, level, column,
  x: (column - (row.length - 1) / 2) * [1.25, 1.2, 1.32][level],
  floor: [0, 0.91, 2.11][level],
  z: -[4.5, 6.35, 8.25][level],
})));

export function chooseVoice(voices, previous, roll = Math.random) {
  const choices = voiceChoices(voices,previous);
  return choices[Math.floor(roll() * choices.length)];
}

export function assign(team, slot, id) {
  const next = team.slice();
  const previous = next.indexOf(id);
  if (previous >= 0) next[previous] = null;
  else next[slot] = id;
  const empty = next.indexOf(null);
  return {team:next, slot:previous >= 0 ? previous : empty < 0 ? slot : empty};
}
