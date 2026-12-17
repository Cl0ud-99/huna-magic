import manifest from './live/manifest.json' with { type: 'json' };

const noteSvg = '<svg viewBox="0 0 36 42"><path d="M12 28V8L32 3v25a7 5 0 1 1-4-4V12l-12 3v17a7 5 0 1 1-4-4Z"/></svg>';
const sparks = [[4,43],[8,24],[19,37],[23,22],[26,32],[30,17],[37,8],[42,49],[52,6],[61,18],[67,43],[69,30],[73,17],[77,50],[80,23],[87,13],[94,28],[97,42],[12,80],[26,75],[57,69],[71,63],[90,77],[81,86],[7,60],[45,86]];

const HERO_META = {
  armor: { role: '灭建国', look: 'armor' },
  taffy: { role: '永雏塔菲', look: 'taffy' },
  anon: { role: '千早爱音', look: 'anon_school' },
  xuewang: { role: '雪王', look: 'xuewang' },
  postcoon: { role: '浣彩霞', look: 'postcoon' },
  maodie: { role: '耄耋', look: 'maodie' },
};

const CAST_FLOAT = {
  'giant-maodie': { dur: 7.2, delay: -1.4, dy: 1.8, dx: 0.35, rot: 0.9 },
  'giant-nailong': { dur: 8.1, delay: -4.2, dy: 1.7, dx: 0.35, rot: 1.0, rev: true },
  snowbell: { dur: 5.1, delay: -0.9, dy: 2.5, dx: 0.45, rot: 1.5 },
  leopard: { dur: 4.6, delay: -2.3, dy: 2.8, dx: 0.85, rot: 1.8, rev: true },
  nailong: { dur: 4.9, delay: -1.7, dy: 3.0, dx: 0.90, rot: 1.9 },
  berry: { dur: 4.5, delay: -3.1, dy: 2.6, dx: 0.80, rot: 1.7, rev: true },
  doubao: { dur: 5.3, delay: -2.6, dy: 2.3, dx: 0.40, rot: 1.4 },
  lubi: { dur: 4.2, delay: -1.2, dy: 2.7, dx: 0.45, rot: 1.7, rev: true },
  laoda: { dur: 3.9, delay: -2.8, dy: 3.4, dx: 1.05, rot: 2.1 },
  dario_xmas: { dur: 4.4, delay: -0.6, dy: 3.1, dx: 0.95, rot: 1.8, rev: true },
  gugugaga: { dur: 3.8, delay: -2.1, dy: 3.6, dx: 1.10, rot: 2.2 },
  zhuzhuxia: { dur: 4.5, delay: -3.4, dy: 3.0, dx: 0.90, rot: 1.9, rev: true },
  chili: { dur: 4.1, delay: -1.5, dy: 2.6, dx: 0.45, rot: 1.6 },
};

const pct = r => `left:${r.left}%;top:${r.top}%;width:${r.width}%;height:${r.height}%`;

function layerImg(url, rect, cls = 'layer') {
  return `<img class="${cls}" src="${url}" alt="" draggable="false" style="${pct(rect)}">`;
}

function castActor(mode, key, urls) {
  const rect = manifest[mode].layers[key];
  const cfg = CAST_FLOAT[key];
  const rev = cfg.rev ? ' rev' : '';
  const vars = `--dur:${cfg.dur}s;--delay:${cfg.delay}s;--dy:${cfg.dy}%;--dx:${cfg.dx}%;--rot:${cfg.rot}deg`;
  return `<div class="cast-actor" data-actor="${key}" style="${pct(rect)}"><div class="float${rev}" style="${vars}"><img src="${urls[`${mode}-${key}`]}" alt="" draggable="false"></div></div>`;
}

function heroBlock(mode, key, urls, extraHtml = '') {
  const info = manifest[mode];
  const rect = info.layers[key];
  const blink = info.blinks[key];
  const meta = HERO_META[key];
  const baseUrl = urls[`${mode}-${key}`];
  const blinkUrl = blink ? urls[`${mode}-${key}-blink`] : '';
  const blinkTag = blink
    ? `<img class="blink" src="${blinkUrl}" alt="" draggable="false" style="${pct(blink)}">`
    : '';
  return `<div class="hero" data-hero="${meta.look}" aria-label="${meta.role}" style="${pct(rect)}"><div class="breathe"><img class="hero-base" src="${baseUrl}" alt="" draggable="false">${blinkTag}${extraHtml}</div></div>`;
}

