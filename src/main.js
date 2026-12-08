// 组装：渲染器 → 场景 / 物理 / 玩家 / 阿呆与阿焰 / 波次 / 法术 / HUD → MENU 环绕镜头 → 战斗状态机
import * as THREE from 'three';
import { CAMERA, ISLAND, COMBAT, WAVES } from './config.js';
import { PhysicsWorld } from './physics.js';
import { createWorld } from './world.js';
import { Player, ParticleSystem } from './entities.js';
import { Ahdai, Ayan } from './ai.js';
import { Battle } from './battle.js';
import { createGameStats } from './stats.js';
import { Input } from './input.js';
import { createAudio } from './audio.js';
import { initSpells, updateSpells, clearSpells, castSpell, overload, spellCtx } from './spells.js';
import { createUI } from './ui.js';
import { createMenuCast } from './menuCast.js';
import { Hero } from './entities/hero.js';
import { buildAnvil } from './spells/models.js';
import { glowMaterial, glowTexture } from './util.js';

const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(CAMERA.fov, window.innerWidth / window.innerHeight, 0.5, 700);
const pitch = THREE.MathUtils.degToRad(CAMERA.pitchDeg);
let camYaw = THREE.MathUtils.degToRad(CAMERA.yawDeg); // 可绕玩家转动：按住中键左右拖动时变化
const camOffset = new THREE.Vector3();
// 手机竖屏适配：fitView 按画面比例调整竖直 FOV 和镜头距离（viewDist），菜单环绕镜头同比缩放（menuScale）
let viewDist = CAMERA.distance;
let menuScale = 1;
function refreshCamOffset() {
  camOffset.set(Math.sin(camYaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(camYaw) * Math.cos(pitch)).multiplyScalar(viewDist);
}
refreshCamOffset();
const particles = new ParticleSystem(scene);
const physics = new PhysicsWorld();
const world = createWorld({ scene, physics, particles });
const input = new Input(renderer.domElement, camera);
input.setEnabled(false);
const audio = createAudio();

let shakeAmt = 0;
let hitStopT = 0;
let simTime = 0;
let state = 'MENU';
let waveBreakT = 0;
let matchStarted = false;
let menuT = 0;
let battle = null;
let apprentice = null;
let sister = null; // 第二位 AI 队友：师姐阿焰
let menuCast = null; // 主菜单露台上的三人待机小剧场（纯视觉）
let battleHeroes = [];
const allies = () => [apprentice, sister].filter(Boolean);
let stats = null;

const shake = (a) => { shakeAmt = Math.min(0.9, shakeAmt + a); };
const fxV = new THREE.Vector3();
const fxV2 = new THREE.Vector3();
const SPARK = ['#ffe48f', '#c79bff', '#ffffff', '#9fe8ff'];
const hitStop = (seconds = 0.05) => { hitStopT = Math.max(hitStopT, seconds); };

// UI 先创建，之后把 say / 音效 / 状态控制注入法术核心
let player;
let ui;
const inGame = (phase = state) => phase === 'PLAYING' || phase === 'WAVE_CLEAR';

function syncInput(bookOpen = ui?.book.open ?? false) {
  input.setEnabled(inGame() && !bookOpen);
  if (!input.enabled) player?.moveDir.set(0, 0, 0);
}

function setGameState(next) {
  const keepInput = input.enabled && inGame() && inGame(next);
  state = next;
  if (!keepInput) {
    input.setEnabled(false);
    player?.moveDir.set(0, 0, 0);
  }
  ui?.setState(next); // 状态转换统一关闭图鉴，并恢复其背景焦点 / inert。
  syncInput();
  menuCast?.setVisible(next === 'MENU');
}

function clearTransientEffects() {
  hitStopT = 0;
  shakeAmt = 0;
}

function removeHero(hero) {
  hero.reset();
  physics.remove(hero.body);
  scene.remove(hero.visualRoot);
  scene.remove(hero.pillar.group);
  scene.remove(hero.downFx.stars, hero.downFx.beam, hero.downFx.ring);
}

// 自动拉人：身边可救的倒地队友里取最近的一个
function nearestDowned(by, heroes) {
  let best = null, bd = Infinity;
  for (const hero of heroes) {
    if (!hero.canRevive(by)) continue;
    const d = hero.body.pos.distanceTo(by.body.pos);
    if (d < bd) { bd = d; best = hero; }
  }
  return best;
}

function resetSandbox() {
  setGameState('MENU');
  clearTransientEffects();
  clearSpells();
  battle?.clear();
  world.reset();
  player?.reset();
  for (const ally of allies()) removeHero(ally);
  apprentice = null;
  sister = null;
  battleHeroes = [];
  Hero.rules = 'sandbox';
  particles.clear();
  ui?.clearFloaters();
  stats?.reset();
  matchStarted = false;
  waveBreakT = 0;
}

ui = createUI({
  onReset: resetSandbox,
  onSquash: () => { if (input.enabled) player?.squashTest(); },
  onStart: () => { startMatch(); startFx(); },
  onRestart: () => { resetSandbox(); startMatch(); startFx(); },
  onMute: () => ui.mute(audio.toggleMute()),
  onModalChange: syncInput,
});
ui.mute(audio.muted);
setGameState('MENU');
player = new Player({ scene, physics, particles, slots: input.slots });
player.onShake = shake;
menuCast = createMenuCast({
  scene, particles, ui, getBuildings: () => world.buildings?.list ?? [],
  onSpeak: (c) => { try { audio.play('gibberish', c.pos, { voice: c.voice, n: 3 + Math.floor(Math.random() * 3) }); } catch {} },
});
// 菜单层盖住了画布，所以在 window 上听鼠标移动，自己按屏幕坐标判断有没有指到三人
window.addEventListener('pointermove', (e) => {
  if (state !== 'MENU' || ui.book.open) return;
  const hit = menuCast.hover(e.clientX, e.clientY, camera);
  const menuEl = document.querySelector('.hm-menu');
  if (menuEl) menuEl.style.cursor = hit ? 'pointer' : '';
});

initSpells({ scene, physics, particles, world, shake, say: ui.say, sfx: audio.play, hitStop });
// 掉血反馈：受击角色头顶飘伤害数字（误伤 / 自伤 / 敌伤分色），玩家受伤时屏幕边缘泛红
spellCtx.events.on('damage', (e) => { if (inGame()) ui.onDamage(e, e.victim === player); });
stats = createGameStats(() => inGame() && !ui.book.open);
input.slots.on('change', (list) => ui.setSlots(list));
input.on('reset', resetSandbox);
input.on('squash', () => { if (input.enabled) player.squashTest(); });
input.on('dash', dash);
input.on('cast', ({ mode }) => {
  if (!input.enabled || state !== 'PLAYING') return;
  updatePlayerInput(); // 点击也刷新射线和目标高度，不能沿用上一帧的瞄准点。
  player.tryCast(mode);
});

function updatePlayerInput() {
  input.update(player.body.pos, 0);
  const g = world.groundAt(input.aimPoint.x, input.aimPoint.z);
  player.setInput(input.moveDir, input.aimPoint, g === -Infinity ? 0 : Math.max(g, ISLAND.waterY));
}

// Shift 冲刺：按着移动键时朝移动方向（方便闪避），站着不动时朝准星；冷却 0.9 秒
const dashDir = new THREE.Vector3();
function dash() {
  if (!inGame() || !input.enabled) return;
  updatePlayerInput();
  const p = player.body.pos;
  if (input.moveDir.lengthSq() > 0) dashDir.copy(input.moveDir);
  else dashDir.set(input.aimPoint.x - p.x, 0, input.aimPoint.z - p.z);
  if (dashDir.lengthSq() > 0.25) player.dash(dashDir.normalize());
}

function makeBattle() {
  battle = new Battle({ scene, physics, particles, world, ui, player, enemies: [] });
  battle.onWaveClear = (wave) => {
    if (state !== 'PLAYING') return;
    if (wave >= WAVES.length) {
      finishMatch('VICTORY');
      return;
    }
    waveBreakT = COMBAT.waveBreak;
    setGameState('WAVE_CLEAR');
    ui.banner(`第 ${wave} 波清场！`, '先喘口气再误伤队友');
    audio.play('victory');
  };
  return battle;
}

function startMatch() {
  setGameState('MENU');
  clearTransientEffects();
  waveBreakT = 0;
  clearSpells();
  battle?.clear();
  world.reset();
  player.reset();
  if (!apprentice) apprentice = new Ahdai({ scene, physics, particles, ui });
  else apprentice.reset();
  if (!sister) sister = new Ayan({ scene, physics, particles, ui });
  else sister.reset();
  Hero.rules = 'combat';
  camYaw = THREE.MathUtils.degToRad(CAMERA.yawDeg); // 每局从同一视角开始
  player.aimPoint.set(player.body.pos.x, 0, player.body.pos.z + 3);
  battle = makeBattle();
  window.__huna && (window.__huna.battle = battle);
  battleHeroes = [player, apprentice, sister];
  for (const ally of allies()) {
    ally.player = player;
    ally.allies = battleHeroes.filter((hero) => hero !== ally);
    ally.enemies = battle.enemies;
  }
  battle.startWave(1);
  matchStarted = true;
  stats.elapsed = 0;
  stats.wave = 1;
  setGameState('PLAYING');
  renderer.domElement.focus({ preventScroll: true });
  ui.banner('第 1 波：开始！', '哥布林小分队 + 一头野猪');
  audio.play('victory');
}

// 点「开始考核」：师父脚下展开一圈魔法阵光环
function startFx() {
  const p = player.body.pos;
  particles.emit('magicCircle', fxV.set(p.x, 0.05, p.z));
  particles.emit('burst', fxV.set(p.x, 1, p.z), { color: '#ffd75e', count: 30, size: 0.14 });
  audio.play('portal', fxV);
}

// 主菜单：露台上不断升起细小的星尘
function menuSparkles(dt) {
  let n = dt * 16;
  while (n > 0) {
    if (n < 1 && Math.random() > n) break;
    n--;
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * ISLAND.radius * 0.82;
    particles.spawn({ pos: fxV.set(Math.sin(a) * r, 0.15, Math.cos(a) * r), vel: fxV2.set((Math.random() - 0.5) * 0.3, 0.8 + Math.random() * 0.9, (Math.random() - 0.5) * 0.3),
      life: 1.4 + Math.random() * 0.9, size: 0.08, sizeEnd: 0.02, color: SPARK[Math.floor(Math.random() * SPARK.length)], glow: true, drag: 0.3 });
  }
}

function finishMatch(result) {
  if (!inGame()) return; // 同一帧多个结束条件只允许结算一次。
  setGameState(result);
  matchStarted = false;
  stats.wave = battle?.wave ?? stats.wave;
  ui.showAwards(result, stats);
  audio.play(result === 'VICTORY' ? 'victory' : 'defeat');
}

const camTarget = new THREE.Vector3().copy(player.body.pos);
const desired = new THREE.Vector3();
const menuLook = new THREE.Vector3(0, 2.6, 0); // 看向岛上方：岛落在画面下半部，给悬浮标题留出天空
camera.position.copy(camTarget).add(camOffset);
camera.lookAt(camTarget);

function updateMenuCamera(dt) {
  menuT += dt;
  const a = menuT * 0.12;
  const r = 23 * ISLAND.scale * menuScale;
  const p = new THREE.Vector3(Math.sin(a) * r, (12 * ISLAND.scale + Math.sin(menuT * 0.35) * 1.2) * menuScale, Math.cos(a) * r);
  camera.position.lerp(p, 1 - Math.exp(-2.2 * dt));
  camera.lookAt(menuLook);
}

// 中键拖动转视角：在取准星射线和移动方向之前先转好朝向并摆好相机，保证两者都对应当前画面而不是上一帧。
function turnCamera() {
  camYaw += input.consumeTurn();
  refreshCamOffset();
  camera.position.copy(camTarget).add(camOffset);
  camera.lookAt(camTarget);
  // 准星射线直接读 matrixWorld：不等渲染就能对着本帧相机取地面点。
  camera.updateMatrixWorld();
}

function updateCamera(dt) {
  if (state === 'MENU') { updateMenuCamera(dt); return; }
  refreshCamOffset();
  const p = player.renderPos;
  if (player.state === 'falling') desired.set(p.x, Math.max(p.y, CAMERA.fallFollowMinY), p.z);
  else {
    desired.set(p.x, p.y * 0.35, p.z);
    const ax = input.aimPoint.x - p.x, az = input.aimPoint.z - p.z;
    const len = Math.hypot(ax, az) || 1;
    const k = (Math.min(1, len / 8) * CAMERA.aimOffset) / len;
    desired.x += ax * k; desired.z += az * k;
  }
  const damping = player.state === 'falling' ? 2.5 : CAMERA.followDamping;
  camTarget.lerp(desired, 1 - Math.exp(-damping * dt));
  camera.position.copy(camTarget).add(camOffset);
  camera.lookAt(camTarget);
  camera.updateMatrixWorld();
  if (shakeAmt > 0) {
    const trauma = shakeAmt * shakeAmt;
    camera.position.x += (Math.random() - 0.5) * trauma;
    camera.position.y += (Math.random() - 0.5) * trauma;
    camera.position.z += (Math.random() - 0.5) * trauma;
    shakeAmt = Math.max(0, shakeAmt - dt * 1.8);
  }
}

function tick(dt) {
  const h = Math.min(Math.max(dt, 0), 0.1);
  // 图鉴是真正的模态暂停：先返回，连 simTime / hitStop / 波间计时也不推进。
  if (ui.book.open) return;
  simTime += h;
  if (state === 'MENU') {
    world.update(h, simTime);
    menuSparkles(h);
    // 菜单里由小剧场的三人演出，真正的师父先藏起来（进入战斗后 hero.update 会重新显示）
    player.visualRoot.visible = false;
    player.visual.aim.group.visible = false;
    menuCast.update(h, simTime, camera.position);
    particles.update(h);
    updateCamera(h);
    ui.update(h, camera);
    return;
  }
  if (state === 'VICTORY' || state === 'DEFEAT') {
    particles.update(h);
    updateCamera(h);
    ui.update(h, camera);
    return;
  }
  if (hitStopT > 0) {
    hitStopT = Math.max(0, hitStopT - h);
    particles.update(h);
    updateCamera(h);
    ui.update(h, camera);
    return;
  }
  if (state === 'WAVE_CLEAR') {
    waveBreakT -= h;
    if (waveBreakT <= 0) {
      const next = (battle?.wave ?? 0) + 1;
      battle.startWave(next);
      stats.wave = next;
      setGameState('PLAYING');
      ui.banner(WAVES[next - 1]?.title ?? `第 ${next} 波`, WAVES[next - 1]?.sub ?? '');
    }
  }
  stats.elapsed += h;
  turnCamera();
  updatePlayerInput();
  player.control(h, simTime);
  const team = allies();
  for (const ally of team) {
    ally.player = player;
    ally.enemies = battle?.enemies ?? [];
    ally.control(h, simTime);
  }
  // 玩家靠近倒地队友（2.6 米内）自动拉起，走开即中断；AI 队友会自己靠近并拉起倒地的师父或彼此
  if (player.state === 'alive') nearestDowned(player, team)?.reviveTick(player, h);
  physics.step(h);
  const heroes = [player, ...team];
  for (const hero of heroes) hero.finishReviveFrame(h);
  for (const hero of heroes) hero.update(h, simTime);
  battle?.update(h, simTime, heroes);
  world.update(h, simTime);
  updateSpells(h);
  particles.update(h);
  updateCamera(h);
  ui.update(h, camera);
  ui.updateHUD({ player, ai: apprentice, ai2: sister, boss: battle?.boss, state,
    wave: battle?.wave ?? 0, enemyCount: battle?.enemies.length ?? 0, enemies: battle?.enemies ?? [], buildings: world.buildings.list, waveBreakT });
  if (heroes.every((hero) => hero.state === 'downed')) finishMatch('DEFEAT');
  // 最后一波胜利由 battle.onWaveClear 统一结算，避免在这里重复触发。
}

const timer = new THREE.Timer();
timer.connect(document);
let sizedW = 0, sizedH = 0;
function syncViewport() {
  // 页面在 0×0 视口里初始化、之后才拿到尺寸时，resize 事件可能早已错过，所以每帧核对一次。
  const w = window.innerWidth, h = window.innerHeight;
  if (w === sizedW && h === sizedH) return;
  sizedW = w; sizedH = h;
  camera.aspect = w / Math.max(1, h);
  fitView(camera.aspect);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

// 竖屏时横向视野太窄（1280×800 能看 24 米宽，320×568 只剩 8 米）。保证横向半角正切不小于 MIN_HTAN：
// 先把竖直 FOV 放大到 FOV_MAX，还不够再拉远镜头。横屏 / 桌面不受影响。
function fitView(aspect) {
  const MIN_HTAN = 0.28, FOV_MAX = 50;
  const deg = THREE.MathUtils.degToRad;
  const base = Math.tan(deg(CAMERA.fov / 2));
  const need = MIN_HTAN / Math.max(0.1, aspect);
  const tanV = Math.min(Math.max(base, need), Math.tan(deg(FOV_MAX / 2)));
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tanV));
  menuScale = Math.max(1, need / tanV);
  viewDist = CAMERA.distance * menuScale;
  refreshCamOffset();
}
syncViewport();

