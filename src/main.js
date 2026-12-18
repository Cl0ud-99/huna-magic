// 组装：渲染器 → 场景 / 物理 / 玩家 / 三位 AI 队友 / 波次 / 法术 / HUD → MENU 环绕镜头（选角色）→ 战斗状态机
import * as THREE from 'three';
import { createSkyEnvironment } from './world/envMap.js';
import { CAMERA, ISLAND, COMBAT, WAVES, ENEMY_TRIAL_WAVES, PLAYER } from './config.js';
import { jumpStarBeam } from './world/starDisc.js';
import { PhysicsWorld } from './physics.js';
import { createWorld } from './world.js';
import { prepareSurfaces } from './world/prepareSurfaces.js';
import { Player, ParticleSystem } from './entities.js';
import { Teammate } from './ai.js';
import { ROLES, ROLE_ORDER } from './roles.js';
import { Battle } from './battle.js';
import { createGameStats } from './stats.js';
import { Input } from './input.js';
import { createAudio } from './audio.js';
import { FLOOR_MAP_SFX, floorMobSfx, playUiSound, preloadSfx, preloadSfxGroup, resolveSfxId } from './soundBank.js';
import { bossTechniques } from './campaign/bossTechniques.js';
import { recordDefeat } from './ui/encounters.js';
import { createBattleMusic, createAmbientPlayer, floorMusicId, floorAirId, bossMusicId, bossIntroId, resultMusicId } from './soundtrack.js';
import { bindCharacterVoice, canVoice, createCharacterVoice } from './characterVoice.js';
import { createBattleBanter } from './battleBanter.js';
import { initSpells, updateSpells, clearSpells, castSpell, overload, spellCtx, STONE_POWER } from './spells.js';
import { createUI } from './ui.js';
import { createMenuCast } from './menuCast.js';
import { initUltimates, tryUlt } from './ultimates.js';
import { Hero } from './entities/hero.js';
import { buildAnvil } from './spells/models.js';
import { glowMaterial, glowTexture } from './util.js';
import { createFpsPanel } from './ui/fpsPanel.js';
import { applyDocumentSettings, getSettings, onSettingsChange } from './settings.js';
import { CampaignRun } from './campaign/run.js';
import { chooseMap } from './ui/mapChoice.js';
import { campaignProgress, createCheckpoints } from './campaign/checkpoint.js';
import { CAMPAIGN_ORDER } from './campaign/route.js';
import { applyBuild, resetBuild, settleWave } from './campaign/effects.js';

const app = document.getElementById('app');
const fromSchool = !!document.getElementById('school');
const renderer = new THREE.WebGLRenderer({ antialias: getSettings().graphicsQuality!=='low', powerPreference: 'high-performance' });
let sizedW = 0, sizedH = 0;
function applyGraphicsQuality(quality = getSettings().graphicsQuality) {
  const cap = quality === 'low' ? 1 : quality === 'high' ? 2 : 1.5;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, cap));
  renderer.shadowMap.enabled = quality !== 'low';
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.needsUpdate = true;
  if (sizedW && sizedH) renderer.setSize(sizedW, sizedH);
}
applyDocumentSettings();
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.94;
applyGraphicsQuality();
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
// 环境光照：天空色板生成的渐变环境图（world/envMap.js），背光面补天空蓝、不再死黑；投影保持冷色、不被冲淡
scene.environment = createSkyEnvironment(renderer);
scene.environmentIntensity = 0.7; // 地面类材质自己再乘 0.25~0.35，墙面 / 道具拿到足够补光，地面不泛白
const camera = new THREE.PerspectiveCamera(CAMERA.fov, window.innerWidth / window.innerHeight, 0.5, 700);
const pitch = THREE.MathUtils.degToRad(CAMERA.pitchDeg);
let camYaw = THREE.MathUtils.degToRad(CAMERA.yawDeg); // 可绕玩家转动：按住中键左右拖动时变化
const camOffset = new THREE.Vector3();
// 手机竖屏适配：fitView 按画面比例调整竖直 FOV 和镜头距离（viewDist），菜单环绕镜头同比缩放（menuScale）
let viewDist = CAMERA.distance;
let menuScale = 1;
function refreshCamOffset(floor = 1) {
  const workshop=floor===2;
  // 工坊沿桥看向对岸，左右两条路线并排。中键旋转仍以本局的转角为准。
  const yaw = workshop ? camYaw + THREE.MathUtils.degToRad(90 - CAMERA.yawDeg) : camYaw;
  const angle = workshop ? THREE.MathUtils.degToRad(52) : pitch;
  camOffset.set(Math.sin(yaw) * Math.cos(angle), Math.sin(angle), Math.cos(yaw) * Math.cos(angle))
    .multiplyScalar(viewDist * (workshop ? 1.32 : floor>=3 ? 1.25 : 1));
}
refreshCamOffset();
const particles = new ParticleSystem(scene);
const physics = new PhysicsWorld();
if (fromSchool) await prepareSurfaces();
const world = createWorld({ scene, physics, particles });
// scene.environment 只在材质没自带 envMap 时生效，而且这时 three 会用 scene.environmentIntensity 覆盖材质的 envMapIntensity。
// 想单独压低环境反射的材质（地砖、压条石等，envMapIntensity < 1）显式挂上同一张环境图，强度 = 全局 × 自己的系数。
scene.traverse((o) => {
  for (const m of [].concat(o.material ?? [])) {
    if (m.isMeshStandardMaterial && !m.envMap && m.envMapIntensity !== 1) {
      m.envMap = scene.environment;
      m.envMapIntensity *= scene.environmentIntensity;
    }
  }
});
const input = new Input(renderer.domElement, camera);
input.setEnabled(false);
const banter = createBattleBanter((line,previous)=>{
  if (!getSettings().showBanter) return;
  ui.showBanter(line,previous);
  if (line && !audio.muted) {
    audio.play('gibberish',line.actor.body.pos,{voice:line.actor.voice ?? 'dean',n:4});
    audio.play('dialog',line.actor.body.pos);
  }
});
const speechAudio = new Audio();
const speech = createCharacterVoice(speechAudio,()=>battle?.boss ? [...battleHeroes,battle.boss] : battleHeroes,
  banter.stop,line=>{ if (getSettings().showBanter) ui.showBanter(line); });
