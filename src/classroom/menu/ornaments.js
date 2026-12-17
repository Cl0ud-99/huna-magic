import { GAME_TITLE } from '../../config.js';

export const repeat = (count,draw)=>Array.from({length:count},(_,index)=>draw(index)).join('');

export function star(left,top,size,color='#fff6bf') {
  return `<path transform="translate(${left} ${top}) scale(${size/10})" fill="${color}" stroke="none" d="M0-11Q1-1 10 0 1 1 0 11-1 1-10 0-1-1 0-11"/>`;
}

export function gradient(name,colors,angle='vertical') {
  const radial = angle==='radial';
  const tag = radial?'radialGradient':'linearGradient';
  const axis = radial?'':`x2="${angle==='vertical'?0:1}" y2="${angle==='horizontal'?0:1}"`;
  return `<${tag} id="${name}" ${axis}>${colors.map((color,index)=>`<stop offset="${index/(colors.length-1)}" stop-color="${color}"/>`).join('')}</${tag}>`;
}

export function icon(name) {
  const shapes = {
    sun:'M16 2V6M16 26V30M2 16H6M26 16H30M6 6L9 9M23 23L26 26M6 26L9 23M23 9L26 6M9 16a7 7 0 1 0 14 0 7 7 0 1 0-14 0Z',
    moon:'M27 21A13 13 0 0 1 11 4Q7 23 27 21ZM23 3Q23 9 29 10Q23 11 23 17Q22 11 16 10Q22 9 23 3Z',
    hat:'M4 22Q10 17 13 7L24 3 20 9 25 20Q32 21 29 25C25 29 3 29 2 25Q1 23 4 22ZM8 18Q15 22 24 17M5 22Q16 26 26 21M5 5V12M2 8.5H8',
    group:'M16 5a5 5 0 1 0 .01 10 5 5 0 0 0-.01-10ZM8 27V24A8 7 0 0 1 24 24V27ZM7 8a4 4 0 0 0 0 8M25 8a4 4 0 0 1 0 8M5 19Q1 19 1 25H4M27 19Q31 19 31 25H28',
    heart:'M16 28C5 20-2 12 5 6Q11 2 16 9Q22 2 27 6C34 12 27 20 16 28ZM8 12Q8 9 11 9',
    book:'M16 9Q10 5 2 6V24Q10 23 16 27Q22 23 30 24V6Q22 5 16 9V27M7 12L11 13M7 17L11 18M25 12L21 13M25 17L21 18',
    portal:'M16 3 27 9.5v13L16 29 5 22.5v-13ZM16 9.5 21.5 12.7v6.6L16 22.5 10.5 19.3v-6.6Z',
  };
  return `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${shapes[name]}"/></svg>`;
}

export function hat() {
  return `<g stroke="#432a46" stroke-width="4" stroke-linejoin="round">
    <path fill="url(#hatPurple)" d="M-99 2Q-105-6-88-8Q-72-8-56-16L-31-83Q-24-101-9-101Q35-101 75-125Q82-127 77-116Q70-89 32-74L55-21Q67-14 85-13Q113-9 94 8C63 36-73 36-99 2Z"/>
    <path fill="#7761b7" stroke="none" d="M-48-22-26-81Q-24-88-13-90L30-99-12-80-17-41Z"/>
    <path fill="none" stroke="#39274b" d="M32-74Q21-67 7-68M-37-64Q-33-51-10-49M-63-11Q0 12 61-16"/>
    <path fill="#e25542" d="M-46-42Q-2-20 45-43L54-21Q21 1-55-17Z"/>
    <path fill="none" stroke="#ffcf72" stroke-width="3" d="M-46-37Q0-16 45-39M-50-19Q0-1 52-23M-95-2Q-43 43 88 4"/>
    <path fill="#ffcb5a" d="M5-43 23-21 4-1-12-21Z"/><path fill="#268085" stroke-width="2" d="M5-34 15-21 5-10-4-21Z"/>
    <g stroke="none">${star(-14,-67,9)}${star(25,-53,4)}${star(48,-103,5)}${star(-32,-50,4)}</g>
  </g>`;
}

