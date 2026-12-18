import soundCatalog from './soundCatalog.json' with { type: 'json' };
import { sharedAudio, inputBus } from './audioMix.js';

const MAX_SFX_VOICES = 48;
const MAX_MOB_CUES = 3;
const combatGroups = new Set(['mob', 'body', 'spell']);
const buffers = new Map();
const inflight = new Map();
const warmQueue = new Set();
let warming = 0;
const lastPlayed = new Map();
const activeVoices = new Set();
let stopEpoch = 0;
let combatBus;

export function audioUrl(relPath) {
  if (!relPath) return '';
  const base = import.meta.env?.BASE_URL ?? './';
  const prefix = base.endsWith('/') ? base : `${base}/`;
  return `${prefix}${relPath.replace(/^\//, '')}`;
}

export const FLOOR_MAP_SFX = {
  1: ['stoneUp', 'stoneFire', 'stoneWater', 'stoneZap', 'stoneRock', 'corrupt', 'purify', 'fountain'],
  2: ['valveWarn', 'valve', 'coolant', 'conduct', 'furnace', 'both'],
  3: ['sigil', 'hold', 'holdFail', 'interruptRay', 'rayWarn', 'ray', 'meteorWarn', 'meteor'],
  4: ['rail', 'mushroom', 'litShroom', 'flipperWarn', 'flipper', 'luck', 'luckEnd'],
  5: ['flag', 'reverse', 'lane', 'gold', 'three', 'hole'],
  6: ['quill', 'copy', 'turnWarn', 'turn', 'paperWall', 'ink'],
};

export function sfxIdsByGroup(...groups) {
  const allow = new Set(groups);
  return Object.entries(soundCatalog.sfx)
    .filter(([, entry]) => allow.has(entry.group))
    .map(([id]) => id);
}

export function floorMobSfx(floor) {
  const prefix = `mob.${floor}.`;
  return Object.keys(soundCatalog.sfx).filter((id) => id.startsWith(prefix));
}

export function preloadSfxGroup(...groups) {
  preloadSfx(sfxIdsByGroup(...groups));
}

export function resolveSfxId(name) {
  const key = String(name || '');
  if (Object.hasOwn(soundCatalog.sfx, key)) return key;
  return soundCatalog.oldEvents?.[key] ?? null;
}

function trimStartSeconds(buffer) {
  const cap = Math.min(buffer.length, Math.floor(buffer.sampleRate * 0.045));
  const data = buffer.getChannelData(0);
  for (let i = 0; i < cap; i++) {
    if (Math.abs(data[i]) >= 0.0005) return Math.max(0, (i - 16) / buffer.sampleRate);
  }
  return 0;
}

export function loadSfxBuffer(id) {
  if (buffers.has(id)) return Promise.resolve(buffers.get(id));
  if (inflight.has(id)) return inflight.get(id);
  const entry = soundCatalog.sfx[id];
  const audio = sharedAudio();
  if (!entry || !audio?.decodeAudioData || typeof globalThis.fetch !== 'function') {
    return Promise.resolve(null);
  }
  const job = globalThis.fetch(audioUrl(entry.file))
    .then((res) => {
      if (!res.ok) throw new Error(res.statusText);
      return res.arrayBuffer();
    })
    .then((raw) => audio.decodeAudioData(raw))
    .then((decoded) => {
      const record = { buffer: decoded, start: trimStartSeconds(decoded) };
      buffers.set(id, record);
      return record;
    })
    .catch(() => null)
    .finally(() => inflight.delete(id));
  inflight.set(id, job);
  return job;
}

function releaseVoice(v, stop = false) {
  if (!v || v.done) return;
  v.done = true;
  activeVoices.delete(v);
  if (stop) {
    v.source.onended = null;
    try { v.source.stop(); } catch {}
  }
  for (const node of v.nodes) {
    try { node.disconnect(); } catch {}
  }
}

