import manifest from './spiderverse/manifest.json' with { type: 'json' };
import { repeat, star } from './ornaments.js';

const HERO_META = {
  nailong_baby: { role: '倒挂团子奶龙', look: 'nailong_baby' },
  nailong: { role: '搋子大奶龙', look: 'nailong' },
  taffy: { role: '永雏塔菲', look: 'taffy' },
  armor: { role: '灭建国 2099', look: 'armor' },
  xuewang: { role: '雪王', look: 'xuewang' },
  maodie: { role: '哈气耄耋', look: 'maodie' },
  anon_school: { role: '千早爱音', look: 'anon_school' },
  laoda: { role: '24号牢大', look: 'laoda' },
  zhuzhuxia: { role: '猪猪侠', look: 'zhuzhuxia' },
  postcoon: { role: '浣彩霞', look: 'postcoon' },
  digger: { role: '蓝翔挖掘机', look: 'digger' },
  dario_xmas: { role: '圣诞达里奥', look: 'dario_xmas' },
  gugugaga: { role: '高松灯企鹅', look: 'gugugaga' },
  leopard: { role: '丁真雪豹', look: 'leopard' },
  chili: { role: '川渝大厨', look: 'chili' },
  doubao: { role: '豆包', look: 'doubao' },
  lubi: { role: '鲁比', look: 'lubi' },
  berry: { role: '嘉然', look: 'berry' },
  spring: { role: '春天', look: 'spring' },
  maodie_maid: { role: '女仆长耄耋', look: 'maodie_maid' },
};

const FLOAT_SPEC = {
  spring: { dur: 5.4, delay: -0.7, dy: 1.05, dx: 0.28, rot: 0.9 },
  doubao: { dur: 4.9, delay: -2.1, dy: 1.1, dx: 0.3, rot: 1.0, rev: true },
  digger: { dur: 5.1, delay: -1.3, dy: 1.2, dx: 0.34, rot: 1.0 },
  lubi: { dur: 4.5, delay: -3.0, dy: 1.15, dx: 0.3, rot: 1.1, rev: true },
  berry: { dur: 4.7, delay: -1.8, dy: 1.15, dx: 0.3, rot: 1.0 },
  dario_xmas: { dur: 5.0, delay: -0.9, dy: 1.1, dx: 0.3, rot: 1.0, rev: true },
  maodie_maid: { dur: 4.6, delay: -2.6, dy: 1.2, dx: 0.34, rot: 1.1 },
  chili: { dur: 4.8, delay: -1.5, dy: 1.15, dx: 0.32, rot: 1.0, rev: true },
  postcoon: { dur: 4.4, delay: -0.6, dy: 1.35, dx: 0.38, rot: 1.2 },
  zhuzhuxia: { dur: 4.2, delay: -2.4, dy: 1.4, dx: 0.4, rot: 1.2, rev: true },
  laoda: { dur: 4.1, delay: -1.1, dy: 1.4, dx: 0.4, rot: 1.2 },
  gugugaga: { dur: 3.9, delay: -2.8, dy: 1.45, dx: 0.42, rot: 1.3, rev: true },
  leopard: { dur: 4.5, delay: -1.9, dy: 1.3, dx: 0.35, rot: 1.1 },
  maodie: { dur: 4.0, delay: -0.5, dy: 1.4, dx: 0.38, rot: 1.2 },
  armor: { dur: 4.9, delay: -2.2, dy: 1.15, dx: 0.32, rot: 0.9, rev: true },
  nailong: { dur: 4.3, delay: -1.4, dy: 1.35, dx: 0.38, rot: 1.2 },
  taffy: { dur: 3.9, delay: -2.9, dy: 1.4, dx: 0.38, rot: 1.2, rev: true },
  xuewang: { dur: 4.6, delay: -1.7, dy: 1.25, dx: 0.34, rot: 1.0 },
  anon_school: { dur: 4.1, delay: -0.8, dy: 1.35, dx: 0.38, rot: 1.2, rev: true },
};

const SPARKS = [
  [7, 15], [16, 8], [26, 21], [35, 11], [44, 6], [56, 7], [65, 12], [75, 22], [86, 10], [93, 17],
  [10, 32], [23, 38], [76, 36], [90, 31], [19, 52], [82, 50], [38, 45], [62, 46],
];

const pct = (r) => `left:${r.left}%;top:${r.top}%;width:${r.width}%;height:${r.height}%`;

function hexPoints(cx, cy, rx, ry, rotDeg = 0) {
  const rad = (rotDeg * Math.PI) / 180;
  return Array.from({ length: 6 }, (_, i) => {
    const a = rad + (i * Math.PI) / 3;
    return `${(cx + Math.cos(a) * rx).toFixed(1)},${(cy + Math.sin(a) * ry).toFixed(1)}`;
  }).join(' ');
}

