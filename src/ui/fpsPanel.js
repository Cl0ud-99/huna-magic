// 调试用帧率面板：网址带 ?fps 才启用；不带时不创建任何 DOM、每帧也没有额外开销，正常玩家和回归测试不受影响。
// 显示实时帧率、近 5 秒平均帧率和最慢一帧、draw call、三角面、分辨率、显卡，以及按波次统计的平均帧率 / 最慢一帧。
// 用法：打开 https://cl0ud-99.github.io/huna-magic/?fps ，打到第 6 波后截图即可。
const CSS = `
.hm-fps { position: fixed; left: 8px; bottom: 8px; z-index: 90; pointer-events: none; white-space: pre;
  font: 11px/1.45 ui-monospace, Consolas, monospace; color: #efe8ff; background: rgba(20, 14, 36, .8);
  border: 1px solid rgba(255, 255, 255, .18); border-radius: 6px; padding: 6px 9px; }
.hm-fps b { font-size: 15px; }
.hm-fps .ok { color: #8dffa0; } .hm-fps .mid { color: #ffd76a; } .hm-fps .bad { color: #ff7a7a; }
.hm-fps .dim { opacity: .65; }`;

const grade = (fps) => (fps >= 55 ? 'ok' : fps >= 40 ? 'mid' : 'bad');
const fmt = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : `${n}`);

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

// getInfo() => { state, wave, enemies }
export function createFpsPanel(renderer, getInfo) {
  if (!new URLSearchParams(location.search).has('fps')) return null;
  const style = document.createElement('style');
  style.textContent = CSS;
  const el = document.createElement('div');
  el.className = 'hm-fps';
  document.head.appendChild(style);
  document.body.appendChild(el);
  const gpu = gpuName(renderer);
  const ring = []; // [时间戳, 帧耗时 ms]，保留最近 5 秒
  const waves = new Map(); // 波次 -> { sum, n, worst }
  let last = 0, nextT = 0;

  function frame(ts) {
    if (!last) { last = ts; return; }
    const dt = ts - last;
    last = ts;
    if (dt <= 0 || dt > 1000) return; // 切到后台再回来的那一帧不算
    ring.push([ts, dt]);
    while (ring.length && ring[0][0] < ts - 5000) ring.shift();
    const info = getInfo();
    if (info.wave > 0 && info.state !== 'MENU') {
      const w = waves.get(info.wave) ?? { sum: 0, n: 0, worst: 0 };
      w.sum += dt;
      w.n++;
      w.worst = Math.max(w.worst, dt);
      waves.set(info.wave, w);
    }
    if (ts < nextT) return;
    nextT = ts + 250;

    let s05 = 0, n05 = 0, s5 = 0, worst = 0;
    for (const [t, d] of ring) {
      s5 += d;
      worst = Math.max(worst, d);
      if (t > ts - 500) { s05 += d; n05++; }
    }
    const now = n05 ? (1000 * n05) / s05 : 0, avg5 = ring.length ? (1000 * ring.length) / s5 : 0;
    const r = renderer.info.render, size = renderer.domElement;
    const lines = [
      `<b class="${grade(now)}">${now.toFixed(0)} fps</b>  <span class="dim">5s 平均</span> <span class="${grade(avg5)}">${avg5.toFixed(0)}</span>  <span class="dim">最慢</span> ${worst.toFixed(0)}ms`,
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

  return { frame, el };
}