export function stopAllSfx() {
  stopEpoch += 1;
  for (const v of [...activeVoices]) releaseVoice(v, true);
  lastPlayed.clear();
  if (combatBus) {
    combatBus.gain.cancelScheduledValues(0);
    combatBus.gain.value = 1;
  }
}

function effectTarget(audio, id, entry) {
  const output = inputBus('effects') ?? audio.destination;
  if (!combatBus) {
    combatBus = audio.createGain();
    combatBus.connect(output);
  }
  const critical = entry.priority === '关键';
  if (critical && (entry.group === 'technique' || entry.group === 'boss')) {
    const now = audio.currentTime;
    combatBus.gain.cancelScheduledValues(now);
    combatBus.gain.setTargetAtTime(.42, now, .014);
    combatBus.gain.setTargetAtTime(1, now + .68, .11);
  }
  return !critical && (combatGroups.has(entry.group) || id === 'chatter') ? combatBus : output;
}

function reserveCue(mob, distance, protectedCue) {
  if (mob) {
    let count = 0, farthest;
    for (const voice of activeVoices) {
      if (!voice.mob) continue;
      count++;
      if (!farthest || voice.distance > farthest.distance) farthest = voice;
    }
    if (count >= MAX_MOB_CUES) {
      if (distance >= farthest.distance) return false;
      releaseVoice(farthest, true);
    }
  }
  if (activeVoices.size >= MAX_SFX_VOICES) {
    const oldest = [...activeVoices].find(voice => !voice.protectedCue);
    if (!oldest && !protectedCue) return false;
    releaseVoice(oldest ?? activeVoices.values().next().value, true);
  }
  return true;
}

export function playSfx(name, opts = {}) {
  const id = resolveSfxId(name);
  if (!id) return false;
  const entry = soundCatalog.sfx[id];
  const audio = sharedAudio();
  if (!entry || !audio || audio.state !== 'running') return false;

  const nowMs = globalThis.performance?.now?.() ?? Date.now();
  const record = buffers.get(id);
  if (!record) {
    const pending = loadSfxBuffer(id);
    const defer = entry.priority === '关键' || opts.defer;
    if (defer && pending) {
      const epoch = stopEpoch;
      void pending.then((decoded) => {
        const now = globalThis.performance?.now?.() ?? Date.now();
        if (epoch !== stopEpoch || !decoded || now - nowMs > 450 || audio.state !== 'running') return;
        playSfx(id, { ...opts, defer: false });
      });
      return true;
    }
    return false;
  }

  const gap = Number.isFinite(opts.gap) ? opts.gap : (entry.gap ?? 0);
  if (gap > 0) {
    const prev = lastPlayed.get(id) ?? -Infinity;
    if (nowMs - prev < gap) return true;
  }
  let atten = 1;
  let pan = 0;
  let distance = 0;
  const pos = opts.pos;
  const listener = typeof opts.listener === 'function' ? opts.listener() : opts.listener;
  if (pos && listener && Number.isFinite(pos.x) && Number.isFinite(pos.z)) {
    const dx = pos.x - (listener.x ?? 0);
    const dz = pos.z - (listener.z ?? 0);
    distance = Math.hypot(dx, dz);
    if (distance > 34) return true;
    if (distance > 5) atten = Math.max(0.18, 1 / (1 + (distance - 5) * 0.08));
    const rx = listener.rightX ?? 1;
    const rz = listener.rightZ ?? 0;
    pan = Math.max(-0.82, Math.min(0.82, (dx * rx + dz * rz) / 14));
  }

  const mob = id.startsWith('mob.');
  const protectedCue = entry.priority === '关键' || entry.group === 'technique';
  if (!reserveCue(mob, distance, protectedCue)) return true;

  try {
    const src = audio.createBufferSource();
    src.buffer = record.buffer;
    const gain = audio.createGain();
    src.connect(gain);
    const db = Number.isFinite(entry.db) ? entry.db : -9;
    const scale = (opts.vol ?? 1) * (opts.small ? 0.65 : 1) * atten * (entry.priority === '关键' ? 1.12 : 1);
    gain.gain.value = Math.min(1.6, 10 ** (db / 20) * scale);

    const nodes = [src, gain];
    let tail = gain;
    if (Math.abs(pan) > 0.03 && audio.createStereoPanner) {
      const panner = audio.createStereoPanner();
      panner.pan.value = pan;
      gain.connect(panner);
      nodes.push(panner);
      tail = panner;
    }
    tail.connect(effectTarget(audio, id, entry));

    const v = { source: src, nodes, done: false, mob, distance, protectedCue };
    src.onended = () => releaseVoice(v);
    src.start(audio.currentTime, record.start);
    activeVoices.add(v);
    lastPlayed.set(id, nowMs);
    return true;
  } catch {
    return false;
  }
}