function stonesHtml(mode) {
  return `<div class="stones" aria-hidden="true">${manifest[mode].stones.map((s, i) => `<i class="stone" data-stone="${s.name}" style="left:${s.x}%;top:${s.y}%;--stone:${s.color};--i:${i}"></i>`).join('')}</div>`;
}

function cloudBankHtml(cloudUrl) {
  const strip = `<img src="${cloudUrl}" alt="" draggable="false"><img class="flip" src="${cloudUrl}" alt="" draggable="false"><img src="${cloudUrl}" alt="" draggable="false"><img class="flip" src="${cloudUrl}" alt="" draggable="false">`;
  return `<div class="cloud-bank"><div class="cloud-track">${strip}</div><div class="cloud-track cloud-track-alt">${strip}</div></div>`;
}

function guestBlock(mode, urls) {
  const info = manifest[mode];
  const rect = info.layers.guest;
  const ge = info.guestEyes;
  return `<div class="guest" data-look="nailong_baby" aria-label="团子奶龙" style="${pct(rect)}"><div class="guest-float"><div class="hop"><img class="guest-base" src="${urls[`${mode}-guest`]}" alt="" draggable="false"><svg class="delight" viewBox="0 0 120 80" style="${pct(ge)};transform:rotate(${ge.angle}deg)"><defs><radialGradient id="lid-${mode}"><stop offset="68%" stop-color="#ffdc59"/><stop offset="100%" stop-color="#ffdc59" stop-opacity="0"/></radialGradient></defs><g fill="url(#lid-${mode})"><ellipse cx="32" cy="34" rx="22" ry="25"/><ellipse cx="88" cy="34" rx="22" ry="25"/></g><g stroke="#43213b" stroke-width="5.6" fill="none" stroke-linecap="round"><path d="M21 38Q32 22 43 37M77 37Q88 22 99 38"/></g><g fill="#f78259" opacity=".82"><ellipse cx="22" cy="56" rx="9" ry="5"/><ellipse cx="98" cy="56" rx="9" ry="5"/></g></svg></div></div></div>`;
}

