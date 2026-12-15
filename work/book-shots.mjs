// 图鉴卷轴展开截图：在真实游戏里打开图鉴，把动画定格在几个时间点截图，并检查关闭按钮全程可点、卡片不出视口。
// 用法：node work/book-shots.mjs（需要 Vite dev server 在 :5188）
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GAME_TITLE } from '../src/config.js';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const GAME_URL = process.env.GAME_URL || 'http://localhost:5188/';
const PORT = 9337;
const OUT = 'work/shots/book';
mkdirSync(OUT, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'huna-shot-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--no-default-browser-check', '--hide-scrollbars', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const watchdog = setTimeout(() => { console.log('TIMEOUT'); chrome.kill(); process.exit(2); }, 170000);

let wsUrl;
for (let i = 0; i < 100 && !wsUrl; i++) {
  try { wsUrl = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {}
  if (!wsUrl) await sleep(200);
}
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0;
const pending = new Map(), errors = [];
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && pending.has(msg.id)) {
    const p = pending.get(msg.id); pending.delete(msg.id);
    msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
  }
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};
const shot = async (name) => {
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(OUT, `${name}.png`), Buffer.from(data, 'base64'));
  console.log('saved', `${OUT}/${name}.png`);
};
await send('Page.enable');
await send('Runtime.enable');

// 把图鉴里的所有动画暂停在 t 毫秒（t < 0 = 播完）
const seek = (t) => `(async () => { const b = document.querySelector('.hm-book');
  const anims = b.getAnimations({ subtree: true });
  for (const a of anims) { if (${t} < 0) a.finish(); else { a.pause(); a.currentTime = ${t}; } }
  await new Promise((r) => setTimeout(r, 120));
  const btn = b.querySelector('[data-act="close-book"]'), r = btn.getBoundingClientRect(), c = b.querySelector('.hm-book-card').getBoundingClientRect();
  const hit = btn.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  const inside = c.left >= -0.5 && c.top >= -0.5 && c.right <= innerWidth + 0.5 && c.bottom <= innerHeight + 0.5;
  return 'anims=' + anims.length + ' closeClickable=' + hit + ' cardInside=' + inside + ' card=' + [c.x, c.y, c.width, c.height].map(Math.round).join(',');
})()`;

const SIZES = (process.env.SIZES || '1280x800,390x844,844x390,320x568').split(',').map((s) => s.split('x').map(Number));
for (const [w, h] of SIZES) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Page.navigate', { url: GAME_URL });
  let ok = false;
  for (let i = 0; i < 150 && !ok; i++) { await sleep(200); try { ok = await ev('!!(window.__huna && document.querySelector("[data-act=book]"))'); } catch {} }
  if (!ok) { console.log(`${w}x${h} game not ready`); continue; }
  await sleep(800);
  await ev(`document.querySelector('[data-act="book"]').click(); true`);
  const fonts = await ev(`document.fonts.ready.then(() => ['24px "HM Hand"', '14px "HM Book"'].map((f) => document.fonts.check(f, '${GAME_TITLE}法术图鉴')).join('/'))`);
  const frames = w === 1280 || w === 390 ? [[60, '1-closed'], [260, '2-unrolling'], [480, '3-almost']] : [];
  for (const [t, label] of frames) { console.log(`${w}x${h} t=${t}ms`, await ev(seek(t))); await shot(`${w}x${h}-${label}`); }
  console.log(`${w}x${h} final fonts=${fonts}`, await ev(seek(-1)));
  await shot(`${w}x${h}-4-open`);
}
console.log(errors.length ? 'page errors: ' + errors.join(' | ') : 'done, no page errors');
clearTimeout(watchdog);
chrome.kill();
ws.close();
process.exit(0);