function drainWarmQueue() {
  while (warming<3 && warmQueue.size) {
    const id=warmQueue.values().next().value;
    warmQueue.delete(id);
    if (buffers.has(id) || inflight.has(id)) continue;
    warming++;
    void loadSfxBuffer(id).finally(()=>{
      warming--;
      drainWarmQueue();
    });
  }
}

export function preloadSfx(ids) {
  if (!sharedAudio() || typeof globalThis.fetch !== 'function') return;
  for (const name of ids) {
    const id = resolveSfxId(name);
    if (id && !buffers.has(id) && !inflight.has(id)) warmQueue.add(id);
  }
  drainWarmQueue();
}

export function playUiSound(name, muted = false, opts = {}) {
  if (muted) return false;
  const audio = sharedAudio();
  if (!audio) return false;
  if (audio.state !== 'running') {
    const id = resolveSfxId(name);
    if (!id) return false;
    const epoch = stopEpoch;
    void audio.resume?.().then(() => {
      if (epoch !== stopEpoch) return;
      if (!playSfx(id, opts)) {
        void loadSfxBuffer(id).then(() => {
          if (epoch === stopEpoch) playSfx(id, { ...opts, defer: false });
        });
      }
    }).catch(() => {});
    return true;
  }
  if (playSfx(name, opts)) return true;
  const id = resolveSfxId(name);
  if (!id) return false;
  const epoch = stopEpoch;
  void loadSfxBuffer(id).then(() => {
    if (epoch === stopEpoch) playSfx(id, { ...opts, defer: false });
  });
  return true;
}

export const sfxCount = () => Object.keys(soundCatalog.sfx).length;

export function bookSoundPlayer() {
  const playing=new Set();
  let epoch=0;
  function stop() {
    epoch++;
    for (const source of playing) source.stop();
    playing.clear();
  }
  async function prepare(move) {
    const audio=sharedAudio();
    if (!audio) return null;
    const ticket=epoch;
    if (audio.state!=='running') await audio.resume();
    const ids=[move.cue,move.impact].map(resolveSfxId).filter(Boolean);
    const records=await Promise.all(ids.map(loadSfxBuffer));
    if (ticket!==epoch || !records[0]) return null;
    return ()=>{
      if (ticket!==epoch) return;
      const now=audio.currentTime;
      function play(index,offset) {
        const record=records[index];
        if (!record) return;
        const entry=soundCatalog.sfx[ids[index]];
        const source=audio.createBufferSource();
        const level=audio.createGain();
        source.buffer=record.buffer;
        level.gain.value=10**((entry.db??-9)/20)*(entry.priority==='关键'?1.12:1);
        source.connect(level);
        level.connect(inputBus('effects'));
        source.onended=()=>{
          playing.delete(source);
          source.disconnect();
          level.disconnect();
        };
        playing.add(source);
        source.start(now+offset,record.start);
      }
      play(0,0);
      const repeats=move.skill?.pattern==='trail'?3:(move.repeat??1);
      for (let index=0;index<repeats;index++) {
        play(1,move.wind+(move.flight??0)+index*(move.gap??.22));
      }
    };
  }
  return {prepare,stop};
}
