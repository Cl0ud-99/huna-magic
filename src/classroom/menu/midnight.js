import { gradient, repeat, star } from './ornaments.js';

function dial() {
  return `<g transform="translate(800 364)">
    <circle r="389" fill="url(#aura)"/>
    <g stroke="url(#golden)" fill="none">
      <circle r="387" opacity=".35"/><circle r="365" opacity=".36"/><circle r="310" opacity=".9" stroke-width="3"/>
      <circle r="300" stroke-width="1.5"/><circle r="269"/><circle r="262" opacity=".67"/>
      <path stroke-width="1.5" opacity=".32" d="M0-300 300 0 0 300-300 0Z"/>
      ${repeat(2,index=>`<ellipse rx="463" ry="96" transform="rotate(${index*135+22.5})" opacity=".24"/>`)}
    </g>
    <g class="orbit-wheel">
      ${repeat(144,index=>`<path transform="rotate(${index*2.5})" stroke="${index%6?'#fff5cd91':'#ffe199'}" stroke-width="${index%6?1:2.4}" d="M0-297v${index%6?8:26}"/>`)}
      ${repeat(24,index=>`<g transform="rotate(${index*15})">
        <path stroke="#ebb86b" stroke-width="1.5" fill="none" d="M-40-308Q-15-312 0-327Q15-312 40-308"/>
        ${star(0,-310,index%3?10:17,'#ffcd76')}${star(0,-310,index%3?6:12,'#fffce1')}
        ${index%3?'':`<path d="M0-378 8-343 0-326-8-343Z" fill="url(#golden)" stroke="#c68140" stroke-width="1.2"/>`}
      </g>`)}
    </g>
    <g stroke="url(#golden)" stroke-width="2" fill="none">
      <ellipse rx="535" ry="181" transform="rotate(-9)"/><ellipse rx="544" ry="174" transform="rotate(-9)" stroke-width=".65"/>
      <ellipse rx="465" ry="180" transform="rotate(19)" stroke-width="1" opacity=".78"/>
    </g>
    <g transform="translate(-463 160) rotate(25)"><circle r="37" fill="url(#coral)"/><path d="M-35-12C-98 14 72 25 60 0Q59-8 36-12" fill="none" stroke="#ffe4ac" stroke-width="6"/></g>
    <circle cx="517" cy="-124" r="32" fill="url(#aqua)"/>
    <ellipse rx="353" ry="235" fill="url(#navyShade)"/>
    <g transform="translate(0 -184)">
      <circle r="141" fill="url(#halo)"/>
      <path d="M-28-64A70 70 0 1 0 63 33A64 64 0 0 1-28-64Z" fill="url(#golden)" stroke="#fff9d0" stroke-width="3"/>
      ${star(22,-14,23)}${star(50,-40,7)}${star(46,5,5)}${star(-64,51,14)}
      ${[-1,1].map(side=>`<g transform="scale(${side} 1)" stroke-width="1.5" stroke="#ffd584" fill="none"><path d="M86-1 121-1 136 8 165 8M86 8H114M136-13H159"/>${star(167,8,7)}</g>`).join('')}
    </g>
    <g transform="translate(0 182)" stroke="#ffe5ad" fill="none" stroke-width="1.5">
      <path d="M-187-5Q-94 8-44 20L0 2 44 20Q94 8 187-5M-147 8-46 32 0 22 46 32 147 8"/>
      ${star(0,9,24)}${star(46,26,5)}${star(-46,26,5)}
    </g>
  </g>`;
}

function nightTower(left,top,scale,color) {
  return `<g transform="translate(${left} ${top}) scale(${scale})">
    <path d="M-69 510V-10H69V510M-91 6Q-23-82 0-233Q22-80 91 6Z" fill="${color}"/>
    <path d="M0-200V-263L82-249 0-242M-78 12H78M-76 105H76M-74 119H76" fill="${color}" stroke="${color}" stroke-width="8"/>
    <path d="M4-214Q34-51 91 6H70ZM60 16H69V430H60Z" fill="#5568b4" opacity=".36"/>
    ${repeat(5,row=>repeat(3,column=>`<path transform="translate(${(column-1)*39} ${27+row*110})" d="M-9 50V19Q-9 8 0 1Q9 8 9 19V50Z" fill="${(row*13+column*11+left)%5<2?'#ef9965':'#ffdf95'}" opacity="${(row+left+column*7)%3===1?.08:.94}"/>`))}
    ${star(0,-259,11)}
  </g>`;
}

function clouds(left,top,scale,fill) {
  return `<g transform="translate(${left} ${top}) scale(${scale})">
    <path fill="url(#${fill})" d="M-629 259V-80C-492-264-285-249-262-109Q-92-130-38-36Q71-95 145 18Q337-92 438 62Q511 3 640 86V259Z"/>
    <path stroke="#ffc0b9" fill="none" opacity=".45" stroke-width="3" d="M-262-109Q-92-130-38-36Q71-95 145 18Q337-92 438 62Q511 3 640 86M1 27C81-105 191 75 69 60Q17 48 81 20M-96-46Q-176-101-239-54M162 15C247-15 315 1 338 46"/>
  </g>`;
}

