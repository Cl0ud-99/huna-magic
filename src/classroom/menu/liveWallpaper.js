import academy from './academy.webp';
import tall from './academy-tall.webp';
import clouds from './cloud-veil.webp';

import { star } from './ornaments.js';
import { buildMorningMarkup } from './liveMarkup.js';
import { inputBus, musicEnergy, sharedAudio } from '../../audioMix.js';
import { getSettings, onSettingsChange } from '../../settings.js';
import './morning.css';

const liveGlob = import.meta.glob('./live/*.webp', { eager: true, import: 'default' });
const urls = { academy, tall, clouds };
for (const [p, url] of Object.entries(liveGlob)) {
  const key = p.slice(p.lastIndexOf('/') + 1, -5);
  urls[key] = url;
}

const QUIPS = {
  armor: {
    name: '灭建国',
    tone: 523.25,
    colors: ['#c874ff', '#5cd4ff', '#ffad42', '#fff8b8'],
    lines: ['手套擦得锃亮，准备点名！', '谁把时间宝石调慢了？', '今天不打响指，先好好上课！'],
  },
  taffy: {
    name: '永雏塔菲',
    tone: 659.25,
    colors: ['#ff88b8', '#ffd86b', '#8ce9ff'],
    lines: ['发条已超频，全糖学院集合！', '别戳护目镜，会花掉的！', '齿轮转动——好运加倍！'],
  },
  anon_school: {
    name: '千早爱音',
    tone: 783.99,
    colors: ['#ff8ec7', '#b690ff', '#fff0a6'],
    lines: ['♪ 这段吉他我练了整晚！', '中间的站位留得刚刚好吧！', '要一起组乐队——我是说组队吗？'],
  },
  xuewang: {
    name: '雪王',
    tone: 880.0,
    colors: ['#9be9ff', '#ffffff', '#ff7b7b'],
    lines: ['你爱我，我爱你，全糖学院欢迎你！', '脆筒麦克风试音中~', '今天全冰，下一位！'],
  },
  postcoon: {
    name: '浣彩霞',
    tone: 587.33,
    colors: ['#63e6c7', '#ffd670', '#ff8aa1'],
    lines: ['泡泡枪充能完毕，随时签收！', '点完名就出发！', '嘿嘿，看到灭建国的表情了吗？'],
  },
  maodie: {
    name: '耄耋',
    tone: 493.88,
    colors: ['#ffbf69', '#ff98b6', '#fff2b2'],
    lines: ['别过来，哈！（其实准备好了）', '地面刚拖过，踩云进来！', '哼，本喵才不是紧张。'],
  },
  nailong_baby: {
    name: '团子奶龙',
    tone: 1046.5,
    colors: ['#ffe059', '#6de6ff', '#ff7aa8'],
    lines: ['咕噜咕噜，扭蛋机转起来啦！', '今天会扭出什么魔法糖果？', '我也在主菜单偷偷唱歌！'],
  },
};

export function renderMorningMarkup() {
  return buildMorningMarkup(urls, star(131, 64, 11, '#f4a229'));
}

function playChime(menu, freq) {
  const soundBtn = menu.querySelector('#foyer-sound');
  if (soundBtn?.getAttribute('aria-pressed') === 'true') return;
  const audio = sharedAudio();
  const bus = inputBus('effects');
  if (!audio || audio.state !== 'running' || !bus) return;
  try {
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.08);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.24);
  } catch {}
}

