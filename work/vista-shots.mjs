// 远景对比截图：主菜单、走到岛边的游戏视角、自由机位看瀑布 / 水晶 / 远处小岛，并打印 draw call / 三角面和远景元素数量。
// 用法：GAME_URL=http://localhost:5190/ node work/vista-shots.mjs [tag]，输出到 work/shots/vista-<tag>/
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const TAG = process.argv[2] || 'base';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const GAME_URL = process.env.GAME_URL || 'http://localhost:5188/';
const PORT = 9338;
const OUT = `work/shots/vista-${TAG}`;
mkdirSync(OUT, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'huna-vshot-'));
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
await sleep(1500);
await shot('menu');

await ev(`(() => { const h = window.__huna; window.requestAnimationFrame = () => 0;
  const freeze = () => {
    for (const e of h.battle.enemies) { e.control = () => {}; e.body.drive.set(0, 0, 0); }
    for (const ai of [h.apprentice, h.sister]) { const base = Object.getPrototypeOf(Object.getPrototypeOf(ai)).control; ai.makeDecision = () => {}; ai.control = function (dt, t) { base.call(this, dt, t); }; }
  };
  window.__shot = { h, freeze }; return true; })()`);
console.log('counts', JSON.stringify(await ev(`(() => window.__huna.world.vista?.counts ?? 'no vista')()`)));
const frameStats = () => ev(`(() => { const h = window.__huna; h.renderer.render(h.scene, h.camera); const i = h.renderer.info.render; return { calls: i.calls, tris: i.triangles }; })()`);

// 1：游戏视角，走到瀑布那条边 / 走到 -X-Z 一侧的岛边看外面
for (const [name, where] of [['falls', 'spout'], ['void', [-15, -12]]]) {
  await ev(`(() => { const { h, freeze } = window.__shot; h.resetSandbox(); h.startMatch(); freeze();
    const w = ${JSON.stringify(where)}, sp = h.world.vista?.spout ?? { x: 17.93, z: 15.19 };
    const [x, z] = Array.isArray(w) ? w : [sp.x * 0.8, sp.z * 0.8];
    h.player.placeAt(x, 0, z); h.tick(2); return true; })()`);
  await sleep(250);
  await shot(`game-${name}`);
  console.log(`frame game-${name}`, JSON.stringify(await frameStats()));
}

// 2：自由机位（隐藏 HUD；粒子保留，看水雾）
const VIEW = (name) => `(() => { const h = window.__huna, V = h.world.vista, C = h.camera.position.constructor, n = '${name}';
  if (!V && n !== 'wide') return 'skip';
  let cam, at;
  if (n === 'wide') { cam = new C(46, 8, 38); at = new C(0, -7, 0); }
  else if (n === 'falls') { const sp = V.spout, out = new C(sp.ox, 0, sp.oz), tan = new C(sp.oz, 0, -sp.ox);
    cam = new C(sp.x, -2.5, sp.z).addScaledVector(out, 15).addScaledVector(tan, 5); at = new C(sp.x, -6, sp.z).addScaledVector(out, 1.6); }
  else if (n === 'crystals') { const c = V.clusters[1], hz = new C(c.normal.x, 0, c.normal.z).normalize();
    cam = c.pos.clone().addScaledVector(hz, 8).add(new C(0, 1.5, 0)); at = c.pos.clone(); }
  else { const I = V.islets[0], d = Math.hypot(I.x, I.z); cam = new C((I.x / d) * 32, 3, (I.z / d) * 32); at = new C(I.x, I.y - 2, I.z); }
  for (const s of ['.hm-ui', '.hm-screens']) { const e = document.querySelector(s); if (e) e.style.visibility = 'hidden'; }
  h.camera.position.copy(cam); h.camera.lookAt(at); h.camera.updateMatrixWorld();
  h.renderer.render(h.scene, h.camera); return [cam.x, cam.y, cam.z].map((q) => q.toFixed(1)).join(','); })()`;
await ev(`(() => { const { h, freeze } = window.__shot; h.resetSandbox(); h.startMatch(); freeze(); h.player.placeAt(0, 0, 3); h.tick(2.5); return true; })()`);
for (const name of ['wide', 'falls', 'crystals', 'islets']) {
  const res = await ev(VIEW(name));
  console.log('view', name, res);
  if (res === 'skip') continue;
  await sleep(250);
  await shot(`free-${name}`);
}

clearTimeout(watchdog);
ws.close();
chrome.kill();
await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch {}
for (const e of errors) console.log('page error:', String(e).split('\n')[0]);
console.log(errors.length ? `${errors.length} page error(s)` : 'done, no page errors');
process.exit(0);
