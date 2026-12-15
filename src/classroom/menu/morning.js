import { gradient, repeat, star } from './ornaments.js';

function clock() {
  return `<g transform="translate(0 89)">
    <circle r="68" cy="6" fill="#744039"/><circle r="68" fill="url(#brass)"/>
    <circle r="61" fill="#333254" stroke="#945034" stroke-width="3"/>
    <circle r="47" fill="#fff0ac" stroke="#ea9b47" stroke-width="4"/>
    <circle r="37" fill="#ffcf77"/>${star(0,0,41)}
    ${repeat(12,index=>`<g transform="rotate(${index*30})">${star(0,55,index%3?3:7)}<rect x="-1.5" y="-45" width="3" height="6" fill="#894836"/></g>`)}
    <path d="M-29-17 4 2 28-24" stroke="#452f4a" fill="none" stroke-linecap="round" stroke-width="6"/><circle r="7" fill="#fba74b" stroke="#764036" stroke-width="3"/>
  </g>`;
}

function tower(left,top,scale,roof,withClock=false) {
  return `<g transform="translate(${left} ${top}) scale(${scale})" stroke="#734653" stroke-width="2.5" stroke-linejoin="round">
    <path d="M-73-12H73V380H-73Z" fill="url(#wall)"/>
    <path d="M-73 5H73V51L-73 20Z" stroke="none" fill="#90515d77"/>
    ${repeat(22,index=>`<path d="M${index*77%121-67} ${index*83%326+25}h${index%3*5+10}" stroke="#bc675d" stroke-opacity=".36" stroke-width="6"/>`)}
    ${[160,276].map(height=>`<g transform="translate(0 ${height})"><path d="M-82 0H82V13H-82Z" fill="url(#brass)"/>
      <path d="M-73 13H73V25H-73Z" stroke="none" fill="#85515c77"/></g>`).join('')}
    ${[46,193,307].map(height=>withClock&&height===46?clock():`<g transform="translate(0 ${height})">${[-49,0,49].map(offset=>`<use href="#arch" transform="translate(${offset} 0) scale(${offset?.68:1} 1)"/>`).join('')}</g>`).join('')}
    <path d="M-91-16H91L85 8-2 16-85 9Z" fill="url(#brass)"/>
    <path fill="url(#${roof})" d="M-104-9Q-48-59-8-177H8Q48-60 104-9Q-6 13-104-9Z"/>
    <path fill="#2c215750" stroke="none" d="M0-174Q23-42 48 0L103-9Q58-42 5-174Z"/>
    <path fill="#fffac43b" stroke="none" d="M-91-7Q-36-62-4-175L-36-1Z"/>
    <path d="M-74-41Q0-28 74-41M-51-77Q0-67 51-77M-32-114Q0-109 32-114" fill="none" stroke="#ffda80" stroke-opacity=".74" stroke-width="3"/>
    <path d="M-99-12Q-7 7 99-12L77-30M-8-177Q-48-59-101-10" fill="none" stroke="#ffe69a" stroke-width="4"/>
    <path d="M-15-156 0-196 15-156Z" fill="#eeaa4e"/><path d="M0-185V-249" stroke-width="5"/>
    <path d="M1-243C43-259 60-226 124-245C78-191 40-242 1-210Z" fill="#d33739"/>
    <path d="M4-239C42-251 77-223 111-238" fill="none" stroke="#ff9761" stroke-width="5"/>
    <circle cy="-249" r="6" fill="#ffe785"/>
    <g stroke="none">${star(30,-228,10)}${star(1,-54,19)}${star(-34,-24,6)}${star(32,-93,5)}</g>
  </g>`;
}

function cloud(left,top,size,tint) {
  return `<g transform="translate(${left} ${top}) scale(${size})">
    <path fill="${tint}" d="M-380 115Q-259-3-169 46Q-155-44-62-34C-20-169 139-107 149-2Q227-30 259 54Q374 32 422 153H-380Z"/>
    <path fill="#fffefa7a" d="M-296 68Q-246 10-171 53Q-144-45-53-23C-19-136 95-105 139-24Q46-122-29-4Q-124-20-137 91Q-215 36-296 68Z"/>
  </g>`;
}

