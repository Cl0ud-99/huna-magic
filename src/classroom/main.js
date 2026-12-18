import './style.css';
import './stickers.css';
import { badgeIcon } from '../ui/playerMarker.js';
import { sticker } from '../ui/stickers.js';
import { showMusicBox } from './musicBox.js';
import { createSettingsPanel, ensureSettingsStyle } from '../ui/settingsPanel.js';
import { createShellFps } from '../ui/fpsPanel.js';
import { applyDocumentSettings, getSettings, onSettingsChange } from '../settings.js';
import { createSpellbook } from '../ui/spellbook.js';
import schoolMarkup from './school.html?raw';
import { assign, chooseVoice } from './seats.js';
import { ClassTrip, partyRoles, partyScope, tripProgress, tripSaves } from './trip.js';
import { DIFFICULTY, MAPS } from '../campaign/route.js';
import { restoreStudentLooks, studentName } from '../cast.js';
import { bounceHud, travel } from './passage.js';
import { createSchoolMusic } from './audio.js';
import { createAmbientPlayer } from '../soundtrack.js';
import { playUiSound, preloadSfx, preloadSfxGroup } from '../soundBank.js';
import { inputBus, routeMedia } from '../audioMix.js';
import rollcall from './rollcall.mp3';
import { clips, voiceReply } from '../studio/voices.js';
import { signatures } from '../studio/signatures.js';
import { studentProfiles } from '../studentProfiles.js';
import { classmates } from './interactions.js';
import { setupStudentCard } from './studentCard.js';

applyDocumentSettings();
ensureSettingsStyle();
document.body.insertAdjacentHTML('beforeend',schoolMarkup);
const get = selector => document.querySelector(selector);
const register = get('#register');
const search = get('#register input');
const app = get('#app');
const school = get('#school');
const classroom = get('#classroom');
const maps = get('#atlas');
const loading = get('#loading');
const sound = get('#sound');
const music = createSchoolMusic(rollcall,.32,'rollcall');
const schoolAmbient = createAmbientPlayer();
const voice = new Audio();
const lastVoices = new Map();
const labels = ['玩家','人机 1','人机 2','人机 3'];
const key = 'huna.classroom.v1';
let muted = false, solo = false, slot = 0;
let team = Array(4).fill(null);
let savedTeams = {solo:[null], squad:Array(4).fill(null)};
let stage, looking, noticeTimer, createAtlas, atlas, game, gameReady;
const preparedIslands=new Map();
function idle(task) {
  if (window.requestIdleCallback) window.requestIdleCallback(task,{timeout:1200});
  else setTimeout(task,80);
}

async function prepareIslands() {
  const {prepareSurfaces}=await import('../world/prepareSurfaces.js');
  void prepareSurfaces();
  const {island}=await import('./islands.js');
  let index=0;
  function next() {
    if (atlas || index>=MAPS.length) return;
    const map=MAPS[index++];
    preparedIslands.set(map.id,island(map.id));
    idle(next);
  }
  idle(next);
}
let bellTimer, entryIntent = null, activeContinue = null, activeMode = null;
let menu, handbook, settings;
const hideCard=setupStudentCard(classroom,register,openStudentBook);

for (const button of school.querySelectorAll('[data-tool]:empty')) button.innerHTML = sticker(button.dataset.tool);
get('#book span').insertAdjacentHTML('afterbegin',sticker('book'));
get('#bell span').insertAdjacentHTML('afterbegin',sticker('plane'));
const urlFps = new URLSearchParams(location.search).has('fps');
const shellFps = createShellFps(() => {
  if (!app.hidden) return { active: false };
  if (menu && !get('#foyer')?.hidden) return { active: true, label: '主菜单' };
  if (!maps.hidden) return { active: true, label: '选站地图', renderer: stage?.renderer };
  return { active: true, label: '点名教室', renderer: stage?.renderer };
}, { initialVisible: urlFps || getSettings().showFps });
onSettingsChange(s => shellFps.setVisible(urlFps || s.showFps));
function openStudentBook(look) {
  hideCard();
  stopVoice();
  playUiSound('bookOpen',muted);
  handbook ??= createSpellbook(school,{muted:()=>muted, onVoice:playing=>{
    music.setDucked(playing);
    menu?.music.setDucked(playing);
    schoolAmbient.setDucked(playing);
  }});
  handbook.set(true,'student',look);
}
school.addEventListener('click',event=>{
  const tool = event.target.closest('[data-tool]')?.dataset.tool;
  if (!tool) return;
  if (tool==='book') return openStudentBook();
  stopVoice();
  if (tool==='music') {
    playUiSound('select',muted);
    showMusicBox(school,music,menu,muted,setMuted,schoolAmbient);
  } else if (tool==='settings') {
    playUiSound('select',muted);
    settings ??= createSettingsPanel(document.body,{
      onChange: open => { school.inert = open; },
      getMuted: () => muted,
      onToggleMute: next => {
        if (menu) menu.updateSound(next);
        else setMuted(next);
      },
      onVoiceDuck: playing => {
        music.setDucked(playing);
        menu?.music.setDucked(playing);
        schoolAmbient.setDucked(playing);
      },
    });
    settings.open();
  }
});