const audio = createAudio(speech.stop);
const battleMusic = createBattleMusic();
const battleAmbient = createAmbientPlayer();
audio.setListener(() => ({
  x: player?.body?.pos?.x ?? 0,
  z: player?.body?.pos?.z ?? 0,
  rightX: input.right?.x ?? 1,
  rightZ: input.right?.z ?? 0,
}));
const baseSetMuted = audio.setMuted;
audio.setMuted = (value) => {
  const next = baseSetMuted(value);
  battleMusic.setMuted(next);
  battleAmbient.setMuted(next);
  return next;
};
audio.toggleMute = () => audio.setMuted(!audio.muted);
function syncDucking() {
  const speaking = !speechAudio.paused && !speechAudio.ended && !speechAudio.error;
  const paused = !!(ui?.modalOpen);
  battleMusic.setDucked(speaking || paused);
  battleAmbient.setDucked(paused);
}
for (const ev of ['playing', 'pause', 'ended', 'error']) speechAudio.addEventListener(ev, syncDucking);
const FLOOR_SURFACE = { 1: 'grass', 2: 'copper', 3: 'glass', 4: 'soft', 5: 'board', 6: 'paper' };
let stepTimer = 0, stepSide = 0, prevModal = false, prevSlotsLen = 0;
const killTimes = [];
audio.scene = {
  surfaceOf(floor) { return FLOOR_SURFACE[floor] ?? 'tile'; },
  syncModal(modal, playing) {
    if (modal !== prevModal) {
      prevModal = modal;
      if (playing) playUiSound(modal ? 'pause' : 'resume', audio.muted);
    }
    syncDucking();
  },
  stopScene() {
    battleMusic.stop(0.3);
    battleAmbient.setScene(null);
  },
  onReward(id) {
    audio.play('chooseCard');
    const rewardSfx = { rescue: 'rescueCard', fire: 'fireCard' }[id] ?? id;
    if (resolveSfxId(rewardSfx)) audio.play(rewardSfx);
  },
  enterWave(floor, def, boss) {
    const surf = FLOOR_SURFACE[floor] ?? 'tile';
    const bossRef = def?.mapBoss ?? boss;
    preloadSfx([
      `step.${surf}.0`, `step.${surf}.1`, 'step.wet.0', 'step.wet.1', 'step.frost.0', 'step.frost.1',
      ...(FLOOR_MAP_SFX[floor] ?? []),
      ...floorMobSfx(floor),
      ...battleHeroes.map((h) => h.role?.look && `hero.${h.role.look}`).filter(Boolean),
      ...(def?.boss ? [bossIntroId(bossRef)] : []),
    ]);
    if (def?.boss) {
      const moves = bossTechniques[bossRef?.look] ?? [];
      preloadSfx(moves.flatMap(skill => [skill.cue, skill.impact]));
      preloadSfxGroup('boss');
    }
    battleAmbient.setScene(floorAirId(floor));
    if (def?.boss) {
      audio.play(bossIntroId(bossRef), boss?.body?.pos);
      battleMusic.setTrack(bossMusicId(bossRef));
    } else {
      battleMusic.setTrack(floorMusicId(floor));
    }
  },
  finishMatch(result, finished) {
    battleAmbient.setScene('amb.results');
    battleMusic.setTrack(resultMusicId(result));
    audio.play(result === 'VICTORY' ? 'win' : 'lose');
    if (result === 'VICTORY' && finished) audio.play('graduate');
  },
};

let shakeAmt = 0;
let hitStopT = 0;
let simTime = 0;
let state = 'MENU';
let waveBreakT = 0;
let matchStarted = false;
let matchMode = 'exam';
let campaign = null;
let trip = null;
const checkpoints = createCheckpoints();
let menuT = 0;
let menuZoom = 0, menuZoomT = 0, menuZoomSent = -1; // 主菜单滚轮缩放：0 = 环绕全景，1 = 凑近选中的角色
let battle = null;
let teammates = []; // 玩家没选中的三位角色，由 AI 操控
let menuCast = null; // 主菜单露台上的四人待机小剧场（纯视觉，点人也能选角色）
let battleHeroes = [];
const allies = () => teammates;
let stats = null;

const shake = (a) => {
  const s = getSettings().cameraShake;
  if (s > 0) shakeAmt = Math.min(0.9, shakeAmt + a * s);
};
const fxV = new THREE.Vector3();
const fxV2 = new THREE.Vector3();
const SPARK = ['#ffe48f', '#c79bff', '#ffffff', '#9fe8ff'];
const hitStop = (seconds = 0.05) => { hitStopT = Math.max(hitStopT, seconds); };

// UI 先创建，之后把 say / 音效 / 状态控制注入法术核心
let player;
let ui;
const inGame = (phase = state) => phase === 'PLAYING' || phase === 'WAVE_CLEAR';

// 图鉴或暂停窗打开时停用游戏输入
function syncInput() {
  const modal = !!(ui?.modalOpen);
  if (modal) {
    banter.stop();
    speech.stop();
  }
  audio.scene?.syncModal(modal, inGame());
  input.setEnabled(inGame() && !modal);
  if (!input.enabled) player?.moveDir.set(0, 0, 0);
}

function setGameState(next) {
  if (next!=='PLAYING') banter.stop();
  if (!inGame(next)) speech.stop();
  const keepInput = input.enabled && inGame() && inGame(next);
  state = next;
  if (!keepInput) {
    input.setEnabled(false);
    player?.moveDir.set(0, 0, 0);
  }
  ui?.setState(next); // 状态转换统一关闭图鉴，并恢复其背景焦点 / inert。
  syncInput();
  menuCast?.setVisible(next === 'MENU');
  if (next !== 'MENU') { menuZoom = menuZoomT = 0; menuZoomSent = 0; ui?.menuZoom?.(0); }
}

function clearTransientEffects() {
  hitStopT = 0;
  shakeAmt = 0;
}

