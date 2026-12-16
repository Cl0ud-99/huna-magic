// 调试 / 设置用帧率面板：网址带 ?fps 或设置开启「显示帧率」时激活；菜单、教室、地图与战斗共用同一个左下角悬浮窗。
const CSS = `
.hm-fps { position: fixed; left: 8px; bottom: 8px; z-index: 75; pointer-events: none; white-space: pre;
  font: 11px/1.45 ui-monospace, Consolas, monospace; color: #efe8ff; background: rgba(20, 14, 36, .8);
  border: 1px solid rgba(255, 255, 255, .18); border-radius: 6px; padding: 6px 9px; }
.hm-fps[hidden] { display: none; }
.hm-fps b { font-size: 15px; }
.hm-fps .ok { color: #8dffa0; } .hm-fps .mid { color: #ffd76a; } .hm-fps .bad { color: #ff7a7a; }
.hm-fps .dim { opacity: .65; }`;

const grade = (fps) => (fps >= 55 ? 'ok' : fps >= 40 ? 'mid' : 'bad');
const fmt = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : `${n}`);

function ensureSharedFpsDom(doc = globalThis.document) {
  if (!doc?.head || !doc?.body) return null;
  if (!doc.getElementById('hm-fps-css')) {
    const style = doc.createElement('style');
    style.id = 'hm-fps-css';
    style.textContent = CSS;
    doc.head.appendChild(style);
  }
  let el = doc.getElementById('hm-fps-hud');
  if (!el) {
    el = doc.createElement('div');
    el.id = 'hm-fps-hud';
    el.className = 'hm-fps';
    el.hidden = true;
    doc.body.appendChild(el);
  }
  return el;
}

function createSampler() {
  const ring = [];
  let last = 0;
  let nextT = 0;
  return {
    reset() { ring.length = 0; last = 0; nextT = 0; },
    step(ts, onSample) {
      if (!last) { last = ts; return null; }
      const dt = ts - last;
      last = ts;
      if (dt <= 0 || dt > 5000) return null;
      ring.push([ts, dt]);
      while (ring.length && ring[0][0] < ts - 5000) ring.shift();
      onSample?.(dt);
      if (ts < nextT) return null;
      nextT = ts + 250;
      let s05 = 0, n05 = 0, s5 = 0, worst = 0;
      for (const [t, d] of ring) {
        s5 += d;
        worst = Math.max(worst, d);
        if (t > ts - 500) { s05 += d; n05++; }
      }
      return {
        now: n05 ? (1000 * n05) / s05 : 0,
        avg5: ring.length ? (1000 * ring.length) / s5 : 0,
        worst,
      };
    },
  };
}

function headline(sample) {
  return `<b class="${grade(sample.now)}">${sample.now.toFixed(0)} fps</b>  <span class="dim">5s 平均</span> <span class="${grade(sample.avg5)}">${sample.avg5.toFixed(0)}</span>  <span class="dim">最慢</span> ${sample.worst.toFixed(0)}ms`;
}

function gpuName(renderer) {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const raw = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    const s = raw.replace(/^ANGLE \((.*)\)$/, '$1').replace(/\s*\(0x[0-9a-f]+\)/gi, '').replace(/Direct3D\S*.*$/, '').replace(/,\s*$/, '');
    return s.length > 46 ? `${s.slice(0, 45)}…` : s;
  } catch {
    return '?';
  }
}

