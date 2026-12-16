import soundCatalog from './soundCatalog.json' with { type: 'json' };
import { sharedAudio, inputBus, clipGain } from './audioMix.js';
import { getSetting, onSettingsChange } from './settings.js';
import { audioUrl } from './soundBank.js';

const airBuffers = new Map();
const bgmBuffers = new Map();
const FLOOR_HOME_BOSS_SLOT = { 5: '07', 4: '08', 6: '09', 2: '10', 3: '11', 1: '12' };
const FLOOR_HOME_BOSS_INTRO = { 5: 'intro1', 4: 'intro2', 6: 'intro3', 2: 'intro4', 3: 'intro5', 1: 'intro6' };

export function activeAlbum() {
  const album = getSetting('musicAlbum');
  return album === 'B' || album === 'C' ? album : 'A';
}

export function floorMusicId(floor, album = activeAlbum()) {
  const slot = soundCatalog.floorSlot?.[String(floor)] ?? soundCatalog.floorMusic[String(floor)]?.slice(1) ?? '01';
  return `${album}${slot}`;
}

export function floorAirId(floor) {
  return soundCatalog.floorAir[String(floor)] ?? 'amb.terrace';
}

export function bossMusicId(boss, album = activeAlbum()) {
  const look = boss?.look;
  const slot = (look && (soundCatalog.bossSlot?.[look] ?? soundCatalog.bossMusic[look]?.slice(1)))
    || (boss?.home && FLOOR_HOME_BOSS_SLOT[boss.home])
    || '12';
  return `${album}${slot}`;
}

export function resultMusicId(result, album = activeAlbum()) {
  return `${album}${result === 'VICTORY' ? '13' : '14'}`;
}

export function bossIntroId(boss) {
  const look = boss?.look;
  if (look && soundCatalog.bossIntro[look]) return soundCatalog.bossIntro[look];
  if (boss?.home && FLOOR_HOME_BOSS_INTRO[boss.home]) return FLOOR_HOME_BOSS_INTRO[boss.home];
  return 'intro6';
}

function decodeOnce(cache, key, relPath) {
  if (cache.has(key)) return Promise.resolve(cache.get(key));
  const audio = sharedAudio();
  if (!relPath || !audio?.decodeAudioData || typeof globalThis.fetch !== 'function') return Promise.resolve(null);
  return globalThis.fetch(audioUrl(relPath))
    .then((res) => {
      if (!res.ok) throw new Error(res.statusText);
      return res.arrayBuffer();
    })
    .then((raw) => audio.decodeAudioData(raw))
    .then((buf) => {
      cache.set(key, buf);
      return buf;
    })
    .catch(() => null);
}

export function createAmbientPlayer({ level = 1 } = {}) {
  let targetId = null;
  let activeId = null;
  let muted = false;
  let suspended = false;
  let ducked = false;
  let current = null;
  let token = 0;
  let watched = false;

  const isAudible = () => !!targetId && !muted && !suspended && !document.hidden;
  const targetGain = (id) => {
    const entry = soundCatalog.air[id];
    const db = entry?.db ?? -16;
    return Math.min(1.2, 10 ** (db / 20) * level * (ducked ? 0.52 : 1));
  };

  function fadeOut(handle, fade = 0.5) {
    if (!handle) return;
    const { audio, source, gain } = handle;
    const now = audio.currentTime;
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0, now + fade);
      source.stop(now + fade + 0.03);
    } catch {}
  }

  async function start(id) {
    const myToken = ++token;
    const entry = soundCatalog.air[id];
    if (!entry) return;
    const audio = sharedAudio();
    if (!audio) return;
    if (!watched) {
      watched = true;
      audio.addEventListener('statechange', () => { if (audio.state === 'running') sync(); });
    }
    if (audio.state !== 'running') {
      audio.resume().catch(() => {});
      if (audio.state !== 'running') return;
    }
    const buf = await decodeOnce(airBuffers, id, entry.file);
    if (!buf || myToken !== token || !isAudible() || targetId !== id) return;
    if (audio.state !== 'running') return;

    if (current) fadeOut(current, 0.5);
    const now = audio.currentTime;
    const source = audio.createBufferSource();
    source.buffer = buf;
    source.loop = true;
    const trim = Math.min(0.05, buf.duration * 0.08);
    source.loopStart = trim;
    source.loopEnd = Math.max(trim + 0.1, buf.duration - trim);

    const gain = audio.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(targetGain(id), now + 0.5);
    source.connect(gain);
    gain.connect(inputBus('effects') ?? audio.destination);
    source.start(now, trim);

    activeId = id;
    current = { audio, source, gain, id };
  }

  function sync() {
    if (!isAudible()) {
      token++;
      if (current) {
        fadeOut(current, muted ? 0.08 : 0.45);
        current = null;
        activeId = null;
      }
      return;
    }
    if (current && activeId === targetId) {
      const now = current.audio.currentTime;
      current.gain.gain.setTargetAtTime(targetGain(targetId), now, 0.12);
      return;
    }
    void start(targetId);
  }

  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', sync);

  return {
    setScene(id) {
      const next = id && soundCatalog.air[id] ? id : null;
      if (next === targetId && (!!current || !next)) return;
      targetId = next;
      sync();
    },
    setMuted(value) {
      muted = !!value;
      sync();
    },
    setSuspended(value) {
      suspended = !!value;
      sync();
    },
    setDucked(value) {
      if (ducked === !!value) return;
      ducked = !!value;
      if (current) {
        current.gain.gain.setTargetAtTime(targetGain(current.id), current.audio.currentTime, ducked ? 0.06 : 0.18);
      }
    },
  };
}