function portalHexSvg(portrait) {
  const p = portrait ? 'p' : 'l';
  const [vbW, vbH, cx, cy, baseR] = portrait ? [1000, 2000, 500, 560, 430] : [1600, 900, 800, 255, 390];
  const rings = [
    { factor: 1.06, rot: 14, color: '#a56eff', width: 3.2, cls: 'sv-hex sv-hex-a' },
    { factor: 0.87, rot: 28, color: '#ff52a8', width: 2.8, cls: 'sv-hex sv-hex-b' },
    { factor: 0.69, rot: 9, color: '#38ebff', width: 2.6, cls: 'sv-hex sv-hex-a' },
    { factor: 0.52, rot: 21, color: '#ffe17a', width: 2.2, cls: 'sv-hex sv-hex-b', dash: '14 10' },
  ];
  const hexVertices = Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3 + 0.24;
    return star((cx + Math.cos(a) * baseR * 0.87).toFixed(1), (cy + Math.sin(a) * baseR * 0.8).toFixed(1), i % 2 ? 12 : 9, i % 2 ? '#ffe48a' : '#7ef4ff');
  }).join('');

  return `<svg class="sv-portal-hex" viewBox="0 0 ${vbW} ${vbH}" aria-hidden="true">
    <defs>
      <radialGradient id="${p}-rift-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fff0c9" stop-opacity=".42"/>
        <stop offset="38%" stop-color="#8b62ff" stop-opacity=".28"/>
        <stop offset="72%" stop-color="#38e8ff" stop-opacity=".12"/>
        <stop offset="100%" stop-color="#24104c" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="${cx}" cy="${cy}" r="${baseR * 1.1}" fill="url(#${p}-rift-glow)"/>
    <g opacity=".68" fill="none" stroke-linejoin="round">
      <circle cx="${cx}" cy="${cy}" r="${(baseR * 0.96).toFixed(1)}" stroke="#ffe27a" stroke-width="1.6" stroke-dasharray="6 14" opacity=".45"/>
      ${rings.map((r) => `<g style="transform-origin:${cx}px ${cy}px" class="${r.cls}">
        <polygon points="${hexPoints(cx, cy, baseR * r.factor, baseR * r.factor * 0.92, r.rot)}" stroke="${r.color}" stroke-width="${r.width}"${r.dash ? ` stroke-dasharray="${r.dash}"` : ''}/>
      </g>`).join('')}
      <g style="transform-origin:${cx}px ${cy}px" class="sv-hex-b">${hexVertices}</g>
    </g>
  </svg>`;
}

