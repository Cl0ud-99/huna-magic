// 建筑建模对比截图：游戏视角 + 每种建筑特写 + 半血开裂特写，并打印 draw call / 三角面 / 每栋网格数。
// 用法：node work/building-shots.mjs [tag]（需要 Vite dev server 在 :5188），输出到 work/shots/buildings-<tag>/
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const TAG = process.argv[2] || 'base';
const KINDS = (process.env.KINDS || 'shed,tower,stall').split(',');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const GAME_URL = process.env.GAME_URL || 'http://localhost:5188/';
const PORT = 9336;
const OUT = `work/shots/buildings-${TAG}`;
mkdirSync(OUT, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'huna-bshot-'));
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

// 冻结 rAF，用 h.tick 手动推进；敌人和 AI 队友不再自己行动
await ev(`(() => { const h = window.__huna; window.requestAnimationFrame = () => 0;
  const freeze = () => {
    for (const e of h.battle.enemies) { e.control = () => {}; e.body.drive.set(0, 0, 0); }
    for (const ai of [h.apprentice, h.sister]) { const base = Object.getPrototypeOf(Object.getPrototypeOf(ai)).control; ai.makeDecision = () => {}; ai.control = function (dt, t) { base.call(this, dt, t); }; }
  };
  window.__shot = { h, freeze }; return true; })()`);

const frameStats = () => ev(`(() => { const h = window.__huna; h.renderer.render(h.scene, h.camera); const i = h.renderer.info.render;
  return { calls: i.calls, tris: i.triangles }; })()`);

console.log('per-building', JSON.stringify(await ev(`(() => { const out = {};
  for (const b of window.__huna.world.buildings.list) { if (out[b.kind]) continue; let meshes = 0, tris = 0;
    b.group.traverse((o) => { if (o.isMesh) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
    out[b.kind] = { meshes, tris: Math.round(tris) }; }
  return out; })()`)));

// 1：游戏视角（玩家站在建筑和岛中心之间）
for (const kind of KINDS) {
  await ev(`(() => { const { h, freeze } = window.__shot; h.resetSandbox(); h.startMatch(); freeze();
    const b = h.world.buildings.list.find((q) => q.kind === '${kind}'), d = Math.hypot(b.x, b.z);
    h.player.placeAt(b.x - (b.x / d) * 4.5, 0, b.z - (b.z / d) * 4.5); h.tick(1.5); return true; })()`);
  await sleep(250);
  await shot(`game-${kind}`);
  console.log(`frame game-${kind}`, JSON.stringify(await frameStats()));
}

// 2：特写（隐藏 HUD 和粒子，相机从岛中心一侧斜看门面）
const CLOSE = (kind) => `(() => { const h = window.__huna, b = h.world.buildings.list.find((q) => q.kind === '${kind}' && !q.dead);
  const d = Math.hypot(b.x, b.z), ux = -b.x / d, uz = -b.z / d;
  for (const s of ['.hm-ui', '.hm-screens']) { const e = document.querySelector(s); if (e) e.style.visibility = 'hidden'; }
  for (const L of h.particles.layers ?? []) L.mesh.visible = false;
  h.camera.position.set(b.x + ux * 5.2 - uz * 2.2, b.cfg.height * 0.9 + 1.4, b.z + uz * 5.2 + ux * 2.2);
  h.camera.lookAt(b.x, b.cfg.height * 0.45, b.z); h.camera.updateMatrixWorld(); h.renderer.render(h.scene, h.camera); return true; })()`;
await ev(`(() => { const { h, freeze } = window.__shot; h.resetSandbox(); h.startMatch(); freeze(); h.player.placeAt(0, 0, 3); h.tick(0.5); return true; })()`);
for (const kind of KINDS) {
  await ev(CLOSE(kind));
  await sleep(250);
  await shot(`close-${kind}`);
}

// 3：半血开裂（木棚、石塔各打到一半以下），稳定后再特写
await ev(`(() => { const h = window.__huna, B = h.world.buildings;
  for (const kind of ['shed', 'tower']) { const b = B.list.find((q) => q.kind === kind); B.hit(b, { dmg: Math.ceil(b.maxHp / 2) + 1, heavy: true, by: h.player.body }); }
  h.tick(2.5); for (const b of B.list) { b.wob = 0; b.wobV = 0; } return B.list.map((b) => b.kind + ':' + b.hp + (b.cracked ? 'c' : '')).join(' '); })()`).then((s) => console.log('cracked', s));
for (const kind of ['shed', 'tower']) {
  await ev(CLOSE(kind));
  await sleep(250);
  await shot(`cracked-${kind}`);
}

// 4：开裂瞬间（0.25 s 后），高机位看烟囱 / 垛口 / 招牌被震落、飞在半空
for (const kind of KINDS) {
  console.log('falling', kind, await ev(`(() => { const { h, freeze } = window.__shot; h.resetSandbox(); h.startMatch(); freeze(); h.tick(0.1);
    const B = h.world.buildings, b = B.list.find((q) => q.kind === '${kind}');
    B.hit(b, { dmg: Math.floor(b.maxHp / 2) + 1, heavy: true, by: h.player.body }); h.tick(0.25);
    for (const s of ['.hm-ui', '.hm-screens']) { const e = document.querySelector(s); if (e) e.style.visibility = 'hidden'; }
    for (const L of h.particles.layers ?? []) L.mesh.visible = false;
    const d = Math.hypot(b.x, b.z), ux = -b.x / d, uz = -b.z / d;
    h.camera.position.set(b.x + ux * 5.5 - uz * 1.5, b.cfg.height + 4.2, b.z + uz * 5.5 + ux * 1.5);
    h.camera.lookAt(b.x, b.cfg.height * 0.7, b.z); h.camera.updateMatrixWorld(); h.renderer.render(h.scene, h.camera);
    return 'hp ' + b.hp + (b.cracked ? ' cracked' : '') + ' loose left ' + b.loose.length; })()`));
  await sleep(250);
  await shot(`falling-${kind}`);
}

clearTimeout(watchdog);
ws.close();
chrome.kill();
await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch {}
for (const e of errors) console.log('page error:', String(e).split('\n')[0]);
console.log(errors.length ? `${errors.length} page error(s)` : 'done, no page errors');
process.exit(0);