export function createBattleMusic({ level = 0.36 } = {}) {
  const catalogById = new Map(soundCatalog.music.map((m) => [m.id, m]));
  let trackId = null;
  let muted = false;
  let ducked = false;
  let suspended = false;
  let offset = 0;
  let startedAt = 0;
  let current = null;
  let token = 0;
  let watched = false;

  const isAudible = () => !!trackId && !muted && !suspended && !document.hidden;
  const volLevel = () => (ducked ? level * 0.42 : level);

  function stopSource(fade = 0.3) {
    if (!current) return;
    const { audio, source, fader, loop } = current;
    const now = audio.currentTime;
    if (loop && source.buffer?.duration) {
      offset = (now - startedAt) % source.buffer.duration;
    }
    try {
      fader.gain.cancelScheduledValues(now);
      fader.gain.setValueAtTime(fader.gain.value, now);
      fader.gain.setTargetAtTime(0, now, Math.max(0.01, fade / 4));
      source.stop(now + fade + 0.03);
    } catch {}
    current = null;
  }

  async function start(id) {
    const myToken = ++token;
    const entry = catalogById.get(id);
    if (!entry?.file) return;
    const audio = sharedAudio();
    if (!audio) return;
    if (!watched) {
      watched = true;
      audio.addEventListener('statechange', () => { if (audio.state === 'running') sync(); });
    }
    if (audio.state !== 'running') {
      audio.resume().catch(() => {});
      if (audio.state !== 'running') return;
    }
    const buf = await decodeOnce(bgmBuffers, id, entry.file);
    if (!buf || myToken !== token || !isAudible() || trackId !== id) return;
    if (audio.state !== 'running') return;

    stopSource(entry.loop ? 0.45 : 0.12);

    const now = audio.currentTime;
    const trim = audio.createGain();
    trim.gain.value = clipGain(id, 'music', level);
    const fader = audio.createGain();
    const fadeIn = entry.loop ? 0.45 : 0.06;
    fader.gain.setValueAtTime(0, now);
    fader.gain.linearRampToValueAtTime(volLevel(), now + fadeIn);

    const source = audio.createBufferSource();
    source.buffer = buf;
    source.loop = Boolean(entry.loop);
    const playOffset = entry.loop ? (offset % buf.duration) : 0;
    source.connect(fader);
    fader.connect(trim);
    trim.connect(inputBus('music') ?? audio.destination);
    source.start(now, playOffset);
    startedAt = now - playOffset;

    const handle = { audio, source, fader, id, loop: source.loop };
    current = handle;
    if (!source.loop) {
      source.onended = () => {
        if (current === handle) current = null;
      };
    }
  }

  function sync() {
    if (!isAudible()) {
      token++;
      stopSource(muted ? 0.03 : 0.28);
      return;
    }
    if (current && current.id === trackId) return;
    void start(trackId);
  }

  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', sync);

  const api = {
    setTrack(id) {
      const next = id && catalogById.get(id)?.file ? id : null;
      if (!next) { this.stop(); return; }
      if (next === trackId && current) return;
      trackId = next;
      offset = 0;
      sync();
    },
    stop(fade = 0.35) {
      token++;
      trackId = null;
      offset = 0;
      stopSource(fade);
    },
    setMuted(value) {
      muted = !!value;
      sync();
    },
    setSuspended(value) {
      suspended = !!value;
      sync();
    },
    setDucked(value) {
      if (ducked === !!value) return;
      ducked = !!value;
      if (current) {
        current.fader.gain.setTargetAtTime(volLevel(), current.audio.currentTime, ducked ? 0.03 : 0.14);
      }
    },
  };

  onSettingsChange((s) => {
    const match = trackId?.match(/^([ABC])(\d\d)$/);
    if (match && s.musicAlbum && s.musicAlbum !== match[1]) {
      api.setTrack(`${s.musicAlbum}${match[2]}`);
    }
  });

  return api;
}