function balanceMusic() {
  const ducked = !!bellTimer || (!voice.paused && !voice.ended && !voice.error);
  music.setDucked(ducked);
  schoolAmbient.setDucked(ducked);
}

for (const event of ['playing','pause','ended','error']) voice.addEventListener(event,balanceMusic);

function hint(message) {
  clearTimeout(noticeTimer);
  const ready = !team.includes(null);
  get('#hint').textContent = message || (looking ? `${looking.name}  ·  ${looking.skill}` :
    ready ? '人齐啦，准备出发！' : slot===0 ? '点一下，选自己' : `再挑 ${team.filter(id=>!id).length} 位同桌`);
  if (message) noticeTimer = setTimeout(()=>hint(),2200);
}

function refresh() {
  get('#solo').setAttribute('aria-pressed',solo);
  get('#squad').setAttribute('aria-pressed',!solo);
  get('#bell').classList.toggle('ready',!team.includes(null));
  get('#team').replaceChildren(...team.map((id,index)=>{
    const button = document.createElement('button');
    const label = document.createElement('small');
    label.textContent = index ? index+1 : '我';
    button.setAttribute('aria-pressed',index===slot);
    const name = stage.students.get(id)?.name || '＋';
    button.innerHTML = id ? badgeIcon(id) : '＋';
    if (id) {
      button.dataset.pupil=id;
      if (classmates(id).some(friend=>team.includes(friend))) {
        button.insertAdjacentHTML('beforeend',`<span class="seat-friend" title="好友同队">${sticker('heart')}</span>`);
      }
    }
    button.append(label);
    button.title = `${labels[index]} · ${name}`;
    button.setAttribute('aria-label',button.title);
    button.onclick = () => {
      slot = index;
      if (id) stage.center(id);
      refresh();
      get('#team').children[index].focus();
      if (id) hint(`点其他同学替换${labels[index]}`);
    };
    return button;
  }));
  stage.select(team);
  hint();
}

function stopVoice() {
  voice.onended = voice.onerror = null;
  voice.pause();
  stage?.voice();
}

function playVoice(actor,clip,answeringTo) {
  const reply = voiceReply(actor.id,clip);
  const partner = (reply && stage.students.get(reply.look)) || answeringTo;
  function finish() {
    if (voice.onended!==finish) return;
    stopVoice();
    if (!reply || !partner || muted || classroom.hidden) return;
    if (stage.students.get(actor.id)===actor && stage.students.get(reply.look)===partner) {
      playVoice(partner,reply.clip,actor);
    }
  }
  voice.src = clips[clip].url;
  routeMedia(voice,clip);
  voice.volume = .64;
  voice.onended = finish;
  stage.voice(actor,clip,voice,partner);
  voice.onerror = error=>{
    if (voice.onended!==finish) return;
    stopVoice();
    if (error.name!=='AbortError' && !muted) hint('点名成功，语音未播放');
  };
  voice.play().catch(voice.onerror);
}

function pick(id) {
  const actor = stage.students.get(id);
  const removed = team.includes(id);
  const role = labels[slot];
  ({team,slot} = assign(team,slot,id));
  stopVoice();
  if (removed) {
    playUiSound('erase', muted);
  } else if (!muted) {
    playUiSound(classmates(id).some(friend=>team.includes(friend))?'boost':'seat', false);
    const confirmedIdx = team.indexOf(id);
    if (confirmedIdx >= 0) playUiSound(`seat${confirmedIdx + 1}`, false);
    if (!team.includes(null)) playUiSound('register', false);
    const clip = chooseVoice(actor.voices,lastVoices.get(id));
    if (clip) {
      lastVoices.set(id,clip);
      playVoice(actor,clip);
    } else {
      playUiSound(`hero.${id}`, false);
    }
  }
  refresh();
  hint(removed ? `${actor.name}坐下了` : `${role} · ${actor.name}，到！`);
}

