import { gradient, hat, repeat, star } from './ornaments.js';

function cat() {
  return `<g transform="translate(527 547) rotate(5)" stroke="#412636" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path fill="#5c331c33" stroke="none" d="M-142 90Q0 64 158 87Q231 114 18 117T-142 90Z"/>
    <path fill="#34344b" d="M46 85Q167 112 147 30C132-38 198-31 185 37Q179 134 34 93Z"/>
    <path fill="#ffc565" stroke="none" d="M148 14C139-37 201-24 185 28L167 14 164 25Z"/>
    <path fill="#34344b" d="M-82 95Q-107-27-10-27Q104-23 88 95Z"/>
    <path fill="#fff3d0" d="M-39 82Q-27-22 0 28Q26-28 48 82Z"/>
    <path fill="#dd4532" d="M-58 12Q-69 47-140 49L-114 61-135 80Q-22 67-24 20Z"/>
    <path stroke="#ffc66d" d="M-69 37-62 57M-86 44-78 63"/>
    <path fill="#dc452c" d="M-86-15Q0-39 89-22L78 14Q26 62-84 13Z"/>
    <g stroke="none">${repeat(6,index=>`<path fill="#ffb33b" transform="translate(${index*27-73} ${22-index%2*2})" d="M-8-28 5-29 11-4-1 0Z"/>`)}</g>
    <path fill="#302d44" d="M-97-91Q-118-141-105-168Q-86-156-53-126Q-15-143 56-124Q87-164 104-165Q115-126 96-91C160 52-162 52-97-91Z"/>
    <path fill="#ef9b83" stroke="none" d="M-96-106-99-148-71-121ZM77-116 98-146 94-101Z"/>
    ${[-1,1].map(side=>`<g transform="scale(${side} 1)">
      <ellipse cx="45" cy="-58" rx="25" ry="30" fill="#ffd45c" stroke="none"/><ellipse cx="40" cy="-60" rx="13" ry="21" fill="#251e32" stroke="none"/>
      <circle cx="46" cy="-73" r="6" stroke="none" fill="#fff9dd"/><path stroke="#ad6157" stroke-width="4" d="M74-40 70-33M84-41 80-34"/>
      <path d="M89-52 132-67M92-40 140-35M89-31 124-14" stroke-width="3"/>
      <path d="M0-32Q12-15 23-31" fill="none" stroke="#fff5d8" stroke-width="3.5"/>
    </g>`).join('')}
    <path fill="#f7a07b" stroke="none" d="M-9-41Q0-47 9-41L0-31Z"/>
    <g transform="translate(-12 -119) rotate(-12) scale(1.02 .93)">${hat()}</g>
    <path fill="#307d73" d="M-117 40Q-36 41 0 68Q35 42 124 42L120 98Q59 99 0 111Q-37 98-118 98Z"/>
    <path fill="#fff1bf" stroke-width="3" d="M-110 36Q-59 29 0 58Q67 32 113 35L111 91Q53 86 0 104Q-50 87-109 91Z"/>
    <path stroke="#c78f58" stroke-width="3" fill="none" d="M0 62V102M-93 78Q-42 75-11 90M13 91Q63 76 99 79"/>
    <path fill="#bd3535" stroke-width="2" d="M22 84H40L42 122 33 115 24 122Z"/>
    ${[-1,1].map(side=>`<g transform="scale(${side} 1)"><path d="M53 47C56 28 100 24 99 54Q96 78 54 67Q47 61 53 47Z" fill="#fff5d6"/><path stroke-width="3" d="M68 58V67M83 58V67"/></g>`).join('')}
    <circle cy="24" r="15" fill="#ffc04f" stroke-width="3"/><path stroke-width="4" d="M0 38V27M-2 27H2"/>
  </g>`;
}

