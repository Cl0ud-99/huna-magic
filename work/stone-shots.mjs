// 元素石截图：四块石头各一张近景 + 一张俯瞰 + 一张游戏相机，输出到 work/shots/stone-*.png。
// 用法：GAME_URL='http://localhost:5190/' node work/stone-shots.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const GAME_URL = process.env.GAME_URL || 'http://localhost:5190/';
const PORT = 9337;
const OUT = 'work/shots';
mkdirSync(OUT, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'huna-stone-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--no-default-browser-check', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const done = (code) => { try { chrome.kill(); } catch {} setTimeout(() => { try { rmSync(profile, { recursive: true, force: true }); } catch {} process.exit(code); }, 500); };
setTimeout(() => { console.log('TIMEOUT'); done(2); }, 200000);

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
  } else if (msg.method === 'Runtime.consoleAPICalled' && String(msg.params.args?.[0]?.value ?? '').startsWith('[stones]')) {
    console.log(msg.params.args.map((a) => a.value).join(' '));
  }
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: GAME_URL });
for (let i = 0; i < 150; i++) { await sleep(100); try { if (await ev('!!window.__huna && document.readyState === "complete"')) break; } catch {} }
await sleep(2000);

const R = 12.3;
const ANG = { fire: -0.75, lightning: -0.25, water: 0.75, rock: 0.25 };
// kind: 近景（从岛中心一侧看过去）；all：斜俯瞰；game：当前游戏相机
const VIEWS = [
  ...Object.entries(ANG).map(([k, a]) => ({ name: k, a: a * Math.PI })),
  ...Object.entries(ANG).map(([k, a]) => ({ name: `${k}-top`, a: a * Math.PI, top: true })),
  { name: 'all' },
  { name: 'game' },
];
for (const v of VIEWS) {
  const url = await ev(`(async () => {
    const h = window.__huna; window.requestAnimationFrame = () => 0;
    const v = ${JSON.stringify(v)}, R = ${R};
    let cam = h.camera;
    if (v.name !== 'game') {
      cam = h.camera.clone();
      cam.aspect = innerWidth / innerHeight; cam.fov = 50; cam.near = 0.05; cam.far = 400; cam.updateProjectionMatrix();
      if (v.name === 'all') { cam.position.set(0, 15, 19); cam.lookAt(0, 0.5, 0); }
      else if (v.top) {
        const tx = R * Math.cos(v.a), tz = R * Math.sin(v.a);
        cam.position.set(tx - Math.cos(v.a) * 3.5, 5.2, tz - Math.sin(v.a) * 3.5);
        cam.lookAt(tx, 0, tz);
      } else {
        const tx = R * Math.cos(v.a), tz = R * Math.sin(v.a), ca = v.a + 0.16, cr = R - 6.5;
        cam.position.set(cr * Math.cos(ca), 3.0, cr * Math.sin(ca));
        cam.lookAt(tx, 2.2, tz);
      }
    }
    h.renderer.render(h.scene, cam);
    return h.renderer.domElement.toDataURL('image/jpeg', 0.7);
  })()`);
  const file = join(OUT, `stone-${v.name}.jpg`);
  writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  console.log('saved', file);
}
if (errors.length) console.log('page errors', errors.slice(0, 5));
done(0);