function removeHero(hero) {
  hero.reset();
  hero.detach();
  physics.remove(hero.body);
  hero.visual.dispose();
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
  const leavingTrip = trip;
  trip = null;
  setGameState(leavingTrip ? 'MAP_CHOICE' : 'MENU');
  clearTransientEffects();
  clearSpells();
  battle?.clear();
  world.reset();
  if (player) { resetBuild(player); player.reset(); }
  campaign = null;
  for (const ally of allies()) removeHero(ally);
  teammates = [];
  battleHeroes = [];
  Hero.rules = 'sandbox';
  particles.clear();
  ui?.clearFloaters();
  stats?.reset();
  matchStarted = false;
  waveBreakT = 0;
  audio.scene?.stopScene();
  leavingTrip?.onExit();
}

function resumeCampaign(retry) {
  if (retry ? state !== 'DEFEAT' || !campaign || campaign.practice : state !== 'MENU') return false;
  const point = retry ? (trip?.store ?? checkpoints).retry() : checkpoints.resume();
  if (!point) return false;
  if (!trip && point.looks) ui.restoreLineup?.(point.looks);
  beginMatch('campaign', {trip}, point);
  startFx();
  return true;
}

function openCampaign(options) {
  if (options?.practice) {
    const index=CAMPAIGN_ORDER.indexOf(options.floor);
    if (index<0 || index>=campaignProgress.read()) return;
    startMatch('campaign',{linear:true,firstMap:options.floor,practice:true});
  } else {
    startMatch('campaign',{linear:true});
  }
  startFx();
}

ui = createUI({
  cursor: input.ndc,
  getCheckpoint: checkpoints.peek,
  getCompleted: campaignProgress.read,
  onResume: () => resumeCampaign(false),
  onRetry: () => resumeCampaign(true),
  onReset: resetSandbox,
  onSquash: () => { if (input.enabled) player?.squashTest(); },
  onStart: () => { startMatch('exam'); startFx(); },
  onTrial: () => { startMatch('trial'); startFx(); },
  onCampaign: openCampaign,
  onRestart: (options) => {
    if (trip) return resetSandbox();
    const mode = matchMode;
    const entry = options ?? (campaign ? {floor:campaign.startFloor,practice:campaign.practice} : undefined);
    resetSandbox();
    if (mode==='campaign') return openCampaign(entry);
    startMatch(mode, entry); startFx();
  },
  onMute: () => ui.mute(audio.toggleMute()),
  onModalChange: syncInput,
  onExit: resetSandbox, // 暂停窗「回主菜单」
});
ui.mute(audio.muted);
setGameState(fromSchool ? 'MAP_CHOICE' : 'MENU');
player = new Player({ scene, physics, particles, slots: input.slots });
player.onShake = shake;
if (!fromSchool) menuCast = createMenuCast({
  scene, particles, ui, world, getRole: () => ui.role,
  getLayout: () => ui.menuLayout(), placePlates: (list) => ui.placePlates(list),
  onSpeak: (c) => { try { audio.play('gibberish', c.pos, { voice: c.voice, n: 3 + Math.floor(Math.random() * 3) }); } catch {} },
});
// 菜单层盖住了画布，所以在 window 上听鼠标移动，自己按屏幕坐标判断有没有指到角色。
// 镜头凑近（滚轮放大）后，指着谁就在鼠标旁弹出谁的属性卡；缩放过程中鼠标不动也按最后的位置重新判断。
let lastPointer = null;
function peekRole() {
  if (!lastPointer || state !== 'MENU' || ui.book.open) return;
  const hit = menuCast.hover(lastPointer.x, lastPointer.y, camera);
  const menuEl = document.querySelector('.hm-menu');
  if (menuEl) menuEl.style.cursor = hit ? 'pointer' : '';
  ui.roleCard(hit && menuZoom > 0.45 ? hit.id : null, lastPointer.x, lastPointer.y);
}
window.addEventListener('pointermove', (e) => {
  if (state !== 'MENU' || ui.book.open) return;
  lastPointer = { x: e.clientX, y: e.clientY };
  peekRole();
});
// 菜单里直接点露台上的角色也能选人（点到按钮等控件时不算）
window.addEventListener('click', (e) => {
  if (state !== 'MENU' || ui.book.open) return;
  if (e.target?.closest?.('button, a, input, [role="dialog"]')) return;
  const hit = menuCast.hover(e.clientX, e.clientY, camera);
  if (hit?.id) ui.pickRole(hit.id);
});
// 主菜单：滚轮 / + − 放大缩小，凑近看选中的角色；Esc 拉回全景。卡片本身能滚动时（矮窗口）滚轮先让给卡片
const zoomMenu = (d) => { menuZoomT = THREE.MathUtils.clamp(menuZoomT + d, 0, 1); };
window.addEventListener('wheel', (e) => {
  if (state !== 'MENU' || ui.book.open || e.ctrlKey || e.target?.closest?.('.hm-kb')) return;
  const card = e.target?.closest?.('.hm-menu-card');
  if (card && menuZoomT === 0 && card.scrollHeight > card.clientHeight + 1) return;
  const px = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * 800 : e.deltaY;
  zoomMenu(-px * 0.0018); // 鼠标滚一格约 18%
}, { passive: true });
window.addEventListener('keydown', (e) => {
  if (state !== 'MENU' || ui.book.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '+' || e.key === '=') zoomMenu(0.25);
  else if (e.key === '-' || e.key === '_') zoomMenu(-0.25);
  else if (e.key === 'Escape' && menuZoomT > 0) menuZoomT = 0;
});