// 远景天际线：保留上半区角色清透直出，40%~43% 以下自然过渡到暮光蓝紫夜空与温柔网点渐变
function skylineFarSvg(mode) {
  const port = mode === 'port';
  const p = port ? 'p' : 'l';
  const [W, H] = port ? [1000, 2000] : [1600, 900];
  const [dotY, dotH] = port ? [880, 620] : [440, 310];

  const skyStops = port
    ? `<stop offset="0%" stop-color="#24104c" stop-opacity="0"/>
       <stop offset="41%" stop-color="#24104c" stop-opacity="0"/>
       <stop offset="47%" stop-color="#5c68cc" stop-opacity=".78"/>
       <stop offset="54%" stop-color="#8fb9f6" stop-opacity=".95"/>
       <stop offset="68%" stop-color="#696fc8" stop-opacity=".99"/>
       <stop offset="86%" stop-color="#4a3e99" stop-opacity="1"/>
       <stop offset="100%" stop-color="#2e1f6b" stop-opacity="1"/>`
    : `<stop offset="0%" stop-color="#24104c" stop-opacity="0"/>
       <stop offset="43%" stop-color="#24104c" stop-opacity="0"/>
       <stop offset="50%" stop-color="#5c68cc" stop-opacity=".78"/>
       <stop offset="57%" stop-color="#8fb9f6" stop-opacity=".95"/>
       <stop offset="70%" stop-color="#696fc8" stop-opacity=".99"/>
       <stop offset="87%" stop-color="#4a3e99" stop-opacity="1"/>
       <stop offset="100%" stop-color="#2e1f6b" stop-opacity="1"/>`;

  const farHills = port
    ? `M0 950 L70 895 L140 922 L220 855 L310 915 L410 945 L610 945 L700 892 L790 840 L885 890 L950 865 L1000 905 L1000 ${H} L0 ${H} Z`
    : `M0 515 L85 470 L155 495 L235 430 L325 480 L415 468 L495 510 L1105 510 L1190 462 L1285 422 L1375 478 L1470 438 L1545 474 L1600 452 L1600 ${H} L0 ${H} Z`;

  const beams = port
    ? `<polygon points="500,890 80,1540 340,1540" fill="url(#${p}-beam)" opacity=".18"/>
       <polygon points="500,890 650,1540 920,1540" fill="url(#${p}-beam)" opacity=".18"/>
       <polygon points="500,880 350,1560 650,1560" fill="url(#${p}-beam)" opacity=".22"/>`
    : `<polygon points="800,462 180,900 450,900" fill="url(#${p}-beam)" opacity=".18"/>
       <polygon points="800,462 1130,900 1420,900" fill="url(#${p}-beam)" opacity=".18"/>
       <polygon points="800,455 620,900 980,900" fill="url(#${p}-beam)" opacity=".22"/>`;

  return `<svg class="sv-skyline sv-sky-far" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" stroke="none" aria-hidden="true">
    <defs>
      <linearGradient id="${p}-sky-lower" x1="0" y1="0" x2="0" y2="1">
        ${skyStops}
      </linearGradient>
      <linearGradient id="${p}-hills" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#646ac9" stop-opacity=".5"/>
        <stop offset="65%" stop-color="#49439e" stop-opacity="0"/>
        <stop offset="100%" stop-color="#49439e" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="${p}-beam" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#eef9ff" stop-opacity=".55"/>
        <stop offset="100%" stop-color="#7c87e2" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="${p}-band-fade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
        <stop offset="25%" stop-color="#ffffff" stop-opacity=".88"/>
        <stop offset="68%" stop-color="#ffffff" stop-opacity=".65"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
      <pattern id="${p}-halftone" width="14" height="14" patternUnits="userSpaceOnUse">
        <circle cx="3.5" cy="3.5" r="1.8" fill="#d9f2ff" fill-opacity=".34"/>
        <circle cx="10.5" cy="10.5" r="1.4" fill="#ff9cd6" fill-opacity=".24"/>
      </pattern>
      <mask id="${p}-dot-mask">
        <rect x="0" y="${dotY}" width="${W}" height="${dotH}" fill="url(#${p}-band-fade)"/>
      </mask>
    </defs>
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#${p}-sky-lower)"/>
    <path d="${farHills}" fill="url(#${p}-hills)"/>
    <rect x="0" y="${dotY}" width="${W}" height="${dotH}" fill="url(#${p}-halftone)" mask="url(#${p}-dot-mask)"/>
    ${beams}
  </svg>`;
}