function changeMode(single, silent = false) {
  if (solo===single) return;
  if (!silent) playUiSound('shuffle', muted);
  entryIntent = null;
  savedTeams[solo?'solo':'squad'] = team.slice();
  solo = single;
  const restored = savedTeams[solo?'solo':'squad'];
  team = restored.some(Boolean) ? restored.slice() : solo ? [team[0] ?? null] : [team[0] ?? null,null,null,null];
  slot = !solo && team.includes(null) ? team.indexOf(null) : 0;
  refresh();
}

function list() {
  const term = search.value.trim().toLowerCase();
  const matches = [...stage.students.values()].filter(actor =>
    `${actor.name} ${actor.skill} ${actor.id} ${studentProfiles[actor.id].card.role} ${studentProfiles[actor.id].trait}`.toLowerCase().includes(term));
  get('#list').replaceChildren(...matches.map(actor=>{
    const button = document.createElement('button');
    const skill = document.createElement('small');
    button.dataset.pupil=actor.id;
    skill.textContent = actor.skill;
    const selected = team.indexOf(actor.id);
    button.innerHTML = badgeIcon(actor.id);
    button.append(selected<0 ? actor.name : `✓ ${actor.name}`,skill);
    const profile=studentProfiles[actor.id];
    button.insertAdjacentHTML('beforeend',`<small class="pass-role">${profile.card.role} · ${profile.hp} 心</small>`);
    button.setAttribute('aria-pressed',selected>=0);
    button.onclick = () => {
      playUiSound('chalk', muted, { gap: 180 });
      register.close();
      stage.center(actor.id);
      pick(actor.id);
    };
    return button;
  }));
  if (!matches.length) get('#list').textContent = '没找到这位同学';
}

function ring() {
  if (team.includes(null)) {
    slot = team.indexOf(null);
    refresh();
    playUiSound('late', muted);
    hint(`还差 ${team.filter(id=>!id).length} 位同学`);
    return;
  }
  stopVoice();
  if (!muted) {
    clearTimeout(bellTimer);
    bellTimer = setTimeout(()=>{ bellTimer = null; balanceMusic(); },850);
    balanceMusic();
    playUiSound('bellCall', false);
  }
  savedTeams[solo?'solo':'squad'] = team.slice();
  try { localStorage.setItem(key,JSON.stringify({team,soloTeam:savedTeams.solo,squadTeam:savedTeams.squad})); }
  catch { hint('当前浏览器无法保存阵容'); }
  const scope = partyScope(team);
  const opts = entryIntent && entryIntent.scope === scope
    ? { fresh: entryIntent.fresh, initialMode: entryIntent.mode }
    : undefined;
  chooseStation(undefined, undefined, { team }, opts);
}

function setMuted(value) {
  muted = value;
  music.setMuted(muted);
  schoolAmbient.setMuted(muted);
  if (muted) stopVoice();
  sound.setAttribute('aria-pressed',muted);
  sound.setAttribute('aria-label',muted?'开启声音':'静音');
  settings?.sync();
}

function showSchool(view) {
  const fighting = view==='battle';
  app.hidden = !fighting;
  app.inert = false;
  school.hidden = fighting;
  classroom.hidden = view!==null;
  maps.hidden = !view || fighting;
  if (fighting) {
    music.close();
    schoolAmbient.setScene(null);
  } else {
    music.open();
    schoolAmbient.setScene(view ? 'amb.flight' : 'amb.classroom');
  }
  stage?.show(view);
  shellFps.sync();
}

function syncContinuedTeam(clear = false) {
  if (!activeContinue) return false;
  solo = activeContinue.solo;
  team = activeContinue.team.slice();
  savedTeams[solo ? 'solo' : 'squad'] = team.slice();
  slot = 0;
  if (clear) activeContinue = null;
  return true;
}

