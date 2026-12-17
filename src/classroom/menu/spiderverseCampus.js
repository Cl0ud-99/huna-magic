import { star } from './ornaments.js';
import { paperPlane } from './liveMarkup.js';
import { sticker } from '../../ui/stickers.js';

const ink = '#352347';
const gold = '#ffcb46';
const paper = '#fff9dc';

// Small turrets sit behind the two school buildings. Use one coordinate
// system for both sides and reflect the observatory with CSS.
function turret(x, y, scale, roof) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M-38 190V56H38V190" fill="${paper}"/>
    <path d="M-34 176V61H34V84H-12V176" fill="#ffb978" stroke="none"/>
    <path d="M0 8V-44L52 -29 0 -16" fill="#ff5971"/>
    <path d="M-55 57Q-18 17-6 -13Q0 -26 6 -13Q21 21 55 57Z" fill="${roof}"/>
    <path d="M-39 41H39" stroke="${paper}" stroke-width="7"/>
    <rect x="-48" y="55" width="96" height="14" rx="7" fill="${gold}"/>
    <rect x="-9" y="98" width="18" height="36" rx="9" fill="${ink}"/>
    <circle cy="-15" r="7" fill="${gold}"/>
  </g>`;
}

function bellTower() {
  return `<g>
    <path fill="#ff8c64" d="M76 160Q91 256 63 437H232Q213 245 225 156Z"/>
    <path fill="#ffda85" stroke="none" d="M101 207Q119 304 88 419H228Q210 276 220 185Z"/>
    <path d="M105 265V231A46 46 0 0 1 197 231V265Z" fill="#563565"/>
    <path d="M150 187V207" stroke="${gold}" stroke-width="6"/>
    <g class="sv-bell">
      <circle cx="151" cy="253" r="9" fill="#ff7d44"/>
      <path d="M120 248C138 231 120 204 151 204C182 204 164 231 182 248Q151 257 120 248Z" fill="${gold}"/>
      <path d="M139 226Q138 217 146 215" stroke="white" stroke-width="5"/>
    </g>
    <rect x="70" y="265" width="163" height="16" rx="8" fill="${paper}"/>
    <g transform="rotate(-7 148 154)">
      <path d="M52 161Q98 124 101 64Q103 44 127 42L205 29Q225 25 216 40L172 78Q189 120 239 153Z" fill="#ff525c"/>
      <path d="M68 151Q108 116 106 62Q109 52 124 49L156 45Q119 74 123 114L104 147Z" fill="#ff9464" stroke="none"/>
      <path d="M88 117Q141 121 183 99L201 124Q147 150 75 141Z" fill="${gold}"/>
      <rect x="130" y="105" width="30" height="32" rx="5" fill="#fff5a8" transform="rotate(-11 145 121)"/>
      <path d="M46 145Q147 161 231 123C259 110 275 137 255 152Q161 197 43 174C15 169 17 140 46 145Z" fill="#fa5060"/>
      <path d="M44 156Q72 162 102 160" stroke="#ffd9a4" stroke-width="5"/>
      <path d="M211 43V72" stroke-width="4"/>
      <path d="M211 61L217 73 231 76 220 86 222 101 211 94 198 101 201 86 191 76 205 73Z" fill="${gold}" stroke-width="4"/>
      ${star(127,77,13,paper)}
    </g>
  </g>`;
}

function sweetDome() {
  return `<g>
    <path d="M67 170H232L222 430H77Z" fill="#79d7d8"/>
    <path d="M102 199H227L218 426H108Z" fill="#b7f6df" stroke="none"/>
    <path d="M60 175C59 54 241 54 241 175Z" fill="#5676db"/>
    <path d="M65 170Q70 89 150 89Q90 115 110 170" fill="#76bdff" stroke="none"/>
    <path d="M92 172Q93 94 150 85Q203 91 208 172" stroke="#ffe079" stroke-width="5"/>
    <rect x="48" y="165" width="204" height="23" rx="11" fill="${gold}"/>
    <path d="M66 175H105" stroke="white" stroke-width="5"/>
    <path d="M150 84V44" stroke-width="8"/>
    <g class="sv-orbit">
      <path d="M124 49 95 31 100 49 95 67ZM176 49 205 31 200 49 205 67Z" fill="${gold}"/>
      <circle cx="150" cy="49" r="29" fill="#ff6874"/>
      <path d="M129 57Q147 49 144 27M157 70Q157 51 172 43" stroke="#fff6c2" stroke-width="8"/>
      <path d="M103 40C38 64 75 88 170 64Q249 43 201 33" stroke-width="4" stroke="${ink}"/>
      ${star(210,55,14,'#fff6c2')}
    </g>
    ${star(154,127,23,paper)}${star(78,138,8,paper)}${star(219,153,9,paper)}
    <circle cx="150" cy="235" r="42" fill="#ffcc62"/>
    <circle cx="150" cy="235" r="32" fill="#473668"/>
    <path d="M150 214V235L169 245" stroke="#fff7c7" stroke-width="6"/>
    <circle cx="150" cy="235" r="4" stroke="none" fill="#ffad67"/>
    <path d="M79 218H92M209 252H221" stroke-width="5"/>
  </g>`;
}

function tower(east) {
  const color = east ? '#3abbbc' : '#ec5784';
  return `<svg class="sv-tower ${east ? 'sv-east' : 'sv-west'}" viewBox="0 0 400 400" aria-hidden="true">
    <g fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
      ${turret(27,179,1.08,color)}
      ${turret(257,227,.79,east ? '#9176ee' : '#ff924d')}
      <path d="M0 310H318V445H0" fill="#ffb379"/>
      <path d="M270 360V341Q275 319 290 341V360Z" fill="#78436b" stroke-width="4"/>
      ${east ? sweetDome() : bellTower()}
      <g class="sv-windows" stroke-width="11"><path d="M125 306v9M174 306v9"/></g>
      <path d="M142 317Q150 328 158 317" stroke-width="4"/>
      <path d="M100 321h12M188 321h12" stroke="#ff7982" stroke-width="9"/>
      ${star(285,130,16,'#ffcf4e')}${star(308,158,9,paper)}
    </g>
  </svg>`;
}

export function campus() {
  return `<div class="plane sv-plane-city" data-depth=".75">
    <div class="sv-dawn"></div>
    <div class="sv-book">
      <svg class="sv-trail" viewBox="0 0 110 72" aria-hidden="true">
        <path d="M109 12C46 97 40 29 65 31S71 80 0 52" stroke="#fff9e0" stroke-dasharray="3 8" stroke-width="4"/>
        ${star(23,27,12,'#ff964a')}
      </svg>
      ${sticker('book')}
    </div>
    <div class="sv-glider">${paperPlane(star(131,64,11,'#f4a229'))}</div>
    ${tower(false)}
    ${tower(true)}
  </div>
  <div class="plane sv-foreground" data-depth="1.16">
    <svg class="sv-city-mist" viewBox="0 0 1600 220" preserveAspectRatio="none" aria-hidden="true">
      <path class="sv-cloud-base" d="M-40 122Q74 50 180 94Q266 50 350 83Q456 34 559 124Q644 89 710 142L890 142Q956 89 1041 124Q1144 34 1250 83Q1334 50 1420 94Q1526 50 1640 122V270H-40Z" fill="#ffca9d" stroke="#af6073" stroke-width="4"/>
      <path d="M-30 40Q38 5 86 69Q154 9 223 84Q346 43 383 147Q455 105 483 190L525 255H1075L1117 190Q1162 112 1230 151Q1274 54 1380 89Q1440 17 1525 65Q1581 16 1630 38V250H-30Z" fill="#ffbb9d" stroke="#a95a7d" stroke-width="4"/>
      <path d="M-30 70Q68 51 118 116Q229 67 307 136Q395 120 437 198Q536 179 602 244H1027Q1080 169 1201 180Q1244 98 1313 131Q1371 52 1490 111Q1549 54 1630 69V255H-30Z" fill="#ffdfa5" stroke="#fff4c7" stroke-width="10"/>
      <path d="M-30 163Q50 77 142 171Q218 126 262 174Q374 123 427 227H1160Q1218 139 1301 170Q1360 111 1434 169Q1523 87 1630 139V247H-30Z" fill="#fff8d9" stroke="none"/>
    </svg>
  </div>`;
}