export function buildMorningMarkup(urls, starSvg) {
  const L = manifest.land.layers;
  const P = manifest.port.layers;
  const pennants = `<div class="pennants">${manifest.land.pennants.map((p, i) => `<svg class="flag flag-${i}" style="left:${p.left}%;top:${p.top}%;width:${p.width}%" viewBox="0 0 42 20"><path fill="#fd6441" d="M1 1C16-3 27 14 41 6Q31 16 18 12T1 13Z"/></svg>`).join('')}</div>`;
  const song = `<div class="song">${noteSvg}${noteSvg}${noteSvg}</div>`;
  const sparksHtml = `<div class="morning-sparks">${sparks.map(([x, y], i) => `<i style="left:${x}%;top:${y}%;--period:${3 + (i % 6) * .54}s;--phase:-${i * .73}s;--span:${.6 + (i % 4) * .34}%"></i>`).join('')}</div>`;

  const landStage = `<div class="live-stage live-land">
    <div class="plane plane-sky" data-depth="0.18"><div class="sun-glow"></div><div class="sky-castle-bob">${layerImg(urls['land-castle'], L.castle)}${pennants}</div></div>
    <div class="plane plane-giants" data-depth="0.28">${castActor('land', 'giant-maodie', urls)}${castActor('land', 'giant-nailong', urls)}</div>
    <div class="plane plane-armor" data-depth="0.44">${heroBlock('land', 'armor', urls, stonesHtml('land'))}</div>
    <div class="plane plane-far" data-depth="0.68">${layerImg(urls['land-far-clouds'], L['far-clouds'], 'layer cloud-billow')}${castActor('land', 'snowbell', urls)}${castActor('land', 'leopard', urls)}${castActor('land', 'nailong', urls)}${castActor('land', 'berry', urls)}${castActor('land', 'doubao', urls)}</div>
    <div class="plane plane-mid" data-depth="0.96">${layerImg(urls['land-mid-clouds-back'], L['mid-clouds-back'], 'layer cloud-billow cloud-billow-b')}${castActor('land', 'lubi', urls)}${castActor('land', 'laoda', urls)}${castActor('land', 'dario_xmas', urls)}${castActor('land', 'gugugaga', urls)}${castActor('land', 'zhuzhuxia', urls)}${castActor('land', 'chili', urls)}${layerImg(urls['land-mid-clouds-front'], L['mid-clouds-front'], 'layer cloud-billow cloud-billow-c')}</div>
    <div class="plane plane-front" data-depth="1.32">
      ${heroBlock('land', 'anon', urls, song)}
      ${heroBlock('land', 'xuewang', urls)}
      ${heroBlock('land', 'taffy', urls)}
      ${guestBlock('land', urls)}
      ${heroBlock('land', 'postcoon', urls)}
      ${heroBlock('land', 'maodie', urls)}
    </div>
    <div class="plane plane-low" data-depth="1.75">${layerImg(urls['land-low-clouds'], L['low-clouds'])}${cloudBankHtml(urls.clouds)}</div>
  </div>`;

  const portStage = `<div class="live-stage live-port">
    <div class="plane plane-armor" data-depth="0.40">${heroBlock('port', 'armor', urls, stonesHtml('port'))}</div>
    <div class="plane plane-far" data-depth="0.68">${layerImg(urls['port-far-clouds'], P['far-clouds'], 'layer cloud-billow')}${castActor('port', 'snowbell', urls)}${castActor('port', 'nailong', urls)}${castActor('port', 'leopard', urls)}${guestBlock('port', urls)}${castActor('port', 'berry', urls)}${castActor('port', 'doubao', urls)}</div>
    <div class="plane plane-mid" data-depth="0.98">${layerImg(urls['port-mid-clouds-back'], P['mid-clouds-back'], 'layer cloud-billow cloud-billow-b')}${castActor('port', 'lubi', urls)}${castActor('port', 'laoda', urls)}${castActor('port', 'dario_xmas', urls)}${castActor('port', 'gugugaga', urls)}${castActor('port', 'zhuzhuxia', urls)}${castActor('port', 'chili', urls)}${layerImg(urls['port-mid-clouds-front'], P['mid-clouds-front'], 'layer cloud-billow cloud-billow-c')}</div>
    <div class="plane plane-front" data-depth="1.30">
      ${heroBlock('port', 'postcoon', urls)}
      ${heroBlock('port', 'anon', urls, song)}
      ${heroBlock('port', 'taffy', urls)}
      ${heroBlock('port', 'xuewang', urls)}
      ${heroBlock('port', 'maodie', urls)}
    </div>
    <div class="plane plane-low" data-depth="1.70">${layerImg(urls['port-low-clouds'], P['low-clouds'])}${cloudBankHtml(urls.clouds)}</div>
  </div>`;

  return `<div class="daylight"><div class="day-art">
    <picture class="poster-fallback"><source media="(max-aspect-ratio:1/1)" srcset="${urls.tall}"><img class="poster" alt="" width="2400" height="1350" fetchpriority="high" decoding="async" src="${urls.academy}"></picture>
    ${landStage}
    ${portStage}
    <div class="wand-flash"></div>
    ${sparksHtml}
    <canvas class="live-fx" aria-hidden="true"></canvas>
  </div></div>
  <div class="hero-quip" role="status" hidden></div>
  ${paperPlane(starSvg)}`;
}

export function paperPlane(starSvg) {
  return `<svg class="glider" viewBox="0 0 180 120">
    <path d="M61 71C-35 139-104 44-34 21C49-5-55 188-370 32" stroke="#fffdf0" stroke-dasharray="5 12" stroke-width="3"/>
    <g transform="rotate(-12 90 60)" stroke="#58618d" stroke-width="2.5">
      <path d="M7 37 171 7 88 109 72 71Z" fill="#fffdef"/>
      <path d="M7 37 171 7 71 60Z" fill="#fff7da"/>
      <path d="M71 60 171 7 88 109Z" fill="#9fcde4"/>
      <path d="M89 72 171 7 139 108Z" fill="#fffcf3"/>
      <path d="M89 72 88 109 108 86Z" fill="#6976af"/>
      <path d="M22 40 53 35M111 78 136 96" stroke="#e98753" stroke-width="5"/>
      ${starSvg}
    </g>
  </svg>`;
}