function backToClass() {
  if (!app.hidden) {
    setMuted(game.audio.muted);
    game.audio.stopAll();
  }
  return travel('classroom',async ()=>{
    if (!stage) await start();
    if (syncContinuedTeam(true)) refresh();
    if (activeMode === 'story' || activeMode === 'free') {
      entryIntent = { scope: partyScope(team), mode: activeMode, fresh: false };
    }
    activeMode = null;
    showSchool(null);
    get('#bell').focus({preventScroll:true});
    hint();
  });
}

function loadGame() {
  gameReady ??= import('../main.js').then(module=>{
    app.append(module.ui.root);
    game = module;
    return game.warmBattle();
  }).catch(error=>{
    gameReady = null;
    throw error;
  });
  return gameReady;
}

async function chooseStation(run,advance,party={team},opts={}) {
  const scope = partyScope(party.team);
  const saves = tripSaves[scope];
  const progress = tripProgress[scope];
  const automatic = !!run?.linear;
  const completed = progress.read();
  const startMode = advance ? 'free' : (opts?.initialMode || 'story');
  const startFresh = !run && Boolean(opts?.fresh);
  function present(mode,fresh=false) {
    const store = saves[mode];
    const point = !run && !fresh ? store?.peek() : null;
    const saved = point?.run;
    const roster = party;
    const members = roster.team;
    const current = automatic ? run.current : saved?.current;
    atlas.open({
      party:members.length===1 ? '单人上课' : '四人小队',
      names:members.map(id=>stage.students.get(id).name),
      mode,completed:Math.max(completed,mode==='story' && current ? current.station-1 : 0),
      current,visited:advance ? run.route : saved?.route.slice(0,-1) ?? [],
      automatic,localOnly:point?.localOnly,
      onBack:run ? null : backToClass,
      onSwitch:run ? null : target => present(target, startFresh && target === startMode),
      onRestart:point ? ()=>{
        if (window.confirm(`用这次点名的队伍重新开始${scope==='solo'?'单人':'四人'}进度？出发后会替换本模式的进度，已解锁的地图会保留。`)) present(mode,true);
      } : null,
      onConfirm:(mapId,station)=>{
        const resume = point && store.resume();
        if (point && (!resume || resume.run.index!==saved.index || resume.run.current.floor!==mapId ||
            resume.solo!==point.solo || resume.looks.some((look,index)=>look!==point.looks[index]))) {
          present(mode);
          return;
        }
        return depart(mapId,station,{run,advance,mode,party:roster,point:resume});
      },
    });
  }
  await travel('atlas',async ()=>{
    if (!stage) await start();
    if (run) setMuted(game.audio.muted);
    if (typeof playUiSound === 'function') playUiSound('mapOpen', muted);
    atlas ??= createAtlas();
    showSchool(atlas);
    present(startMode,startFresh);
  });
  if (automatic) {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await new Promise(resolve=>setTimeout(resolve,1150));
    return depart(run.current.floor,run.current.station,{run});
  }
  if (!game) loadGame().catch(error=>console.warn('战场预加载失败',error));
}

async function depart(mapId,station,{run,advance,mode,party,point}) {
  const map = MAPS.find(entry=>entry.id===mapId);
  playUiSound('mapGo', muted);
  try {
    await travel('battle',async motion=>{
      atlas?.setStatus?.('正在前往' + map.arena + '…');
      await loadGame();
      stage.show('battle');
      app.inert = true;
      app.hidden = false;
      if (advance && !advance(mapId)) throw new Error('无法前往该地图');
      if (!run) {
        entryIntent = null;
        activeContinue = null;
        activeMode = mode;
        const scope = partyScope(party.team);
        const store = tripSaves[scope][mode];
        const progress = tripProgress[scope];
        const roles = partyRoles(party.team);
        const journey = point?.run ?? new ClassTrip(mapId,mode,progress.read());
        game.ui.mute(game.audio.setMuted(muted));
        if (!muted) void game.audio.unlock();
        game.startMatch('campaign',{trip:{run:journey,roles,store,progress,onExit:backToClass,
          chooseStation:(next,select)=>chooseStation(next,select,party)}},point);
      }
      const arrival = game.prepareArrival();
      if (motion) await atlas.fly(stage.renderer,arrival);
      showSchool('battle');
      arrival.land();
      if (motion) bounceHud(game.ui.root);
    },map.arena,`第 ${station} 站 · ${DIFFICULTY[station-1]}`);
  } catch (error) {
    console.error(error);
    if (game && !app.hidden) {
      game.resetSandbox();
      return;
    }
    showSchool(atlas);
    atlas?.setStatus?.('传送门未打开，请重试或回教室');
  }
}

