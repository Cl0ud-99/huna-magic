import skyLand from './spiderverse/land-bg.webp';
import skyPort from './spiderverse/port-bg.webp';
import { buildSpiderverseMarkup } from './spiderverseMarkup.js';
import { inputBus, musicEnergy, sharedAudio } from '../../audioMix.js';
import { getSetting, onSettingsChange } from '../../settings.js';
import './spiderverse.css';

const svGlob = import.meta.glob([
  './spiderverse/*.webp',
  '!./spiderverse/land-*.webp', '!./spiderverse/port-*.webp',
], { eager: true, import: 'default' });
const urls = { 'land-bg': skyLand, 'port-bg': skyPort };
for (const [p, url] of Object.entries(svGlob)) {
  const key = p.slice(p.lastIndexOf('/') + 1, -5);
  urls[key] = url;
}

const QUIPS = {
  nailong_baby: {
    name: '倒挂团子奶龙',
    tone: 1046.5,
    sfx: '盯——！',
    colors: ['#ffe259', '#1ce8ff', '#ff2f92'],
    lines: [
      '我是谁？我在哪？为什么全班都倒着看我？！',
      '救命！蛛丝把我的胖脚腕勒出双下巴了！',
      '等一下，左下方那个举搋子的怎么长得跟我有点像？',
    ],
  },
  nailong: {
    name: '搋子大奶龙',
    tone: 783.99,
    sfx: '平行宇宙!',
    colors: ['#ffe059', '#ff574d', '#1ce8ff'],
    lines: [
      '平行宇宙的另一个我，别晃了，头晕！',
      '我头上的马桶搋子比你的蛛丝抓地力强多了。',
      '坏了，全糖宇宙怎么一下子冒出来两只奶龙？',
    ],
  },
  taffy: {
    name: '永雏塔菲',
    tone: 659.25,
    sfx: '警告!',
    colors: ['#ff479e', '#ffe066', '#24e5ff'],
    lines: [
      '全糖宇宙禁止私自倒挂抢镜，下来罚站！',
      '发条护目镜已锁定中心目标，准备收容！',
      '别逼我把宇宙六边形拧紧一圈哦~',
    ],
  },
  armor: {
    name: '灭建国 2099',
    tone: 493.88,
    sfx: '2099!',
    colors: ['#ff3868', '#c874ff', '#ffd659'],
    lines: [
      '奶龙倒挂是全糖宇宙的固定节点，谁都不准改！',
      '我的无限手套已经连上 2099 宇宙频道了！',
      '再凑近看，我就要打一个美漫故障响指了！',
    ],
  },
  xuewang: {
    name: '雪王',
    tone: 880.0,
    sfx: '加冰!',
    colors: ['#74efff', '#ffffff', '#ff477a'],
    lines: [
      '你爱我，我爱你，平行宇宙里也卖脆筒冰淇淋！',
      '跨维度配料检查：少冰三分糖，不准倒着喝！',
      '哪怕穿越 42 个教室，我的皇冠也不会掉~',
    ],
  },
  maodie: {
    name: '哈气耄耋',
    tone: 440.0,
    sfx: '哈——!',
    colors: ['#ffbf69', '#ff3b8d', '#24e5ff'],
    lines: [
      '哈！你小子倒挂得把我的背景墙全挡歪了！',
      '猫爪警告：再摆动一下立刻给你抓断蛛丝！',
      '全宇宙最严肃的猫咪都在这儿盯着你呢！',
    ],
  },
  anon_school: {
    name: '千早爱音',
    tone: 783.99,
    sfx: '♪ ROCK!',
    colors: ['#ff6ebc', '#24e5ff', '#fff0a6'],
    lines: [
      '♪ 等下，本来 C 位吉他独奏的位置怎么被奶龙吊走了？',
      '霓虹逆光灯打得超好看，正好拍乐队新专封面！',
      '无论哪个平行宇宙，爱音酱都能站住镜头！',
    ],
  },
  laoda: {
    name: '24号牢大',
    tone: 587.33,
    sfx: 'KOBE!',
    colors: ['#ffd447', '#b678ff', '#1ce8ff'],
    lines: [
      '这颗篮球能直接从 616 宇宙投进 1610 宇宙篮筐。',
      '肘击传送门这种常规操作，别大惊小怪。',
      '曼巴凝视：我看谁上课不认真！',
    ],
  },
  zhuzhuxia: {
    name: '猪猪侠',
    tone: 523.25,
    sfx: 'GG!',
    colors: ['#ff5757', '#ffd656', '#24e5ff'],
    lines: [
      '降临派棒棒糖护体，GG Bond 请求跨宇宙支援！',
      '盯得这么认真，是不是被我男神气场帅到了？',
      '别光看前面那只黄圆团，也看看后面帅猪啊！',
    ],
  },
  postcoon: {
    name: '浣彩霞',
    tone: 587.33,
    sfx: 'BOOM!',
    colors: ['#63e6c7', '#ffd670', '#ff4f9a'],
    lines: [
      '跨宇宙特快已签收——炮口装的是彩色泡泡！',
      '盯紧点，一会谁笑场我就先轰谁一炮~',
      '这波画风突变也太适合拍大片了！',
    ],
  },
  snowbell: {
    name: '赛马娘·雪铃',
    tone: 783.99,
    sfx: '叮铃!',
    colors: ['#4bf5dc', '#ffcf51', '#ff536b'],
    lines: [
      '听见铃声就跑，别在起跑线等我！',
      '曼、波、曼、波！第四拍冲线！',
      '跑了三个宇宙，怎么还没到食堂？',
    ],
  },
  dario_xmas: {
    name: '圣诞达里奥',
    tone: 523.25,
    sfx: 'HOHO!',
    colors: ['#ff5454', '#5effa8', '#ffd859'],
    lines: [
      '哪怕是平行宇宙，礼物盒也必须按时送到！',
      '拐杖糖比蜘蛛侠的蛛网发射器还黏手哦。',
      '眼镜反光已调到最高，气氛组就位！',
    ],
  },
  gugugaga: {
    name: '高松灯企鹅',
    tone: 987.77,
    sfx: '嘎?!',
    colors: ['#74efff', '#ffd65c', '#ffffff'],
    lines: [
      '嘎？！为什么大家忽然集体沉默盯着镜头看……',
      '我也收集了不同宇宙的小石子，全塞鱼嘴里了。',
      '如果能唱进这版《纵横宇宙》就好了……',
    ],
  },
  leopard: {
    name: '丁真雪豹',
    tone: 659.25,
    sfx: '闭嘴!',
    colors: ['#8ef2ff', '#ffffff', '#ffd06b'],
    lines: [
      '雪豹法杖也感受到对流宇宙的冷空气了！',
      '别挤了别挤了，身后这排站位刚刚好。',
      '小马珍珠没来，我替它看住前面那条黄龙。',
    ],
  },
  chili: {
    name: '川渝大厨',
    tone: 440.0,
    sfx: '加辣!',
    colors: ['#ff5738', '#ffe066', '#24e5ff'],
    lines: [
      '跨宇宙红油特辣锅底已经煮开了，谁先下？',
      '锅铲举高点，别戳到前排雪王的冰筒！',
      '再不选模式出发，菜都要被后排吃光啦！',
    ],
  },
  doubao: {
    name: '豆包',
    tone: 698.46,
    sfx: '已读!',
    colors: ['#63e6ff', '#ff6488', '#fff4c2'],
    lines: [
      '正在接入全糖多元宇宙通讯频道……信号满格。',
      '你手机屏幕上的红点点，其实是时空异常警报！',
      '围巾系紧，风压有点大！',
    ],
  },
  lubi: {
    name: '鲁比',
    tone: 932.33,
    sfx: '呜…',
    colors: ['#ff88b8', '#ffde6b', '#ffffff'],
    lines: [
      '呜……前面的大伙表情好凶，吓得我想敲时钟了！',
      '别盯着我看呀，我只是后排路过的小粉兔……',
      '倒挂在中间那位看起来好像也不太聪明……',
    ],
  },
  berry: {
    name: '嘉然',
    tone: 830.61,
    sfx: '咚!',
    colors: ['#ff8ac9', '#ffd86b', '#5cf0ff'],
    lines: [
      '不准乱动！谁把草莓小锤拿来给画风校色了！',
      '站在后排也要摆最凶萌的盯人表情~',
      '快去点「单人上课」或「四人组队」啦！',
    ],
  },
  spring: {
    name: '春天',
    tone: 622.25,
    sfx: '到!',
    colors: ['#c084ff', '#ffd659', '#ff577a'],
    lines: [
      '头顶弹簧已经压到极限，随时空降战场！',
      '在左上方偷戴个无限手套不过分吧？',
      '春天也有在好好盯着你们选人哦。',
    ],
  },
  maodie_maid: {
    name: '女仆长耄耋',
    tone: 554.37,
    sfx: '扫除!',
    colors: ['#ff98d2', '#fff8d4', '#38e8ff'],
    lines: [
      '跨次元大扫除开始！蜘蛛丝只保留中间那一根！',
      '女仆长在后排巡视，谁靴子沾了白雾记得擦净！',
      '鸡毛掸子已锁定全体偷懒同学！',
    ],
  },
};

