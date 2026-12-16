import theme from './menu/assembly.mp3';
import rollcall from './rollcall.mp3';
import { sticker } from '../ui/stickers.js';
import { routeMedia } from '../audioMix.js';

const tracks = [
  {id:'assembly',name:'晨光集合曲',url:theme,cover:'hat',tint:'#ffbb76'},
  {id:'rollcall',name:'今天谁值日',url:rollcall,cover:'group',tint:'#80e0ca'},
];
const key = 'huna.turntable.v1';
let saved;
try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
const likes = new Set(Array.isArray(saved?.likes) ? saved.likes : []);
let selected = tracks.find(track=>track.id===saved?.menu) || tracks[0];
export const menuTrack = ()=>selected;

function clock(time) {
  if (!Number.isFinite(time)) return '0:00';
  return `${Math.floor(time/60)}:${String(Math.floor(time%60)).padStart(2,'0')}`;
}

export function showMusicBox(school,music,menu,muted,setMuted) {
  const box = document.createElement('dialog');
  box.className = 'hm-player';
  box.setAttribute('aria-label','音乐盒');
  box.innerHTML = `<button class="sugar-close" aria-label="关闭">×</button>
    <div class="player-deck">
      <div class="player-disc"><div></div></div><div class="player-arm"></div>
      <span>♪</span><span>♫</span>
    </div>
    <div class="player-side">
      <div class="player-covers">${tracks.map((track,index)=>`<button data-index="${index}" style="--tint:${track.tint}" aria-label="${track.name}" title="${track.name}">${sticker(track.cover)}</button>`).join('')}</div>
      <h2></h2>
      <div class="player-slider"><time></time><input aria-label="播放进度" type="range" min="0" max="1" step="0.001" value="0"><time></time></div>
      <div class="player-buttons">
        <button data-play="loop" title="单曲循环" aria-label="单曲循环">↻</button>
        <button data-play="prev" aria-label="上一首">◀</button>
        <button data-play="play" aria-label="播放"></button>
        <button data-play="next" aria-label="下一首">▶</button>
        <button data-play="like" title="收藏" aria-label="收藏">${sticker('heart')}</button>
      </div>
      <button data-play="menu"></button>
    </div>`;
  const audio = new Audio();
  audio.volume = .42;
  const find = selector=>box.querySelector(selector);
  const control = action=>find(`[data-play="${action}"]`);
  const slider = find('input');
  const times = box.querySelectorAll('time');
  let index = school.querySelector('#foyer:not([hidden])') ? tracks.indexOf(selected) : 1;
  let resume = false;
  function sync() {
    const playing = !audio.paused && !audio.ended;
    box.classList.toggle('playing',playing);
    control('play').textContent = playing ? 'Ⅱ' : '▶';
    control('play').setAttribute('aria-label',playing ? '暂停' : '播放');
    control('loop').setAttribute('aria-pressed',audio.loop);
    control('like').setAttribute('aria-pressed',likes.has(tracks[index].id));
    control('menu').textContent = selected===tracks[index] ? '✓ 菜单配乐' : '设为菜单配乐';
    control('menu').disabled = selected===tracks[index];
  }
  function play() {
    if (muted) {
      muted = false;
      if (menu) menu.updateSound(false);
      else setMuted(false);
    }
    audio.play().catch(error=>{
      if (error.name!=='AbortError') find('h2').textContent = '播放失败，再试一次';
    });
  }
  function progress() {
    times[0].textContent = clock(audio.currentTime);
    times[1].textContent = clock(audio.duration);
    slider.value = audio.currentTime/audio.duration || 0;
  }
  function load(next,auto=true) {
    index = (next+tracks.length)%tracks.length;
    const track = tracks[index];
    audio.src = track.url;
    routeMedia(audio,track.id,'music',audio.volume);
    box.style.setProperty('--tint',track.tint);
    find('.player-disc div').innerHTML = sticker(track.cover);
    find('h2').textContent = track.name;
    box.querySelectorAll('[data-index]').forEach((button,position)=>button.setAttribute('aria-pressed',index===position));
    sync();
    progress();
    if (auto) play();
  }
  function visibility() {
    if (document.hidden) {
      resume = !audio.paused;
      audio.pause();
    } else if (resume) play();
  }
  function close() {
    document.removeEventListener('visibilitychange',visibility);
    audio.onended = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    box.remove();
    school.inert = false;
    music.setSuspended(false);
    menu?.music.setSuspended(false);
    opener?.focus({preventScroll:true});
  }
  const opener = document.activeElement;
  music.setSuspended(true);
  menu?.music.setSuspended(true);
  school.inert = true;
  document.body.append(box);
  box.onclose = close;
  box.onclick = event=>{
    const button = event.target.closest('button');
    if (!button) return;
    if (button.matches('.sugar-close')) return box.close();
    if (button.hasAttribute('data-index')) return load(Number(button.dataset.index));
    const action = button.dataset.play;
    if (action==='prev' || action==='next') return load(index+(action==='prev' ? -1 : 1));
    if (action==='play') return audio.paused ? play() : audio.pause();
    if (action==='loop') audio.loop = !audio.loop;
    if (action==='menu') {
      selected = tracks[index];
      menu?.music.setTrack(selected.url,selected.id);
    }
    if (action==='like') {
      const id = tracks[index].id;
      if (likes.has(id)) likes.delete(id);
      else likes.add(id);
    }
    try { localStorage.setItem(key,JSON.stringify({likes:[...likes],menu:selected.id})); } catch {}
    sync();
  };
  slider.oninput = ()=>{ if (Number.isFinite(audio.duration)) audio.currentTime = slider.value*audio.duration; };
  audio.onloadedmetadata = audio.ontimeupdate = progress;
  audio.onplaying = audio.onpause = sync;
  audio.onended = ()=>load(index+1);
  document.addEventListener('visibilitychange',visibility);
  box.showModal();
  load(index,!muted);
  control('play').focus();
}