function island() {
  return `<path fill="url(#rock)" stroke="#6c4550" stroke-width="4" d="M-355-3Q-333 62-260 95L-215 165-192 141-89 206-45 287-14 259 37 305 94 196 187 158 213 176 231 149 294 106 340-29Z"/>
    <path fill="#e28757" d="M-354-8-230 19-213 155-258 90-318 48ZM-203 18-153 38-169 146-196 135ZM-118 25-61 52-88 195-131 157Z"/>
    <path fill="#41244670" d="M165 66 338-24 292 103 225 143 208 121 166 153ZM55 95 121 67 85 200 36 296-14 253Z"/>
    <path fill="url(#grass)" d="M-361-10Q-331-110 17-109Q270-88 348-36C335 68-316 126-361-10Z"/>
    <path fill="#468056" d="M-360-13Q-182 125 347-37Q346 15 239 31Q193 43 186 84L165 49Q129 61 125 95Q115 129 103 61L-110 68Q-128 121-141 59L-278 41Q-306 66-310 27Z"/>
    <path fill="url(#cascade)" d="M-75 5Q15 8 86 32Q12 57 32 178L54 415H-60Q-9 91-75 5Z"/>
    <path fill="none" stroke="#fffaca" stroke-width="4" d="M-67 9Q-4 14 47 31M-49 44Q-21 32 32 48M-33 75Q-22 132-32 183M-18 77Q-8 142-17 227M20 64Q10 90 25 233"/>
    <path fill="#f7c170" d="M-248-50Q0-4-210 32L-117 50Q58 10-111-54Z"/>`;
}

function forest(left,top,count,seed) {
  return repeat(count,index=>{
    const scale = .55+.27*Math.sin(index*17+seed);
    const high = top+Math.sin(index*7+seed)*23;
    return `<use href="#ash-tree" transform="translate(${left+index*32} ${high}) scale(${scale})"/>`;
  });
}

function plane() {
  return `<path d="M1390-61C1222 31 1430 217 1009 195C717 183 949 77 968 168Q983 270 828 295" fill="none" stroke="#fffcee" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="5 13"/>
  <g class="glider"><g transform="translate(824 285) rotate(-14)" stroke="#456086" stroke-width="2.6" stroke-linejoin="round">
    <path d="M-82-13 75-49 38-8 84 41Z" fill="#fffdf1"/><path d="M-82-13 38-8 10 22 0 1Z" fill="#94c5e6"/>
    <path d="M-82-13 28-19 75-49 38-8Z" fill="#cee6f2"/><path d="M10 22 29 14 0 1Z" fill="#427399"/>
    <path d="M10-15 44 4" stroke="#ee7e51" stroke-width="6"/><g stroke="none">${star(47,16,11,'#e9a042')}</g>
  </g></g>`;
}