function lantern(left,top,size) {
  return `<g transform="translate(${left} ${top}) scale(${size})">
    <path d="M0-630V-94" stroke="#d3955b" stroke-width="3"/>
    <circle r="148" fill="url(#halo)"/>
    <path stroke="#ffb967" stroke-width="3" fill="url(#indigo)" d="M0-104Q5-66 48-54V46L0 97-48 46V-54Q-5-66 0-104Z"/>
    <path fill="url(#window-light)" d="M-40-47H40V40L0 62-40 40Z"/>
    <path stroke="#713956" stroke-width="4" fill="none" d="M0-46V62M-40 28H40M-40-30H40"/>
    ${star(0,-2,33,'#ffad4b')}${star(0,-2,23,'#fffbe3')}${star(0,102,14)}
  </g>`;
}

export function midnight() {
  return `<svg viewBox="0 0 1600 900">
    <defs>
      ${gradient('indigo',['#070822','#161749','#2b4590','#8551a0','#ed9082','#ffd28b'])}
      ${gradient('halo',['#ffdea8bc','#fec18739','#faaba000'],'radial')}
      ${gradient('aura',['#161139c2','#282156c4','#185aaa77','#6a6dea00'],'radial')}
      ${gradient('navyShade',['#131431','#161437','#20194cfa','#11143f00'],'radial')}
      ${gradient('golden',['#ffda7e','#fff7bd','#e6a760','#fffcca','#f79f53'],'diagonal')}
      ${gradient('window-light',['#fa8449','#ffffd2','#ffca56'])}
      ${gradient('coral',['#fff0bb','#f2997b','#b54874','#3e276a'],'diagonal')}
      ${gradient('aqua',['#fffce3','#54dbd7','#2e71ae','#333074'],'diagonal')}
      ${gradient('violet',['#fcaca7','#af6caf','#59357c','#3e2867'])}
      ${gradient('dusk',['#694b91','#412f71','#181942','#121437'])}
    </defs>
    <rect x="-1200" y="-60" width="4000" height="997" fill="url(#indigo)"/>
    <g fill="none" stroke="#a1bbea" stroke-width="1.2" opacity=".32">
      <path d="M95 371 211 288 255 330 317 309 363 350 473 307M1164 135 1237 177 1271 128 1333 111 1370 56 1453 130 1512 119"/>
      <ellipse cx="800" cy="991" rx="998" ry="957"/><ellipse cx="800" cy="998" rx="1019" ry="998"/>
      <path d="M-170 781 295 487 369 507 434 460M1342 395 1409 361 1460 279 1512 325 1830 141"/>
    </g>
    ${repeat(360,index=>`<circle cx="${index*997%2221-310}" cy="${index*167%691}" r="${.5+index%6*.28}" fill="${index%3?'#cfedff':'#fff7b2'}" opacity="${.31+(index%7)*.09}"/>`)}
    ${repeat(40,index=>star(index*607%1583,28+index*83%571,3+index%6*1.9))}
    <g class="shine">${[[95,371],[211,288],[255,330],[317,309],[363,350],[473,307],[1164,135],[1237,177],[1271,128],[1333,111],[1370,56],[1453,130],[1512,119],[1342,395],[1409,361],[1460,279],[1512,325]].map(([left,top],index)=>star(left,top,index%3?6:16)).join('')}</g>
    <g fill="#ffebca"><path d="M-124 340 401 75 398 80ZM1681 27 1209 355 1208 351ZM1325 206 1454 113 1321 205Z"/>${star(401,77,10)}${star(1210,352,8)}</g>
    <g opacity=".46">${repeat(14,index=>nightTower(index*150-210,586+Math.sin(index*3.1)*76,.31+index%3*.119,'#433377'))}</g>
    ${clouds(260,694,1.34,'violet')}${clouds(1541,719,1.2,'violet')}
    ${dial()}
    ${nightTower(-31,480,1.2,'#272155')}${nightTower(131,580,.7,'#2d2461')}${nightTower(261,673,.5,'#2b235c')}
    ${nightTower(1568,526,1.1,'#242257')}${nightTower(1437,639,.6,'#272157')}${nightTower(1302,713,.44,'#282156')}
    ${clouds(-45,881,1.19,'dusk')}${clouds(852,951,1.34,'dusk')}${clouds(1711,881,1.26,'dusk')}
    <path fill="none" stroke="#ffda8d" stroke-width="2.8" opacity=".78" d="M-400-240Q0 371 454-41M-100-60Q128 320 518-36M1066-54Q1389 419 1775-50M1188-40Q1521 250 1793-79"/>
    ${lantern(144,206,.84)}${lantern(249,105,.43)}${lantern(1474,201,.75)}${lantern(1390,263,.36)}
    ${repeat(20,index=>star(8+index*113%1599,626+index*79%255,4+index%8))}
  </svg>`;
}
