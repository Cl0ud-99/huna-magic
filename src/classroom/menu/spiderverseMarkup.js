import { campus } from './spiderverseCampus.js';
import manifest from './spiderverse/manifest.json' with { type: 'json' };

const HERO_NAMES = {
  nailong_baby: '倒挂团子奶龙',
  nailong: '搋子大奶龙',
  taffy: '永雏塔菲',
  armor: '灭建国 2099',
  xuewang: '雪王',
  maodie: '哈气耄耋',
  anon_school: '千早爱音',
  laoda: '24号牢大',
  zhuzhuxia: '猪猪侠',
  postcoon: '浣彩霞',
  snowbell: '赛马娘·雪铃',
  dario_xmas: '圣诞达里奥',
  gugugaga: '高松灯企鹅',
  leopard: '丁真雪豹',
  chili: '川渝大厨',
  doubao: '豆包',
  lubi: '鲁比',
  berry: '嘉然',
  spring: '春天',
  maodie_maid: '女仆长耄耋',
};

// Some of the universes deliberately use stepped animation.
const FRAME_RATES = { gugugaga: 8, doubao: 8, maodie: 10, leopard: 10, anon_school: 12, zhuzhuxia: 12 };

const pct = (r) => `left:${r.left}%;top:${r.top}%;width:${r.width}%;height:${r.height}%`;

function portalHexSvg(portrait) {
  const rings = [
    [458, 5, '#ff285e', '192 15 3 14 27 6', 'sv-hex-a'],
    [422, 2, '#ff97e6', '11 6 37 85', 'sv-hex-a'],
    [377, 6, '#13eefc', '54 13 175 90', 'sv-hex-b'],
    [354, 2, '#8d6bff', '4 8 4 43 330 18', 'sv-hex-b'],
    [312, 3, '#ff398b', '95 38 14 10', 'sv-hex-a'],
  ];
  const polygons = rings.map(([radius, width, color, dash, cls], index) => {
    const points = Array.from({ length: 6 }, (_, i) => {
      const angle = (i * Math.PI / 3) + index * 0.19;
      return `${Math.round(Math.cos(angle) * radius)},${Math.round(Math.sin(angle) * radius)}`;
    }).join(' ');
    return `<polygon class="${cls}" points="${points}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
  });
  return `<svg class="sv-portal-hex" viewBox="-500 -500 1000 1000" style="top:${portrait ? 31 : 30}%" fill="none" aria-hidden="true">
    ${polygons.join('')}
  </svg>`;
}

function heroSprite(info, key, urls, index) {
  const rect = info.layers[key];
  const center = key === 'nailong_baby';
  const fromLeft = rect.left + rect.width / 2 < 50;
  const delay = 400 + Math.floor(index / 4) * 52;
  const url = urls[rect.file.slice(0, -5)];
  const pupils = center ? `<img class="sv-pupils" src="${url}" alt="" draggable="false">` : '';
  return `<div class="hero ${center ? 'sv-center-hero' : 'sv-guest'}" data-hero="${key}" aria-label="${HERO_NAMES[key]}"
      data-fps="${FRAME_RATES[key] || 0}" data-blink="${info.blinks[key].frame}"
      style="${pct(rect)};--enter:${fromLeft ? -1 : 1};--delay:${delay}ms;--portrait:url('${url}')">
    <div class="sv-float">
      <div class="sv-pose">
        <img class="hero-base" src="${url}" alt="" draggable="false">
        ${pupils}
      </div>
      ${center ? webKnot() : ''}
    </div>
  </div>`;
}

// Tie both ankles to the same moving thread. The long section extends offscreen
// even when the character overshoots the bottom of the drop.
function webKnot() {
  return `<svg class="sv-web-line" viewBox="0 0 400 100" fill="none" aria-hidden="true">
    <g stroke-linejoin="round" stroke-linecap="round">
      <path d="M200 -400V10L145 30M200 10 259 28" stroke="#442a5d" stroke-width="4.5"/>
      <path d="M200 -400V10L145 30M200 10 259 28" stroke="#d2fbff" stroke-width="2.5"/>
      <path d="M124 25Q152 35 190 27M224 29Q262 34 289 22" stroke="#fffdea" stroke-width="3"/>
      <path d="M196 7 205 9 196 12" stroke="white" stroke-width="2"/>
    </g>
  </svg>`;
}

function buildStage(mode, urls) {
  const info = manifest[mode];
  const cast = ['back','mid','front'].map((tier, i) => {
    const actors = info.wall.map(({ key, tier: row }, index) =>
      tier === row ? heroSprite(info, key, urls, index) : '').join('');
    return `<div class="plane sv-plane-${tier}" data-depth="${[0.34, 0.62, 0.92][i]}">${actors}</div>`;
  }).join('');
  return `<div class="live-stage sv-${mode}">
    <div class="plane sv-plane-bg" data-depth="0.16">
      <img class="layer sv-sky" src="${urls[mode+'-bg']}" alt="" draggable="false">
      <div class="sv-rift"></div>
      ${portalHexSvg(mode === 'port')}
    </div>
    <div class="sv-cast">${cast}</div>
    ${campus()}
    <div class="sv-cast">
      <div class="plane sv-plane-hero" data-depth="1.32">
        <div class="sv-pendulum" style="transform-origin:${info.webAnchor.x}% 0">
          ${heroSprite(info, 'nailong_baby', urls, 0)}
        </div>
      </div>
    </div>
  </div>`;
}

export function buildSpiderverseMarkup(urls) {
  return `<div class="spiderverse">
    <picture class="poster-fallback"><source media="(max-aspect-ratio:1/1)" srcset="${urls['spiderverse-port']}"><img alt="" loading="lazy" decoding="async" src="${urls['spiderverse-land']}"></picture>
    ${buildStage('land', urls)}
    ${buildStage('port', urls)}
    <canvas class="sv-fx" aria-hidden="true"></canvas>
  </div>
  <div class="hero-quip" role="status" hidden></div>`;
}
