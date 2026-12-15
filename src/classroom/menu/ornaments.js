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
    hat:'M4 22Q10 17 13 7L24 3 20 9 25 20Q32 21 29 25C25 29 3 29 2 25Q1 23 4 22ZM8 18Q15 22 24 17M5 22Q16 26 26 21M5 5V12M2 8.5H8',
    group:'M16 5a5 5 0 1 0 .01 10 5 5 0 0 0-.01-10ZM8 27V24A8 7 0 0 1 24 24V27ZM7 8a4 4 0 0 0 0 8M25 8a4 4 0 0 1 0 8M5 19Q1 19 1 25H4M27 19Q31 19 31 25H28',
    heart:'M16 28C5 20-2 12 5 6Q11 2 16 9Q22 2 27 6C34 12 27 20 16 28ZM8 12Q8 9 11 9',
    book:'M16 9Q10 5 2 6V24Q10 23 16 27Q22 23 30 24V6Q22 5 16 9V27M7 12L11 13M7 17L11 18M25 12L21 13M25 17L21 18',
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

export function emblem(version) {
  const book = version==='B', night = version==='C';
  const face = book?'#595491':night?'url(#letterMoon)':'url(#letterSun)';
  const ink = book?'#ffe5a3':night?'#211d47':'#442543';
  const letters = [...'胡闹魔法'].map((letter,index)=>{
    const shift = book ? [6,0,1,5] : night ? [1,-6,-6,1] : [7,-6,4,-10];
    const tilt = book ? [-6,4,-3,6] : night ? [0,0,0,0] : [-9,5,-5,8];
    return `<text text-anchor="middle" transform="translate(${99+index*134} ${191+shift[index]}) rotate(${tilt[index]})" font-size="${night?140:148}">${letter}</text>`;
  }).join('');
  return `<svg viewBox="0 0 600 270" aria-hidden="true"><defs>
    ${gradient('letterMoon',['#fffef0','#ffefbc','#ffba66'])}
    ${gradient('letterSun',['#fffdea','#fff4b4','#ffcd51'])}
    ${gradient('hatPurple',['#241e48','#554494','#312855'],'diagonal')}
    <g id="school-name" font-family="MenuTitle,Book,sans-serif" stroke-linejoin="round" paint-order="stroke">${letters}</g>
  </defs>
  ${night?`<g fill="none" stroke="#ffe6a4" stroke-width="1.7">
    <path d="M53 56Q167 38 241 42L267 32 300 42 333 32 359 42Q433 38 547 56M53 213Q168 231 241 227L267 237 300 227 333 237 359 227Q433 231 547 213"/>
    <path opacity=".6" d="M121 39Q182 30 235 34L267 22 300 34 333 22 365 34Q418 30 479 39M121 230Q182 239 235 235L267 247 300 235 333 247 365 235Q418 239 479 230"/>
    <path d="M24 100 8 135 24 170M576 100 592 135 576 170"/></g>
    ${star(300,38,19)}${star(300,231,19)}${star(47,56,9)}${star(553,56,9)}${star(47,213,9)}${star(553,213,9)}`:''}
  <g transform="rotate(${night?0:-4} 300 144)">
    ${book?'':`<use href="#school-name" fill="${ink}" stroke="${night?'#e5b970':'#fff2bc'}" stroke-width="${night?10:27}" y="8"/>
      <use href="#school-name" fill="${ink}" stroke="${ink}" stroke-width="${night?8:20}" y="8"/>
      <use href="#school-name" fill="${ink}" stroke="${ink}" stroke-width="${night?9:19}"/>`}
    <use href="#school-name" fill="${book?'#cb8743':'#a45933'}" stroke="${book?'#ffefb9':'#663341'}" stroke-width="${book?6:4}" y="5"/>
    <use href="#school-name" fill="${face}" stroke="${book?face:night?'#ffeba4':'#fff2bf'}" stroke-width=".8"/>
    ${night?'':`<path d="M74 239Q208 199 534 232Q333 226 146 250L165 237Z" fill="${book?'#ba4431':ink}"/><path d="M126 231Q289 212 440 229Q301 219 126 231" fill="#fdbb4c"/>
    ${star(489,228,17,'#de7136')}${star(533,45,23,'#ff9a27')}${star(556,23,8,'#ffdf6a')}${star(336,44,11,book?'#bd4631':'#fff8cd')}`}
    ${!book&&!night?`<g transform="translate(94 72) rotate(-19) scale(.63)">${hat()}</g>`:''}
  </g></svg>`;
}