initSpells({ scene, physics, particles, world, shake, say: ui.say, sfx: audio.play, hitStop });
initUltimates();
// 掉血反馈：受击角色头顶飘伤害数字（误伤 / 自伤 / 敌伤分色），玩家受伤时屏幕边缘泛红
const banterTrigger = (...args) => { if (getSettings().showBanter) banter.trigger(...args); };
spellCtx.events.on('damage', (event) => {
  const { victim, by, spell, dmg } = event;
  if (inGame()) ui.onDamage(event, victim === player);
  if (state === 'PLAYING' && dmg > 0) {
    if (victim?.team === 'enemy') audio.play('foeHit', victim.body?.pos);
    else if (victim?.team === 'player') {
      const attacker = by?.userData?.actor;
      if (attacker && attacker !== victim && attacker.team === 'player') audio.play('allyHit', victim.body?.pos);
      if (victim === player) {
        audio.play('hurt', victim.body?.pos);
        if (victim.hp === 1) audio.play('low', victim.body?.pos);
      }
    }
  }
  if (state!=='PLAYING' || !battleHeroes.includes(victim) || victim.hp<=0 || spell==='backfire') return;
  const caster = by?.userData?.actor;
  if (caster!==victim && battleHeroes.includes(caster)) banterTrigger('friendly',victim,caster);
  else if (victim.hp===1) banterTrigger('low',victim);
});
spellCtx.events.on('cast', ({ caster, name, backfire, shots, channel }) => {
  if (inGame()) ui.onCast(caster, backfire ? '反噬' : shots ? '' : name, channel);
  if (state==='PLAYING' && backfire) banterTrigger('backfire',caster);
});
spellCtx.events.on('overload', ({caster})=>{
  if (state==='PLAYING') banterTrigger('overload',caster?.userData?.actor);
});
spellCtx.events.on('revive', ({hero,by})=>{
  if (state==='PLAYING') {
    audio.play('revive', hero?.body?.pos);
    banterTrigger('revive',hero,by);
  }
});
function speak(actor,event) {
  if (inGame() && !ui.modalOpen && !audio.muted) speech.play(actor,event,player);
}
bindCharacterVoice(spellCtx.events,speak);
spellCtx.events.on('ult', ({ hero }) => {
  if (inGame()) ui.onCast(hero, '大招');
});
spellCtx.events.on('enemyKilled', ({enemy,by})=>{
  recordDefeat(enemy);
  if (state === 'PLAYING' && by?.userData?.actor?.team === 'player') {
    killTimes.push(simTime);
    while (killTimes.length && simTime - killTimes[0] > 2.5) killTimes.shift();
    if (killTimes.length >= 3) {
      killTimes.length = 0;
      audio.play('killChain');
    }
  }
});
spellCtx.events.on('bossKilled', ({boss})=>{
  recordDefeat(boss);
  audio.play('bossFall', boss?.body?.pos);
});
spellCtx.events.on('downed', ({hero})=>{
  if (hero?.team==='player') audio.play('down', hero.body?.pos);
});
stats = createGameStats(() => inGame() && !ui.modalOpen);
input.slots.on('change', (list) => {
  ui.setSlots(list);
  if (inGame() && list.length > prevSlotsLen) {
    const el = list[list.length - 1];
    if (el) audio.play(`${el}.slot`, player?.body?.pos);
    if (list.length >= PLAYER.maxSlots) audio.play('prepare', player?.body?.pos);
  }
  prevSlotsLen = list.length;
});
input.slots.on('undo', () => audio.play('undo', player?.body?.pos));
input.on('reset', resetSandbox);
input.on('squash', () => { if (input.enabled) player.squashTest(); });
input.on('dash', dash);
input.on('jump',()=>{
  if(input.enabled && inGame() && world.arena.floor===3)jumpStarBeam(player);
});
input.on('ult', () => {
  if (!input.enabled || !inGame()) return;
  updatePlayerInput(); // 铁砧雨砸在当前准星处
  tryUlt(player);
});
input.on('cast', ({ mode }) => {
  if (!input.enabled || !inGame()) return;
  updatePlayerInput(); // 点击也刷新射线和目标高度，不能沿用上一帧的瞄准点。
  player.tryCast(mode);
});