// 中景：全糖学院六站地标混剪天际线（钟楼 + 双桥拱廊 + 星轨观测台 + 云端书库 + 糖霜云湾），精准避让前排人脸并在下半区两侧融入学院浮岛高架与星图
function skylineMidSvg(mode) {
  const port = mode === 'port';
  const p = port ? 'p' : 'l';
  const [W, H] = port ? [1000, 2000] : [1600, 900];

  const towerDefs = `<defs>
    <linearGradient id="${p}-wall-lit" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#e3f4ff"/>
      <stop offset="100%" stop-color="#a2b4ef"/>
    </linearGradient>
    <linearGradient id="${p}-wall-shade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#96a3e8"/>
      <stop offset="100%" stop-color="#5d58ad"/>
    </linearGradient>
    <linearGradient id="${p}-roof" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#6963c2"/>
      <stop offset="100%" stop-color="#3c2f80"/>
    </linearGradient>
    <linearGradient id="${p}-cloud" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#d6ebff"/>
      <stop offset="36%" stop-color="#a4c6f7"/>
      <stop offset="74%" stop-color="#7a84dc" stop-opacity=".22"/>
      <stop offset="100%" stop-color="#6264bd" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${p}-win-glow" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff8bf"/>
      <stop offset="100%" stop-color="#ffbe5c"/>
    </linearGradient>
  </defs>`;

  if (port) {
    return `<svg class="sv-skyline sv-sky-mid" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" stroke="none" aria-hidden="true">
      ${towerDefs}
      <!-- 左侧：学院主钟楼 + 内侧工坊圆顶（顺着空隙下移，不挡灭建国正脸） -->
      <g stroke="#392c73" stroke-width="2.8" stroke-linejoin="round">
        <path d="M0 995 H235 V1085 H0 Z" fill="url(#${p}-wall-shade)" opacity=".72"/>
        <rect x="24" y="875" width="108" height="220" fill="url(#${p}-wall-lit)"/>
        <rect x="96" y="875" width="36" height="220" fill="url(#${p}-wall-shade)"/>
        <polygon points="16,875 78,778 140,875" fill="url(#${p}-roof)"/>
        <line x1="78" y1="778" x2="78" y2="744"/>
        <polygon points="78,746 112,756 78,767" fill="#ff76a8"/>
        <circle cx="62" cy="924" r="21" fill="#fff9de"/>
        <path d="M62 910 V924 L73 930" fill="none" stroke-linecap="round"/>
        <rect x="48" y="966" width="20" height="34" rx="10" fill="url(#${p}-win-glow)" class="sv-win"/>
        <rect x="104" y="966" width="16" height="30" rx="8" fill="url(#${p}-win-glow)" class="sv-win" style="--d:-1.2s"/>
        <!-- 内侧工坊圆顶 -->
        <path d="M144 965 Q144 922 186 922 Q228 922 228 965 Z" fill="url(#${p}-roof)"/>
        <rect x="148" y="965" width="76" height="125" fill="url(#${p}-wall-shade)"/>
        <rect x="176" y="988" width="18" height="28" rx="9" fill="url(#${p}-win-glow)" class="sv-win" style="--d:-1.6s"/>
      </g>
      <!-- 右侧：星轨观测台 + 云端书库尖顶（贴外侧避让雪王面庞） -->
      <g stroke="#392c73" stroke-width="2.8" stroke-linejoin="round">
        <path d="M765 995 H1000 V1085 H765 Z" fill="url(#${p}-wall-shade)" opacity=".72"/>
        <path d="M768 962 Q768 918 812 918 Q856 918 856 962 Z" fill="url(#${p}-roof)"/>
        <rect x="772" y="962" width="80" height="130" fill="url(#${p}-wall-lit)"/>
        <ellipse cx="812" cy="940" rx="64" ry="15" transform="rotate(-14 812 940)" fill="none" stroke="#5ceeff" stroke-width="2.4" class="sv-obs-ring"/>
        <rect x="802" y="988" width="18" height="28" rx="9" fill="url(#${p}-win-glow)" class="sv-win" style="--d:-.9s"/>
        <rect x="866" y="865" width="108" height="230" fill="url(#${p}-wall-lit)"/>
        <rect x="938" y="865" width="36" height="230" fill="url(#${p}-wall-shade)"/>
        <polygon points="858,865 920,768 982,865" fill="url(#${p}-roof)"/>
        <line x1="920" y1="768" x2="920" y2="736"/>
        <polygon points="920,738 952,747 920,757" fill="#ffe17a"/>
        <rect x="890" y="908" width="22" height="40" rx="11" fill="url(#${p}-win-glow)" class="sv-win" style="--d:-.7s"/>
        <rect x="890" y="972" width="22" height="40" rx="11" fill="url(#${p}-win-glow)" class="sv-win" style="--d:-2.1s"/>
      </g>
      <!-- 糖霜云湾暮蓝棉云（自然溶入下方夜色） -->
      <path d="M-20 1068 Q90 1005 205 1046 Q310 1012 415 1044 Q500 1026 585 1044 Q690 1012 795 1046 Q910 1005 1020 1068 L1020 1420 L-20 1420 Z" fill="url(#${p}-cloud)"/>
      <!-- 下半区两侧低对比学院浮岛与高架剪影（衬托全糖氛围且不干扰中路按钮） -->
      <g opacity=".24" stroke="none">
        <path d="M0 1320 H220 V1390 H196 V1352 A24 24 0 0 0 148 1352 V1390 H108 V1352 A24 24 0 0 0 60 1352 V1390 H0 Z" fill="#645fc2"/>
        <polygon points="28,1515 162,1505 138,1578 72,1594" fill="#645fc2"/>
        <path d="M62 1508 Q96 1466 130 1508 Z" fill="#858ee0"/>
        <polygon points="10,1678 118,1672 98,1725 38,1738" fill="#574fb4"/>
        <path d="M1000 1320 H780 V1390 H804 V1352 A24 24 0 0 1 852 1352 V1390 H892 V1352 A24 24 0 0 1 940 1352 V1390 H1000 Z" fill="#645fc2"/>
        <polygon points="972,1515 838,1505 862,1578 928,1594" fill="#645fc2"/>
        <path d="M870 1508 Q904 1466 938 1508 Z" fill="#858ee0"/>
        <polygon points="990,1678 882,1672 902,1725 962,1738" fill="#574fb4"/>
      </g>
      <g fill="none" stroke="#bce8ff" stroke-opacity=".22" stroke-width="1.4">
        <polyline points="42,1435 128,1472 95,1615 168,1688"/>
        <polyline points="958,1435 872,1472 905,1615 832,1688"/>
      </g>
      <g opacity=".65">
        ${star(95, 1450, 7, '#ffe78f')}${star(168, 1688, 6, '#7ef4ff')}${star(905, 1450, 7, '#ff98d2')}${star(832, 1688, 6, '#ffe78f')}
        ${star(385, 970, 7, '#fff7cc')}${star(615, 970, 7, '#7ef4ff')}
      </g>
    </svg>`;
  }

  return `<svg class="sv-skyline sv-sky-mid" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" stroke="none" aria-hidden="true">
    ${towerDefs}
    <!-- 浮空炼金石：点缀在间隙之间 -->
    <g opacity=".8">
      <polygon points="420,446 448,440 441,460 427,462" fill="#7c7ad0" stroke="#392c73" stroke-width="2.2"/>
      <polygon points="1144,442 1172,436 1165,456 1151,458" fill="#7c7ad0" stroke="#392c73" stroke-width="2.2"/>
    </g>
    <!-- 左侧天际线：铜罐工坊圆顶 + 学院主钟楼 + 内侧拱廊副塔 -->
    <g stroke="#36286e" stroke-width="2.6" stroke-linejoin="round">
      <path d="M0 496 H112 V558 H0 Z" fill="url(#${p}-wall-shade)" opacity=".76"/>
      <!-- 左侧铜罐工坊塔 (x=18..94, peak 420) -->
      <rect x="22" y="458" width="68" height="107" fill="url(#${p}-wall-shade)"/>
      <path d="M18 458 Q18 420 56 420 Q94 420 94 458 Z" fill="url(#${p}-roof)"/>
      <rect x="47" y="486" width="16" height="26" rx="8" fill="url(#${p}-win-glow)" class="sv-win"/>
      <!-- 内侧拱廊桥与小尖塔 (x=206..410, arch top 486, turret peak 428) -->
      <path d="M206 486 H410 V556 H206 Z" fill="url(#${p}-wall-shade)" opacity=".76"/>
      <path d="M244 556 V526 A18 18 0 0 1 280 526 V556 Z" fill="#463a8b" opacity=".7"/>
      <path d="M292 556 V528 A16 16 0 0 1 324 528 V556 Z" fill="#463a8b" opacity=".7"/>
      <rect x="346" y="474" width="56" height="90" fill="url(#${p}-wall-lit)"/>
      <polygon points="340,474 374,428 408,474" fill="url(#${p}-roof)"/>
      <rect x="365" y="494" width="16" height="26" rx="8" fill="url(#${p}-win-glow)" class="sv-win" style="--d:-.4s"/>
      <!-- 学院主钟楼 (x=108..198, peak 346, flag 318, clock 148,448) -->
      <rect x="116" y="408" width="74" height="164" fill="url(#${p}-wall-lit)"/>
      <rect x="166" y="408" width="24" height="164" fill="url(#${p}-wall-shade)"/>
      <polygon points="108,408 153,346 198,408" fill="url(#${p}-roof)"/>
      <line x1="153" y1="346" x2="153" y2="318"/><polygon points="153,320 183,328 153,337" fill="#ff6aa8"/>
      <circle cx="148" cy="448" r="21" fill="#fff9e2" stroke-width="2.6"/>
      <path d="M148 434 V448 L159 453" fill="none" stroke-linecap="round"/>
      <rect x="136" y="488" width="22" height="36" rx="11" fill="url(#${p}-win-glow)" class="sv-win" style="--d:-1.1s"/>
      <rect x="171" y="476" width="14" height="26" rx="7" fill="url(#${p}-win-glow)" class="sv-win" style="--d:-2.4s"/>
    </g>

    <!-- 右侧天际线：星轨观测台 + 云端书库主尖塔 + 右副塔 -->
    <g stroke="#36286e" stroke-width="2.6" stroke-linejoin="round">
      <path d="M1252 492 H1600 V556 H1252 Z" fill="url(#${p}-wall-shade)" opacity=".76"/>
      <path d="M1292 556 V526 A18 18 0 0 1 1328 526 V556 Z" fill="#463a8b" opacity=".7"/>
      <!-- 星轨观测台 (x=1168..1262, peak 418, rings at 1215,434) -->
      <rect x="1172" y="456" width="86" height="112" fill="url(#${p}-wall-lit)"/>
      <rect x="1234" y="456" width="24" height="112" fill="url(#${p}-wall-shade)"/>
      <path d="M1168 456 Q1168 418 1215 418 Q1262 418 1262 456 Z" fill="url(#${p}-roof)"/>
      <ellipse cx="1215" cy="434" rx="64" ry="15" transform="rotate(-15 1215 434)" fill="none" stroke="#38ebff" stroke-width="2.4" class="sv-obs-ring"/>
      <ellipse cx="1215" cy="434" rx="54" ry="12" transform="rotate(11 1215 434)" fill="none" stroke="#ffe17a" stroke-width="1.9" opacity=".9"/>
      <rect x="1200" y="484" width="18" height="30" rx="9" fill="url(#${p}-win-glow)" class="sv-win" style="--d:-1.8s"/>
      <!-- 云端书库高塔 (x=1368..1452, peak 344, flag 316) -->
      <rect x="1374" y="406" width="72" height="166" fill="url(#${p}-wall-lit)"/>
      <rect x="1422" y="406" width="24" height="166" fill="url(#${p}-wall-shade)"/>
      <polygon points="1368,406 1410,344 1452,406" fill="url(#${p}-roof)"/>
      <line x1="1410" y1="344" x2="1410" y2="316"/><polygon points="1410,318 1440,326 1410,335" fill="#ffe17a"/>
      <rect x="1392" y="438" width="20" height="36" rx="10" fill="url(#${p}-win-glow)" class="sv-win" style="--d:-.6s"/>
      <rect x="1392" y="492" width="20" height="34" rx="10" fill="url(#${p}-win-glow)" class="sv-win" style="--d:-2.6s"/>
      <!-- 最右副塔 (x=1476..1564, peak 412) -->
      <rect x="1482" y="458" width="76" height="110" fill="url(#${p}-wall-lit)"/>
      <rect x="1534" y="458" width="24" height="110" fill="url(#${p}-wall-shade)"/>
      <polygon points="1476,458 1520,412 1564,458" fill="url(#${p}-roof)"/>
      <rect x="1504" y="486" width="18" height="30" rx="9" fill="url(#${p}-win-glow)" class="sv-win" style="--d:-1.5s"/>
    </g>

    <!-- 糖霜云湾暮蓝棉云（自然溶入下方夜色） -->
    <path d="M-30 546 Q95 504 220 532 Q340 508 465 540 Q600 516 715 542 Q800 526 885 542 Q1000 516 1135 540 Q1260 508 1380 532 Q1505 504 1630 546 L1630 700 L-30 700 Z" fill="url(#${p}-cloud)"/>
    <!-- 下半区两侧低对比学院浮岛、拱桥剪影与星座连线（衬托全糖氛围且完全避开按钮中心区） -->
    <g opacity=".24" stroke="none">
      <path d="M0 605 H355 V662 H325 V632 A22 22 0 0 0 281 632 V662 H241 V632 A22 22 0 0 0 197 632 V662 H157 V632 A22 22 0 0 0 113 632 V662 H0 Z" fill="#645fc2"/>
      <polygon points="168,708 322,698 294,768 206,784" fill="#645fc2"/>
      <path d="M214 701 Q246 660 278 701 Z" fill="#858ee0"/>
      <polygon points="62,790 162,782 144,826 84,836" fill="#574fb4"/>
      <path d="M1600 605 H1245 V662 H1275 V632 A22 22 0 0 1 1319 632 V662 H1359 V632 A22 22 0 0 1 1403 632 V662 H1443 V632 A22 22 0 0 1 1487 632 V662 H1600 Z" fill="#645fc2"/>
      <polygon points="1432,708 1278,698 1306,768 1394,784" fill="#645fc2"/>
      <path d="M1322 701 Q1354 660 1386 701 Z" fill="#858ee0"/>
      <polygon points="1538,790 1438,782 1456,826 1516,836" fill="#574fb4"/>
    </g>
    <g fill="none" stroke="#bce8ff" stroke-opacity=".22" stroke-width="1.4">
      <polyline points="95,612 170,645 245,606 342,672 292,756"/>
      <polyline points="1505,612 1430,645 1355,606 1258,672 1308,756"/>
    </g>
    <g opacity=".68">
      ${star(482, 492, 7, '#fff7cc')}${star(1118, 490, 7, '#7ef4ff')}
      ${star(292, 756, 7, '#ffe78f')}${star(170, 645, 5, '#7ef4ff')}
      ${star(1308, 756, 7, '#ff98d2')}${star(1430, 645, 5, '#ffe78f')}
    </g>
  </svg>`;
}

