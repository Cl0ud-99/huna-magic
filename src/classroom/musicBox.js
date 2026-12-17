import theme from './menu/assembly.mp3';
import rollcall from './rollcall.mp3';
import soundCatalog from '../soundCatalog.json' with { type: 'json' };
import { audioUrl, playUiSound } from '../soundBank.js';
import { sticker } from '../ui/stickers.js';
import { routeMedia } from '../audioMix.js';
import { getSetting, onSettingsChange, setSetting } from '../settings.js';

const ALBUM_LABEL = { campus: '校园', A: '卡通管弦', B: '街机电子', C: '国风游园' };
const SLOT_COVERS = {
  '01': 'star',
  '02': 'supply',
  '03': 'book',
  '04': 'mobility',
  '05': 'haste',
  '06': 'settings',
  '07': 'enemy',
  '08': 'fire',
  '09': 'music',
  '10': 'bell',
  '11': 'guide',
  '12': 'trophy',
  '13': 'heart',
  '14': 'rescue',
};
const ALBUM_TINTS = {
  A: ['#aee47e', '#ffa4ba', '#aba0f8', '#7fdcf2', '#ffe178', '#9fbcff', '#ff9e7d', '#ffb970', '#ff94cc', '#81eaf8', '#9ce6cb', '#ffd66e', '#ffb194', '#b5c6f0'],
  B: ['#7ee8fa', '#b39cff', '#ff8bd1', '#74f2ce', '#ffe46b', '#86c5ff', '#ff859d', '#ffae63', '#e68aff', '#63f0e8', '#a0e77d', '#ffd452', '#95f5b8', '#9bb0f5'],
  C: ['#ffac8b', '#ffd782', '#9fe0c0', '#f7b2d9', '#f5c782', '#9cc6f0', '#ff8f7d', '#f5b376', '#ff9cbb', '#95e2e8', '#b7dba3', '#ffcf6e', '#ffa89e', '#b9b8ea'],
};

function trackVisual(entry) {
  if (entry.id === 'assembly') return { cover: 'hat', tint: '#ffbb76' };
  if (entry.id === 'multiverse') return { cover: 'plane', tint: '#ff7399' };
  if (entry.id === 'rollcall') return { cover: 'group', tint: '#80e0ca' };
  const slotNum = Math.max(1, Number(entry.slot || 1)) - 1;
  const palette = ALBUM_TINTS[entry.album] || ALBUM_TINTS.A;
  return {
    cover: SLOT_COVERS[entry.slot] || 'music',
    tint: palette[slotNum % palette.length],
  };
}

const tracks = soundCatalog.music.map((entry) => {
  const { cover, tint } = trackVisual(entry);
  return {
    id: entry.id,
    album: entry.album || (entry.id === 'assembly' || entry.id === 'rollcall' ? 'campus' : entry.id[0]),
    slot: entry.slot || (entry.id.length === 3 ? entry.id.slice(1) : null),
    name: entry.title,
    scene: entry.scene,
    category: entry.category,
    bpm: entry.bpm,
    duration: entry.duration,
    loop: entry.loop,
    loopStart: entry.loopStart ?? 0,
    url: entry.id === 'assembly' ? theme : entry.id === 'rollcall' ? rollcall : audioUrl(entry.file),
    cover,
    tint,
  };
});

const key = 'huna.turntable.v1';
let saved;
try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
const validIds = new Set(tracks.map((t) => t.id));
const likes = new Set(Array.isArray(saved?.likes) ? saved.likes.filter((id) => validIds.has(id)) : []);
let pinned = tracks.find((track) => track.id === saved?.menu && track.loop);
const multiverse = tracks.find(track => track.id === 'multiverse');

export const allTracks = () => tracks;
export const menuTrack = (scene) => pinned ?? (scene === 'B' ? multiverse : tracks[0]);

function clock(time) {
  if (!Number.isFinite(time) || time < 0) return '0:00';
  return `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`;
}

