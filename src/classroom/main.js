import './style.css';
import './stickers.css';
import { badgeIcon } from '../ui/playerMarker.js';
import { sticker } from '../ui/stickers.js';
import { showMusicBox } from './musicBox.js';
import { createKeybindPanel, KEYBIND_CSS } from '../ui/keybindPanel.js';
import { createSpellbook } from '../ui/spellbook.js';
import schoolMarkup from './school.html?raw';
import { assign, chooseVoice } from './seats.js';
import { ClassTrip, partyRoles, tripSaves } from './trip.js';
import { campaignProgress } from '../campaign/checkpoint.js';
import { DIFFICULTY, MAPS } from '../campaign/route.js';
import { restoreStudentLooks } from '../cast.js';
import { bounceHud, travel } from './passage.js';
import { createSchoolMusic, schoolAudio } from './audio.js';
import { inputBus, routeMedia } from '../audioMix.js';
import rollcall from './rollcall.mp3';
import { clips, voiceReply } from '../studio/voices.js';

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
const voice = new Audio();
const lastVoices = new Map();
const labels = ['玩家','人机 1','人机 2','人机 3'];
const key = 'huna.classroom.v1';
let muted = false, boost = false, solo = false, slot = 0;
let team = Array(4).fill(null);
let stage, looking, noticeTimer, createAtlas, atlas, game, gameReady;
let bellTimer;
let menu, handbook, settings;

for (const button of classroom.querySelectorAll('[data-tool]')) button.innerHTML = sticker(button.dataset.tool);
for (const id of ['bell','book']) get(`#${id} span`).insertAdjacentHTML('afterbegin',sticker(id));
school.addEventListener('click',event=>{
  const tool = event.target.closest('[data-tool]')?.dataset.tool;
  if (!tool) return;
  stopVoice();
  if (tool==='book') {
    handbook ??= createSpellbook(school,{muted:()=>muted, onVoice:playing=>{
      music.setDucked(playing);
      menu?.music.setDucked(playing);
    }});
    handbook.set(true,'student');
  } else if (tool==='music') {
    showMusicBox(school,music,menu,muted,setMuted);
  } else if (tool==='settings') {
    if (!settings) {
      const style = document.createElement('style');
      style.textContent = KEYBIND_CSS;
      document.head.append(style);
      settings = createKeybindPanel(document.body,{onChange:open=>school.inert=open});
    }
    settings.open();
  }
});

function balanceMusic() {
  music.setDucked(!!bellTimer || (!voice.paused && !voice.ended && !voice.error));
}

for (const event of ['playing','pause','ended','error']) voice.addEventListener(event,balanceMusic);

function hint(message) {
  clearTimeout(noticeTimer);
  const ready = !team.includes(null);
  get('#hint').textContent = message || (looking ? `${looking.name}  ·  ${looking.skill}` :
    ready ? '人齐啦，摇铃！' : slot===0 ? '点一下，选自己' : `再挑 ${team.filter(id=>!id).length} 位同桌`);
  if (message) noticeTimer = setTimeout(()=>hint(),2200);
}

