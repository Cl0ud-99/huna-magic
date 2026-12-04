// 组装：渲染器 → 场景 / 物理 / 玩家 / 阿呆 / 波次 / 法术 / HUD → MENU 环绕镜头 → 战斗状态机
import * as THREE from 'three';
import { CAMERA, ISLAND, COMBAT, WAVES, KEYS } from './config.js';
import { PhysicsWorld } from './physics.js';
import { createWorld } from './world.js';
import { Player, ParticleSystem } from './entities.js';
import { Ahdai } from './ai.js';
import { Battle } from './battle.js';
import { createGameStats } from './stats.js';
import { Input } from './input.js';
import { createAudio } from './audio.js';
import { initSpells, updateSpells, clearSpells, castSpell, overload, spellCtx } from './spells.js';
import { createUI } from './ui.js';
import { Hero } from './entities/hero.js';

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
let camYaw = THREE.MathUtils.degToRad(CAMERA.yawDeg); // 可绕玩家转动：光标靠近屏幕左右边缘时变化
const camOffset = new THREE.Vector3();
function refreshCamOffset() {
  camOffset.set(Math.sin(camYaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(camYaw) * Math.cos(pitch)).multiplyScalar(CAMERA.distance);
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
let battleHeroes = [];
let stats = null;

const shake = (a) => { shakeAmt = Math.min(0.9, shakeAmt + a); };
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
}

function clearTransientEffects() {
  hitStopT = 0;
  shakeAmt = 0;
}

function resetSandbox() {
  setGameState('MENU');
  clearTransientEffects();
  clearSpells();
  battle?.clear();
  world.reset();
  player?.reset();
  apprentice?.reset();
  if (apprentice) { physics.remove(apprentice.body); scene.remove(apprentice.visualRoot); scene.remove(apprentice.pillar.group); scene.remove(apprentice.downFx.stars, apprentice.downFx.beam, apprentice.downFx.ring); }
  apprentice = null;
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
  onStart: () => startMatch(),
  onRestart: () => { resetSandbox(); startMatch(); },
  onMute: () => ui.mute(audio.toggleMute()),
  onModalChange: syncInput,
});
ui.mute(audio.muted);
setGameState('MENU');
player = new Player({ scene, physics, particles, slots: input.slots });
player.onShake = shake;

initSpells({ scene, physics, particles, world, shake, say: ui.say, sfx: audio.play, hitStop });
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

// Shift 冲刺：朝准星方向猛冲一小段，冷却 0.9 秒（移动方向本来就是朝准星）
const dashDir = new THREE.Vector3();
function dash() {
  if (!inGame() || !input.enabled) return;
  updatePlayerInput();
  const p = player.body.pos;
  dashDir.set(input.aimPoint.x - p.x, 0, input.aimPoint.z - p.z);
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
  Hero.rules = 'combat';
  apprentice.player = player;
  camYaw = THREE.MathUtils.degToRad(CAMERA.yawDeg); // 每局从同一视角开始
  player.aimPoint.set(player.body.pos.x, 0, player.body.pos.z + 3);
  battle = makeBattle();
  window.__huna && (window.__huna.battle = battle);
  apprentice.enemies = battle.enemies;
  battleHeroes = [player, apprentice];
  battle.startWave(1);
  matchStarted = true;
  stats.elapsed = 0;
  stats.wave = 1;
  setGameState('PLAYING');
  renderer.domElement.focus({ preventScroll: true });
  ui.banner('第 1 波：开始！', '哥布林小分队 + 一头野猪');
  audio.play('victory');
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
const menuLook = new THREE.Vector3(0, 0.6, 0);
camera.position.copy(camTarget).add(camOffset);
camera.lookAt(camTarget);

function updateMenuCamera(dt) {
  menuT += dt;
  const a = menuT * 0.12;
  const r = 23;
  const p = new THREE.Vector3(Math.sin(a) * r, 12 + Math.sin(menuT * 0.35) * 1.2, Math.cos(a) * r);
  camera.position.lerp(p, 1 - Math.exp(-2.2 * dt));
  camera.lookAt(menuLook);
}

// 边缘转动：在取准星射线之前先转好朝向并摆好相机，保证准星对应当前画面而不是上一帧。
function turnCamera(dt) {
  if (input.turnRate) camYaw += input.turnRate * dt;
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
  turnCamera(h);
  updatePlayerInput();
  player.control(h, simTime);
  if (apprentice) {
    apprentice.player = player;
    apprentice.enemies = battle?.enemies ?? [];
    apprentice.control(h, simTime);
  }
  // 玩家可按住空格拉起阿呆；阿呆自己会靠近并拉起倒地师父
  if (apprentice && player.state === 'alive' && apprentice.state === 'downed' && input.pressed(KEYS.revive)) apprentice.reviveTick(player, h);
  physics.step(h);
  player.finishReviveFrame(h);
  apprentice?.finishReviveFrame(h);
  player.update(h, simTime);
  apprentice?.update(h, simTime);
  battle?.update(h, simTime, [player, apprentice].filter(Boolean));
  world.update(h, simTime);
  updateSpells(h);
  particles.update(h);
  updateCamera(h);
  ui.update(h, camera);
  ui.updateHUD({ player, ai: apprentice, boss: battle?.boss, state,
    wave: battle?.wave ?? 0, enemyCount: battle?.enemies.length ?? 0, waveBreakT });
  if (player.state === 'downed' && apprentice?.state === 'downed') finishMatch('DEFEAT');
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
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
syncViewport();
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
  get state() { return state; }, get apprentice() { return apprentice; }, get stats() { return stats; },
  castSpell, overload, spellCtx, clearSpells,
  tick(seconds, dt = 1 / 60) { for (let s = 0; s < seconds - 1e-6; s += dt) tick(dt); renderer.render(scene, camera); },
  startMatch, resetSandbox,
};
