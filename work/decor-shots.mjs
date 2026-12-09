// 小物件截图：游戏视角 + 每种物件的特写（从物件正面斜上方看）+ 俯视全景，并打印实例数 / 三角面 / draw call。
// 用法：GAME_URL=http://localhost:5190/ node work/decor-shots.mjs [tag]（KINDS=逗号分隔，只拍这几种；默认全拍），输出到 work/shots/decor-<tag>/
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const TAG = process.argv[2] || 'base';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const GAME_URL = process.env.GAME_URL || 'http://localhost:5188/';
const PORT = 9338;
const OUT = `work/shots/decor-${TAG}`;
mkdirSync(OUT, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'huna-dshot-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--no-default-browser-check', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const watchdog = setTimeout(() => { console.log('TIMEOUT'); chrome.kill(); process.exit(2); }, 540000);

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
console.log('decor', JSON.stringify(await ev(`(() => { const d = window.__huna.world.decor; let meshes = 0; d.root.traverse((o) => { if (o.isMesh) meshes++; });
  return { sites: d.sites.length, counts: d.counts, tris: d.tris, spots: d.spots.length, meshes, contact: window.__huna.world.contact.count }; })()`)));
const frameStats = () => ev(`(() => { const h = window.__huna; h.renderer.render(h.scene, h.camera); const i = h.renderer.info.render; return { calls: i.calls, tris: i.triangles }; })()`);
const hideHud = `for (const s of ['.hm-ui', '.hm-screens']) { const e = document.querySelector(s); if (e) e.style.visibility = 'hidden'; }
  for (const L of h.particles.layers ?? []) L.mesh.visible = false;`;

// 1：游戏视角（玩家站在广场边上、岛中间）
for (const [name, x, z] of [['plaza', 3.2, 4.6], ['north', -1.5, -9.5], ['east', 9.5, 1.5]]) {
  await ev(`(() => { const { h, freeze } = window.__shot; h.resetSandbox(); h.startMatch(); freeze(); h.player.placeAt(${x}, 0, ${z}); h.tick(1.5); return true; })()`);
  await sleep(250);
  await shot(`game-${name}`);
  console.log(`frame game-${name}`, JSON.stringify(await frameStats()));
}

// 2：俯视全景
await ev(`(() => { const { h, freeze } = window.__shot; h.resetSandbox(); h.startMatch(); freeze(); h.player.placeAt(0, 0, 3); h.tick(0.5); ${hideHud}
  h.camera.position.set(0, 46, 30); h.camera.lookAt(0, 0, 0); h.camera.updateMatrixWorld(); h.renderer.render(h.scene, h.camera); return true; })()`);
await sleep(250);
await shot('top');

// 3：每种物件的特写：相机在物件正面（局部 +z）斜上方；灯柱从灯臂一侧看
await ev(`(() => { const { h, freeze } = window.__shot; h.resetSandbox(); h.startMatch(); freeze(); h.player.placeAt(0, 0, 3); h.tick(0.5); return true; })()`);
const kinds = await ev(`(() => { const d = window.__huna.world.decor; return [...new Set(d.sites.map((s) => s.kind))]; })()`);
const only = process.env.KINDS ? process.env.KINDS.split(',') : kinds;
const TALL = { lamp: 2.5, signpost: 2.1, noticeBoard: 2.2, clothesline: 2.1, fence: 1.0, dummy: 1.8, rack: 1.5, windmill: 5.4 };
for (const kind of only) {
  if (!kinds.includes(kind)) { console.log('skip', kind); continue; }
  const info = await ev(`(() => { const h = window.__huna, d = h.world.decor; ${hideHud}
    const s = d.sites.find((q) => q.kind === '${kind}'), c = Math.cos(s.yaw), sn = Math.sin(s.yaw), H = ${TALL[kind] ?? 1.2};
    const dist = H > 2 ? 4.6 : H > 1.4 ? 3.6 : 2.9, side = ${kind === 'lamp' || kind === 'clothesline' || kind === 'fence' ? '2.0' : '0.9'};
    const at = (lx, y, lz) => [s.x + lx * c + lz * sn, y, s.z - lx * sn + lz * c];
    const C = at(side, H * 0.75 + 0.9, dist), T = at(0, H * 0.42, 0);
    h.camera.position.set(C[0], C[1], C[2]); h.camera.lookAt(T[0], T[1], T[2]); h.camera.updateMatrixWorld(); h.renderer.render(h.scene, h.camera);
    return s.x.toFixed(1) + ',' + s.z.toFixed(1); })()`);
  await sleep(250);
  await shot(`close-${kind}`);
  console.log(`close ${kind} at ${info}`);
}

clearTimeout(watchdog);
ws.close();
chrome.kill();
await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch {}
for (const e of errors) console.log('page error:', String(e).split('\n')[0]);
console.log(errors.length ? `${errors.length} page error(s)` : 'done, no page errors');
process.exit(0);