export function renderSpiderverseMarkup() {
  return buildSpiderverseMarkup(urls);
}

function playComicPop(menu, freq) {
  const soundBtn = menu.querySelector('#foyer-sound');
  if (soundBtn?.getAttribute('aria-pressed') === 'true') return;
  const audio = sharedAudio();
  const bus = inputBus('effects');
  if (!audio || audio.state !== 'running' || !bus) return;
  try {
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.32, now + 0.06);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.21);
  } catch {}
}

// Atlas order is neutral, turning, reaction, blink. On the hanging
// character the last cell holds only the pupils, and cell 1 is the blink.
function setPose(actor, frame) {
  if (actor.frame === frame) return;
  actor.frame = frame;
  actor.el.dataset.frame = frame;
}

// The 96 BPM cue begins with one bar of intro. Each pair below is the
// entrance and length of a vocal phrase, measured in beats of the loop.
const VOCAL_CUES = {
  nailong_baby: [[3,.82],[11,.8],[14,1.6],[27,.75],[30,1],[38.5,1.35],[71,.8],[90,1.6],[99,.8],[110,1.6],[125,1.4]],
  gugugaga: [[6,1.8],[22,1.8],[36,1.8],[78.3,1.6],[88,1.8],[102,1.8],[118,1.8]],
  armor: [[32.25,2.4],[40,2.1],[80,2.55],[84,3.1],[92,3.8]],
  taffy: [[18.91,1],[42.36,1.25],[44,2.86],[55,.54],[114.5,1.22]],
  maodie: [[15.52,.43],[83.06,.9],[106.86,.91]],
  chili: [[47.25,.7]],
  doubao: [[61.81,2.24]],
};