export function showMusicBox(school, music, menu, muted, setMuted, ambient) {
  const albums = soundCatalog.albums || [
    { id: 'A', name: '卡通管弦' },
    { id: 'B', name: '街机电子' },
    { id: 'C', name: '国风游园' },
  ];
  const currentAlbum = () => {
    const a = getSetting('musicAlbum');
    return a === 'B' || a === 'C' ? a : 'A';
  };

  const box = document.createElement('dialog');
  box.className = 'hm-player';
  box.setAttribute('aria-label', '音乐盒');
  box.innerHTML = `<button class="sugar-close" aria-label="关闭">×</button>
    <div class="player-stage">
      <div class="player-deck-stage">
        <div class="player-deck">
          <div class="player-disc"><div></div></div><div class="player-arm"></div>
          <span>♪</span><span>♫</span>
        </div>
      </div>
      <div class="player-side">
        <div class="player-meta"><span class="player-album-tag"></span><span class="player-tag"></span><span class="player-bpm"></span></div>
        <h2></h2>
        <p class="player-scene"></p>
        <div class="player-slider"><time></time><input aria-label="播放进度" type="range" min="0" max="1" step="0.001" value="0"><time></time></div>
        <div class="player-buttons">
          <button data-play="loop" title="单曲循环" aria-label="单曲循环">↻</button>
          <button data-play="prev" aria-label="上一首">◀</button>
          <button data-play="play" aria-label="播放"></button>
          <button data-play="next" aria-label="下一首">▶</button>
          <button data-play="like" title="收藏" aria-label="收藏">${sticker('heart')}</button>
        </div>
        <button data-play="menu"></button>
      </div>
    </div>
    <div class="player-playlist">
      <div class="player-global">
        <span class="player-global-label">全局战斗配乐</span>
        <div class="player-albums" role="radiogroup" aria-label="全局战斗配乐风格">
          ${albums.map((a) => `<button type="button" role="radio" data-album="${a.id}" aria-checked="false">${a.name}</button>`).join('')}
        </div>
      </div>
      <div class="player-tabs" role="tablist" aria-label="曲目筛选">
        <button type="button" role="tab" data-tab="suite" aria-selected="true">本套 <b data-count="suite">17</b></button>
        <button type="button" role="tab" data-tab="all" aria-selected="false">全部 <b data-count="all">${tracks.length}</b></button>
        <button type="button" role="tab" data-tab="fav" aria-selected="false">收藏 <b data-count="fav">${likes.size}</b></button>
      </div>
      <div class="player-list-wrap" data-top="false" data-more="false"><div class="player-list" role="listbox" aria-label="曲目列表"></div></div>
    </div>`;

  const audio = new Audio();
  audio.volume = 0.42;
  const find = (selector) => box.querySelector(selector);
  const control = (action) => find(`[data-play="${action}"]`);
  const slider = find('input');
  const times = box.querySelectorAll('time');
  const listWrap = find('.player-list-wrap');
  const listEl = find('.player-list');

  const foyer = school.querySelector('#foyer');
  const selected = () => menuTrack(foyer?.dataset.scene);
  let index = foyer && !foyer.hidden ? tracks.indexOf(selected()) : 1;
  let tab = 'suite';
  let resume = false;

  function syncScrollEdges() {
    const maxScroll = listEl.scrollHeight - listEl.clientHeight;
    listWrap.dataset.top = String(listEl.scrollTop > 4);
    listWrap.dataset.more = String(maxScroll > 4 && listEl.scrollTop < maxScroll - 4);
  }

  const suiteTracks = () => {
    const alb = currentAlbum();
    return tracks.filter((t) => t.album === 'campus' || t.album === alb);
  };
  const visibleTracks = () => (
    tab === 'fav' ? tracks.filter((t) => likes.has(t.id))
      : tab === 'all' ? tracks
      : suiteTracks()
  );

  function saveState() {
    try { localStorage.setItem(key, JSON.stringify({ likes: [...likes], menu: pinned?.id })); } catch {}
  }

  function renderPlaylist() {
    const alb = currentAlbum();
    find('[data-count="suite"]').textContent = String(suiteTracks().length);
    find('[data-count="all"]').textContent = String(tracks.length);
    find('[data-count="fav"]').textContent = String(likes.size);
    for (const btn of box.querySelectorAll('[data-album]')) {
      btn.setAttribute('aria-checked', String(btn.dataset.album === alb));
    }
    for (const btn of box.querySelectorAll('[data-tab]')) {
      btn.setAttribute('aria-selected', String(btn.dataset.tab === tab));
    }

    const visible = visibleTracks();
    if (!visible.length) {
      listEl.innerHTML = `<div class="player-empty">还没有收藏的曲目<br><small>点击心形按钮收藏喜欢的配乐</small></div>`;
      requestAnimationFrame(syncScrollEdges);
      return;
    }

    const currentId = tracks[index].id;
    listEl.innerHTML = visible.map((track, pos) => {
      const active = track.id === currentId;
      const liked = likes.has(track.id);
      const isMenuBgm = selected() === track;
      const badge = isMenuBgm ? ' <em class="player-badge">菜单</em>' : '';
      const albumLabel = ALBUM_LABEL[track.album] || track.album;
      const sub = (tab === 'suite'
        ? [track.category, track.scene]
        : albumLabel === track.category
          ? [albumLabel, track.scene]
          : [albumLabel, track.category, track.scene]
      ).filter(Boolean).join(' · ');
      return `<div class="player-row${active ? ' active' : ''}" data-row="${track.id}">
        <button type="button" class="player-pick" data-track="${track.id}" aria-selected="${active}">
          <span class="player-num">${active ? '♪' : String(pos + 1).padStart(2, '0')}</span>
          <span class="player-info"><b>${track.name}${badge}</b><small>${sub}</small></span>
          <span class="player-dur">${clock(track.duration)}</span>
        </button>
        <button type="button" class="player-fav" data-fav="${track.id}" aria-pressed="${liked}" title="${liked ? '取消收藏' : '收藏'}" aria-label="${liked ? '取消收藏' : '收藏'} ${track.name}">${sticker('heart')}</button>
      </div>`;
    }).join('');
    requestAnimationFrame(syncScrollEdges);
  }

  function sync() {
    const track = tracks[index];
    const playing = !audio.paused && !audio.ended;
    box.classList.toggle('playing', playing);
    control('play').textContent = playing ? 'Ⅱ' : '▶';
    control('play').setAttribute('aria-label', playing ? '暂停' : '播放');
    control('loop').setAttribute('aria-pressed', String(audio.loop));
    control('like').setAttribute('aria-pressed', String(likes.has(track.id)));

    const alb = currentAlbum();
    for (const btn of box.querySelectorAll('[data-album]')) {
      btn.setAttribute('aria-checked', String(btn.dataset.album === alb));
    }

    const menuBtn = control('menu');
    if (!track.loop) {
      menuBtn.textContent = '结算短曲（不可循环）';
      menuBtn.disabled = true;
    } else if (pinned === track) {
      menuBtn.textContent = '恢复跟随主题';
      menuBtn.disabled = false;
    } else if (selected() === track) {
      menuBtn.textContent = '✓ 跟随菜单主题';
      menuBtn.disabled = true;
    } else {
      menuBtn.textContent = '设为菜单配乐';
      menuBtn.disabled = false;
    }

    const albumLabel = ALBUM_LABEL[track.album] || track.album;
    const albTag = find('.player-album-tag');
    albTag.textContent = albumLabel;
    albTag.dataset.alb = track.album;
    const catTag = find('.player-tag');
    catTag.textContent = track.category;
    catTag.hidden = !track.category || track.category === albumLabel;
    find('.player-bpm').textContent = `${track.bpm} BPM`;
    find('.player-scene').textContent = track.scene;

    const visible = visibleTracks();
    const posById = new Map(visible.map((t, i) => [t.id, i + 1]));
    for (const row of listEl.querySelectorAll('[data-row]')) {
      const id = row.dataset.row;
      const active = id === track.id;
      const liked = likes.has(id);
      row.classList.toggle('active', active);
      row.querySelector('.player-pick')?.setAttribute('aria-selected', String(active));
      const num = row.querySelector('.player-num');
      if (num) num.textContent = active ? '♪' : String(posById.get(id) || '').padStart(2, '0');
      row.querySelector('.player-fav')?.setAttribute('aria-pressed', String(liked));
    }
    find('[data-count="fav"]').textContent = String(likes.size);
  }

  function play() {
    if (muted) {
      muted = false;
      if (menu) menu.updateSound(false);
      else setMuted(false);
    }
    audio.play().catch((error) => {
      if (error.name !== 'AbortError') find('h2').textContent = '播放失败，再试一次';
    });
  }

  function progress() {
    const total = Number.isFinite(audio.duration) ? audio.duration : tracks[index].duration;
    times[0].textContent = clock(audio.currentTime);
    times[1].textContent = clock(total);
    slider.value = total > 0 ? audio.currentTime / total : 0;
  }

  function load(next, auto = true) {
    index = ((next % tracks.length) + tracks.length) % tracks.length;
    const track = tracks[index];
    audio.src = track.url;
    routeMedia(audio, track.id, 'music', audio.volume);
    box.style.setProperty('--tint', track.tint);
    find('.player-disc div').innerHTML = sticker(track.cover);
    find('h2').textContent = track.name;
    sync();
    progress();
    find(`[data-row="${track.id}"]`)?.scrollIntoView({ block: 'nearest' });
    if (auto) play();
  }

  function step(delta) {
    const pool = visibleTracks();
    const list = pool.length ? pool : tracks;
    const cur = list.indexOf(tracks[index]);
    const targetTrack = cur < 0 ? list[0] : list[(cur + delta + list.length) % list.length];
    load(tracks.indexOf(targetTrack));
  }

  function toggleLike(id) {
    if (likes.has(id)) likes.delete(id);
    else likes.add(id);
    saveState();
    playUiSound('select', muted);
    if (tab === 'fav') renderPlaylist();
    sync();
  }

  function chooseAlbum(nextAlbum) {
    if (!['A', 'B', 'C'].includes(nextAlbum)) return;
    setSetting('musicAlbum', nextAlbum);
    playUiSound('select', muted);
    const cur = tracks[index];
    if (cur.slot) {
      const siblingIdx = tracks.findIndex((t) => t.id === `${nextAlbum}${cur.slot}`);
      if (siblingIdx >= 0 && siblingIdx !== index) {
        const keepPlaying = !audio.paused && !audio.ended;
        renderPlaylist();
        load(siblingIdx, keepPlaying || !muted);
        return;
      }
    }
    renderPlaylist();
    sync();
  }

  function visibility() {
    if (document.hidden) {
      resume = !audio.paused;
      audio.pause();
    } else if (resume) {
      play();
    }
  }

  const offSettings = onSettingsChange(() => {
    renderPlaylist();
    sync();
  });

  function close() {
    offSettings();
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('resize', syncScrollEdges);
    audio.onended = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    box.remove();
    school.inert = false;
    music.setSuspended(false);
    menu?.music.setSuspended(false);
    ambient?.setSuspended(false);
    opener?.focus({ preventScroll: true });
  }

  const opener = document.activeElement;
  music.setSuspended(true);
  menu?.music.setSuspended(true);
  ambient?.setSuspended(true);
  school.inert = true;
  document.body.append(box);
  renderPlaylist();
  box.onclose = close;

  box.onclick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.matches('.sugar-close')) {
      playUiSound('back', muted);
      return box.close();
    }
    if (button.dataset.album) {
      return chooseAlbum(button.dataset.album);
    }
    if (button.dataset.tab) {
      tab = button.dataset.tab;
      listEl.scrollTop = 0;
      playUiSound('page', muted);
      renderPlaylist();
      sync();
      return;
    }
    if (button.dataset.track) {
      const targetIdx = tracks.findIndex((t) => t.id === button.dataset.track);
      if (targetIdx >= 0) load(targetIdx);
      return;
    }
    if (button.dataset.fav) {
      return toggleLike(button.dataset.fav);
    }
    const action = button.dataset.play;
    if (!action) return;
    if (action === 'prev' || action === 'next') return step(action === 'prev' ? -1 : 1);
    if (action === 'play') return audio.paused ? play() : audio.pause();
    if (action === 'loop') {
      audio.loop = !audio.loop;
      playUiSound(audio.loop ? 'switchOn' : 'switchOff', muted);
    } else if (action === 'menu' && tracks[index].loop) {
      pinned = pinned === tracks[index] ? undefined : tracks[index];
      menu?.refreshMusic();
      saveState();
      playUiSound('select', muted);
      renderPlaylist();
    } else if (action === 'like') {
      return toggleLike(tracks[index].id);
    }
    sync();
  };

  slider.oninput = () => {
    const total = Number.isFinite(audio.duration) ? audio.duration : tracks[index].duration;
    if (total > 0) audio.currentTime = slider.value * total;
  };
  audio.onloadedmetadata = audio.ontimeupdate = progress;
  audio.onplaying = audio.onpause = sync;
  audio.onended = () => step(1);
  listEl.addEventListener('scroll', syncScrollEdges, { passive: true });
  window.addEventListener('resize', syncScrollEdges);
  document.addEventListener('visibilitychange', visibility);
  box.showModal();
  load(index, !muted);
  requestAnimationFrame(syncScrollEdges);
  control('play').focus();
}
