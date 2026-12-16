import manifest from './spiderverse/manifest.json' with { type: 'json' };
import { repeat } from './ornaments.js';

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
  spring: { dur: 5.4, delay: -0.7, dy: 1.8, dx: 0.35, rot: 1.1 },
  doubao: { dur: 4.9, delay: -2.1, dy: 1.9, dx: 0.4, rot: 1.2, rev: true },
  digger: { dur: 5.1, delay: -1.3, dy: 2.1, dx: 0.45, rot: 1.3 },
  lubi: { dur: 4.5, delay: -3.0, dy: 2.0, dx: 0.4, rot: 1.4, rev: true },
  berry: { dur: 4.7, delay: -1.8, dy: 2.0, dx: 0.4, rot: 1.3 },
  dario_xmas: { dur: 5.0, delay: -0.9, dy: 1.9, dx: 0.4, rot: 1.2, rev: true },
  maodie_maid: { dur: 4.6, delay: -2.6, dy: 2.1, dx: 0.45, rot: 1.4 },
  chili: { dur: 4.8, delay: -1.5, dy: 2.0, dx: 0.4, rot: 1.3, rev: true },
  postcoon: { dur: 4.4, delay: -0.6, dy: 2.3, dx: 0.5, rot: 1.5 },
  zhuzhuxia: { dur: 4.2, delay: -2.4, dy: 2.4, dx: 0.55, rot: 1.6, rev: true },
  laoda: { dur: 4.1, delay: -1.1, dy: 2.4, dx: 0.55, rot: 1.5 },
  gugugaga: { dur: 3.9, delay: -2.8, dy: 2.5, dx: 0.55, rot: 1.7, rev: true },
  leopard: { dur: 4.5, delay: -1.9, dy: 2.2, dx: 0.45, rot: 1.4 },
  maodie: { dur: 4.0, delay: -0.5, dy: 2.4, dx: 0.5, rot: 1.5 },
  armor: { dur: 4.9, delay: -2.2, dy: 2.0, dx: 0.4, rot: 1.1, rev: true },
  nailong: { dur: 4.3, delay: -1.4, dy: 2.3, dx: 0.5, rot: 1.5 },
  taffy: { dur: 3.9, delay: -2.9, dy: 2.4, dx: 0.5, rot: 1.6, rev: true },
  xuewang: { dur: 4.6, delay: -1.7, dy: 2.1, dx: 0.45, rot: 1.3 },
  anon_school: { dur: 4.1, delay: -0.8, dy: 2.3, dx: 0.5, rot: 1.6, rev: true },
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
  const [vbW, vbH, cx, cy, baseR] = portrait ? [1000, 2000, 500, 520, 440] : [1600, 900, 800, 285, 420];
  const rings = [
    { factor: 1.04, rot: 15, color: '#8f4cff', width: 3, cls: 'sv-hex sv-hex-a' },
    { factor: 0.84, rot: 26, color: '#ff2f92', width: 2.8, cls: 'sv-hex sv-hex-b' },
    { factor: 0.66, rot: 8, color: '#24e5ff', width: 2.5, cls: 'sv-hex sv-hex-a' },
    { factor: 0.48, rot: 19, color: '#c7a4ff', width: 2.2, cls: 'sv-hex sv-hex-b' },
  ];
  return `<svg class="sv-portal-hex" viewBox="0 0 ${vbW} ${vbH}" aria-hidden="true">
    <g opacity=".34" fill="none" stroke-linejoin="round">
      ${rings.map((r) => `<g style="transform-origin:${cx}px ${cy}px" class="${r.cls}"><polygon points="${hexPoints(cx, cy, baseR * r.factor, baseR * r.factor * 0.92, r.rot)}" stroke="${r.color}" stroke-width="${r.width}"/></g>`).join('')}
    </g>
  </svg>`;
}

function heroSprite(mode, key, urls) {
  const info = manifest[mode];
  const rect = info.layers[key];
  const blink = info.blinks[key];
  const meta = HERO_META[key] || { role: key, look: key };
  const cfg = FLOAT_SPEC[key] || { dur: 4.4, delay: -1.0, dy: 2.0, dx: 0.45, rot: 1.4 };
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
  const hideWeb = anchor.topPct <= 1;
  const webLen = hideWeb ? 0 : Math.max(4, anchor.topPct + 9);
  const webStyle = hideWeb
    ? `left:${anchor.x}%;top:0;height:0;opacity:0`
    : `left:${anchor.x}%;top:0;height:${webLen.toFixed(2)}%`;
  const blinkTag = blink
    ? `<img class="blink" src="${urls[`${mode}-nailong_baby-blink`]}" alt="" draggable="false" style="${pct(blink)}">`
    : '';
  const webSvg = `<svg class="sv-web-line" viewBox="0 0 24 120" preserveAspectRatio="none" style="${webStyle}" aria-hidden="true">
    <line x1="12" y1="0" x2="12" y2="116" stroke="#ff3d9a" stroke-width="5" opacity=".35"/>
    <line x1="12" y1="0" x2="12" y2="116" stroke="#e4fbff" stroke-width="2.4" stroke-linecap="round"/>
    <line x1="9" y1="0" x2="12" y2="28" stroke="#68eeff" stroke-width="1.2" opacity=".75"/>
    <line x1="15" y1="0" x2="12" y2="22" stroke="#ff82c4" stroke-width="1.2" opacity=".75"/>
  </svg>`;
  return `<div class="sv-pendulum" style="--anchor-x:${anchor.x}%">
    ${webSvg}
    <div class="hero sv-center-hero" data-hero="nailong_baby" aria-label="倒挂团子奶龙" style="${pct(rect)}">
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
    <div class="plane sv-plane-city" data-depth="1.18">
      <img class="layer sv-city-mist" src="${urls[`${mode}-city-mist`]}" alt="" draggable="false" style="${pct(mist)}">
      <div class="sv-mist-glow"></div>
    </div>
    <div class="plane sv-plane-hero" data-depth="1.56">${centerHeroBlock(mode, urls)}</div>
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