// 前景角落屋檐与学院暖灯笼（避开正中按钮群，给下半区两侧补上电影景框与糖果色彩）
function skylineForeSvg(mode) {
  const port = mode === 'port';
  const p = port ? 'p' : 'l';
  const [W, H] = port ? [1000, 2000] : [1600, 900];
  if (port) {
    return `<svg class="sv-skyline sv-sky-fore" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" stroke="none" aria-hidden="true">
      <defs>
        <radialGradient id="${p}-lnt" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffe78f" stop-opacity=".75"/>
          <stop offset="100%" stop-color="#ffe78f" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <path d="M0 1715 L145 1785 L120 2000 L0 2000 Z" fill="#2e2066"/>
      <path d="M0 1715 L145 1785" fill="none" stroke="#38ebff" stroke-width="2" stroke-opacity=".5"/>
      <path d="M1000 1715 L855 1785 L880 2000 L1000 2000 Z" fill="#2e2066"/>
      <path d="M1000 1715 L855 1785" fill="none" stroke="#ff52a8" stroke-width="2" stroke-opacity=".5"/>
      <circle cx="115" cy="1812" r="46" fill="url(#${p}-lnt)"/>
      <rect x="103" y="1792" width="24" height="32" rx="8" fill="#ffe58c" stroke="#22103d" stroke-width="2.5"/>
      <circle cx="885" cy="1812" r="46" fill="url(#${p}-lnt)"/>
      <rect x="873" y="1792" width="24" height="32" rx="8" fill="#ffe58c" stroke="#22103d" stroke-width="2.5"/>
      <g opacity=".75">${star(82, 1742, 7, '#7ef4ff')}${star(158, 1838, 5, '#ffe78f')}${star(918, 1742, 7, '#ff98d2')}${star(842, 1838, 5, '#ffe78f')}</g>
    </svg>`;
  }
  return `<svg class="sv-skyline sv-sky-fore" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" stroke="none" aria-hidden="true">
    <defs>
      <radialGradient id="${p}-lnt" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffe88f" stop-opacity=".78"/>
        <stop offset="100%" stop-color="#ffe88f" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <!-- 左下前景学院檐角与魔法路灯 -->
    <g>
      <path d="M0 645 Q130 695 270 765 L310 900 L0 900 Z" fill="#2d1f66"/>
      <path d="M0 645 Q130 695 270 765" fill="none" stroke="#38ebff" stroke-width="2.5" opacity=".55"/>
      <path d="M210 742 L210 660 Q210 638 232 638 L244 638" fill="none" stroke="#21124a" stroke-width="5" stroke-linecap="round"/>
      <circle cx="244" cy="662" r="52" fill="url(#${p}-lnt)"/>
      <rect x="231" y="644" width="26" height="34" rx="9" fill="#ffe68a" stroke="#22103d" stroke-width="2.6"/>
      <rect x="82" y="758" width="24" height="36" rx="12" fill="#ffe38a" opacity=".78" class="sv-win"/>
      <rect x="130" y="776" width="24" height="36" rx="12" fill="#ffe38a" opacity=".78" class="sv-win" style="--d:-1.4s"/>
      ${star(292, 692, 7, '#7ef4ff')}${star(184, 718, 5, '#ffe78f')}
    </g>
    <!-- 右下前景学院檐角与魔法路灯 -->
    <g>
      <path d="M1600 645 Q1470 695 1330 765 L1290 900 L1600 900 Z" fill="#2d1f66"/>
      <path d="M1600 645 Q1470 695 1330 765" fill="none" stroke="#ff52a8" stroke-width="2.5" opacity=".55"/>
      <path d="M1390 742 L1390 660 Q1390 638 1368 638 L1356 638" fill="none" stroke="#21124a" stroke-width="5" stroke-linecap="round"/>
      <circle cx="1356" cy="662" r="52" fill="url(#${p}-lnt)"/>
      <rect x="1343" y="644" width="26" height="34" rx="9" fill="#ffe68a" stroke="#22103d" stroke-width="2.6"/>
      <rect x="1494" y="758" width="24" height="36" rx="12" fill="#ffe38a" opacity=".78" class="sv-win" style="--d:-.9s"/>
      <rect x="1446" y="776" width="24" height="36" rx="12" fill="#ffe38a" opacity=".78" class="sv-win" style="--d:-2.1s"/>
      ${star(1308, 692, 7, '#ff98d2')}${star(1416, 718, 5, '#ffe78f')}
    </g>
  </svg>`;
}