function animateCast(stage, time, intro, energy, beat) {
  for (const actor of stage.actors) {
    const { index, fps } = actor;
    const t = fps ? Math.floor(time * fps) / fps : time;
    if (t === actor.lastFrame && intro === null) continue;
    actor.lastFrame = t;

    let pose = 0;
    if (intro !== null) {
      const beat = intro - (index % 4) * .031;
      if (actor.center) {
        if (intro >= 1.4 && intro < 1.58) pose = 1;
      } else if (beat >= 1.7 && beat < 2.32) {
        pose = beat < 1.8 || beat > 2.2 ? 1 : 2;
      }
    } else if (t >= actor.nextLook && !actor.center) {
      const elapsed = t - actor.nextLook;
      pose = elapsed < .13 || elapsed > .69 ? 1 : 2;
      if (elapsed > .82) {
        actor.nextLook = t + 6 + Math.random() * 8;
        pose = 0;
      }
    } else if (t >= actor.nextBlink) {
      pose = actor.blink;
      if (t - actor.nextBlink > .115) {
        pose = 0;
        actor.nextBlink = t + 2.8 + Math.random() * 4;
      }
    }
    const speaking = beat !== null && actor.cues?.some(([start, length]) => beat >= start && beat < start + length);
    const bounce = speaking ? .5 + .5 * Math.cos(beat * Math.PI * 4) : 0;
    if (speaking) pose = 2;
    setPose(actor, pose);
    if (actor.center) {
      actor.body.style.scale = speaking ? String(1 + bounce * .028) : '';
      continue;
    }

    // Quantize the whole pose, including the shoulders, on stepped characters.
    const phase = t * (1.14 + index % 6 * .128) + index * 2.4;
    const lean = Math.cos(phase) * (actor.fps ? 2.4 : 1.4);
    const lift = Math.sin(phase) * (1.3 + index % 3 * .38) - energy * .9 - bounce * 3.8;
    actor.body.style.transform = `translate(${(lean * .36).toFixed(2)}%,${lift.toFixed(2)}%) rotate(${lean.toFixed(2)}deg)`;
  }
}

