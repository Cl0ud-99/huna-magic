const star = '<path fill="#ffdb47" d="M24 3 30 16 44 18 34 28 36 42 24 35 12 42 14 28 4 18 18 16Z"/><path stroke="white" d="m13 21 7-1 3-6"/>';
const heart = '<path fill="#ff7887" d="M24 42C11 32 3 26 3 16 3 4 18 1 24 13 30 1 45 4 45 16 45 26 37 32 24 42Z"/><path stroke="white" d="M9 16Q10 11 15 12"/>';
const icons = {
  pause:'<rect x="9" y="6" width="11" height="36" rx="4" fill="#ffb133"/><rect x="28" y="6" width="11" height="36" rx="4" fill="#ffb133"/><path d="M14 12v7M33 12v7" stroke="white"/>',
  silent:'<path fill="#ffc29e" d="M4 19H13L25 8V40L13 29H4Z"/><path d="m32 18 12 12m-12 0 12-12" stroke="#d33452" stroke-width="5"/>',
  star,heart,
  hat:'<path fill="#aa8af5" d="M8 32Q17 25 20 9L40 4 32 15 39 31Q47 30 46 36C44 45 2 46 2 35Q2 30 8 32Z"/><path fill="#ffb841" d="m13 25 21-4 4 8Q27 35 9 32Z"/><path stroke="white" d="m21 19 3-7 5-1M8 37h5"/><g transform="translate(-3 2) scale(.45)">'+star+'</g>',
  group:['#88dfcf','#ae9af9','#ffa7b8','#ffdb46'].map((shade,index)=>`<g transform="translate(${[15,3,24,13][index]} ${[3,13,13,22][index]})"><rect width="21" height="20" rx="9" fill="${shade}"/><path d="M7 9v2m7-2v2"/><path stroke="white" d="M6 5h2"/></g>`).join(''),
  book:'<path fill="#7d83ed" d="m4 10 20 4 20-4 2 31-22 2L2 41Z"/><path fill="#fff8d9" d="M5 6Q14 3 24 10 34 3 43 6V36Q32 33 24 40 16 33 5 36ZM24 10V40"/><path d="M30 15 38 13M30 22 38 20"/><path fill="#ff807d" d="M31 6 37 5V16L34 14 31 17Z"/><g transform="translate(6 13) scale(.36)" stroke-width="5">'+star+'</g>',
  music:'<rect x="3" y="12" width="42" height="31" rx="7" fill="#fc8d87"/><circle cx="20" cy="24" r="16" fill="#574873"/><circle cx="20" cy="24" r="7" fill="#ffe059"/><path stroke="white" d="M10 21Q11 16 16 15"/><path fill="#74e1d5" d="m36 3 9 2-3 22-9 6-4-5 7-5Z"/>',
  settings:'<path fill="#a5def8" d="M19 4H29L31 10 36 12 42 12 46 21 41 25 40 29 42 35 34 42 28 39H20L14 42 6 35 8 29 7 25 2 21 6 12 12 12 17 10Z"/><circle cx="24" cy="24" r="8" fill="#fff2b8"/><path stroke="white" d="M12 20 15 16M21 9H26"/>',
  guide:'<circle fill="#9de8cd" cx="24" cy="24" r="20"/><path d="M16 18C16 6 39 10 30 21L24 26V28M24 34V35" stroke-width="5"/><path stroke="white" d="M10 16 14 11"/>',
  bell:'<circle cx="23" cy="36" r="8" fill="#ff8f53"/><circle cx="24" cy="8" r="5" fill="#ffeb93"/><path fill="#ffd040" d="M4 34Q12 27 10 21C10 4 38 4 38 21Q37 29 44 34V37H4Z"/><path d="M12 31H36"/><path stroke="white" d="M17 23Q16 17 22 15"/>',
  plane:'<path fill="#fffdf4" d="M3 19 44 6 19 28Z"/><path fill="#8fd7ff" d="M19 28 44 6 25 32Z"/><path fill="#ffcb4b" d="M19 28 22 41 29 34Z"/><path fill="#d9f3ff" d="M25 32 44 6 37 40Z"/><path stroke="white" d="m14 19 16-5"/><path d="M4 35Q10 34 14 30"/>',
  enemy:'<path fill="#ffae53" d="M8 23Q1 15 5 5L20 15H28L43 5Q47 15 40 23Z"/><path fill="#c6a0fa" d="M5 29Q5 12 24 12T43 29Q43 42 24 42T5 29Z"/><path d="m12 22 7 3v3m17-6-7 3v3"/><path fill="white" d="M20 34H29L26 39Z"/>',
  trophy:'<path fill="#ffab4e" d="M15 11H3Q2 28 18 28H30Q46 28 45 11H33ZM21 27 18 38H12V44H36V38H30L27 27Z"/><path fill="#ffde59" d="M10 4H38Q39 32 24 32T10 4Z"/><g transform="translate(15 8) scale(.38)" stroke-width="6">'+star+'</g>',
  haste:'<path fill="#ffda45" d="M25 3H40L27 20H42L12 45 19 28H6Z"/><path stroke="white" d="M17 21 25 11"/>',
  rescue:'<rect fill="#ff909b" x="4" y="11" width="40" height="32" rx="8"/><path d="M15 11V5H33V11"/><path fill="white" d="M20 17H28V23H34V31H28V37H20V31H14V23H20Z"/>',
  mobility:'<path fill="#8eead8" d="M8 35Q15 6 44 4L38 16 32 18H38L30 28 22 29H29Q23 37 8 35Z"/><path d="M4 43 29 18"/>',
  fire:'<path fill="#ff7d62" d="M9 20 16 25Q13 12 27 3 25 17 34 21L37 13C54 49 6 54 7 31Z"/><path fill="#ffde5c" d="M24 26Q11 41 24 43 38 39 24 26Z"/>',
  supply:'<path fill="#87dcf8" d="M9 17H39V43H9Z"/><path fill="#ff9bac" d="M24 16Q1 17 9 6T24 16Q34-2 40 7T24 16ZM5 15H43V24H5ZM20 15H28V43H20Z"/>',
  voice:'<path fill="#ffb550" d="M4 19H13L25 8V40L13 29H4Z"/><path fill="none" d="M32 17Q39 24 32 31M38 11Q50 24 38 37"/>',
  lock:'<path fill="none" d="M13 24V15A11 11 0 0 1 35 15V24" stroke-width="6"/><rect x="7" y="19" width="34" height="24" rx="7" fill="#ffdb69"/><path d="M24 29V34" stroke-width="5"/>',
};

export function sticker(key) {
  const shape = icons[key==='vitality' ? 'heart' : key] || star;
  return `<svg class="hm-sticker" viewBox="0 0 48 48" stroke="#30213f" stroke-width="3.2" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${shape}</svg>`;
}