export function morning() {
  return `<svg viewBox="0 0 1600 900">
  <defs>
    ${gradient('sky',['#368bc7','#78ceec','#ffe7af','#eb8e84'])}
    ${gradient('glare',['#fff9c3','#fff3c880','#fff3c800'],'radial')}
    ${gradient('brass',['#ffc453','#ffe698','#f78a37','#ac4636'],'horizontal')}
    ${gradient('wall',['#ffe394','#fff6d0','#ffd397','#d29073','#a56365'],'horizontal')}
    ${gradient('plum',['#8982c9','#525090','#4c4076','#2b335b'],'diagonal')}
    ${gradient('azure',['#80e6ec','#238699','#1e507c','#272650'],'diagonal')}
    ${gradient('red',['#ff9350','#ec4c38','#992846'],'diagonal')}
    ${gradient('rock',['#a35747','#7c4150','#544163','#3b334e'])}
    ${gradient('grass',['#629539','#a8c843','#f1d852','#94ad33'])}
    ${gradient('cascade',['#57afb4','#b3fff8','#92e6ff90','#f5feff00'])}
    ${gradient('mist',['#fffbdc','#ffe2c0','#fab89b','#c77e91'])}
    ${gradient('pink',['#ffefd3','#ffd2b4','#e79389','#a46587'])}
    <g id="arch"><path d="M-16 64V21Q-16 8 0 1Q16 8 16 21V64Z" fill="#2a4c68" stroke="#ad5c3b" stroke-width="5"/>
      <path d="M-10 58V24Q-9 12 0 9Q9 12 10 24V58Z" fill="#ffca62" stroke="none"/>
      <path d="M0 6V62M-15 32H15M-21 66H21" stroke="#6d3942" stroke-width="4"/></g>
    <g id="ash-tree"><path d="M-6 0 0-99 7 0Z" fill="#75323d"/>
      <path d="M2-27C-41-28-43-67-27-84Q-23-124 1-136Q27-125 32-82C53-52 24-22 2-27Z" fill="#236157"/>
      <path d="M-18-41Q-44-44-27-94Q-14-129 2-136Q12-125 14-104Q33-59-18-41Z" fill="#69a73a"/>
      <path d="M-26-72Q-19-122 1-131Q12-97-26-72Z" fill="#cede52"/></g>
    <g id="mini">${island()}${tower(0,-270,1,'azure')}${tower(-118,-182,.57,'red')}${tower(105,-163,.48,'plum')}${forest(-211,-5,4,4)}${forest(135,4,4,0)}</g>
  </defs>
  <path fill="url(#sky)" d="M-800-160H2400V965H-800Z"/>
  <circle cx="374" cy="240" r="720" fill="url(#glare)"/>
  <g fill="#fff8ce" opacity=".15"><path d="M450-300 1640 1100 1050 910 276-300ZM160-300 602 1000 488 1000 92-300Z"/></g>
  <g opacity=".6">${cloud(-210,220,1.7,'#fff6dc')}${cloud(246,310,1,'#fff6dc')}${cloud(1735,224,1.36,'#fff6dc')}
    <path fill="#fffbe5" d="M61 170Q383 88 792 112Q382 118 61 170M1112 139Q1520 102 2018-76Q1575 118 1112 139"/>
  </g>
  ${cloud(463,577,2.3,'url(#mist)')}${cloud(1584,515,2.1,'url(#mist)')}
  <g opacity=".58"><use href="#mini" transform="translate(107 518) scale(.42)"/><use href="#mini" transform="translate(1530 359) scale(.32)"/></g>
  ${cloud(8,665,1.5,'url(#mist)')}${cloud(649,653,1.2,'url(#mist)')}${cloud(1680,576,1.5,'url(#mist)')}
  <g fill="none" stroke="#686187" stroke-linecap="round" stroke-width="3.5">${repeat(6,index=>`<path transform="translate(${639+index*26} ${95+Math.sin(index*1.25)*29}) scale(${.5+(index%3)*.34})" d="M-16-3Q-6-3 0 5Q4-5 16-7"/>`)}</g>
  <use href="#mini" transform="translate(719 489) scale(.138)"/>
  <path fill="url(#pink)" d="M-1100 898Q-100 726 535 795Q720 700 910 823Q1174 878 1268 806Q1600 700 2700 775V1250H-1100Z"/>
  <g transform="translate(1137 614)">
    ${island()}${forest(-304,-29,5,2)}${forest(185,-48,4,1)}
    ${tower(-134,-296,.65,'plum')}${tower(125,-284,.71,'red')}
    <path fill="url(#wall)" stroke="#724352" stroke-width="3" d="M-179-146H179V-39Q55 7-179-15Z"/>
    <path fill="url(#red)" stroke="#742e47" stroke-width="3" d="M-172-236H143L213-140Q-65-111-201-134Z"/>
    ${tower(-11,-343,.92,'azure',true)}
    <path d="M-90-103-11-168 75-105V-8L-10 12-90 5Z" fill="url(#wall)" stroke="#975044" stroke-width="4"/>
    <path fill="#217183" stroke="#71364d" stroke-width="4" d="M-114-98-12-191 99-98 75-91-10-156-88-91Z"/>
    <path stroke="#ffda5e" stroke-width="5" fill="none" d="M-101-98-12-176 89-97"/>
    <path fill="#543148" stroke="#c37639" stroke-width="8" d="M-45 5V-45Q-45-75-10-85Q26-74 26-43V6Z"/>
    <path d="M-10-77V4M-45-24H27" stroke="#e7953b" stroke-width="4"/>
    ${star(-10,-112,20,'#ca5d2e')}${star(-10,-112,12)}
    <path d="M-45 2 29 2 60 24-77 26Z" fill="#bd6343"/><path d="M-67 18H50M-54 9H36M-74 24H57" stroke="#ffeca0" stroke-width="4"/>
    ${tower(-181,-184,.49,'red')}${tower(171,-174,.47,'azure')}
    ${forest(-291,14,7,0)}${forest(89,0,7,6)}
    ${repeat(38,index=>`<circle cx="${index%2?85+(index*31)%144:-275+(index*67)%164}" cy="${7+index*23%30}" r="${2+index%4}" fill="${['#fff9d1','#ff682a','#fed444'][index%3]}"/>`)}
  </g>
  ${plane()}
  ${cloud(256,868,1.65,'url(#pink)')}${cloud(661,924,1.36,'url(#pink)')}${cloud(1704,802,1.95,'url(#pink)')}
  ${cloud(21,990,1.66,'url(#mist)')}${cloud(1155,1008,1.36,'url(#mist)')}
  <path fill="url(#mist)" d="M-1100 1020Q204 837 370 952Q443 914 556 940Q669 818 807 946Q958 868 1040 987Q1281 845 1467 955Q1775 866 2430 964V1450H-1100Z"/>
  <g class="shine">${repeat(23,index=>star(24+index*349%1560,36+index*129%830,4+index%6*2))}</g>
  </svg>`;
}