function updatePlayerInput() {
  input.update(player.body.pos, 0, world.groundAt);
  const aimY = input.airAim ? input.aimPoint.y : Math.max(world.groundAt(input.aimPoint.x, input.aimPoint.z), ISLAND.waterY);
  player.setInput(input.moveDir, input.aimPoint, aimY, input.airAim);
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

function prepareCampaignWave(full) {
  clearTransientEffects();
  clearSpells();
  physics.clearZones();
  for (const hero of battleHeroes) {
    if (hero.state !== 'alive' || hero.body.fallen || hero.body.offIsland) {
      const p = world.arena?.spawn?.(hero) ?? hero.spawn;
      hero.placeAt(p.x, 0, p.z);
      hero.renderPos.copy(hero.body.pos);
      hero.body.restitution = 0;
      hero.body.inWater = false;
      hero.body.padCooldown = 0;
    }
  }
  settleWave(battleHeroes, full);
}

function makeBattle() {
  battle = new Battle({ scene, physics, particles, world, ui, player,
    trial: matchMode === 'trial', waves: campaign?.waves ?? (matchMode === 'trial' ? ENEMY_TRIAL_WAVES : WAVES) });
  battle.onReinforcement = () => { audio.play('backup'); audio.play('portal'); };
  const activeBattle = battle;
  battle.onWaveClear = (wave) => {
    if (battle !== activeBattle || state !== 'PLAYING') return;
    if (campaign) {
      const event = campaign.clearWave(wave);
      if (!event) return;
      if (event.floorEnd) ui.onBossClear?.(battle);
      prepareCampaignWave(campaign.current.stage >= 5);
      for (const hero of battleHeroes) {
        if (hero?.state === 'alive' && hero.body?.pos) particles.emit?.('clear', hero.body.pos);
        hero?.visual?.kick?.('cheer');
      }
      ui.warp?.('clear');
      const nextDef = battle.waves[wave];
      if (event.type === 'reward') {
        setGameState('CAMP_REWARD');
        const clearNum = `${campaign.current.station ?? campaign.current.floor}-${campaign.current.stage}`;
        ui.banner(
          event.final ? '全糖毕业!' : event.floorEnd ? '首领击破!' : `${clearNum} 过关!`,
          event.final ? '毕业礼物送达!' : event.floorEnd ? '战利品来啦!' : '课间抽卡开始!',
          { kind: 'celebrate', kicker: event.final ? '毕业凯旋' : event.floorEnd ? '大获全胜' : '阶段清场', duration: 1.2 },
        );
        ui.campaign.showReward(event.options, (id) => {
          if (battle !== activeBattle || state !== 'CAMP_REWARD' || campaign.index + 1 !== wave || !campaign.choose(id)) return;
          audio.scene?.onReward(id);
          for (const hero of battleHeroes) applyBuild(hero, campaign.build, campaign.route);
          if (campaign.linear && event.floorEnd) {
            const prog = (typeof trip !== 'undefined' ? trip?.progress : null) ?? campaignProgress;
            const before = prog.read();
            prog.record(campaign);
            if (prog.read() > before) audio.play('unlock');
          }
          if (campaign.finished) { finishMatch('VICTORY'); return; }
          if (campaign.awaitingMap) {
            setGameState('MAP_CHOICE');
            audio.scene?.stopScene();
            const advance = nextMap=>{
              if (battle!==activeBattle || state!=='MAP_CHOICE' || !campaign.advance(nextMap)) return false;
              enterWave(campaign.index+1,false,!!trip);
              if (state!=='ARRIVING') announceWave(true);
              return true;
            };
            if (campaign.linear) {
              if (advance() && trip) trip.chooseStation(campaign);
            } else if (trip) trip.chooseStation(campaign,advance);
            else chooseMap(renderer,campaign.route,advance);
            return;
          }
          waveBreakT = COMBAT.waveBreak;
          setGameState('WAVE_CLEAR');
          const nextLabel = nextDef?.title ? (nextDef.arena ? nextDef.title.replace(`${nextDef.arena} · `, '') : nextDef.title) : '';
          ui.banner(event.floorEnd ? '前往下一站' : `第 ${campaign.current.stage + 1}/6 关`, '强化生效 · 准备开打', {
            kind: 'clear', kicker: '强化完成', nextTitle: nextLabel, bossNext: !!nextDef?.boss, breakTotal: COMBAT.waveBreak,
          });
          renderer.domElement.focus({preventScroll:true});
        }, {floor:campaign.current.station??campaign.current.floor,stage:campaign.current.stage,floorEnd:event.floorEnd,final:event.final,build:campaign.build,delayMs:1250,onReveal:()=>audio.play('deal'),onTurnCard:()=>audio.play('turnCard')});
      } else {
        waveBreakT = COMBAT.waveBreak;
        setGameState('WAVE_CLEAR');
        const nextLabel = nextDef?.title ? (nextDef.arena ? nextDef.title.replace(`${nextDef.arena} · `, '') : nextDef.title) : '';
        ui.banner(
          `第 ${campaign.current.stage + 1}/6 关`,
          campaign.current.stage === 5 ? '全员满血 · 技能已刷新' : '全员 +1♥ · 倒地已拉起',
          {
            kind: 'clear',
            kicker: campaign.current.stage === 5 ? '首领警告' : '下一关',
            nextTitle: nextLabel,
            bossNext: !!nextDef?.boss,
            breakTotal: COMBAT.waveBreak,
          },
        );
      }
      audio.play('clear');
      return;
    }
    for (const hero of battleHeroes) {
      if (hero?.state === 'alive' && hero.body?.pos) particles.emit?.('clear', hero.body.pos);
      hero?.visual?.kick?.('cheer');
    }
    ui.warp?.('clear');
    if (wave >= battle.waves.length) {
      finishMatch('VICTORY');
      return;
    }
    const nextDef = battle.waves[wave];
    waveBreakT = COMBAT.waveBreak;
    setGameState('WAVE_CLEAR');
    ui.banner(`第 ${wave + 1}/${battle.waves.length} 波`, '喘口气 · 准备开打', {
      kind: 'clear', kicker: '下一波', nextTitle: nextDef?.title ?? `第 ${wave + 1} 波`, bossNext: !!nextDef?.boss, breakTotal: COMBAT.waveBreak,
    });
    audio.play('clear');
  };
  return battle;
}

function startMatch(mode = 'exam', options = {}, point = null) {
  beginMatch(mode, options, point, !!options.trip);
}

function enterWave(wave, restored = false, arriving = false) {
  const oldFloor = world.arena?.floor;
  battle.startWave(wave);
  const workshop=world.arena?.floor===2;
  if (oldFloor !== world.arena?.floor) {
    // 波间可以施法，但离开地图时不把倒计时期间生成的法术带到新场地。
    clearSpells();
    physics.clearZones();
    particles.clear();
    clearTransientEffects();
    for (const hero of battleHeroes) {
      const p = world.arena.spawn(hero);
      hero.placeAt(p.x, 0, p.z);
      hero.renderPos.copy(hero.body.pos);
      hero.body.drive.set(0,0,0);
      hero.body.inWater=false;
      hero.body.wetShockUntil=0;
      hero.body.restitution=0;
      if(hero.state==='falling'||hero.state==='respawning'){
        hero.pillar.group.visible=false;
        hero.goDown();
      }
    }
    if(workshop)camTarget.set(player.body.pos.x*.44,0,player.body.pos.z*.5);
  }
  stats.wave = wave;
  stats.floor = campaign?.current.floor ?? 1;
  stats.localWave = campaign?.current.stage ?? wave;
  if (campaign && !campaign.practice && !restored && (trip?.store ?? checkpoints).save(campaign, battleHeroes, stats)) audio.play('save');
  setGameState(arriving ? 'ARRIVING' : 'PLAYING');
  if (!arriving) audio.scene?.enterWave(world.arena?.floor ?? 1, battle.waves[wave - 1], battle.boss);
}

function beginMatch(mode, options, point = null, arriving = false) {
  matchMode = mode === 'campaign' ? 'campaign' : mode === 'trial' ? 'trial' : 'exam';
  trip = options?.trip ?? null;
  campaign = matchMode === 'campaign' ? (point?.run ?? trip?.run ?? new CampaignRun(options)) : null;
  setGameState('MENU');
  clearTransientEffects();
  waveBreakT = 0;
  clearSpells();
  battle?.clear();
  world.reset();
  if (point) {
    physics.clearZones();
    particles.clear();
    ui.clearFloaters();
    player.body.wetShockUntil = 0;
    player.wasSquashed = false;
  }
  const role = trip?.roles[0] ?? ROLES[point?.playerRole ?? ui.role] ?? ROLES.master;
  resetBuild(player);
  player.applyRole(role); // 先换角色（名字 / 外观 / 出生点 / 特长），再按新出生点复位
  player.reset();
  for (const ally of teammates) removeHero(ally);
  const partners = trip ? trip.roles.slice(1) : ROLE_ORDER.filter(id=>id!==role.id).map(id=>ROLES[id]);
  teammates = partners.map(partner=>new Teammate({ scene, physics, particles, ui, role: partner }));
  Hero.rules = 'combat';
  camYaw = THREE.MathUtils.degToRad(CAMERA.yawDeg); // 每局从同一视角开始
  player.aimPoint.set(player.body.pos.x, 0, player.body.pos.z + 3);
  battle = makeBattle();
  window.__huna && (window.__huna.battle = battle);
  battleHeroes = [player, ...teammates];
  battleHeroes.forEach((hero, index) => { hero.seat = index + 1; });
  if (campaign) for (const hero of battleHeroes) {
    applyBuild(hero, campaign.build, campaign.route);
    if (point) {
      const entry = point.heroes[hero.role.id];
      const lookIndex = ROLE_ORDER.indexOf(hero.role.id);
      const sameLook = !point.looks || hero.role.look === point.looks[lookIndex];
      hero.hp = Math.max(1, Math.min(hero.maxHp, entry.hp));
      hero.energy = entry.energy;
      hero.snapCooldown = sameLook ? (entry.snapCooldown ?? 0) : 0;
    }
  }
  for (const ally of allies()) {
    ally.player = player;
    ally.allies = battleHeroes.filter((hero) => hero !== ally);
    ally.enemies = battle.enemies;
  }
  matchStarted = true;
  stats.reset();
  if (point) Object.assign(stats, point.stats);
  stats.mode = matchMode;
  stats.practice = campaign?.practice ?? false;
  stats.playerRole = role.id;
  stats.build = campaign ? [...campaign.build] : [];
  const partyChanged = Boolean(point && trip && (
    battleHeroes.some((hero) => hero.role.look !== point.looks?.[ROLE_ORDER.indexOf(hero.role.id)])
  ));
  enterWave((campaign?.index ?? 0) + 1, !!point && !partyChanged, arriving);
  if (state !== 'ARRIVING') announceWave();
}

function speakWaveStart() {
  const speakers = [...battleHeroes,battle.boss].filter(actor=>canVoice(actor,'start'));
  speak(speakers[Math.floor(Math.random()*speakers.length)],'start');
}

function announceWave(nextStation = false) {
  renderer.domElement.focus({ preventScroll: true });
  const def = battle.waves[battle.wave - 1];
  const shortTitle = def?.title ? (def.arena ? def.title.replace(`${def.arena} · `, '') : def.title) : '第 1 波';
  const shortTip = def?.boss
    ? (def.sub?.split('。')[0] ?? '')
    : def?.stage === 1 ? (def.sub?.split(' · ')[0] ?? '') : def?.eliteHp ? '精英出没!' : def?.reinforcements?.length ? '小心援军!' : '';
  ui.banner(campaign || matchMode === 'trial' ? shortTitle : '第 1 波', shortTip, {
    kind: def?.boss ? 'boss' : 'start', duration: def?.boss ? 1.38 : 1.24,
    kicker: def?.boss ? '首领来袭' : nextStation ? '新站抵达' : '开打!',
  });
  if (nextStation) startFx();
  else audio.play('go');
  speakWaveStart();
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
  let n = dt * (getSettings().graphicsQuality === 'low' ? 6 : 16);
  while (n > 0) {
    if (n < 1 && Math.random() > n) break;
    n--;
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * ISLAND.radius * 0.82;
    particles.spawn({ pos: fxV.set(Math.sin(a) * r, 0.15, Math.cos(a) * r), vel: fxV2.set((Math.random() - 0.5) * 0.3, 0.8 + Math.random() * 0.9, (Math.random() - 0.5) * 0.3),
      life: 1.4 + Math.random() * 0.9, size: 0.08, sizeEnd: 0.02, color: SPARK[Math.floor(Math.random() * SPARK.length)], glow: true, drag: 0.3 });
  }
}

function finishMatch(result) {
  if (!inGame() && !(state==='CAMP_REWARD' && campaign?.finished && result==='VICTORY')) return;
  setGameState(result);
  matchStarted = false;
  stats.wave = battle?.wave ?? stats.wave;
  stats.floor = campaign?.current.floor ?? 1;
  stats.localWave = campaign?.current.stage ?? stats.wave;
  stats.station = campaign?.current.station;
  stats.build = campaign ? [...campaign.build] : [];
  if (result === 'VICTORY' && campaign?.finished && !campaign.practice) (trip?.store ?? checkpoints).clear();
  stats.linear = !!campaign?.linear;
  stats.canPractice = campaign && CAMPAIGN_ORDER.indexOf(stats.floor)+1 <= (trip?.progress ?? campaignProgress).read();
  ui.showAwards(result, trip ? {...stats,tripTotal:campaign.total,solo:trip.roles.length===1} : stats);
  audio.scene?.finishMatch(result, campaign?.finished);
  if (!audio.muted) {
    const winners = (result==='VICTORY' ? battleHeroes : [battle?.boss]).filter(actor=>canVoice(actor,'victory'));
    speech.play(winners[Math.floor(Math.random()*winners.length)],'victory',player);
  }
}

const camTarget = new THREE.Vector3().copy(player.body.pos);
const desired = new THREE.Vector3();
const menuLook = new THREE.Vector3(0, 2.6, 0); // 看向岛上方：岛落在画面下半部，给悬浮标题留出天空
camera.position.copy(camTarget).add(camOffset);
camera.lookAt(camTarget);

const menuFocus = new THREE.Vector3(), menuEye = new THREE.Vector3(), menuAim = new THREE.Vector3();
// 凑近时的对焦点走临界阻尼弹簧：换人时镜头位置和视线一起平移过去，起步和停下都柔和，不会先甩头再追位置
const focusS = new THREE.Vector3(), focusV = new THREE.Vector3(), springX = new THREE.Vector3(), springT = new THREE.Vector3(), aimTmp = new THREE.Vector3();
let focusLive = false;
const FOCUS_OMEGA = 7; // 约 0.6 秒到位
function springFocus(target, dt) {
  if (!focusLive || dt <= 0) { if (!focusLive) { focusS.copy(target); focusV.set(0, 0, 0); focusLive = true; } return focusS; }
  const e = Math.exp(-FOCUS_OMEGA * dt);
  springX.subVectors(focusS, target);
  springT.copy(focusV).addScaledVector(springX, FOCUS_OMEGA).multiplyScalar(dt);
  focusV.addScaledVector(springT, -FOCUS_OMEGA).multiplyScalar(e);
  focusS.copy(target).add(springX.add(springT).multiplyScalar(e));
  return focusS;
}
function updateMenuCamera(dt) {
  menuZoom += (menuZoomT - menuZoom) * (1 - Math.exp(-8 * dt));
  if (Math.abs(menuZoomT - menuZoom) < 1e-3) menuZoom = menuZoomT;
  const z = menuZoom * menuZoom * (3 - 2 * menuZoom); // smoothstep，起止都柔和
  menuT += dt * (1 - 0.85 * z); // 凑近时环绕放慢，方便看细节
  const a = menuT * 0.12;
  const r = 23 * ISLAND.scale * menuScale;
  const p = new THREE.Vector3(Math.sin(a) * r, (12 * ISLAND.scale + Math.sin(menuT * 0.35) * 1.2) * menuScale, Math.cos(a) * r);
  menuAim.copy(menuLook);
  if (z > 0) {
    // 先对准四人中心，越近越偏向选中的角色；镜头停在他正前方（环绕方向上），看向胸口高度
    menuCast.focus(ui.role, menuFocus, Math.min(1, z * 1.5));
    const fs = springFocus(menuFocus, dt);
    const hatScale = ROLES[ui.role].visual.hatScale ?? 1;
    const halfHeight = Math.max(1.75 + (hatScale - 1) * 1.2, 640 / innerHeight);
    const close = Math.max(3.4 * Math.min(menuScale, 1.6), halfHeight / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    menuEye.set(fs.x + Math.sin(a) * close, PLAYER.height * 1.1 + 0.5, fs.z + Math.cos(a) * close);
    p.lerp(menuEye, z);
    menuAim.lerp(aimTmp.copy(fs).setY(PLAYER.height * 0.6), z);
  } else focusLive = false; // 回到全景后重置，下次凑近不从旧位置弹过来
  const rate = menuZoomT > 0 || z > 0.01 ? 9 : 2.2;
  camera.position.lerp(p, 1 - Math.exp(-rate * dt));
  camera.lookAt(menuAim);
  if (Math.abs(menuZoom - menuZoomSent) > 1e-3) { menuZoomSent = menuZoom; ui.menuZoom(menuZoom); peekRole(); }
}

// 中键拖动转视角：在取准星射线和移动方向之前先转好朝向并摆好相机，保证两者都对应当前画面而不是上一帧。
function turnCamera() {
  camYaw += input.consumeTurn();
  refreshCamOffset(world.arena.floor);
  camera.position.copy(camTarget).add(camOffset);
  camera.lookAt(camTarget);
  // 准星射线直接读 matrixWorld：不等渲染就能对着本帧相机取地面点。
  camera.updateMatrixWorld();
}

export function prepareArrival() {
  if (state !== 'ARRIVING') throw new Error('没有待入场的队伍');
  syncViewport();
  refreshCamOffset(world.arena.floor);
  if (world.arena.floor !== 2) camTarget.copy(player.body.pos);
  for (const hero of battleHeroes) {
    hero.update(0, simTime);
    hero.visual.aim.group.visible = false;
    hero.visual.m.pointer.visible = false;
  }
  for (const enemy of battle.enemies) enemy.update(0, simTime);
  world.update(0, simTime);
  return {
    camera, offset:camOffset, target:camTarget,
    render(view) { renderer.render(scene, view); },
    land() {
      turnCamera();
      renderer.render(scene, camera);
      setGameState('PLAYING');
      audio.scene?.enterWave(world.arena?.floor ?? 1, battle?.waves[battle.wave - 1], battle?.boss);
      announceWave(campaign.current.station > 1);
      updateBattleHUD(allies());
      ui.update(0, camera);
    },
  };
}

function updateCamera(dt) {
  if (state === 'MENU') { updateMenuCamera(dt); return; }
  refreshCamOffset(world.arena.floor);
  const p = player.renderPos;
  if (player.state === 'falling') desired.set(p.x, Math.max(p.y, CAMERA.fallFollowMinY), p.z);
  else {
    desired.set(p.x, p.y * 0.35, p.z);
    const ax = input.aimPoint.x - p.x, az = input.aimPoint.z - p.z;
    const len = Math.hypot(ax, az) || 1;
    const k = (Math.min(1, len / 8) * CAMERA.aimOffset) / len;
    desired.x += ax * k; desired.z += az * k;
    if (world.arena.floor === 2) {
      // 桥口让出视野给对岸，深入平台后仍紧跟玩家。
      desired.x -= THREE.MathUtils.clamp(desired.x * .5, -5, 5);
      desired.z -= THREE.MathUtils.clamp(desired.z * .5, -1.6, 1.6);
    }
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
  // 图鉴和 Esc 暂停窗都是真正的模态暂停：先返回，连 simTime / hitStop / 波间计时也不推进。
  if (ui.modalOpen || state==='MAP_CHOICE' || state==='ARRIVING') return;
  speech.update();
  simTime += h;
  if (state === 'MENU') {
    world.update(h, simTime);
    menuSparkles(h);
    // 菜单里由小剧场的三人演出，真正的师父先藏起来（进入战斗后 hero.update 会重新显示）
    player.visualRoot.visible = false;
    player.visual.aim.group.visible = false;
    // 站位方向跟环绕角度走（不用镜头实际朝向），凑近某一位时其他人才不会跟着转；缩放中冻结自动排位
    menuCast.update(h, simTime, camera, { az: menuT * 0.12, zoom: menuZoom });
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
  if (state === 'CAMP_REWARD') {
    for (const hero of battleHeroes) hero.update(h, simTime);
    world.update(h, simTime);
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
    const prevSec = Math.ceil(waveBreakT);
    waveBreakT -= h;
    const nextSec = Math.ceil(Math.max(0, waveBreakT));
    if (waveBreakT > 0 && nextSec < prevSec && nextSec >= 1 && nextSec <= 2) audio.play('count');
    if (waveBreakT <= 0) {
      if (campaign && !campaign.advance()) return;
      const next = (campaign?.index ?? battle?.wave ?? 0) + 1;
      enterWave(next);
      const def = battle.waves[next - 1];
      const shortTitle = def?.title ? (def.arena ? def.title.replace(`${def.arena} · `, '') : def.title) : `第 ${next} 波`;
      const shortTip = def?.boss
        ? (def.sub?.split('。')[0] ?? '')
        : def?.stage === 1 ? (def.sub?.split(' · ')[0] ?? '') : def?.eliteHp ? '精英出没!' : def?.reinforcements?.length ? '小心援军!' : '';
      ui.banner(shortTitle, shortTip, {
        kind: def?.boss ? 'boss' : 'start', duration: def?.boss ? 1.38 : 1.24,
        kicker: def?.boss ? '首领来袭' : '开打!',
      });
      ui.warp?.(def?.boss ? 'boss' : 'start');
      audio.play(def?.boss ? 'warn' : 'go');
      speakWaveStart();
    }
  }
  stats.elapsed += h;
  turnCamera();
  updatePlayerInput();
  player.control(h, simTime);
  if ((player._prevDashT ?? 0) > 0 && player.dashT <= 0 && state === 'PLAYING') audio.play('dashReady', player.body.pos);
  player._prevDashT = player.dashT;
  const speed = Math.hypot(player.body.vel.x, player.body.vel.z);
  if (player.body.onIce && !player._wasOnIce && speed > 1.2 && state === 'PLAYING') audio.play('slide', player.body.pos);
  player._wasOnIce = !!player.body.onIce;
  if (state === 'PLAYING' && player.state === 'alive' && player.body.grounded && speed > 0.6 && simTime - (player._edgeAt ?? -Infinity) > 1.8) {
    const p = player.body.pos;
    if (!Number.isFinite(world.groundAt(p.x + (player.body.vel.x / speed) * 0.65, p.z + (player.body.vel.z / speed) * 0.65))) {
      player._edgeAt = simTime;
      audio.play('edge', p);
    }
  }
  if (state === 'PLAYING' && player.state === 'alive' && player.body.grounded && player.moveDir.lengthSq() > 0.04) {
    stepTimer -= h;
    if (stepTimer <= 0) {
      stepTimer = 0.32;
      stepSide ^= 1;
      const surf = player.body.inWater ? 'wet' : player.body.onIce ? 'frost' : (FLOOR_SURFACE[world.arena?.floor ?? 1] ?? 'tile');
      audio.play(`step.${surf}.${stepSide}`, player.body.pos);
    }
  } else {
    stepTimer = Math.min(stepTimer, 0.08);
  }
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
  if (!inGame()) return; // 奖励/结算在本帧生效，不能再推进法术或让状态伤害越过模态边界。
  world.update(h, simTime);
  updateSpells(h);
  if (state==='PLAYING' && getSettings().showBanter) banter.update(h,battle,battleHeroes,speech.active);
  particles.update(h);
  updateCamera(h);
  ui.update(h, camera);
  updateBattleHUD(team);
  if (heroes.every((hero) => hero.state === 'downed')) finishMatch('DEFEAT');
  // 最后一波胜利由 battle.onWaveClear 统一结算，避免在这里重复触发。
}

function updateBattleHUD(team) {
  ui.updateHUD({ player, allies: team, boss: battle?.champion, state,
    wave: battle?.wave ?? 0, enemyCount: battle?.enemies.length ?? 0, enemies: battle?.enemies ?? [], waveBreakT, waveBreakTotal: COMBAT.waveBreak,
    campaign: campaign?.snapshot(), waveDef: battle?.waves[(battle?.wave ?? 1)-1], pendingCount: battle?.pendingCount ?? 0,
    incoming: battle?.pendingReinforcements?.[0]?.markers?.length ?? 0,
    arenaStatus: world.arena.status });
}

const timer = new THREE.Timer();
timer.connect(document);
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
  refreshCamOffset(world.arena.floor);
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
if (!fromSchool) warmShaders();

export async function warmBattle() {
  try { await renderer.compileAsync(scene, camera); }
  catch (error) { console.warn('Shader warm-up skipped:', error); }
}

const urlFps = new URLSearchParams(location.search).has('fps');
const fpsPanel = createFpsPanel(renderer, () => ({ state, wave: battle?.wave ?? 0, enemies: battle?.enemies.length ?? 0 }), { initialVisible: urlFps || getSettings().showFps });
onSettingsChange(s => {
  applyGraphicsQuality(s.graphicsQuality);
  if (!s.cameraShake) shakeAmt = 0;
  if (!s.showBanter) banter.stop();
  fpsPanel.setVisible(urlFps || s.showFps);
});

let frozenFrame=false;
function frame(ts) {
  requestAnimationFrame(frame);
  timer.update(ts);
  if (state==='MAP_CHOICE' || state==='ARRIVING' || app.hidden) return;
  const resized=sizedW!==innerWidth || sizedH!==innerHeight;
  syncViewport();
  if (ui.modalOpen && frozenFrame && !resized) return;
  frozenFrame=ui.modalOpen;
  tick(Math.min(timer.getDelta(), 0.1));
  renderer.render(scene, camera);
  fpsPanel?.frame(ts);
}
requestAnimationFrame(frame);

window.addEventListener('resize', syncViewport);

export { startMatch, resetSandbox, ui, audio };

window.__huna = {
  scene, camera, renderer, physics, world, player, input, particles, ui, audio, battle,
  get state() { return state; }, get mode() { return matchMode; }, get campaign() { return campaign?.snapshot() ?? null; }, get teammates() { return teammates; }, get stats() { return stats; },
  get apprentice() { return teammates.find((h) => h.statsId === 'ahdai') ?? null; },
  get sister() { return teammates.find((h) => h.statsId === 'ayan') ?? null; },
  castSpell, overload, spellCtx, clearSpells, stonePower: STONE_POWER,
  tick(seconds, dt = 1 / 60) { for (let s = 0; s < seconds - 1e-6; s += dt) tick(dt); renderer.render(scene, camera); },
  startMatch, resetSandbox,
  setMenuZoom(v) { menuZoomT = THREE.MathUtils.clamp(v, 0, 1); }, // 测试 / 截图用
  get menuCast() { return menuCast; },
};
