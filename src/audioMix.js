import loudness from './classroom/loudness.json' with { type:'json' };

const key = 'huna.audio.v1';
export const defaults = {master:85, music:80, effects:85, voice:100};
const levels = {...defaults};
const buses = {};
const sources = new WeakMap();
const speaking = new Set();
let context, effects, analyser, bins;

try {
  const saved = JSON.parse(localStorage.getItem(key));
  for (const channel of Object.keys(defaults)) {
    if (Number.isInteger(saved?.[channel]) && saved[channel]>=0 && saved[channel]<=100) levels[channel] = saved[channel];
  }
} catch {}

export const mixLevels = ()=>({...levels});
export function setLevel(channel,value) {
  if (!Object.hasOwn(defaults,channel) || !Number.isFinite(value)) return;
  levels[channel] = Math.max(0,Math.min(100,Math.round(value)));
  buses[channel]?.gain.setTargetAtTime(levels[channel]/100,context.currentTime,.012);
  try { localStorage.setItem(key,JSON.stringify(levels)); } catch {}
}

export function sharedAudio() {
  if (context) return context;
  const AudioCtor = globalThis.window?.AudioContext ?? globalThis.window?.webkitAudioContext;
  if (!AudioCtor) return null;
  let audio;
  try { audio = new AudioCtor(); } catch { return null; }
  let output = audio.destination;
  if (audio.createDynamicsCompressor) {
    const limiter = audio.createDynamicsCompressor();
    limiter.threshold.value = -4;
    limiter.knee.value = 2;
    limiter.ratio.value = 20;
    limiter.attack.value = .002;
    limiter.release.value = .15;
    limiter.connect(output);
    output = limiter;
  }
  for (const channel of Object.keys(defaults)) {
    const volume = audio.createGain();
    volume.gain.value = levels[channel]/100;
    volume.connect(channel==='master' ? output : buses.master);
    buses[channel] = volume;
  }
  effects = audio.createGain();
  effects.connect(buses.effects);
  context = audio;
  return audio;
}

export function inputBus(channel) {
  return channel==='effects' ? effects : buses[channel];
}

export function clipGain(id,channel,volume) {
  const measured = loudness[id];
  if (!measured) return 1;
  const [integrated,peak] = measured;
  const target = channel==='music' ? -26.5 : -23;
  const correction = integrated===null ? -6-peak : Math.min(target-integrated,-1.5-peak);
  return 10**(correction/20)/volume;
}

export function routeMedia(track,id,channel='voice',volume=.64) {
  const audio = sharedAudio();
  if (!audio?.createMediaElementSource) return;
  if (audio.state==='suspended') audio.resume().catch(()=>{});
  let trim = sources.get(track);
  if (!trim) {
    trim = audio.createGain();
    audio.createMediaElementSource(track).connect(trim).connect(inputBus(channel));
    sources.set(track,trim);
    if (channel==='voice') {
      const duck = active=>{
        if (active) speaking.add(track);
        else speaking.delete(track);
        effects.gain.setTargetAtTime(speaking.size ? .56 : 1,audio.currentTime,active ? .025 : .12);
      };
      track.addEventListener('playing',()=>duck(true));
      for (const event of ['pause','ended','error','emptied']) track.addEventListener(event,()=>duck(false));
    }
  }
  trim.gain.value = clipGain(id,channel,volume);
}

export function musicEnergy() {
  if (!context || context.state !== 'running' || !buses.music || !context.createAnalyser) return 0;
  if (!analyser) {
    analyser = context.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.82;
    bins = new Uint8Array(analyser.frequencyBinCount);
    buses.music.connect(analyser);
  }
  analyser.getByteFrequencyData(bins);
  let sum = 0;
  for (let i = 1; i <= 14; i++) sum += bins[i];
  return Math.min(1, sum / (14 * 255 * 0.72));
}