function schoolCandy(x, y) {
  return `<g class="school-candy" transform="translate(${x} ${y}) rotate(-9)" stroke="#43346d" stroke-width="4" stroke-linejoin="round">
        <path fill="#ffd061" d="M-12 0-34-12-31 0-34 12ZM12 0 34-12 31 0 34 12Z"/>
        <circle r="17" fill="#f35b72"/>
        <path d="M-14 4Q-4 0-2-14M14-4Q4 0 2 14" stroke="#fff4c6" fill="none" stroke-width="6"/>
        <path d="M-10-6Q-9-9-6-10" stroke="#fff" stroke-linecap="round"/>
      </g>`;
}

function academyName() {
  const letters = [...GAME_TITLE].map((letter,index)=>{
    const tilt = [-9,4,-5,8][index];
    const baseline = [174,153,160,171][index];
    return `<text text-anchor="middle" font-size="${index===1||index===2?147:141}" transform="translate(${96+index*135} ${baseline}) rotate(${tilt})">${letter}</text>`;
  }).join('');
  return `<svg viewBox="0 0 600 256" aria-hidden="true">
    <defs>
      ${gradient('letterSun',['#fffefd','#fff9d6','#ffe393','#ffba3d'])}
      ${gradient('letterGold',['#fff8d2','#ffc95a','#de782b'])}
      <g id="academy-name" font-family="MenuTitle,Book,sans-serif" stroke-linejoin="round" paint-order="stroke">${letters}</g>
    </defs>
    <g transform="rotate(-3 300 122)">
      <use href="#academy-name" y="10" stroke="#fff9d8" stroke-width="29"/>
      <use href="#academy-name" y="9" stroke="#34214e" stroke-width="23"/>
      <use href="#academy-name" stroke="#43346d" stroke-width="20"/>
      <use href="#academy-name" fill="#c26230" stroke="#993633" stroke-width="3.5" y="5"/>
      <use href="#academy-name" fill="url(#letterSun)" stroke="#fff2ba" stroke-width="2.2"/>
      ${star(55,27,23,'url(#letterGold)')}${star(82,6,8,'#fff9c1')}
      ${star(489,16,27,'url(#letterGold)')}${star(522,29,9,'#ffffdb')}
      <path fill="#43346d" d="M61 224Q133 210 232 215L232 220Q139 217 61 224M539 224Q467 210 368 215L368 220Q461 217 539 224"/>
      ${star(244,217,10,'#ed9430')}${star(356,217,10,'#ed9430')}
      ${schoolCandy(300, 217)}
    </g>
  </svg>`;
}