function heroSprite(mode, key, urls) {
  const info = manifest[mode];
  const rect = info.layers[key];
  const blink = info.blinks[key];
  const meta = HERO_META[key] || { role: key, look: key };
  const cfg = FLOAT_SPEC[key] || { dur: 4.4, delay: -1.0, dy: 1.2, dx: 0.35, rot: 1.1 };
  const rev = cfg.rev ? ' rev' : '';
  const vars = `--dur:${cfg.dur}s;--delay:${cfg.delay}s;--dy:${cfg.dy}%;--dx:${cfg.dx}%;--rot:${cfg.rot}deg`;
  const blinkTag = blink
    ? `<img class="blink" src="${urls[`${mode}-${key}-blink`]}" alt="" draggable="false" style="${pct(blink)}">`
    : '';
  return `<div class="hero" data-hero="${meta.look}" aria-label="${meta.role}" style="${pct(rect)}"><div class="sv-float${rev}" style="${vars}"><img class="hero-base" src="${urls[`${mode}-${key}`]}" alt="" draggable="false">${blinkTag}</div></div>`;
}

function centerHeroBlock(mode, urls) {
  const info = manifest[mode];
  const rect = info.layers.nailong_baby;
  const blink = info.blinks.nailong_baby;
  const anchor = info.webAnchor;
  const portrait = mode === 'port';

  // 横屏资源在顶部齐平裁切，须略微向上锚定避免平切露边；竖屏带完整双脚可下放露出发光糖丝
  const heroBox = portrait
    ? { left: 24.5, top: 15.8, width: 51.0, height: 29.8 }
    : {
        left: +(rect.left + rect.width * 0.09).toFixed(2),
        top: -2.4,
        width: +(rect.width * 0.82).toFixed(2),
        height: +(rect.height * 0.82).toFixed(2),
      };
  const webLen = portrait ? 26.0 : 10.0;
  const webStyle = `left:${anchor.x}%;top:-4%;height:${webLen.toFixed(2)}%`;

  const blinkTag = blink
    ? `<img class="blink" src="${urls[`${mode}-nailong_baby-blink`]}" alt="" draggable="false" style="${pct(blink)}">`
    : '';
  const webSvg = `<svg class="sv-web-line" viewBox="0 0 28 120" preserveAspectRatio="none" style="${webStyle}" aria-hidden="true">
    <line x1="14" y1="0" x2="14" y2="118" stroke="#ff52a8" stroke-width="6" opacity=".45"/>
    <line x1="14" y1="0" x2="14" y2="118" stroke="#e8fcff" stroke-width="2.6" stroke-linecap="round"/>
    <line x1="10" y1="0" x2="14" y2="42" stroke="#38ebff" stroke-width="1.4" opacity=".82"/>
    <line x1="18" y1="0" x2="14" y2="36" stroke="#ffe17a" stroke-width="1.4" opacity=".82"/>
    <circle cx="14" cy="112" r="4" fill="#ffe17a" stroke="#22103d" stroke-width="1.5"/>
  </svg>`;
  return `<div class="sv-pendulum" style="--anchor-x:${anchor.x}%">
    ${webSvg}
    <div class="hero sv-center-hero" data-hero="nailong_baby" aria-label="倒挂团子奶龙" style="${pct(heroBox)}">
      <div class="sv-hero-hop">
        <img class="hero-base" src="${urls[`${mode}-nailong_baby`]}" alt="" draggable="false">
        ${blinkTag}
      </div>
    </div>
  </div>`;
}