export function attachLiveWallpaper(menu) {
  const quietMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const portMQ = matchMedia('(max-aspect-ratio: 1/1)');
  const scenery = menu.querySelector('.scenery');
  if (!scenery) return;

  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;
  let rafId = 0;
  let lastTime = 0;
  let simTime = 0;
  let decodeToken = 0;
  let lastTrailAt = 0;
  let quipTimer = 0;

  let cached = null;
  let resizeObs = null;
  let canvasW = 0;
  let canvasH = 0;
  let ctx2d = null;

  const hopMap = new WeakMap();
  const quipCount = new Map();

  // Atmospheric particle pools
  const dust = Array.from({ length: 34 }, (_, i) => ({
    x: ((i * 73) % 100) / 100,
    y: ((i * 37) % 100) / 100,
    vx: (((i % 5) - 2) * 0.0035),
    vy: -(0.007 + (i % 7) * 0.0025),
    r: 1.3 + (i % 4) * 0.85,
    phase: i * 0.9,
    gold: i % 2 === 0,
  }));
  const bubbles = [];
  const snow = [];
  const birds = [];
  const bursts = [];
  let nextBubbleAt = 0.6;
  let nextSnowAt = 0.4;
  let nextBirdAt = 3.2;

  function activeStage(root = cached) {
    if (!root) return null;
    return portMQ.matches ? root.port : root.land;
  }

  function resetTransforms() {
    if (!cached) return;
    for (const stage of [cached.land, cached.port]) {
      if (!stage) continue;
      for (const p of stage.planes) p.el.style.transform = '';
      for (const b of stage.blinks) b.el.style.opacity = '0';
    }
  }

  function clearCanvas() {
    if (ctx2d && canvasW && canvasH) ctx2d.clearRect(0, 0, canvasW, canvasH);
  }

  function resizeCanvas() {
    if (!cached?.canvas) return;
    const rect = cached.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvasW = Math.max(1, Math.round(rect.width));
    canvasH = Math.max(1, Math.round(rect.height));
    cached.canvas.width = Math.round(canvasW * dpr);
    cached.canvas.height = Math.round(canvasH * dpr);
    ctx2d = cached.canvas.getContext('2d');
    if (ctx2d) ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function collectStage(stageEl) {
    if (!stageEl) return null;
    const planes = [...stageEl.querySelectorAll('.plane')].map(el => ({
      el,
      depth: Number(el.dataset.depth) || 0,
    }));
    const blinks = [...stageEl.querySelectorAll('.blink')].map((el, i) => ({
      el,
      open: true,
      nextAt: 1.1 + i * 0.85 + Math.random() * 2.1,
      closeUntil: 0,
      doublePending: false,
    }));
    const stones = [...stageEl.querySelectorAll('.stone')];
    return { el: stageEl, planes, blinks, stones };
  }

  function refreshDom() {
    resizeObs?.disconnect();
    const daylight = scenery.querySelector('.daylight');
    if (!daylight) {
      cached = null;
      return;
    }
    const canvas = daylight.querySelector('canvas.live-fx');
    cached = {
      daylight,
      canvas,
      land: collectStage(daylight.querySelector('.live-land')),
      port: collectStage(daylight.querySelector('.live-port')),
    };
    if (canvas && typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(resizeCanvas);
      resizeObs.observe(canvas);
    }
    resizeCanvas();
    syncReady();
  }

  function syncReady() {
    if (!cached) return;
    const token = ++decodeToken;
    const stage = activeStage();
    if (!stage) return;
    const imgs = [...stage.el.querySelectorAll('img')];
    Promise.all(imgs.map(img => {
      if (img.complete && img.naturalWidth > 0) return img.decode().catch(() => {});
      return new Promise(resolve => {
        const done = () => img.decode().catch(() => {}).finally(resolve);
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', resolve, { once: true });
      });
    })).then(() => {
      if (token !== decodeToken || !cached) return;
      cached.daylight.classList.add('live-ready');
      resizeCanvas();
      syncLoop();
    });
  }

  function shouldRun() {
    return !!cached
      && menu.dataset.scene === 'A'
      && !menu.inert && !menu.parentElement?.inert
      && !menu.hidden
      && !document.hidden
      && !quietMQ.matches
      && getSettings().liveMenu;
  }

  function spawnBurst(nx, ny, colors, count = 12) {
    for (let i = 0; i < count && bursts.length < 72; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const spd = 0.05 + Math.random() * 0.14;
      bursts.push({
        x: nx,
        y: ny,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.04,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
        size: 3 + Math.random() * 3.5,
        color: colors[i % colors.length],
        star: i % 2 === 0,
      });
    }
  }

  function drawStar(c, x, y, r, rot = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.beginPath();
    c.moveTo(0, -r);
    c.lineTo(r * 0.28, -r * 0.28);
    c.lineTo(r, 0);
    c.lineTo(r * 0.28, r * 0.28);
    c.lineTo(0, r);
    c.lineTo(-r * 0.28, r * 0.28);
    c.lineTo(-r, 0);
    c.lineTo(-r * 0.28, -r * 0.28);
    c.closePath();
    c.fill();
    c.restore();
  }

  function stepFx(dt, t, portrait, pulse) {
    if (!ctx2d || !canvasW || !canvasH) return;
    const c = ctx2d;
    const w = canvasW;
    const h = canvasH;
    c.clearRect(0, 0, w, h);

    // 1. Diagonal morning god rays (additive warm light beams)
    c.save();
    c.globalCompositeOperation = 'screen';
    const rays = [
      [0.14, 0.14, 0.048, 0.18],
      [0.34, 0.19, 0.062, 0.27],
      [0.62, 0.13, 0.042, 0.14],
    ];
    for (let i = 0; i < rays.length; i++) {
      const [originX, span, baseAlpha, speed] = rays[i];
      const sway = Math.sin(t * speed + i * 1.4) * 0.035 - curX * 0.02;
      const x0 = (originX + sway) * w;
      const x1 = x0 + (portrait ? 0.36 : 0.28) * w;
      const bw = span * w;
      const g = c.createLinearGradient(x0, 0, x1, h * 0.85);
      const a = baseAlpha * (0.85 + 0.3 * pulse);
      g.addColorStop(0, `rgba(255, 249, 210, ${a})`);
      g.addColorStop(0.55, `rgba(255, 238, 178, ${a * 0.65})`);
      g.addColorStop(1, 'rgba(255, 238, 178, 0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x0 - bw * 0.45, -20);
      c.lineTo(x0 + bw * 0.45, -20);
      c.lineTo(x1 + bw * 1.05, h * 0.88);
      c.lineTo(x1 - bw * 0.35, h * 0.88);
      c.closePath();
      c.fill();
    }

    // 2. Floating golden magic dust motes
    for (const d of dust) {
      d.x = (d.x + (d.vx + Math.sin(t * 0.6 + d.phase) * 0.004) * dt + 1) % 1;
      d.y = (d.y + d.vy * dt + 1) % 1;
      const px = (d.x - curX * 0.008 * d.r) * w;
      const py = (d.y - curY * 0.006 * d.r) * h;
      const tw = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.1 + d.phase));
      const a = tw * (0.75 + 0.25 * pulse);
      c.fillStyle = d.gold ? `rgba(255, 230, 130, ${a * 0.35})` : `rgba(255, 253, 235, ${a * 0.3})`;
      c.beginPath();
      c.arc(px, py, d.r * 2.2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = d.gold ? `rgba(255, 244, 178, ${a})` : `rgba(255, 255, 255, ${a * 0.9})`;
      c.beginPath();
      c.arc(px, py, d.r * 0.8, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // 3. Postcoon's rising soap bubbles
    if (t >= nextBubbleAt) {
      nextBubbleAt = t + 1.35 + Math.random() * 1.2;
      if (bubbles.length < 10) {
        bubbles.push({
          x: (portrait ? 0.13 : 0.135) + (Math.random() - 0.5) * 0.03,
          y: portrait ? 0.64 : 0.77,
          vx: 0.014 + Math.random() * 0.018,
          vy: -(0.042 + Math.random() * 0.025),
          r: (portrait ? 5.5 : 7) + Math.random() * 6,
          life: 0,
          maxLife: 2.6 + Math.random() * 1.2,
          phase: Math.random() * 6.28,
        });
      }
    }
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.life += dt;
      if (b.life >= b.maxLife) { bubbles.splice(i, 1); continue; }
      b.x += (b.vx + Math.sin(t * 2.4 + b.phase) * 0.008) * dt;
      b.y += b.vy * dt;
      const p = b.life / b.maxLife;
      const alpha = (p < 0.15 ? p / 0.15 : p > 0.75 ? (1 - p) / 0.25 : 1) * 0.72;
      const bx = b.x * w;
      const by = b.y * h;
      c.save();
      c.globalAlpha = alpha;
      c.strokeStyle = i % 2 ? 'rgba(140, 240, 255, 0.9)' : 'rgba(255, 195, 240, 0.9)';
      c.lineWidth = 1.4;
      c.fillStyle = 'rgba(255, 255, 255, 0.14)';
      c.beginPath();
      c.arc(bx, by, b.r, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = 'rgba(255, 255, 255, 0.85)';
      c.beginPath();
      c.arc(bx - b.r * 0.34, by - b.r * 0.34, Math.max(1.2, b.r * 0.24), 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // 4. Xuewang's ambient ice sparkles
    if (t >= nextSnowAt) {
      nextSnowAt = t + 0.65 + Math.random() * 0.75;
      if (snow.length < 14) {
        snow.push({
          x: (portrait ? 0.71 : 0.64) + (Math.random() - 0.5) * 0.12,
          y: (portrait ? 0.57 : 0.57) + (Math.random() - 0.5) * 0.08,
          vx: (Math.random() - 0.5) * 0.015,
          vy: 0.016 + Math.random() * 0.014,
          r: 2.2 + Math.random() * 2.4,
          life: 0,
          maxLife: 2.1 + Math.random() * 1.1,
          phase: Math.random() * 6.28,
        });
      }
    }
    for (let i = snow.length - 1; i >= 0; i--) {
      const s = snow[i];
      s.life += dt;
      if (s.life >= s.maxLife) { snow.splice(i, 1); continue; }
      s.x += (s.vx + Math.sin(t * 2 + s.phase) * 0.005) * dt;
      s.y += s.vy * dt;
      const p = s.life / s.maxLife;
      const alpha = (p < 0.2 ? p / 0.2 : p > 0.7 ? (1 - p) / 0.3 : 1) * 0.78;
      c.fillStyle = `rgba(232, 251, 255, ${alpha})`;
      drawStar(c, s.x * w, s.y * h, s.r, t + s.phase);
    }

    // 5. Distant sky birds gliding gently near upper sky
    if (!portrait && t >= nextBirdAt) {
      nextBirdAt = t + 9 + Math.random() * 5;
      const baseY = 0.07 + Math.random() * 0.11;
      for (let j = 0; j < 2; j++) {
        birds.push({
          x: 0.74 + j * 0.035,
          y: baseY + j * 0.02,
          vx: -(0.022 + Math.random() * 0.008),
          vy: (Math.random() - 0.5) * 0.004,
          life: 0,
          maxLife: 7.5,
          s: 6.5 - j * 1.4,
          phase: j * 1.3,
        });
      }
    }
    for (let i = birds.length - 1; i >= 0; i--) {
      const bd = birds[i];
      bd.life += dt;
      if (bd.life >= bd.maxLife || bd.x < 0.05) { birds.splice(i, 1); continue; }
      bd.x += bd.vx * dt;
      bd.y += bd.vy * dt;
      const p = bd.life / bd.maxLife;
      const alpha = (p < 0.15 ? p / 0.15 : p > 0.8 ? (1 - p) / 0.2 : 1) * 0.42;
      const flap = Math.sin(t * 5.8 + bd.phase) * 0.42;
      const bx = bd.x * w;
      const by = bd.y * h;
      c.save();
      c.strokeStyle = `rgba(65, 78, 128, ${alpha})`;
      c.lineWidth = 1.6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(bx - bd.s, by - bd.s * flap);
      c.quadraticCurveTo(bx - bd.s * 0.4, by - bd.s * 0.45, bx, by);
      c.quadraticCurveTo(bx + bd.s * 0.4, by - bd.s * 0.45, bx + bd.s, by - bd.s * flap);
      c.stroke();
      c.restore();
    }

    // 6. Cursor stardust & click bursts
    for (let i = bursts.length - 1; i >= 0; i--) {
      const p = bursts[i];
      p.life += dt;
      if (p.life >= p.maxLife) { bursts.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 0.06 * dt;
      const k = 1 - p.life / p.maxLife;
      c.save();
      c.globalAlpha = k * 0.9;
      c.fillStyle = p.color;
      if (p.star) drawStar(c, p.x * w, p.y * h, p.size * (0.5 + 0.5 * k), p.life * 4);
      else {
        c.beginPath();
        c.arc(p.x * w, p.y * h, p.size * 0.55 * k, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
  }

  function frame(now) {
    if (!shouldRun()) {
      rafId = 0;
      lastTime = 0;
      return;
    }
    const dt = lastTime ? Math.min(0.05, Math.max(0, (now - lastTime) / 1000)) : 1 / 60;
    lastTime = now;
    simTime += dt;

    const portrait = portMQ.matches;
    const stage = activeStage();
    if (stage) {
      // Autonomous slow figure-8 drift keeps wallpaper alive even without cursor movement.
      const idleX = Math.sin(simTime * 0.24) * 0.26;
      const idleY = Math.sin(simTime * 0.17) * 0.20;
      const smooth = 1 - Math.exp(-5.5 * dt);
      curX += (targetX + idleX - curX) * smooth;
      curY += (targetY + idleY - curY) * smooth;

      const ampX = portrait ? 7 : 12;
      const ampY = portrait ? 5 : 6.5;
      for (const plane of stage.planes) {
        const px = (-curX * ampX * plane.depth).toFixed(2);
        const py = (-curY * ampY * plane.depth).toFixed(2);
        plane.el.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      }

      // Async eye blink scheduler
      for (const b of stage.blinks) {
        if (b.open && simTime >= b.nextAt) {
          b.open = false;
          b.closeUntil = simTime + 0.125;
          b.el.style.opacity = '1';
        } else if (!b.open && simTime >= b.closeUntil) {
          b.open = true;
          b.el.style.opacity = '0';
          if (!b.doublePending && Math.random() < 0.22) {
            b.doublePending = true;
            b.nextAt = simTime + 0.15;
          } else {
            b.doublePending = false;
            b.nextAt = simTime + 3.0 + Math.random() * 3.8;
          }
        }
      }

      // Audio-reactive 6 Infinity Stones (with 128 BPM gentle fallback pulse)
      const energy = musicEnergy();
      const beat = Math.pow(0.5 + 0.5 * Math.sin(simTime * (128 / 60) * Math.PI * 2), 2);
      const pulse = energy > 0.02 ? 0.35 + 0.65 * energy : 0.35 + 0.28 * beat;
      for (let i = 0; i < stage.stones.length; i++) {
        const wave = 0.5 + 0.5 * Math.sin(simTime * 2.8 - i * 0.85);
        const op = Math.min(1, (0.28 + 0.48 * wave) * (0.78 + 0.45 * pulse));
        const sc = 0.82 + 0.36 * wave + 0.22 * energy;
        const st = stage.stones[i];
        st.style.opacity = op.toFixed(3);
        st.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(3)})`;
      }

      stepFx(dt, simTime, portrait, pulse);
    }

    rafId = requestAnimationFrame(frame);
  }

  function syncLoop() {
    if (shouldRun()) {
      if (!rafId) {
        lastTime = 0;
        rafId = requestAnimationFrame(frame);
      }
    } else {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTime = 0;
      if (quietMQ.matches || !getSettings().liveMenu) {
        resetTransforms();
        clearCanvas();
      }
    }
  }

  menu.addEventListener('pointermove', event => {
    if (!shouldRun() || event.pointerType === 'touch') return;
    targetX = Math.max(-1, Math.min(1, (event.clientX / innerWidth - 0.5) * 2));
    targetY = Math.max(-1, Math.min(1, (event.clientY / innerHeight - 0.5) * 2));
    if (cached?.canvas && canvasW && canvasH && performance.now() - lastTrailAt > 42) {
      lastTrailAt = performance.now();
      const r = cached.canvas.getBoundingClientRect();
      const nx = (event.clientX - r.left) / r.width;
      const ny = (event.clientY - r.top) / r.height;
      if (nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1 && bursts.length < 72) {
        bursts.push({
          x: nx,
          y: ny,
          vx: (Math.random() - 0.5) * 0.015,
          vy: -0.02 - Math.random() * 0.02,
          life: 0,
          maxLife: 0.55,
          size: 3 + Math.random() * 2,
          color: Math.random() < 0.5 ? '#fff8b8' : '#ffd86b',
          star: true,
        });
      }
    }
  });

  menu.addEventListener('pointerleave', () => {
    targetX = 0;
    targetY = 0;
  });

  const hitCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (hitCanvas) hitCanvas.width = hitCanvas.height = 1;
  const hitCtx = hitCanvas?.getContext?.('2d', { willReadFrequently: true }) || null;

  function pickHeroAt(clientX, clientY) {
    const stage = activeStage();
    if (!stage || !hitCtx) return null;
    const list = [...stage.el.querySelectorAll('.hero[data-hero], .guest[data-look]')];
    for (let i = list.length - 1; i >= 0; i--) {
      const el = list[i];
      const img = el.querySelector('img.hero-base, img.guest-base');
      if (!img || !img.complete || img.naturalWidth === 0) continue;
      const r = img.getBoundingClientRect();
      if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) continue;
      const sx = Math.min(img.naturalWidth - 1, Math.max(0, Math.floor(((clientX - r.left) / r.width) * img.naturalWidth)));
      const sy = Math.min(img.naturalHeight - 1, Math.max(0, Math.floor(((clientY - r.top) / r.height) * img.naturalHeight)));
      try {
        hitCtx.clearRect(0, 0, 1, 1);
        hitCtx.drawImage(img, sx, sy, 1, 1, 0, 0, 1, 1);
        if (hitCtx.getImageData(0, 0, 1, 1).data[3] > 24) return el;
      } catch {}
    }
    return null;
  }

  menu.addEventListener('click', event => {
    if (menu.dataset.scene !== 'A' || menu.hidden || quietMQ.matches) return;
    if (event.target.closest('button, a, dialog, input, .variants, .options, #foyer-sound, #secret')) return;
    const hero = pickHeroAt(event.clientX, event.clientY) ?? event.target.closest('.hero[data-hero], .guest[data-look]');
    if (!hero) return;
    const key = hero.dataset.hero || hero.dataset.look;
    const info = QUIPS[key];
    if (!info) return;

    // Q-elastic squash-and-stretch hop (interrupts cleanly on rapid re-click)
    const prev = hopMap.get(hero);
    prev?.cancel();
    const anim = hero.animate([
      { transform: 'translate3d(0,0,0) scale(1, 1)' },
      { transform: 'translate3d(0,2%,0) scale(1.06, 0.92)', offset: 0.16 },
      { transform: 'translate3d(0,-5%,0) scale(0.96, 1.06)', offset: 0.44 },
      { transform: 'translate3d(0,1%,0) scale(1.02, 0.98)', offset: 0.72 },
      { transform: 'translate3d(0,0,0) scale(1, 1)' },
    ], { duration: 460, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    hopMap.set(hero, anim);

    // Burst particles at character center
    if (cached?.canvas) {
      const cr = cached.canvas.getBoundingClientRect();
      const hr = hero.getBoundingClientRect();
      if (cr.width > 0 && cr.height > 0) {
        const nx = (hr.left + hr.width * 0.5 - cr.left) / cr.width;
        const ny = (hr.top + hr.height * 0.38 - cr.top) / cr.height;
        spawnBurst(nx, ny, info.colors, 12);
      }
    }

    // Gentle chime & quip pill
    playChime(menu, info.tone);
    const quipEl = scenery.querySelector('.hero-quip');
    if (quipEl) {
      const idx = quipCount.get(key) ?? 0;
      quipCount.set(key, idx + 1);
      quipEl.textContent = `${info.name}：${info.lines[idx % info.lines.length]}`;
      quipEl.hidden = false;
      clearTimeout(quipTimer);
      quipTimer = setTimeout(() => { quipEl.hidden = true; }, 2400);
    }
  });

  const sceneryObserver = new MutationObserver(() => {
    refreshDom();
    syncLoop();
  });
  sceneryObserver.observe(scenery, { childList: true });

  const menuObserver = new MutationObserver(() => {
    if (menu.dataset.scene !== 'A' || menu.hidden) {
      clearTimeout(quipTimer);
      const q = scenery.querySelector('.hero-quip');
      if (q) q.hidden = true;
    }
    syncLoop();
  });
  menuObserver.observe(menu, { attributes: true, attributeFilter: ['hidden', 'data-scene', 'inert'] });
  menuObserver.observe(menu.parentElement, { attributes:true, attributeFilter:['inert'] });

  document.addEventListener('visibilitychange', syncLoop);
  quietMQ.addEventListener('change', () => { syncReady(); syncLoop(); });
  portMQ.addEventListener('change', () => { resizeCanvas(); syncReady(); syncLoop(); });
  onSettingsChange(() => syncLoop());

  refreshDom();
  syncLoop();
}