function page(side) {
  return `<g transform="translate(800 0) scale(${side} 1)">
    <path fill="#8781c1" stroke="#432d50" stroke-width="9" d="M-12 137Q116 65 536 93Q594 91 586 142L604 782Q592 812 560 803Q160 778-10 838Z"/>
    <path fill="none" stroke="#e7a958" stroke-width="3" d="M567 117 584 784Q223 755 0 819"/>
    <path fill="#ab5631" stroke="#632c2c" stroke-width="4" d="M0 136Q126 91 550 109L570 763Q227 729 0 808Z"/>
    ${repeat(7,index=>`<path fill="none" stroke="${index===5?'#b66c37':'#ffcf81'}" stroke-width="3.7" transform="translate(${-index*2} ${-index*4})" d="M559 115 566 760Q233 723 0 803"/>`)}
    <path fill="url(#parchment)" stroke="#67322c" stroke-width="3" d="M-1 143Q168 68 554 100L552 724Q181 690-1 773Z"/>
    <path fill="url(#pulp)" d="M-1 143Q168 68 554 100L552 724Q181 690-1 773Z"/>
    <path fill="none" stroke="#bb703b" stroke-width="2.3" d="M37 182Q195 108 508 141L508 676Q189 655 37 725Z"/>
    <path fill="none" stroke="#dd9b51" stroke-width="1.4" d="M43 189Q192 117 500 148L500 671Q195 650 43 715Z"/>
    ${[1,-1].map(flip=>`<g transform="translate(507 ${flip===1?142:675}) scale(1 ${flip})" fill="none" stroke="#be7039" stroke-width="2.5">
      <path d="M-83-2Q-64 2-62 16Q-15 7-20 60Q-2 58 0 89M0 37Q-34 36-39-3M0 25-29 0"/>
      ${star(-22,21,13,'#b96534')}
    </g>`).join('')}
    <path fill="url(#binding)" d="M0 144Q24 134 82 117V746Q25 760 0 775Z"/>
  </g>`;
}

function quill() {
  return `<g transform="translate(1230 781) rotate(27)" stroke-linejoin="round">
    <path d="M-17-62 0 8 20-62 5-81H-5Z" fill="url(#nib)" stroke="#572b34" stroke-width="4"/>
    <path d="M0 0V-46" stroke="#562736" stroke-width="3"/><circle cy="-46" r="5" fill="#522432"/>
    <path fill="url(#feather)" stroke="#192d3f" stroke-width="4" d="M0-89Q-46-149-49-227L-30-202Q-86-310-24-400L-21-364Q-15-424 66-483Q81-389 55-324L74-348Q76-239 43-202L56-208Q49-138 0-89Z"/>
    <path stroke="#fce7a6" stroke-width="1.6" opacity=".64" fill="none" d="${repeat(26,index=>`M${-19-Math.sin(index*.17)*17} ${-177-index*9}l${19+Math.sin(index*.17)*17+index*.56} 31M${index*.61} ${-151-index*9}l${24+Math.sin(index*.113)*11} -48`)}"/>
    <path d="M-5-75Q-6-399 61-467Q6-383 7-73Z" fill="#ffe6a1"/>
    <rect x="-18" y="-115" width="36" height="46" rx="6" fill="url(#nib)" stroke="#54283d" stroke-width="3"/>
    <path d="M-17-109H17M-17-78H17" stroke="#80502c" stroke-width="3"/>
    ${star(0,-95,13,'#56274b')}${star(0,-95,8)}
  </g>`;
}

function desk() {
  return `<defs>
    ${gradient('walnut',['#381928','#87403a','#aa5740','#763232','#491d2b'])}
    ${gradient('parchment',['#ffe497','#ffefc5','#fff4cc','#ffefc1','#f6c77e'],'diagonal')}
    ${gradient('binding',['#7c311872','#bc602528','#fffbde00'],'horizontal')}
    ${gradient('nib',['#994923','#ffed99','#ffc55c','#874327'],'horizontal')}
    ${gradient('feather',['#ffe3ab','#cec1ff','#8198e2','#584c8e'],'diagonal')}
    ${gradient('sunpatch',['#fffbb355','#ffca9500','#29042350'],'diagonal')}
    <pattern id="pulp" width="170" height="180" patternUnits="userSpaceOnUse">${repeat(86,index=>`<ellipse fill="#ab643522" rx="${.2+index%9*.19}" ry=".9" cx="${index*73%169}" cy="${index*27%179}"/>`)}</pattern>
    <pattern id="planks" width="910" height="172" patternUnits="userSpaceOnUse" patternTransform="rotate(6)">
      <rect width="910" height="172" fill="url(#walnut)"/><path d="M0 5H910" stroke="#f8985a91" stroke-width="3"/>
      ${repeat(37,index=>`<path d="M${(index*89)%475} ${index*43%166}q${100+index*5} ${Math.sin(index*7)*27} 398 2q-110 ${Math.sin(index*7)*12} -398-2" fill="${index%3?'#471b282d':'#ffc57721'}"/>`)}
    </pattern>
    <g id="paw" fill="#aa3c29"><path d="M-18 7C-14-9 14-9 18 7Q28 25 1 19Q-25 25-18 7Z"/>${[-1,1].map(side=>`<ellipse cx="${9*side}" cy="-16" rx="6" ry="9"/><ellipse cx="${24*side}" cy="-5" rx="5" ry="8"/>`).join('')}</g>
  </defs>
  <rect x="-800" y="-800" width="3200" height="2600" fill="url(#planks)"/>
  <g transform="translate(-160 164) rotate(-18)" stroke="#331a33" stroke-width="7">
    <rect x="2" y="6" width="355" height="411" rx="11" fill="#331826"/>
    <rect x="2" width="342" height="398" rx="11" fill="#e0a461"/>
    <rect width="352" height="381" rx="11" fill="#202945"/>
    <path stroke="#f2bb61" stroke-width="2.5" fill="none" d="M18 19H331V363H18ZM146 18 330 173 151 361Z"/>
    <circle cx="165" cy="173" r="126" fill="none" stroke="#d79958" stroke-width="2"/>
    ${star(236,179,66,'#fbca71')}
  </g>
  <g transform="translate(1549 37) rotate(17)" stroke="#703527" stroke-width="4">
    <rect x="-133" y="-35" width="260" height="242" fill="#f5ce8f"/>
    <path d="M-115 177 0 44 111 176M-133-22 0 126 122-25" fill="#ffe4a5"/>
    <circle cy="112" r="39" fill="#b42e30"/><circle cy="112" r="30" fill="#d93a2f"/>
    ${star(0,112,25,'#ffb43c')}
  </g>
  <g transform="translate(117 751) rotate(-22)">
    <circle r="97" cx="-12" cy="19" fill="#2e12258e"/>
    <path fill="#2d4764" stroke="#27142c" stroke-width="7" d="M-83-42-33-85 48-77 90-30 80 48 31 91-49 76-91 29Z"/>
    <circle r="77" fill="#182c47" stroke="#527886" stroke-width="5"/>
    <circle r="57" fill="url(#nib)"/><circle r="43" fill="#140f2e" stroke="#9a632c" stroke-width="5"/>
    ${star(-20,-16,13,'#6babbe')}${star(43,32,12)}
  </g>`;
}

