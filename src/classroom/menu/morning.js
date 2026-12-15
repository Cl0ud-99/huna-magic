import familiar from './familiar.webp';
import { gradient, star } from './ornaments.js';

export function morning() {
  return `<div class="flight">
    <svg viewBox="0 0 1100 1000">
      <defs>${gradient('stardust',['#fffdfc00','#fffbd4','#ffcb5e','#fff1bc00'],'horizontal')}</defs>
      <path d="M-50 665C-40 985 620 992 1350 620C1772 405 1430 226 1114 320Q1705 264 1212 664C630 912 62 1041-50 665Z" fill="url(#stardust)" opacity=".75"/>
      <path d="M-30 615C-116 1033 891 1051 1449 471 M-33 725C155 1174 1233 866 1507 469" stroke="url(#stardust)" stroke-width="4"/>
      <g class="shine">
        ${star(122,517,32)}${star(81,563,13)}${star(217,173,16)}${star(660,964,19)}
        ${star(913,274,28)}${star(952,221,12)}${star(1012,734,31)}${star(892,865,11)}
      </g>
      ${star(59,626,24,'#ffb229')}${star(964,311,16,'#ffca50')}${star(863,915,26,'#ffad39')}
    </svg>
    <img alt="" width="1650" height="1500" fetchpriority="high" src="${familiar}">
  </div>
  <svg class="glider" viewBox="0 0 180 120">
    <path d="M61 71C-35 139-104 44-34 21C49-5-55 188-370 32" stroke="#fffdf0" stroke-dasharray="5 12" stroke-width="3"/>
    <g transform="rotate(-12 90 60)" stroke="#58618d" stroke-width="2.5">
      <path d="M7 37 171 7 88 109 72 71Z" fill="#fffdef"/>
      <path d="M7 37 171 7 71 60Z" fill="#fff7da"/>
      <path d="M71 60 171 7 88 109Z" fill="#9fcde4"/>
      <path d="M89 72 171 7 139 108Z" fill="#fffcf3"/>
      <path d="M89 72 88 109 108 86Z" fill="#6976af"/>
      <path d="M22 40 53 35M111 78 136 96" stroke="#e98753" stroke-width="5"/>
      ${star(131,64,11,'#f4a229')}
    </g>
  </svg>`;
}
