// Headless runner for the browser regression suites in tests/.
// Usage: node work/run-regressions.mjs   (needs the Vite dev server on http://localhost:5188/)
// Every suite gets a fresh page load, because the suites freeze requestAnimationFrame.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const GAME_URL = process.env.GAME_URL || 'http://localhost:5188/';
const PORT = 9333;
const only = process.argv[2]; // optional filter, e.g. "controls"
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);
const profile = mkdtempSync(join(tmpdir(), 'huna-cdp-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--window-size=1280,800', 'about:blank',
], { stdio: 'ignore' });
const killAll = () => { try { chrome.kill(); } catch {} };
chrome.on('exit', (code) => log('chrome exited', code));
chrome.on('error', (e) => log('chrome spawn error', e.message));
const watchdog = setTimeout(() => { log('TIMEOUT'); killAll(); process.exit(2); }, Number(process.env.WATCHDOG_MS || 600000)); // 全套 10 组约 300 秒，留足余量

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function pageSocket() {
  for (let i = 0; i < 100; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`, { signal: AbortSignal.timeout(2000) })).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch (e) { if (i % 10 === 0) log('waiting for devtools:', e.cause?.code ?? e.name); }
    await sleep(200);
  }
  throw new Error('Chrome did not expose a page target');
}

log('chrome spawned, pid', chrome.pid);
const ws = new WebSocket(await pageSocket());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
log('devtools connected');
let seq = 0;
const pending = new Map();
const errors = [];
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    return;
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails;
    errors.push(d.exception?.description ?? d.text);
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    errors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
  } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error' && !/favicon/.test(msg.params.entry.url ?? '')) {
    errors.push(`${msg.params.entry.text} ${msg.params.entry.url ?? ''}`.trim());
  }
};
const send = (method, params = {}, ms = 20000) => new Promise((resolve, reject) => {
  const id = ++seq;
  const timer = setTimeout(() => { pending.delete(id); reject(new Error(`${method} timed out after ${ms} ms`)); }, ms);
  pending.set(id, { resolve: (v) => { clearTimeout(timer); resolve(v); }, reject: (e) => { clearTimeout(timer); reject(e); } });
  ws.send(JSON.stringify({ id, method, params }));
});
async function evaluate(expression, ms = 5000) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, ms);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
}
await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Emulation.setFocusEmulationEnabled', { enabled: true });

async function load(width, height) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: GAME_URL });
  let ready = false;
  for (let i = 0; i < 150; i++) {
    await sleep(100);
    try { if (await evaluate('!!window.__huna && document.readyState === "complete"', 2000)) { ready = true; break; } } catch {}
  }
  if (!ready) throw new Error(`page not ready after 15 s (${await evaluate('document.readyState + " " + typeof window.__huna', 2000).catch((e) => e.message)})`);
  await sleep(400); // let a few real frames run before the suite freezes rAF
  // 元素石会自动充能释放（打怪、回血、给护盾），会干扰这些受控夹具，回归里关掉；元素石玩法另有探针验证
  // 刚加载完 SwiftShader 主线程很忙，单次 2 秒常超时：放宽并重试
  for (let i = 0; ; i++) {
    try { await evaluate('window.__huna.stonePower && (window.__huna.stonePower.enabled = false), true', 10000); break; }
    catch (e) { if (i >= 2) throw e; await sleep(500); }
  }
}

const suites = [
  ['controls-regression.js', 'runControlsRegression'],
  ['preview-regression.js', 'runPreviewRegression'],
  ['rescue-regression.js', 'runRescueRegression'],
  ['match-regression.js', 'runMatchRegression'],
  ['ult-regression.js', 'runUltRegression'],
];
const plan = suites.map((s) => [...s, 1024, 768]);
plan.push(['controls-regression.js', 'runControlsRegression', 320, 568]);
for (const [w, h] of [[320, 568], [812, 375], [1280, 360], [1280, 800]]) plan.push(['layout-regression.js', 'runLayoutRegression', w, h]);

let failed = 0;
for (const [file, fn, w, h] of plan) {
  if (only && !file.includes(only)) continue;
  errors.length = 0;
  const label = `${file.replace('-regression.js', '').padEnd(9)} ${w}x${h}`;
  try {
    log('loading', label);
    await load(w, h);
    log('running', label);
    const r = await evaluate(`import('/tests/${file}').then((m) => m.${fn}(window.__huna)).then((r) => JSON.parse(JSON.stringify(r)))`, 90000);
    const list = Array.isArray(r?.results) ? r.results : [];
    const fails = list.filter((x) => !x.pass);
    const passed = r?.passed ?? list.length - fails.length, total = r?.total ?? list.length;
    const ok = total > 0 && passed === total && !fails.length;
    if (!ok) failed++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${label} ${passed}/${total}`);
    for (const f of fails) console.log(`     x ${f.name}: ${f.error ?? ''}`);
    if (!list.length) console.log('     raw:', JSON.stringify(r).slice(0, 600));
  } catch (e) {
    failed++;
    console.log(`ERR  ${label} ${e.message.split('\n').slice(0, 3).join(' | ')}`);
  }
  for (const e of errors) console.log(`     console: ${String(e).split('\n')[0]}`);
}

clearTimeout(watchdog);
ws.close();
killAll();
await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch {}
console.log(failed ? `${failed} run(s) failed` : 'all runs passed');
process.exit(failed ? 1 : 0);