function lookName(look) {
  return stage?.students.get(look)?.name || studentName(look, signatures[look]?.[0] ?? look);
}

function describeSave(point) {
  if (!point) return null;
  const { station, stage: waveStage, floor } = point.run.current;
  const map = MAPS.find(entry => entry.id === floor) ?? MAPS[0];
  const looks = point.solo ? point.looks.slice(0, 1) : point.looks;
  return {
    station,
    stage: waveStage,
    floor,
    arena: map.arena,
    difficulty: DIFFICULTY[station - 1] ?? '',
    solo: point.solo,
    localOnly: point.localOnly,
    names: looks.map(lookName),
  };
}

function getModeState(single) {
  const scope = partyScope(single);
  return {
    completed: tripProgress[scope].read(),
    story: describeSave(tripSaves[scope].story.peek()),
    free: describeSave(tripSaves[scope].free.peek()),
  };
}

async function continueRun(single, mode) {
  const scope = partyScope(single);
  const store = tripSaves[scope][mode];
  const point = store?.resume();
  if (!point) {
    menu?.refresh?.();
    menu?.showNote?.('该存档已失效，请重新开始');
    return;
  }
  const party = {
    team: point.solo ? point.looks.slice(0, 1) : point.looks.slice(),
  };
  const map = MAPS.find(entry => entry.id === point.run.current.floor) ?? MAPS[0];
  const { station, stage: waveStage } = point.run.current;
  playUiSound('mapGo', muted);
  entryIntent = null;
  activeContinue = { solo: point.solo, team: party.team.slice() };
  activeMode = mode;
  try {
    await travel('direct', async () => {
      await loadGame();
      menu?.close();
      schoolAmbient.setScene(null);
      app.inert = true;
      app.hidden = false;
      const progress = tripProgress[scope];
      const roles = partyRoles(party.team);
      game.ui.mute(game.audio.setMuted(muted));
      if (!muted) void game.audio.unlock();
      game.startMatch('campaign', {
        trip: {
          run: point.run,
          roles,
          store,
          progress,
          onExit: backToClass,
          chooseStation: (next, select) => chooseStation(next, select, party),
        },
      }, point);
      const arrival = game.prepareArrival();
      showSchool('battle');
      arrival.land();
    }, map.arena, `第 ${station} 站 · 第 ${waveStage}/6 关`);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) bounceHud(game.ui.root);
  } catch (error) {
    console.error(error);
    activeContinue = null;
    if (game && !app.hidden) {
      game.resetSandbox();
      return;
    }
    app.hidden = true;
    app.inert = false;
    school.hidden = false;
    menu?.open(muted);
    menu?.showNote?.('传送门未打开，请重试');
  }
}