export function createFpsPanel(renderer, getInfo, { initialVisible } = {}) {
  const startVisible = initialVisible ?? (typeof location !== 'undefined' && new URLSearchParams(location.search).has('fps'));
  let visible = Boolean(startVisible);
  let el = null;
  let gpu = null;
  const sampler = createSampler();
  const waves = new Map();

  function ensureDom() {
    el ??= ensureSharedFpsDom();
    if (el && gpu === null) gpu = gpuName(renderer);
    return el;
  }

  function setVisible(on) {
    visible = Boolean(on);
    if (visible) {
      ensureDom();
      if (el) el.hidden = false;
      sampler.reset();
    } else if (el || (el = ensureSharedFpsDom())) {
      el.hidden = true;
      sampler.reset();
    }
  }

  if (visible) {
    ensureDom();
    if (el) el.hidden = false;
  }

  function frame(ts) {
    if (!visible) return;
    ensureDom();
    if (!el) return;
    if (el.hidden) el.hidden = false;
    const info = getInfo();
    const r = renderer.info.render, size = renderer.domElement;
    if (el.dataset.owner !== 'battle') {
      el.dataset.owner = 'battle';
      sampler.reset();
      el.innerHTML = [
        `<b class="dim">-- fps</b>  <span class="dim">采样中</span>`,
        `draw ${r.calls}  三角面 ${fmt(r.triangles)}  着色器 ${renderer.info.programs?.length ?? '?'}`,
        `${size.width}×${size.height} @${renderer.getPixelRatio().toFixed(2)}  ${info.state}  第 ${info.wave} 波  怪 ${info.enemies}`,
        `<span class="dim">${gpu}</span>`,
      ].join('\n');
    }
    const sample = sampler.step(ts, (dt) => {
      if (info.wave > 0 && info.state !== 'MENU') {
        const w = waves.get(info.wave) ?? { sum: 0, n: 0, worst: 0 };
        w.sum += dt;
        w.n++;
        w.worst = Math.max(w.worst, dt);
        waves.set(info.wave, w);
      }
    });
    if (!sample) return;
    const lines = [
      headline(sample),
      `draw ${r.calls}  三角面 ${fmt(r.triangles)}  着色器 ${renderer.info.programs?.length ?? '?'}`,
      `${size.width}×${size.height} @${renderer.getPixelRatio().toFixed(2)}  ${info.state}  第 ${info.wave} 波  怪 ${info.enemies}`,
      `<span class="dim">${gpu}</span>`,
    ];
    for (const [k, w] of [...waves].sort((a, b) => a[0] - b[0])) {
      const f = (1000 * w.n) / w.sum;
      lines.push(`W${k}  平均 <span class="${grade(f)}">${f.toFixed(0)}</span>  最慢 ${w.worst.toFixed(0)}ms`);
    }
    el.innerHTML = lines.join('\n');
  }

  return { frame, setVisible, get el() { return el; } };
}

/** 菜单 / 教室 / 选站地图阶段的轻量帧率提示，与战斗详细渲染统计共用 #hm-fps-hud */
export function createShellFps(getContext, { initialVisible = false } = {}) {
  let visible = Boolean(initialVisible);
  let rafId = 0;
  let el = null;
  const sampler = createSampler();

  function tick(ts) {
    rafId = 0;
    const ctx = getContext?.();
    if (!visible || document.hidden || !ctx?.active) return;
    el ??= ensureSharedFpsDom();
    if (!el) return;
    el.dataset.owner = 'shell';
    if (el.hidden) el.hidden = false;
    const sample = sampler.step(ts);
    if (sample) {
      const lines = [headline(sample)];
      const r = ctx.renderer?.info?.render;
      const dpr = ctx.renderer?.getPixelRatio?.();
      lines.push(r
        ? `${ctx.label}  <span class="dim">draw ${r.calls}  三角面 ${fmt(r.triangles)}${dpr ? `  @${dpr.toFixed(2)}` : ''}</span>`
        : `${ctx.label}  <span class="dim">界面帧率</span>`);
      el.innerHTML = lines.join('\n');
    }
    rafId = requestAnimationFrame(tick);
  }

  function sync() {
    const ctx = getContext?.();
    const shouldRun = visible && !document.hidden && Boolean(ctx?.active);
    if (shouldRun) {
      el ??= ensureSharedFpsDom();
      if (el) el.hidden = false;
      if (!rafId) {
        sampler.reset();
        rafId = requestAnimationFrame(tick);
      }
    } else {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      sampler.reset();
      if (!visible) {
        el ??= ensureSharedFpsDom();
        if (el) el.hidden = true;
      }
    }
  }

  function setVisible(on) {
    visible = Boolean(on);
    sync();
  }

  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', sync);
  sync();
  return { setVisible, sync, get el() { return el; } };
}
