import './style.css';
import schoolMarkup from './school.html?raw';
import { assign, chooseVoice } from './seats.js';
import { ClassTrip, partyRoles } from './trip.js';
import { DIFFICULTY, MAPS } from '../campaign/route.js';
import { bounceHud, travel } from './passage.js';
import { schoolAudio } from './audio.js';

document.body.insertAdjacentHTML('beforeend',schoolMarkup);
const clips = import.meta.glob('./voices/*.mp3',{eager:true,import:'default',query:'?url'});
const get = selector => document.querySelector(selector);
const register = get('#register');
const search = get('#register input');
const app = get('#app');
const school = get('#school');
const classroom = get('#classroom');
const maps = get('#atlas');
const loading = get('#loading');
const sound = get('#sound');
const voice = new Audio();
const lastVoices = new Map();
const labels = ['玩家','人机 1','人机 2','人机 3'];
const key = 'huna.classroom.v1';
let muted = false, boost = false, solo = false, slot = 0;
let team = Array(4).fill(null);
let stage, looking, noticeTimer, createAtlas, atlas, game, gameReady;

function hint(message) {
  clearTimeout(noticeTimer);
  const ready = !team.includes(null);
  get('#hint').textContent = message || (looking ? `${looking.name}  ·  ${looking.skill}` :
    ready ? '再点一次取消，或摇铃确认' : `点一位同学担任${labels[slot]}`);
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
    label.textContent = labels[index];
    button.setAttribute('aria-pressed',index===slot);
    const name = stage.students.get(id)?.name || '＋';
    button.append(label,name);
    button.title = name;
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

function pick(id) {
  const actor = stage.students.get(id);
  const removed = team.includes(id);
  const role = labels[slot];
  ({team,slot} = assign(team,slot,id));
  voice.pause();
  if (!removed && !muted) {
    const clip = chooseVoice(actor.voices,lastVoices.get(id));
    lastVoices.set(id,clip);
    voice.src = clips[`./voices/${clip}.mp3`];
    voice.volume = .64;
    const source=voice.src;
    voice.play().catch(error=>{
      if (error.name!=='AbortError' && !muted && voice.src===source && team.includes(id)) hint('点名成功，语音未播放');
    });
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
  voice.pause();
  const chime = !muted && schoolAudio();
  if (chime) {
    const now = chime.currentTime;
    for (const tone of [880,1320,1778]) {
      const note = chime.createOscillator(), gain = chime.createGain();
      note.frequency.value = tone;
      gain.gain.setValueAtTime(.072,now);
      gain.gain.exponentialRampToValueAtTime(.0001,now+1.24);
      note.connect(gain).connect(chime.destination);
      note.start(); note.stop(now+1.25);
    }
  }
  try { localStorage.setItem(key,JSON.stringify({team,boost})); }
  catch { hint('当前浏览器无法保存阵容'); }
  chooseStation();
}

function setMuted(value) {
  muted = value;
  if (muted) voice.pause();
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

async function chooseStation(route=[],advance) {
  await travel('atlas',()=>{
    atlas ??= createAtlas();
    showSchool(atlas);
    atlas.open({
      party:solo ? boost?'单人加强':'单人普通' : '四人小队',
      names:team.map(id=>stage.students.get(id).name),
      route,
      onBack:advance ? null : backToClass,
      onConfirm:mapId=>depart(mapId,route.length,advance),
    });
  });
  if (!game) loadGame().catch(error=>console.warn('战场预加载失败',error));
}

async function depart(mapId,rank,advance) {
  const map = MAPS.find(entry=>entry.id===mapId);
  try {
    await travel('battle',async motion=>{
      get('#destination span').textContent = '正在前往' + map.arena + '…';
      await loadGame();
      stage.show('battle');
      app.inert = true;
      app.hidden = false;
      if (advance) {
        advance(mapId);
      } else {
        const roles = partyRoles(team,boost);
        const run = new ClassTrip(mapId);
        game.ui.mute(game.audio.setMuted(muted));
        if (!muted) void game.audio.unlock();
        game.startMatch('campaign',{trip:{run,roles,chooseStation,onExit:backToClass}});
      }
      const arrival = game.prepareArrival();
      if (motion) await atlas.fly(stage.renderer,arrival);
      showSchool('battle');
      arrival.land();
      if (motion) bounceHud(game.ui.root);
    },map.arena,`第 ${rank+1} 站 · ${DIFFICULTY[rank]}`);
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
    const ids = saved?.team;
    if (Array.isArray(ids) && [1,4].includes(ids.length) && new Set(ids).size===ids.length && ids.every(id=>stage.students.has(id))) {
      team = ids;
      solo = team.length===1;
      boost = saved.boost===true;
    }
  } catch {}
  get('#left').onclick = () => stage.turn(1);
  get('#right').onclick = () => stage.turn(-1);
  window.addEventListener('keydown', event=>{
    if (school.hidden || register.open || !loading.hidden) return;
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
  if (!document.documentElement.hasAttribute('data-menus') && !/^[ABC]$/.test(version)) return start();
  classroom.hidden = true;
  const { createMenu } = await import('./menu/main.js');
  const menu = createMenu(school,version,setMuted,(single,extra)=>{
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
    voice.pause();
    stage?.show('menu');
    classroom.hidden = true;
    menu.open(muted);
  }
  home.onclick = ()=>travel('menu',openMenu);
  openMenu();
  loading.hidden = true;
}

function loadFailed(error) {
  console.error(error);
  loading.hidden = false;
  get('#loading').textContent = '教室加载失败，请使用支持 WebGL 2 的浏览器重新打开。';
}

boot().catch(loadFailed);