function drawTear(c, w, h, progress) {
  const gap = progress ** 2.4 * .66;
  const edge = [[.55,0],[.46,.27],[.51,.24],[.45,.5],[.54,.43],[.48,.73],[.51,.7],[.42,1]];
  c.save();
  for (const dir of [-1, 1]) {
    c.beginPath();
    c.moveTo(dir * w + w / 2, -16);
    for (const [x,y] of edge) c.lineTo((x + dir * gap) * w, y * h);
    c.lineTo(dir * w + w / 2, h + 16);
    c.fillStyle = '#080311';
    c.fill();
    c.lineWidth = Math.min(w, h) * .022 * Math.min(1, progress * 7);
    c.strokeStyle = dir < 0 ? '#ff1949' : '#11eaff';
    c.stroke();
    c.lineWidth *= .23;
    c.strokeStyle = '#fff8e9';
    c.stroke();
  }
  c.restore();
}

function drawImpact(c, w, h, portrait, progress) {
  c.save();
  c.translate(w / 2, h * (portrait ? .34 : .33));
  c.scale(w, h);
  c.globalAlpha = Math.min(1, (1 - progress) * 3);
  for (let i = 0; i < 82; i++) {
    const a = i * 2 * Math.PI / 82;
    const x = Math.cos(a);
    const y = Math.sin(a);
    const radius = .28 + (i * 13 % 9) * .019 + progress * .074;
    c.fillStyle = ['#fffade','#fffade','#ff2351','#10f1ff'][i % 4];
    c.beginPath();
    c.moveTo(x * radius, y * radius);
    c.lineTo(x * .76, y * .76);
    c.lineTo(x * .76 + y * .021, y * .76 - x * .021);
    c.fill();
  }
  c.restore();
}