// 开局前预编译着色器：renderer.compile 只处理可见物体，而复活光柱、敌人警示标、Boss 预警圈等平时是隐藏的，
// 铁砧（带 100t 贴图）和带贴图的发光面片更是第一次施法 / 刷怪时才创建。它们第一次出现时现场编译会卡 0.2 秒左右。
// 这里临时放入同材质的样本、把隐藏物体全部设为可见，编译一遍后再恢复原样。
// 样本材质不 dispose：dispose 会让 three.js 释放刚编译好的程序，预热就白做了。
function warmShaders() {
  const samples = new THREE.Group();
  samples.add(buildAnvil(true), buildAnvil(false));
  samples.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMaterial('#ffffff', { transparent: true, depthWrite: false, map: glowTexture() })));
  samples.position.set(0, -60, 0);
  scene.add(samples);
  const hidden = [];
  scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
  try { renderer.compile(scene, camera); }
  catch (error) { console.warn('Shader warm-up skipped:', error); }
  finally {
    for (const o of hidden) o.visible = false;
    scene.remove(samples);
  }
}
warmShaders();

function frame(ts) {
  requestAnimationFrame(frame);
  timer.update(ts);
  syncViewport();
  tick(Math.min(timer.getDelta(), 0.1));
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);

window.addEventListener('resize', syncViewport);

window.__huna = {
  scene, camera, renderer, physics, world, player, input, particles, ui, audio, battle,
  get state() { return state; }, get apprentice() { return apprentice; }, get sister() { return sister; }, get stats() { return stats; },
  castSpell, overload, spellCtx, clearSpells,
  tick(seconds, dt = 1 / 60) { for (let s = 0; s < seconds - 1e-6; s += dt) tick(dt); renderer.render(scene, camera); },
  startMatch, resetSandbox,
  get menuCast() { return menuCast; },
};