function refresh() {
  get('#solo').setAttribute('aria-pressed',solo);
  get('#squad').setAttribute('aria-pressed',!solo);
  get('#boost').hidden = !solo;
  get('#boost').setAttribute('aria-pressed',boost);
  get('#boost').textContent = boost ? '加强' : '普通';
  get('#bell').classList.toggle('ready',!team.includes(null));
  get('#team').replaceChildren(...team.map((id,index)=>{
    const button = document.createElement('button');
    const label = document.createElement('small');
    label.textContent = index ? index+1 : '我';
    button.setAttribute('aria-pressed',index===slot);
    const name = stage.students.get(id)?.name || '＋';
    button.innerHTML = id ? badgeIcon(id) : '＋';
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
  const partner = answeringTo ?? (reply && stage.students.get(reply.look));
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
  if (!removed && !muted) {
    const clip = chooseVoice(actor.voices,lastVoices.get(id));
    lastVoices.set(id,clip);
    playVoice(actor,clip);
  }
  refresh();
  hint(removed ? `${actor.name}坐下了` : `${role} · ${actor.name}，到！`);
}

function changeMode(single) {
  if (solo===single) return;
  solo = single;
  team = solo ? [team[0]] : [team[0],null,null,null];
  slot = !solo && team[0] ? 1 : 0;
  refresh();
}

function list() {
  const term = search.value.trim().toLowerCase();
  const matches = [...stage.students.values()].filter(actor =>
    `${actor.name} ${actor.skill} ${actor.id}`.toLowerCase().includes(term));
  get('#list').replaceChildren(...matches.map(actor=>{
    const button = document.createElement('button');
    const skill = document.createElement('small');
    skill.textContent = actor.skill;
    const selected = team.indexOf(actor.id);
    button.innerHTML = badgeIcon(actor.id);
    button.append(selected<0 ? actor.name : `✓ ${actor.name}`,skill);
    button.setAttribute('aria-pressed',selected>=0);
    button.onclick = () => {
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
    hint(`还差 ${team.filter(id=>!id).length} 位同学`);
    return;
  }
  stopVoice();
  const chime = !muted && schoolAudio();
  if (chime) {
    clearTimeout(bellTimer);
    bellTimer = setTimeout(()=>{ bellTimer = null; balanceMusic(); },850);
    balanceMusic();
    const now = chime.currentTime;
    for (const tone of [880,1320,1778]) {
      const note = chime.createOscillator(), gain = chime.createGain();
      note.frequency.value = tone;
      gain.gain.setValueAtTime(.072,now);
      gain.gain.exponentialRampToValueAtTime(.0001,now+1.24);
      note.connect(gain).connect(inputBus('effects'));
      note.start(); note.stop(now+1.25);
    }
  }
  try { localStorage.setItem(key,JSON.stringify({team,boost})); }
  catch { hint('当前浏览器无法保存阵容'); }
  chooseStation();
}

function setMuted(value) {
  muted = value;
  music.setMuted(muted);
  if (muted) stopVoice();
  sound.setAttribute('aria-pressed',muted);
  sound.setAttribute('aria-label',muted?'开启声音':'静音');
}

function showSchool(view) {
  const fighting = view==='battle';
  app.hidden = !fighting;
  app.inert = false;
  school.hidden = fighting;
  classroom.hidden = view!==null;
  maps.hidden = !view || fighting;
  if (fighting) music.close();
  else music.open();
  stage.show(view);
}

function backToClass() {
  if (!app.hidden) {
    setMuted(game.audio.muted);
    game.audio.stopAll();
  }
  return travel('classroom',()=>{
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

async function chooseStation(run,advance,party={team,boost}) {
  const automatic = !!run?.linear;
  const completed = campaignProgress.read();
  function present(mode,fresh=false) {
    const store = tripSaves[mode];
    const point = !run && !fresh ? store?.peek() : null;
    const saved = point?.run;
    const roster = point ? {team:point.solo ? point.looks.slice(0,1) : point.looks,boost:point.boost} : party;
    const members = roster.team;
    const current = automatic ? run.current : saved?.current;
    atlas.open({
      party:members.length===1 ? roster.boost?'单人加强':'单人普通' : '四人小队',
      names:members.map(id=>stage.students.get(id).name),
      mode,completed:Math.max(completed,mode==='story' && current ? current.station-1 : 0),
      current,visited:advance ? run.route : saved?.route.slice(0,-1) ?? [],
      automatic,localOnly:point?.localOnly,
      onBack:run ? null : backToClass,
      onSwitch:run ? null : present,
      onRestart:point ? ()=>{
        if (window.confirm('用这次点名的队伍重新出发？出发后会替换本模式的进度，已解锁的地图会保留。')) present(mode,true);
      } : null,
      onConfirm:(mapId,station)=>{
        const resume = point && store.resume();
        if (point && (!resume || resume.run.index!==saved.index || resume.run.current.floor!==mapId ||
            resume.solo!==point.solo || resume.boost!==point.boost || resume.looks.some((look,index)=>look!==point.looks[index]))) {
          present(mode);
          return;
        }
        return depart(mapId,station,{run,advance,mode,party:roster,point:resume});
      },
    });
  }
  await travel('atlas',()=>{
    if (run) setMuted(game.audio.muted);
    atlas ??= createAtlas();
    showSchool(atlas);
    present(advance ? 'free' : 'story');
  });
  if (automatic) {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await new Promise(resolve=>setTimeout(resolve,1150));
    return depart(run.current.floor,run.current.station,{run});
  }
  if (!game) loadGame().catch(error=>console.warn('战场预加载失败',error));
}

async function depart(mapId,station,{run,advance,mode,party,point}) {
  const map = MAPS.find(entry=>entry.id===mapId);
  try {
    await travel('battle',async motion=>{
      get('#destination span').textContent = '正在前往' + map.arena + '…';
      await loadGame();
      stage.show('battle');
      app.inert = true;
      app.hidden = false;
      if (advance && !advance(mapId)) throw new Error('无法前往该地图');
      if (!run) {
        const roles = partyRoles(party.team,party.boost);
        const journey = point?.run ?? new ClassTrip(mapId,mode);
        game.ui.mute(game.audio.setMuted(muted));
        if (!muted) void game.audio.unlock();
        game.startMatch('campaign',{trip:{run:journey,roles,store:tripSaves[mode],onExit:backToClass,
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
    get('#destination span').textContent = '传送门未打开，请重试或回教室';
  }
}

async function start() {
  const [room,mapsModule] = await Promise.all([import('./stage.js'),import('./atlas.js')]);
  createAtlas = mapsModule.createAtlas;
  stage = await room.createStage(get('#stage'),get('#bubble'),pick,actor=>{looking=actor; hint();});
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    const ids = restoreStudentLooks(saved?.team);
    if (Array.isArray(ids) && [1,4].includes(ids.length) && new Set(ids).size===ids.length && ids.every(id=>stage.students.has(id))) {
      team = ids;
      solo = team.length===1;
      boost = saved.boost===true;
    }
  } catch {}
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
  get('#boost').onclick = () => { boost=!boost; refresh(); };
  sound.onclick = () => setMuted(!muted);
  get('#book').onclick = () => {
    search.value='';
    list();
    register.showModal();
    search.focus();
  };
  search.oninput = list;
  get('#bell').onclick = ring;
  refresh();
  loading.hidden = true;
}

async function boot() {
  const version = location.hash.slice(1).toUpperCase();
  if (!document.documentElement.hasAttribute('data-menus') && !/^[ABC]$/.test(version)) {
    await start();
    music.open();
    return;
  }
  classroom.hidden = true;
  const { createMenu } = await import('./menu/main.js');
  menu = createMenu(school,version,setMuted,(single,extra)=>{
    travel('classroom',async ()=>{
      if (!stage) await start();
      if (single) boost = extra;
      changeMode(single);
      menu.close();
      showSchool(null);
      refresh();
    }).catch(loadFailed);
  });
  const home = get('#home');
  home.hidden = false;
  function openMenu() {
    stopVoice();
    music.close();
    stage?.show('menu');
    classroom.hidden = true;
    menu.open(muted);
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