export function attachSpiderverseWallpaper(menu, music) {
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
  let introPlayed = false;
  let introTime = null;
  let introAnimations = [];
  let angle = 0;
  let velocity = 0;
  let lastTrailAt = 0;
  let quipTimer = 0;

  let cached = null;
  let resizeObs = null;
  let canvasW = 0;
  let canvasH = 0;
  let ctx2d = null;

  const hopMap = new WeakMap();
  const quipCount = new Map();

  // Comic halftone flecks & neon glitch slivers
  const flecks = Array.from({ length: 30 }, (_, i) => ({
    x: ((i * 61) % 100) / 100,
    y: ((i * 29) % 58) / 100,
    vx: ((i % 5) - 2) * 0.005,
    vy: 0.006 + (i % 6) * 0.0025,
    size: 2.2 + (i % 4) * 1.1,
    phase: i * 1.1,
    kind: i % 3, // 0: cyan, 1: magenta, 2: gold
  }));
  const bursts = [];
  const callouts = [];
  let nextGlitchAt = 2.4;
  let glitchUntil = 0;
  let glitchSlices = [];

  function activeStage(root = cached) {
    if (!root) return null;
    return portMQ.matches ? root.port : root.land;
  }

  function resetTransforms() {
    if (!cached) return;
    for (const stage of [cached.land, cached.port]) {
      if (!stage) continue;
      for (const p of stage.planes) p.el.style.transform = '';
      for (const actor of stage.actors) {
        hopMap.get(actor.body)?.cancel();
        actor.body.style.transform = '';
        actor.body.style.scale = '';
        setPose(actor, 0);
      }
      stage.pendulum.style.transform = '';
      stage.pupils.style.transform = '';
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
    const planes = [...stageEl.querySelectorAll('.plane')].map((el) => ({
      el,
      depth: Number(el.dataset.depth) || 0,
    }));
    const actors = [...stageEl.querySelectorAll('.hero')].map((el, index) => ({
      el, index,
      body: el.querySelector('.sv-float'),
      cues: VOCAL_CUES[el.dataset.hero],
      center: el.classList.contains('sv-center-hero'),
      fps: Number(el.dataset.fps),
      blink: Number(el.dataset.blink),
      nextBlink: simTime + 2.6 + Math.random() * 4,
      nextLook: simTime + 4 + Math.random() * 10,
    }));
    return {
      el: stageEl, planes, actors,
      pendulum: stageEl.querySelector('.sv-pendulum'),
      pupils: stageEl.querySelector('.sv-pupils'),
    };
  }

  function refreshDom() {
    resizeObs?.disconnect();
    finishIntro();
    decodeToken++;
    bursts.length = callouts.length = 0;
    angle = velocity = curX = curY = targetX = targetY = 0;
    const root = scenery.querySelector('.spiderverse');
    if (!root) {
      cached = null;
      return;
    }
    if (!introPlayed && getSetting('liveMenu') && !quietMQ.matches) menu.classList.add('sv-waiting');
    const canvas = root.querySelector('canvas.sv-fx');
    cached = {
      root,
      canvas,
      land: collectStage(root.querySelector('.sv-land')),
      port: collectStage(root.querySelector('.sv-port')),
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
    Promise.allSettled(imgs.map(img => img.decode())).then(() => {
      if (token !== decodeToken || !cached) return;
      const ready = imgs.every(img => img.naturalWidth > 0);
      cached.root.classList.toggle('live-ready', ready);
      cached.root.classList.toggle('live-failed', !ready);
      if (!ready) {
        introPlayed = true;
        finishIntro();
      }
      resizeCanvas();
      syncLoop();
      void music.play();
    });
  }

  function shouldRun() {
    return cached?.root.classList.contains('live-ready')
      && menu.dataset.scene === 'B'
      && !menu.inert && !menu.parentElement?.inert
      && !menu.hidden
      && !document.hidden
      && !quietMQ.matches
      && getSetting('liveMenu');
  }

  function spawnComicBurst(nx, ny, colors, word) {
    for (let i = 0; i < 14 && bursts.length < 72; i++) {
      const ang = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = 0.06 + Math.random() * 0.15;
      bursts.push({
        x: nx,
        y: ny,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.03,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.25,
        size: 3.5 + Math.random() * 4,
        color: colors[i % colors.length],
        diamond: i % 2 === 0,
      });
    }
    if (word && callouts.length < 6) {
      callouts.push({
        x: nx,
        y: Math.max(0.08, ny - 0.04),
        text: word,
        color: colors[0],
        life: 0,
        maxLife: 0.72,
        tilt: (Math.random() - 0.5) * 0.32,
      });
    }
  }

  function stepFx(dt, t, portrait, energy) {
    if (!ctx2d || !canvasW || !canvasH) return;
    const c = ctx2d;
    const w = canvasW;
    const h = canvasH;
    c.clearRect(0, 0, w, h);

    const pulse = 0.45 + 0.55 * energy;

    c.save();
    // Sweep red and cyan light inwards across the two wings of the cast.
    const sweep = (t + 1.8) % 7;
    if (sweep < 1.9) {
      const edge = w * (.69 * sweep / 1.9 - .18);
      c.save();
      c.globalCompositeOperation = 'screen';
      for (const color of ['255,22,78', '14,221,255']) {
        const beam = c.createLinearGradient(edge, 0, edge + w * .14, -w * .048);
        beam.addColorStop(0, 'transparent');
        beam.addColorStop(.64, 'rgba(' + color + ',.18)');
        beam.addColorStop(.7, 'rgba(' + color + ',.34)');
        beam.addColorStop(1, 'transparent');
        c.fillStyle = beam;
        c.fillRect(0, 0, w * (portrait ? .29 : .38), h * (portrait ? .42 : .49));
        c.translate(w, 0);
        c.scale(-1, 1);
      }
      c.restore();
    }

    // Comic speed lines and drifting halftone flecks.
    const cx = w * 0.5;
    const cy = h * (portrait ? 0.26 : 0.30);
    const ticks = 28;
    for (let i = 0; i < ticks; i++) {
      const baseA = (i / ticks) * Math.PI * 2 + Math.sin(t * 0.4 + i) * 0.03;
      const sinA = Math.sin(baseA);
      if (sinA > 0.35) continue;
      const r0 = Math.min(w, h) * (0.43 + (i % 3) * 0.06 + 0.015 * Math.sin(t * 3 + i));
      const r1 = r0 + Math.min(w, h) * (0.045 + 0.025 * pulse);
      c.strokeStyle = i % 2 === 0
        ? `rgba(36, 229, 255, ${0.14 + 0.14 * pulse})`
        : `rgba(255, 47, 146, ${0.14 + 0.14 * pulse})`;
      c.lineWidth = i % 4 === 0 ? 2.1 : 1.2;
      c.beginPath();
      c.moveTo(cx + Math.cos(baseA) * r0, cy + Math.sin(baseA) * r0);
      c.lineTo(cx + Math.cos(baseA) * r1, cy + Math.sin(baseA) * r1);
      c.stroke();
    }

    const palette = ['rgba(46, 232, 255, ', 'rgba(255, 52, 152, ', 'rgba(255, 224, 96, '];
    for (const f of flecks) {
      f.x = (f.x + (f.vx + Math.sin(t * 0.9 + f.phase) * 0.004) * dt + 1) % 1;
      f.y = (f.y + f.vy * dt) % 0.62;
      const px = (f.x - curX * 0.009) * w;
      const py = (f.y - curY * 0.007) * h;
      const tw = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.6 + f.phase));
      c.fillStyle = `${palette[f.kind]}${(tw * 0.7).toFixed(2)})`;
      c.save();
      c.translate(px, py);
      c.rotate(t * 0.8 + f.phase);
      if (f.kind === 2) {
        c.fillRect(-f.size * 0.6, -f.size * 0.6, f.size * 1.2, f.size * 1.2);
      } else {
        c.beginPath();
        c.arc(0, 0, f.size * 0.55, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    if (t >= nextGlitchAt && getSetting('screenFlash')) {
      nextGlitchAt = t + 3.2 + Math.random() * 3.8;
      glitchUntil = t + 0.14;
      glitchSlices = Array.from({ length: 4 }, () => ({
        x: Math.random() < 0.5 ? Math.random() * 0.28 : 0.68 + Math.random() * 0.25,
        y: 0.04 + Math.random() * 0.42,
        w: 0.06 + Math.random() * 0.12,
        h: 2 + Math.random() * 3.5,
        cyan: Math.random() < 0.5,
      }));
    }
    if (t < glitchUntil && getSetting('screenFlash')) {
      for (const s of glitchSlices) {
        c.fillStyle = s.cyan ? 'rgba(32, 232, 255, 0.42)' : 'rgba(255, 42, 146, 0.42)';
        c.fillRect(s.x * w, s.y * h, s.w * w, s.h);
      }
    }

    // Interactive bursts and comic callouts.
    for (let i = bursts.length - 1; i >= 0; i--) {
      const p = bursts[i];
      p.life += dt;
      if (p.life >= p.maxLife) { bursts.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const k = 1 - p.life / p.maxLife;
      c.save();
      c.globalAlpha = k * 0.92;
      c.fillStyle = p.color;
      c.translate(p.x * w, p.y * h);
      c.rotate(p.life * 6);
      if (p.diamond) {
        c.fillRect(-p.size * 0.7 * k, -p.size * 0.7 * k, p.size * 1.4 * k, p.size * 1.4 * k);
      } else {
        c.beginPath();
        c.arc(0, 0, p.size * 0.65 * k, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    for (let i = callouts.length - 1; i >= 0; i--) {
      const o = callouts[i];
      o.life += dt;
      if (o.life >= o.maxLife) { callouts.splice(i, 1); continue; }
      const p = o.life / o.maxLife;
      const sc = p < 0.18 ? 0.5 + (p / 0.18) * 0.65 : 1.15 - p * 0.15;
      const alpha = p > 0.68 ? (1 - p) / 0.32 : 1;
      c.save();
      c.globalAlpha = alpha;
      c.translate(o.x * w, (o.y - p * 0.045) * h);
      c.rotate(o.tilt);
      c.scale(sc, sc);
      c.font = `900 ${portrait ? 22 : 24}px "HM Maiyuan", "Microsoft YaHei", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 5;
      c.strokeStyle = '#180d2e';
      c.strokeText(o.text, 0, 0);
      c.fillStyle = '#1ce8ff';
      c.fillText(o.text, -2, 1.5);
      c.fillStyle = '#ffe55c';
      c.fillText(o.text, 0, 0);
      c.restore();
    }
    c.restore();
  }

  function animatePendulum(stage, dt, intro, portrait) {
    if (intro !== null && intro < 1.7) return;
    // Damped pendulum in radians, with a light periodic driving force.
    const drive = Math.sin(simTime * 1.74) * .076 - curX * .038;
    const acceleration = drive - 3.6 * Math.sin(angle) - .58 * velocity;
    velocity += acceleration * dt;
    angle += velocity * dt;
    const stretch = .42 * Math.sin(simTime * 2.15) + 12 * velocity * velocity;
    stage.pendulum.style.transform = `rotate(${angle.toFixed(5)}rad) translateY(${stretch.toFixed(3)}%)`;

    // Offsets are percentages of the full 2x2 sheet, bounded by the sclera.
    const x = curX * .82;
    const y = (curY + (portrait ? .19 : .1)) * .97;
    stage.pupils.style.transform = `translate(${x.toFixed(3)}%,${y.toFixed(3)}%)`;
  }

  function startIntro() {
    introPlayed = true;
    introTime = 0;
    menu.classList.remove('sv-waiting');
    menu.classList.add('sv-opening');
    // Run all entrance effects on the same bounded clock as the canvas.
    // A slow first paint must not put the impact ahead of the actual drop.
    const effects = new Set(['sv-drop', 'sv-enter', 'sv-echo', 'sv-slam', 'sv-register']);
    introAnimations = menu.getAnimations({ subtree: true })
      .filter(animation => effects.has(animation.animationName));
    for (const animation of introAnimations) {
      animation.pause();
      animation.currentTime = 0;
    }
    if (ctx2d) drawTear(ctx2d, canvasW, canvasH, 0);
  }

  function finishIntro() {
    introTime = null;
    introAnimations = [];
    menu.classList.remove('sv-opening', 'sv-waiting');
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
      const idleX = Math.sin(simTime * 0.25) * 0.22;
      const idleY = Math.sin(simTime * 0.18) * 0.18;
      const smooth = 1 - Math.exp(-5.5 * dt);
      curX += (targetX + idleX - curX) * smooth;
      curY += (targetY + idleY - curY) * smooth;

      const ampX = portrait ? 6.5 : 11;
      const ampY = portrait ? 4.5 : 6;
      for (const plane of stage.planes) {
        const px = (-curX * ampX * plane.depth).toFixed(2);
        const py = (-curY * ampY * plane.depth).toFixed(2);
        plane.el.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      }

      const playback = music.position('multiverse');
      if (introTime !== null) {
        introTime = playback !== null && playback < 2.5 ? Math.max(introTime, playback) : introTime + dt;
        for (const animation of introAnimations) animation.currentTime = introTime * 1000;
        if (introTime >= 2.5) finishIntro();
      }
      const energy = musicEnergy();
      const beat = playback >= 2.5 && energy > 0 ? (playback - 2.5) * 96 / 60 : null;
      animateCast(stage, simTime, introTime, energy, beat);
      animatePendulum(stage, dt, introTime, portrait);
      stepFx(dt, simTime, portrait, energy);
      if (introTime !== null && ctx2d) {
        if (introTime < .4) drawTear(ctx2d, canvasW, canvasH, introTime / .4);
        if (introTime >= 1.4 && introTime < 1.7 && getSetting('screenFlash')) {
          drawImpact(ctx2d, canvasW, canvasH, portrait, (introTime - 1.4) / .3);
        }
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  function syncLoop() {
    if (shouldRun()) {
      if (!introPlayed) startIntro();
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
      if (introTime !== null) {
        finishIntro();
        clearCanvas();
      }
      if (quietMQ.matches || !getSetting('liveMenu')) {
        if (cached) introPlayed = true;
        finishIntro();
        resetTransforms();
        clearCanvas();
      }
    }
  }

  menu.addEventListener('pointermove', (event) => {
    if (!shouldRun() || event.pointerType === 'touch') return;
    targetX = Math.max(-1, Math.min(1, (event.clientX / innerWidth - 0.5) * 2));
    targetY = Math.max(-1, Math.min(1, (event.clientY / innerHeight - 0.5) * 2));
    if (cached?.canvas && canvasW && canvasH && performance.now() - lastTrailAt > 48) {
      lastTrailAt = performance.now();
      const r = cached.canvas.getBoundingClientRect();
      const nx = (event.clientX - r.left) / r.width;
      const ny = (event.clientY - r.top) / r.height;
      if (nx >= 0 && nx <= 1 && ny >= 0 && ny <= 0.62 && bursts.length < 72) {
        bursts.push({
          x: nx,
          y: ny,
          vx: (Math.random() - 0.5) * 0.02,
          vy: 0.02 + Math.random() * 0.02,
          life: 0,
          maxLife: 0.42,
          size: 2.6 + Math.random() * 2,
          color: Math.random() < 0.5 ? '#24e5ff' : '#ff3898',
          diamond: true,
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
    if (!stage || !hitCtx || !cached.root.classList.contains('live-ready')) return null;
    const bounds = stage.el.getBoundingClientRect();
    const horizon = bounds.top + bounds.height * (portMQ.matches ? .49 : .595);
    for (let i = stage.actors.length - 1; i >= 0; i--) {
      const { el, center } = stage.actors[i];
      if (!center && clientY > horizon) continue;
      const img = el.querySelector('img.hero-base');
      if (!img || !img.complete || img.naturalWidth === 0) continue;
      const r = el.querySelector('.sv-pose').getBoundingClientRect();
      if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) continue;
      const frame = Number(el.dataset.frame) || 0;
      const sx = Math.floor((frame % 2 + (clientX - r.left) / r.width) * img.naturalWidth / 2);
      const sy = Math.floor((Math.floor(frame / 2) + (clientY - r.top) / r.height) * img.naturalHeight / 2);
      try {
        hitCtx.clearRect(0, 0, 1, 1);
        hitCtx.drawImage(img, sx, sy, 1, 1, 0, 0, 1, 1);
        if (hitCtx.getImageData(0, 0, 1, 1).data[3] > 24) return el;
      } catch {}
    }
    return null;
  }

  menu.addEventListener('click', (event) => {
    if (menu.dataset.scene !== 'B' || menu.hidden) return;
    if (event.target.closest('button, a, dialog, input, .variants, .options, #foyer-sound, #secret')) return;
    const hero = pickHeroAt(event.clientX, event.clientY);
    if (!hero) return;
    const key = hero.dataset.hero;
    const info = QUIPS[key];
    if (!info) return;

    if (shouldRun()) {
      const animTarget = hero.querySelector('.sv-float');
      hopMap.get(animTarget)?.cancel();
      const isCenter = key === 'nailong_baby';
      const anim = animTarget.animate(isCenter ? [
        { transform: 'translate3d(0,0,0) rotate(0deg) scale(1, 1)' },
        { transform: 'translate3d(0,3%,0) rotate(-3deg) scale(1.06, 0.94)', offset: 0.2 },
        { transform: 'translate3d(0,-2%,0) rotate(3deg) scale(0.97, 1.04)', offset: 0.52 },
        { transform: 'translate3d(0,1%,0) rotate(-1.2deg) scale(1.02, 0.98)', offset: 0.78 },
        { transform: 'translate3d(0,0,0) rotate(0deg) scale(1, 1)' },
      ] : [
        { transform: 'translate3d(0,0,0) scale(1, 1)' },
        { transform: 'translate3d(0,-7%,0) scale(1.07, 0.95)', offset: 0.24 },
        { transform: 'translate3d(0,1.5%,0) scale(0.97, 1.03)', offset: 0.58 },
        { transform: 'translate3d(0,0,0) scale(1, 1)' },
      ], { duration: 460, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      hopMap.set(animTarget, anim);

      if (cached?.canvas) {
        const cr = cached.canvas.getBoundingClientRect();
        const hr = hero.getBoundingClientRect();
        if (cr.width > 0 && cr.height > 0) {
          const nx = (hr.left + hr.width * 0.5 - cr.left) / cr.width;
          const ny = (hr.top + hr.height * (isCenter ? 0.72 : 0.35) - cr.top) / cr.height;
          spawnComicBurst(nx, ny, info.colors, info.sfx);
        }
      }
    }
    playComicPop(menu, info.tone);
    const quipEl = scenery.querySelector('.hero-quip');
    if (quipEl) {
      const idx = quipCount.get(key) ?? 0;
      quipCount.set(key, idx + 1);
      quipEl.textContent = `${info.name}：${info.lines[idx % info.lines.length]}`;
      quipEl.hidden = false;
      clearTimeout(quipTimer);
      quipTimer = setTimeout(() => { quipEl.hidden = true; }, 2600);
    }
  });

  const sceneryObserver = new MutationObserver(() => {
    refreshDom();
    syncLoop();
  });
  sceneryObserver.observe(scenery, { childList: true });

  const menuObserver = new MutationObserver(() => {
    if (menu.dataset.scene !== 'B' || menu.hidden) {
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
  portMQ.addEventListener('change', () => {
    if (introTime !== null) finishIntro();
    resizeCanvas();
    syncReady();
    syncLoop();
  });
  onSettingsChange(() => syncLoop());

  refreshDom();
  syncLoop();
  // null holds the score while this first scene is decoding.
  return () => introPlayed ? (introTime ?? 2.5) : null;
}