async function start() {
  const [room,mapsModule] = await Promise.all([import('./stage.js'),import('./atlas.js')]);
  createAtlas = ()=>mapsModule.createAtlas(preparedIslands);
  stage = await room.createStage(get('#stage'),get('#bubble'),pick,actor=>{looking=actor; hint();},()=>{
    stopVoice();
    if (!muted) {
      clearTimeout(bellTimer);
      bellTimer = setTimeout(()=>{ bellTimer = null; balanceMusic(); }, 850);
      balanceMusic();
      playUiSound('bellCall', false, { gap: 240 });
    }
    hint('摇响讲台铃！全班齐刷刷看向老师');
  });
  stage.setQuality?.(getSettings().graphicsQuality);
  onSettingsChange(s => stage?.setQuality?.(s.graphicsQuality));
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    const validTeam = (arr, len) => {
      const ids = restoreStudentLooks(arr);
      return Array.isArray(ids) && ids.length===len && new Set(ids).size===ids.length && ids.every(id=>stage.students.has(id)) ? ids : null;
    };
    const soloIds = validTeam(saved?.soloTeam ?? (saved?.team?.length===1 ? saved.team : null), 1);
    const squadIds = validTeam(saved?.squadTeam ?? (saved?.team?.length===4 ? saved.team : null), 4);
    if (soloIds) savedTeams.solo = soloIds;
    if (squadIds) savedTeams.squad = squadIds;
    const ids = validTeam(saved?.team, saved?.team?.length===1 ? 1 : 4);
    if (ids) {
      team = ids;
      solo = team.length===1;
    }
  } catch {}
  syncContinuedTeam(false);
  get('#left').onclick = () => stage.turn(1);
  get('#right').onclick = () => stage.turn(-1);
  window.addEventListener('keydown', event=>{
    if (school.hidden || school.inert || handbook?.open || register.open || !loading.hidden) return;
    if (!maps.hidden) return atlas.key(event);
    if (classroom.hidden) return;
    if (event.key==='ArrowLeft') stage.turn(1);
    if (event.key==='ArrowRight') stage.turn(-1);
  });
  get('#solo').onclick = () => changeMode(true);
  get('#squad').onclick = () => changeMode(false);
  sound.onclick = () => setMuted(!muted);
  get('#book').onclick = () => {
    search.value='';
    search.placeholder=matchMedia('(pointer: coarse)').matches?'搜名字或天赋 · 长按看学生证':'搜名字或天赋 · 悬停看学生证';
    list();
    register.showModal();
    search.focus();
  };
  search.oninput = () => { playUiSound('chalk', muted, { gap: 180 }); list(); };
  let hoveredSchoolBtn = null;
  school.addEventListener('pointerover', event => {
    const btn = event.target.closest?.('button:not(.student):not(.isle)');
    if (!btn || btn === hoveredSchoolBtn || btn.disabled) return;
    hoveredSchoolBtn = btn;
    playUiSound('hover', muted);
  });
  school.addEventListener('pointerout', event => {
    if (!hoveredSchoolBtn) return;
    if (event.relatedTarget?.closest?.('button:not(.student):not(.isle)') !== hoveredSchoolBtn) hoveredSchoolBtn = null;
  });
  school.addEventListener('pointerdown', event => {
    for (const btn of school.querySelectorAll('button:not(.isle):disabled')) {
      const r = btn.getBoundingClientRect();
      if (r.width > 0 && event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom) {
        playUiSound('disabled', muted);
        break;
      }
    }
  });
  get('#bell').onclick = ring;
  refresh();
  loading.hidden = true;
  idle(()=>prepareIslands().catch(error=>console.warn('地图预加载失败',error)));
}

async function boot() {
  preloadSfx(['menuOpen','hover','select','door','bookOpen']);
  const warmSchoolAudio = () => preloadSfxGroup('ui', 'class');
  school.addEventListener('pointerdown', warmSchoolAudio, { once: true, passive: true });
  school.addEventListener('keydown', warmSchoolAudio, { once: true });
  const version = location.hash.slice(1).toUpperCase();
  if (!document.documentElement.hasAttribute('data-menus') && !/^[ABC]$/.test(version)) {
    await start();
    music.open();
    return;
  }
  classroom.hidden = true;
  const { createMenu } = await import('./menu/main.js');
  idle(async ()=>{
    if (stage) return;
    try {
      const room=await import('./stage.js');
      if (!stage) await room.loadStudents();
    } catch (error) { console.warn('学生模型将于进教室时重试',error); }
  });
  menu = createMenu(school,version,setMuted,(single,targetMode='story',fresh=false)=>{
    const intent = { scope: partyScope(single), mode: targetMode, fresh: !!fresh };
    activeContinue = null;
    entryIntent = intent;
    playUiSound('door', muted);
    travel('classroom',async ()=>{
      if (!stage) await start();
      changeMode(single, true);
      entryIntent = intent;
      menu.close();
      showSchool(null);
      refresh();
    }).catch(loadFailed);
  },{ getModeState, onContinue: continueRun });
  const home = get('#home');
  home.hidden = false;
  function openMenu() {
    entryIntent = null;
    activeMode = null;
    stopVoice();
    music.close();
    stage?.show('menu');
    classroom.hidden = true;
    menu.open(muted);
    schoolAmbient.setScene('amb.hall');
    shellFps.sync();
  }
  home.onclick = ()=>travel('menu',openMenu);
  openMenu();
  loading.hidden = true;
  const preview = new URLSearchParams(location.search).get('font') ?? document.documentElement.dataset.fontDemo;
  if (['demo','1','2','3','round','round-a','round-b'].includes(preview)) {
    const { previewFonts } = await import('../ui/fontPreview.js');
    previewFonts(preview);
  }
}

function loadFailed(error) {
  console.error(error);
  loading.hidden = false;
  get('#loading').textContent = '教室加载失败，请使用支持 WebGL 2 的浏览器重新打开。';
}

boot().catch(loadFailed);
