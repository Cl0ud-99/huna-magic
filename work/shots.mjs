// HUD 截图：几种尺寸 × 几个关键状态，输出到 work/shots/。用法：node work/shots.mjs（需要 Vite dev server 在 :5188）
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const GAME_URL = process.env.GAME_URL || 'http://localhost:5188/';
const PORT = 9334;
const OUT = 'work/shots';
mkdirSync(OUT, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'huna-shot-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--no-default-browser-check', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const watchdog = setTimeout(() => { console.log('TIMEOUT'); chrome.kill(); process.exit(2); }, 160000);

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

// 冻结 rAF，用 h.tick 手动推进；敌人和 AI 队友不再自己行动，画面可控
const SETUP = `(() => { const h = window.__huna; window.requestAnimationFrame = () => 0;
  const key = (c) => { for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true, cancelable: true })); };
  const freeze = () => {
    for (const e of h.battle.enemies) { e.control = () => {}; e.body.drive.set(0, 0, 0); }
    for (const ai of [h.apprentice, h.sister]) { const base = Object.getPrototypeOf(Object.getPrototypeOf(ai)).control; ai.makeDecision = () => {}; ai.control = function (dt, t) { base.call(this, dt, t); }; }
  };
  window.__shot = { h, key, freeze }; return true; })()`;

const SIZES = (process.env.SIZES || '1280x800,812x375,320x568').split(',').map((s) => s.split('x').map(Number));
for (const [w, hgt] of SIZES) {
  const tag = `${w}x${hgt}`;
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: hgt, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: GAME_URL });
  for (let i = 0; i < 150; i++) { await sleep(100); try { if (await ev('!!window.__huna && document.readyState === "complete"')) break; } catch {} }
  await sleep(800);
  await shot(`${tag}-1-menu`);
  console.log('hover', await ev(`(() => { const h = window.__huna, m = h.menuCast.members[0], v = m.v.m.root.position.clone(); v.y += 0.9; v.project(h.camera);
    const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight;
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true }));
    return Math.round(x) + ',' + Math.round(y) + ' bubble=' + [...document.querySelectorAll('.hm-bubble')].filter((b) => b.style.display === 'block').map((b) => b.textContent).join('|')
      + ' font=' + [...document.fonts].filter((f) => f.family.includes('HM Title')).map((f) => f.status).join(','); })()`));
  await sleep(700);
  await shot(`${tag}-1d-menu-hover`);
  // 1e：滚轮放大到选中的角色，鼠标指着它，看属性卡
  await ev(`(() => { window.__huna.setMenuZoom(1); return true; })()`);
  await sleep(2500);
  console.log('zoom card', await ev(`(() => { const h = window.__huna, m = h.menuCast.members.find((c) => c.id === h.ui.role) ?? h.menuCast.members[0];
    const v = m.pos.clone(); v.y = 0.8; v.project(h.camera);
    const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight;
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true }));
    const c = document.querySelector('.hm-role-card'), r = c.getBoundingClientRect();
    return m.id + ' at ' + Math.round(x) + ',' + Math.round(y) + ' show=' + c.classList.contains('show') + ' box=' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(','); })()`));
  await sleep(500);
  await shot(`${tag}-1e-zoom-role-card`);
  await ev(`(() => { window.__huna.setMenuZoom(0); return true; })()`);
  await sleep(1500);
  // 围栏：打碎一段，看段数和碰撞是否减少；开局后（world.reset）应全部复原
  console.log('fence', await ev(`(() => { const h = window.__huna, w = h.world.railings; if (!w) return 'no railings';
    const before = w.intact, segs = h.physics.segments.length, r = w.rails[3]; w.smashNear(r.mx, r.mz, 1.2, null);
    return 'rails=' + w.rails.length + ' intact ' + before + '->' + w.intact + ' segs ' + segs + '->' + h.physics.segments.length + ' fov=' + h.camera.fov.toFixed(1); })()`));
  console.log('cast', await ev(`(() => { const h = window.__huna, c = h.menuCast; if (!c) return 'no cast'; const v = h.camera.position.clone();
    return 'player visible=' + h.player.visualRoot.visible + ' ' + JSON.stringify(c.members.map((m) => { v.copy(m.v.m.root.position); v.y += 0.8; v.project(h.camera);
      return [m.v.m.root.visible, Math.round((v.x + 1) / 2 * innerWidth), Math.round((1 - v.y) / 2 * innerHeight)]; })); })()`));
  // 无头 swiftshader 帧很慢，0.9 s 的 CSS 动画只能渲染一两帧；点击后立刻把魔法阵动画定格在 220 ms 再截图
  // 同时冻结 rAF、用 h.tick 推进游戏时间，粒子不会在慢帧里提前消失
  const warpInfo = await ev(`(() => { const h = window.__huna; window.requestAnimationFrame = () => 0;
    document.querySelector('[data-act="start"]').click(); h.tick(0.12); h.tick(0.12); const el = document.querySelector('.hm-warp');
    const anims = el ? el.getAnimations({ subtree: true }) : []; for (const a of anims) { a.pause(); a.currentTime = 220; }
    return JSON.stringify({ go: el?.classList.contains('go'), anims: anims.map((a) => a.animationName), vis: el && getComputedStyle(el).visibility, op: el && getComputedStyle(el).opacity }); })()`);
  console.log('warp', warpInfo);
  await sleep(250);
  await shot(`${tag}-1b-start-warp`);
  console.log('fence after start', await ev(`(() => { const h = window.__huna, w = h.world.railings; return 'intact ' + w.intact + '/' + w.rails.length + ' segs ' + h.physics.segments.length; })()`));
  // 1c：去掉 CSS 魔法阵，只看粒子本来的颜色（再推进 0.2 s，粒子还活着）
  await ev(`(() => { document.querySelector('.hm-warp').getAnimations({ subtree: true }).forEach((a) => a.finish()); window.__huna.tick(0.1); window.__huna.tick(0.1); return true; })()`);
  await sleep(250);
  await shot(`${tag}-1c-start-circle`);
  await ev(SETUP);
  await ev(`(() => { const { h, key, freeze } = window.__shot; h.startMatch(); freeze(); h.sister.placeAt(0, 0, -14); h.tick(0.3); key('KeyQ'); h.tick(0.2); return true; })()`);
  await sleep(450);
  await shot(`${tag}-2-start-banner-one-slot`);
  await ev(`(() => { const { h, key } = window.__shot; key('KeyR'); h.tick(2.2); return true; })()`);
  await sleep(350);
  await shot(`${tag}-3-two-slots-help`);
  console.log('damage', await ev(`(() => { const { h } = window.__shot; h.player.hp = 3; h.player.invuln = 0;
    h.player.onHit({ by: h.apprentice.body, dmg: 2, spell: 'shot' });
    h.apprentice.onHit({ by: h.battle.enemies[0]?.body ?? null, dmg: 1, spell: 'shot' });
    h.tick(0.15); const vig = document.querySelector('.hm-vignette');
    return { hp: h.player.hp, ahdai: h.apprentice.hp, vignette: vig.className, opacity: getComputedStyle(vig).opacity,
      masterRow: document.querySelector('[data-hero="master"]').className }; })()`));
  await sleep(120);
  await shot(`${tag}-4-damage-low-hp`);
  console.log('rescue', await ev(`(() => { const { h } = window.__shot; h.player.placeAt(-6, 0, 6); h.apprentice.placeAt(4, 0, 4); h.apprentice.goDown(); h.tick(0.9);
    return document.querySelector('.hm-revive b')?.textContent; })()`));
  await sleep(200);
  await shot(`${tag}-5-rescue-hint`);
  console.log('reviving', await ev(`(() => { const { h } = window.__shot; h.apprentice.placeAt(-5, 0, 6); h.tick(0.6); h.battle.spawnEnemy('boss', 0, -8); h.tick(0.05);
    return document.querySelector('.hm-revive b')?.textContent + ' | progress ' + h.apprentice.reviveProgress.toFixed(2); })()`));
  await sleep(200);
  await shot(`${tag}-6-reviving-boss`);
  // 诊断：从截图里黑色物体所在的像素打射线，报告第一个被击中的物体（按 1280×800 截图坐标）
  const PROBE = `(() => { const h = window.__huna, R = h.input.raycaster.constructor, V2 = h.input.ndc.constructor, ray = new R(), out = [];
    h.camera.updateMatrixWorld();
    for (const [px, py] of [[900, 420], [870, 350], [940, 470], [900, 500]]) {
      ray.setFromCamera(new V2((px / innerWidth) * 2 - 1, -(py / innerHeight) * 2 + 1), h.camera);
      const hit = ray.intersectObjects(h.scene.children, true).find((i) => { for (let q = i.object; q; q = q.parent) if (!q.visible) return false; return true; });
      if (!hit) { out.push({ px, py, hit: null }); continue; }
      const o = hit.object, chain = [];
      for (let q = o; q && chain.length < 5; q = q.parent) chain.push(q.type + (q.name ? ':' + q.name : '') + (q.userData && Object.keys(q.userData).length ? '{' + Object.keys(q.userData).join('|') + '}' : ''));
      out.push({ px, py, geo: o.geometry?.type, instanced: !!o.isInstancedMesh, count: o.count, instanceId: hit.instanceId,
        color: o.material?.color?.getHexString?.(), mat: o.material?.type, point: [hit.point.x, hit.point.y, hit.point.z].map((n) => n.toFixed(2)).join(','), chain: chain.join(' < ') });
    }
    return out; })()`;
  console.log('buildings-before', await ev(`(() => { const { h, freeze } = window.__shot; h.resetSandbox(); h.startMatch(); freeze();
    const B = h.world.buildings, shed = B.list.find((b) => b.kind === 'shed');
    h.player.placeAt(shed.x + 4.5, 0, shed.z + 2.5); h.tick(1.5); return true; })()`));
  console.log('probe-before', JSON.stringify(await ev(PROBE)));
  await sleep(200);
  await shot(`${tag}-7a-buildings-before-hit`);
  console.log('buildings', await ev(`(() => { const { h } = window.__shot;
    const B = h.world.buildings, shed = B.list.find((b) => b.kind === 'shed');
    B.hit(shed, { dmg: 3, heavy: true, by: h.player.body }); B.hit(shed, { fire: true, by: h.player.body }); h.tick(0.6);
    return { shed: shed.hp, burn: shed.burn.toFixed(2), bars: [...document.querySelectorAll('.hm-hpbar')].filter((e) => e.style.display === 'block').map((e) => e.className) }; })()`));
  console.log('probe-after', JSON.stringify(await ev(PROBE), null, 1));
  // 诊断：喷泉上方的活跃粒子 + 隐藏粒子层后再截一张
  console.log('particles-near-fountain', JSON.stringify(await ev(`(() => { const ps = window.__huna.particles, out = [];
    (ps.layers ?? []).forEach((L, li) => { for (const q of L.list ?? []) { const p = q.pos; if (!p || Math.hypot(p.x, p.z) > 3.5 || p.y < 0.6) continue;
      out.push({ layer: li, pos: [p.x, p.y, p.z].map((n) => n.toFixed(1)).join(','), color: q.color?.getHexString?.() ?? q.color, size: q.size, life: q.life?.toFixed?.(2), glow: !!q.glow }); } });
    return { total: (ps.layers ?? []).map((L) => (L.list ?? []).length), near: out.slice(0, 25), nearCount: out.length }; })()`)));
  await ev(`(() => { for (const L of window.__huna.particles.layers ?? []) L.mesh.visible = false; window.__huna.renderer.render(window.__huna.scene, window.__huna.camera); return true; })()`);
  await sleep(150);
  await shot(`${tag}-7b-buildings-no-particles`);
  await ev(`(() => { for (const L of window.__huna.particles.layers ?? []) L.mesh.visible = true; return true; })()`);
  await sleep(200);
  await shot(`${tag}-7-buildings`);
  console.log('edge', await ev(`(() => { const { h, freeze } = window.__shot; h.resetSandbox(); h.startMatch(); freeze();
    h.sister.placeAt(0, 0, -14); h.player.placeAt(12, 0, 12); h.apprentice.placeAt(-12, 0, -12); h.apprentice.goDown(); h.tick(1.5);
    const el = [...document.querySelectorAll('.hm-edge')].find((e) => e.style.display === 'block');
    return el ? el.textContent + ' @ ' + el.style.transform : 'no arrow'; })()`));
  await sleep(200);
  await shot(`${tag}-8-edge-arrow`);
  // 9：法术图鉴（直接加 open 类，只看样式）。截图前把有限时长的过渡 / 动画直接跑完，并打印面板实际状态
  const DIAG = `(() => { const q = (s) => { const e = document.querySelector(s); if (!e) return s + ': none'; const c = getComputedStyle(e), r = e.getBoundingClientRect();
    return s + ' cls=' + e.className + ' vis=' + c.visibility + ' op=' + c.opacity + ' disp=' + c.display + ' z=' + c.zIndex + ' rect=' + Math.round(r.width) + 'x' + Math.round(r.height); };
    const t = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    return [q('.hm-ui'), q('.hm-screens'), q('.hm-awards'), q('.hm-award-card'), q('.hm-book'), q('.hm-book-card'), 'top=' + (t && t.className),
      'anims=' + document.getAnimations().filter((a) => a.playState !== 'finished').map((a) => (a.animationName || a.transitionProperty) + ':' + a.playState).join(',')].join(' || '); })()`;
  const SETTLE = `(() => { let n = 0; for (const a of document.getAnimations()) { try { a.finish(); n++; } catch {} } return n; })()`;
  // 图鉴用 hidden + inert 控制，必须走正式接口 ui.book.set(true)
  console.log('book', await ev(`(() => { const ui = window.__huna.ui; if (!ui.book) return 'no book api'; ui.book.set(true); return 'open=' + ui.book.open; })()`));
  console.log('diag book before', await ev(DIAG));
  console.log('settled', await ev(SETTLE));
  console.log('diag book after', await ev(DIAG));
  await sleep(400);
  await shot(`${tag}-9-spellbook`);
  await ev(`(() => { window.__huna.ui.book.set(false); return true; })()`);
  // 10：结算页。弹出后不能再 tick：游戏循环会用 PLAYING 状态把结算页关掉（rAF 已冻结）
  console.log('awards', await ev(`(() => { try { window.__huna.ui.showAwards('DEFEAT', window.__huna.stats); } catch (e) { return 'ERR ' + e.message; } return 'shown'; })()`));
  console.log('diag awards before', await ev(DIAG));
  console.log('settled', await ev(SETTLE));
  console.log('diag awards after', await ev(DIAG));
  await sleep(400);
  await shot(`${tag}-10-awards`);
}

clearTimeout(watchdog);
ws.close();
chrome.kill();
await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch {}
for (const e of errors) console.log('page error:', String(e).split('\n')[0]);
console.log(errors.length ? `${errors.length} page error(s)` : 'done, no page errors');
process.exit(0);