export function emblem(version) {
  if (version==='A') return academyName();
  if (version==='B') {
    const letters = [...GAME_TITLE].map((letter, index) => {
      const scale = 1 - index * 0.034;
      return `<text text-anchor="middle" transform="translate(${[106, 248, 384, 512][index]} 146) scale(${scale})">${letter}</text>`;
    }).join('');
    return `<svg class="sv-title" viewBox="0 0 640 228" aria-hidden="true">
      <defs>
        ${gradient('svMain',['#ffd16b','#ff6733','#ff2439','#c50642'])}
        <pattern id="sv-dots" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(27)">
          <circle cx="3" cy="3" r="1.3" fill="#45001e"/>
        </pattern>
        <g id="sv-name" font-size="152" font-family="MenuTitle,Book,sans-serif" stroke-linejoin="miter" stroke-miterlimit="1.8" paint-order="stroke">${letters}</g>
      </defs>
      <g transform="translate(30 18) rotate(-5 300 106) skewX(-10)">
        <path d="M67 104 15 1 119 42 89 11 232 54 553 20 532 48 638 12 577 81 625 75 560 135 605 149 476 152 481 174 206 162 92 195 114 167 -16 188 35 144 -20 138Z" fill="#160b23"/>
        <path d="M68 81 18 19 103 73M534 63 637 18 560 76M427 160 589 157 466 172M78 160 -23 185 125 167" fill="#00ecff"/>
        <path d="M132 60 81 8 179 70M553 68 633 31 530 113M118 157 -24 180 31 157M515 127 625 140 555 152" fill="#ff2244"/>
        <use class="sv-cyan" href="#sv-name" x="-11" y="9" fill="#0ef1ff" stroke="#0ef1ff" stroke-width="21"/>
        <use class="sv-red" href="#sv-name" x="10" y="-5" fill="#ff1745" stroke="#ff1745" stroke-width="17"/>
        <use href="#sv-name" x="-4" y="13" fill="#12091d" stroke="#12091d" stroke-width="21"/>
        <use href="#sv-name" fill="#12091d" stroke="#12091d" stroke-width="18"/>
        <use href="#sv-name" x="1" y="5" fill="#8d001e" stroke="#710022" stroke-width="4"/>
        <use href="#sv-name" fill="url(#svMain)" stroke="#ffeed7" stroke-width="3.5"/>
        <use href="#sv-name" fill="url(#sv-dots)" opacity=".35"/>
        <g transform="translate(292 196) rotate(2)">
          <path d="M-215 7 -72 -5 -78 2ZM215 -7 72 5 78 -2Z" fill="#593555"/>
          <path d="M-189 10 -74 -1 -79 5ZM189 -10 74 1 79 -5Z" fill="#ffb635"/>
          ${star(-56,0,13,'#ff9e33')}${star(56,0,13,'#ff9e33')}
          ${schoolCandy(0,0)}
        </g>
      </g>
    </svg>`;
  }
  const night = version==='C';
  const face = 'url(#letterMoon)';
  const ink = '#211d47';
  const letters = [...GAME_TITLE].map((letter,index)=>{
    const shift = [1,-6,-6,1];
    return `<text text-anchor="middle" transform="translate(${99+index*134} ${191+shift[index]})" font-size="${night?140:148}">${letter}</text>`;
  }).join('');
  return `<svg viewBox="0 0 600 270" aria-hidden="true"><defs>
    ${gradient('letterMoon',['#fffef0','#ffefbc','#ffba66'])}
    ${gradient('hatPurple',['#241e48','#554494','#312855'],'diagonal')}
    <g id="school-name" font-family="MenuTitle,Book,sans-serif" stroke-linejoin="round" paint-order="stroke">${letters}</g>
  </defs>
  ${night?`<g fill="none" stroke="#ffe6a4" stroke-width="1.7">
    <path d="M53 56Q167 38 241 42L267 32 300 42 333 32 359 42Q433 38 547 56M53 213Q168 231 241 227L267 237 300 227 333 237 359 227Q433 231 547 213"/>
    <path opacity=".6" d="M121 39Q182 30 235 34L267 22 300 34 333 22 365 34Q418 30 479 39M121 230Q182 239 235 235L267 247 300 235 333 247 365 235Q418 239 479 230"/>
    <path d="M24 100 8 135 24 170M576 100 592 135 576 170"/></g>
    ${star(300,38,19)}${star(300,231,19)}${star(47,56,9)}${star(553,56,9)}${star(47,213,9)}${star(553,213,9)}`:''}
  <g transform="rotate(${night?0:-4} 300 144)">
    ${night?`<use href="#school-name" fill="${ink}" stroke="#e5b970" stroke-width="10" y="8"/>
      <use href="#school-name" fill="${ink}" stroke="${ink}" stroke-width="8" y="8"/>
      <use href="#school-name" fill="${ink}" stroke="${ink}" stroke-width="9"/>`:''}
    <use href="#school-name" fill="#a45933" stroke="#663341" stroke-width="4" y="5"/>
    <use href="#school-name" fill="${face}" stroke="#ffeba4" stroke-width=".8"/>
  </g></svg>`;
}
