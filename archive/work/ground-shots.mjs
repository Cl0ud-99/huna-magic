// 地面细节对比截图：游戏视角 + 几处贴地特写，并打印 draw call / 三角面和各类细节的实例数。
// 用法：GAME_URL=http://localhost:5190/ node work/ground-shots.mjs [tag]，输出到 work/shots/ground-<tag>/
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const TAG = process.argv[2] || 'base';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const GAME_URL = process.env.GAME_URL || 'http://localhost:5188/';
const PORT = 9337;
const OUT = `work/shots/ground-${TAG}`;
mkdirSync(OUT, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'huna-gshot-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--no-default-browser-check', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const watchdog = setTimeout(() => { console.log('TIMEOUT'); chrome.kill(); process.exit(2); }, 240000);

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
  const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
  writeFileSync(join(OUT, `${name}.jpg`), Buffer.from(data, 'base64'));
  console.log('saved', `${OUT}/${name}.jpg`);
};
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: GAME_URL });
for (let i = 0; i < 150; i++) { await sleep(100); try { if (await ev('!!window.__huna && document.readyState === "complete"')) break; } catch {} }
await sleep(800);

await ev(`(() => { const h = window.__huna; window.requestAnimationFrame = () => 0;
  const freeze = () => {
    for (const e of h.battle.enemies) { e.control = () => {}; e.body.drive.set(0, 0, 0); }
    for (const ai of [h.apprentice, h.sister]) { const base = Object.getPrototypeOf(Object.getPrototypeOf(ai)).control; ai.makeDecision = () => {}; ai.control = function (dt, t) { base.call(this, dt, t); }; }
  };
  window.__shot = { h, freeze }; return true; })()`);
console.log('counts', JSON.stringify(await ev(`(() => window.__huna.world.ground?.counts ?? 'no ground detail')()`)));
const frameStats = () => ev(`(() => { const h = window.__huna; h.renderer.render(h.scene, h.camera); const i = h.renderer.info.render; return { calls: i.calls, tris: i.triangles }; })()`);

// 1：游戏视角
for (const [name, where] of [['shed', 'shed'], ['tower', 'tower'], ['open', [-5.5, 7]]]) {
  await ev(`(() => { const { h, freeze } = window.__shot; h.resetSandbox(); h.startMatch(); freeze();
    const w = ${JSON.stringify(where)};
    if (Array.isArray(w)) h.player.placeAt(w[0], 0, w[1]);
    else { const b = h.world.buildings.list.find((q) => q.kind === w), d = Math.hypot(b.x, b.z); h.player.placeAt(b.x - (b.x / d) * 4.5, 0, b.z - (b.z / d) * 4.5); }
    h.tick(1.5); return true; })()`);
  await sleep(250);
  await shot(`game-${name}`);
  console.log(`frame game-${name}`, JSON.stringify(await frameStats()));
}

// 2：贴地特写（隐藏 HUD 和粒子）。建筑背面：从墙外侧斜看墙根；空地 / 缺砖坑：从斜上方看
const VIEW = (name) => `(() => { const h = window.__huna, B = h.world.buildings.list;
  const side = (kind) => { const b = B.find((q) => q.kind === kind), d = Math.hypot(b.x, b.z), ux = b.x / d, uz = b.z / d, R = b.cfg.radius + 0.5;
    const T = [b.x + ux * R, b.z + uz * R]; return { T, C: [T[0] + ux * 1.4 - uz * 2.2, 1.5, T[1] + uz * 1.4 + ux * 2.2] }; };
  const open = (x, z) => ({ T: [x, z], C: [x + 2.1, 1.5, z + 2.1] });
  const hole = h.world.ground?.holes?.[0] ?? [8, -4];
  const v = ({ 'tower-back': () => side('tower'), 'shed-back': () => side('shed'), 'stall-back': () => side('stall'),
    'open-a': () => open(-5.5, 7), 'open-b': () => open(5, -6), hole: () => open(hole[0], hole[1]),
    top: () => ({ T: [0, 0], C: [0, 44, 30] }), edge: () => ({ T: [16, 16], C: [10.5, 5.5, 10.5] }), road: () => open(8, -1.2) })['${name}']();
  for (const s of ['.hm-ui', '.hm-screens']) { const e = document.querySelector(s); if (e) e.style.visibility = 'hidden'; }
  for (const L of h.particles.layers ?? []) L.mesh.visible = false;
  h.camera.position.set(v.C[0], v.C[1], v.C[2]); h.camera.lookAt(v.T[0], 0, v.T[1]); h.camera.updateMatrixWorld();
  h.renderer.render(h.scene, h.camera); return v.T.map((n) => n.toFixed(1)).join(','); })()`;
await ev(`(() => { const { h, freeze } = window.__shot; h.resetSandbox(); h.startMatch(); freeze(); h.player.placeAt(0, 0, 3); h.tick(0.5); return true; })()`);
for (const name of ['top', 'edge', 'road', 'open-a', 'hole', 'tower-back']) {
  console.log('view', name, await ev(VIEW(name)));
  await sleep(250);
  await shot(`close-${name}`);
}

clearTimeout(watchdog);
ws.close();
chrome.kill();
await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch {}
for (const e of errors) console.log('page error:', String(e).split('\n')[0]);
console.log(errors.length ? `${errors.length} page error(s)` : 'done, no page errors');
process.exit(0);