export function journal() {
  return `<svg viewBox="0 0 1600 900">${desk()}
    <path fill="#270c19a9" d="M186 157Q437 27 801 159Q1012 65 1392 153L1428 853Q1190 812 814 893Q554 818 221 857Z"/>
    <g transform="rotate(-2 800 450)">
      ${page(-1)}${page(1)}
      <path fill="#a73038" stroke="#60213a" stroke-width="3" d="M766 810 770 860 797 843 821 862 823 812Z"/>
      <path fill="#922434" d="M1193 102H1255V238L1222 210 1193 238Z"/><path fill="#e45034" d="M1195 96H1249V228L1222 196 1195 226Z"/>
      <path d="M1201 102V211L1222 187 1243 211V102" fill="none" stroke="#ffb65b" stroke-width="2"/>
      ${star(1222,153,18,'#ffdda1')}
      <g stroke="#c58a43" stroke-width="2.5" stroke-dasharray="2 6" fill="none">
        <path d="M363 288Q520 404 677 296M384 287Q530 362 648 299M394 591Q279 522 393 377M674 595Q789 520 659 379"/>
      </g>
      ${star(341,407,21,'#e59428')}${star(370,382,10,'#b74f2d')}${star(679,440,18,'#b75230')}${star(705,484,9,'#e5912c')}
      <g class="cat">${cat()}</g>
      <g class="paw-mark" transform="translate(370 613) rotate(-21)" opacity=".84"><circle r="54" fill="#ffde94" stroke="#b9492d" stroke-width="4"/><circle r="46" fill="none" stroke="#a3442d" stroke-width="2" stroke-dasharray="4 4"/><use href="#paw" transform="scale(1.3)"/></g>
      <g class="lesson-lines">
        <text x="1066" y="254" text-anchor="middle" font-size="48" font-family="Hand,KaiTi,serif" font-weight="700" letter-spacing="8" fill="#753729">今日课程</text>
        <path d="M901 278H1240M980 288H1156" stroke="#bd7842" stroke-width="2"/>
        ${star(900,278,10,'#b96436')}${star(1240,278,10,'#b96436')}
        <g opacity=".4"><use href="#paw" transform="translate(1200 589) rotate(42) scale(.6)"/><use href="#paw" transform="translate(1240 562) rotate(25) scale(.5)"/><use href="#paw" transform="translate(1240 513) rotate(-19) scale(.43)"/></g>
        <text x="1082" y="660" text-anchor="middle" font-size="24" font-family="Georgia" fill="#ad7044">—　01　—</text>
      </g>
    </g>
    ${quill()}
    <rect x="-320" y="-210" width="2180" height="1250" fill="url(#sunpatch)"/>
    <g class="shine">${repeat(20,index=>star(15+index*183%1550,46+index*279%823,1+index%7))}</g>
  </svg>`;
}