function buildStage(mode, urls) {
  const info = manifest[mode];
  const portrait = mode === 'port';
  const tierHtml = (tier) => info.wall
    .filter((entry) => entry.tier === tier)
    .map((entry) => heroSprite(mode, entry.key, urls))
    .join('');
  const sparksHtml = `<div class="sv-sparks" aria-hidden="true">${SPARKS.map(([x, y], i) => `<i style="left:${x}%;top:${y}%;--period:${2.6 + (i % 5) * 0.45}s;--phase:-${i * 0.6}s;--span:${portrait ? 0.9 + (i % 3) * 0.35 : 0.45 + (i % 3) * 0.22}%"></i>`).join('')}</div>`;
  const mist = info.layers['city-mist'];

  return `<div class="live-stage sv-${mode}">
    <div class="plane sv-plane-bg" data-depth="0.16">
      <img class="layer" src="${urls[`${mode}-bg`]}" alt="" draggable="false" style="${pct(info.layers.bg)}">
      ${portalHexSvg(portrait)}
      ${sparksHtml}
    </div>
    <div class="plane sv-plane-back" data-depth="0.34">${tierHtml('back')}</div>
    <div class="plane sv-plane-mid" data-depth="0.62">${tierHtml('mid')}</div>
    <div class="plane sv-plane-front" data-depth="0.92">${tierHtml('front')}</div>
    <div class="plane sv-plane-sky-far" data-depth="1.04">${skylineFarSvg(mode)}</div>
    <div class="plane sv-plane-city" data-depth="1.18">
      ${skylineMidSvg(mode)}
      <img class="layer sv-city-mist" src="${urls[`${mode}-city-mist`]}" alt="" draggable="false" style="${pct(mist)}">
      <div class="sv-mist-glow"></div>
    </div>
    <div class="plane sv-plane-sky-fore" data-depth="1.34">${skylineForeSvg(mode)}</div>
    <div class="plane sv-plane-hero" data-depth="1.52">${centerHeroBlock(mode, urls)}</div>
  </div>`;
}

export function buildSpiderverseMarkup(urls) {
  return `<div class="spiderverse"><div class="sv-art">
    <picture class="poster-fallback"><source media="(max-aspect-ratio:1/1)" srcset="${urls['spiderverse-port']}"><img class="poster" alt="" width="2400" height="1350" fetchpriority="high" decoding="async" src="${urls['spiderverse-land']}"></picture>
    ${buildStage('land', urls)}
    ${buildStage('port', urls)}
    <canvas class="sv-fx" aria-hidden="true"></canvas>
  </div></div>
  <div class="hero-quip" role="status" hidden></div>`;
}
