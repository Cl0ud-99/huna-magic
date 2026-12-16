import { sharedAudio, inputBus } from './audioMix.js';
import { playSfx, preloadSfx, preloadSfxGroup, stopAllSfx } from './soundBank.js';

const CORE_SFX = [
  'select', 'fire.cast', 'water.cast', 'lightning.cast', 'rock.cast',
  'fire.hit', 'water.hit', 'lightning.hit', 'rock.hit', 'blast', 'dash', 'land',
  'hurt', 'allyHit', 'foeHit', 'poof', 'target', 'portal', 'win', 'lose',
  'clear', 'count', 'go', 'deal',
  'fire.slot', 'water.slot', 'lightning.slot', 'rock.slot', 'prepare',
];
const PRESETS = {
  fire:[260,110], fireball:[130,65], water:[520,210], splash:[440,180], zap:[1200,140], rock:[170,60],
  anvil:[125,50], anvil100t:[720,180], ice:[600,1500], steam:[230,90], laser:[150,390], magnet:[90,42],
  whistle:[850,180], boing:[170,530], baa:[180,105], cluck:[620,250], boom:[100,38], fuse:[950,1150],
  warn:[420,860], whoosh:[580,100], harp:[420,1100], ding:[780,1200], victory:[460,920], defeat:[340,95],
  fizzle:[280,80], throw:[340,180], thud:[120,45], splat:[260,95], clang:[700,240], charge:[180,370],
  bonk:[240,80], poof:[320,120], portal:[180,760], overload:[880,90], burn:[320,110],
};
const MAX_VOICES = 48, MASTER_VOLUME = 0.68;
const VOICES = {
  player:{base:185,rate:1,f1:760,f2:1450}, ahdai:{base:265,rate:0.78,f1:980,f2:2050}, ayan:{base:225,rate:1.18,f1:900,f2:1820}, ayuan:{base:300,rate:1.32,f1:1080,f2:2240}, dean:{base:128,rate:1.22,f1:590,f2:1180},
  sheep:{base:145,rate:1,f1:690,f2:1120}, chicken:{base:330,rate:0.82,f1:1050,f2:2250},
};
const VOWELS = [[0.78,1.42],[1.08,0.86],[1.38,1.14],[0.92,1.72],[1.22,1.32],[0.68,0.96]];

export function createAudio(stopSpeech) {
  let ac = null, master = null, comp = null, noiseBuffer = null, muted = false, unlocked = false, pendingUnlock = null;
  let preloaded = false, listener = null;
  const active = new Set(), last = new Map();
  const stats = { sounds:0, voicesCreated:0, voicesStolen:0, throttled:0, ignoredBeforeUnlock:0, stopped:0 };
  const ready = () => !!(ac && unlocked && ac.state === 'running' && !muted);
  function warmCore() {
    if (preloaded) return;
    preloaded = true;
    preloadSfx(CORE_SFX);
    preloadSfxGroup('spell', 'team', 'body', 'end');
    preloadSfx(['appear', 'backup', 'foeHit', 'poof', 'guard', 'fuse', 'killChain',
      'rear', 'hook', 'reeled', 'chant', 'ritual', 'eliteRage', 'eliteJump', 'eliteFall', 'portal']);
  }

  function initAudio() {
    if (ac) return true;
    try {
      const ctx = sharedAudio();
      if (!ctx) return false;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -20; compressor.knee.value = 16; compressor.ratio.value = 8;
      compressor.attack.value = 0.004; compressor.release.value = 0.16;
      const output = ctx.createGain(); output.gain.value = muted ? 0 : MASTER_VOLUME;
      compressor.connect(output); output.connect(inputBus('effects'));
      const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * 0.5)), ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      ac = ctx; comp = compressor; master = output; noiseBuffer = buffer;
      return true;
    } catch { return false; }
  }

  function unlock() {
    if (!initAudio()) return Promise.resolve(false);
    if (ac.state === 'running') { unlocked = true; warmCore(); return Promise.resolve(true); }
    if (pendingUnlock) return pendingUnlock;
    try {
      const attempt = Promise.resolve(ac.resume()).then(() => {
        unlocked = ac.state === 'running';
        if (unlocked) warmCore();
        return unlocked;
      }, () => { unlocked = false; return false; });
      pendingUnlock = attempt;
      attempt.then(() => { if (pendingUnlock === attempt) pendingUnlock = null; });
      return attempt;
    } catch { unlocked = false; return Promise.resolve(false); }
  }
  if (typeof window !== 'undefined') {
    const onGesture = () => { void unlock(); };
    window.addEventListener('pointerdown', onGesture, { passive:true });
    window.addEventListener('keydown', onGesture);
  }

  function releaseVoice(v, stop = false) {
    if (!v || v.done) return;
    v.done = true; active.delete(v);
    if (stop) for (const src of v.sources) { src.onended = null; try { src.stop(); } catch {} }
    for (const node of v.nodes) try { node.disconnect(); } catch {}
  }
  function reserveVoice() {
    if (!ready()) return null;
    if (active.size >= MAX_VOICES) { releaseVoice(active.values().next().value, true); stats.voicesStolen++; }
    const v = { nodes:[], sources:[], done:false };
    active.add(v); stats.voicesCreated++; return v;
  }
  function add(v, node) { v.nodes.push(node); return node; }
  function finishSource(v, src, startAt, stopAt) {
    v.sources.push(src); src.onended = () => releaseVoice(v);
    src.start(startAt); src.stop(stopAt);
  }
  function envelope(g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  function tone(f0, f1, duration, o = {}) {
    if (!ready()) return false;
    duration = Math.max(0.035, Math.min(2, Number(duration) || 0.2));
    const v = reserveVoice(); if (!v) return false;
    const t = ac.currentTime + Math.max(0, Number(o.delay) || 0), end = t + duration;
    try {
      const osc = add(v, ac.createOscillator()), filter = add(v, ac.createBiquadFilter()), gain = add(v, ac.createGain());
      osc.type = o.type || 'sawtooth';
      osc.frequency.setValueAtTime(Math.max(25, f0), t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, f1), end);
      filter.type = o.filter || 'lowpass'; filter.frequency.setValueAtTime(o.cutoff || 3200, t); filter.Q.value = o.q || 0.8;
      envelope(gain, t, o.vol ?? 0.09, o.attack ?? 0.008, duration);
      osc.connect(filter); filter.connect(gain); gain.connect(comp);
      finishSource(v, osc, t, end + 0.045); return true;
    } catch { releaseVoice(v, true); return false; }
  }
  function hiss(duration = 0.16, o = {}) {
    if (!ready() || !noiseBuffer) return false;
    const v = reserveVoice(); if (!v) return false;
    const t = ac.currentTime + Math.max(0, Number(o.delay) || 0); duration = Math.max(0.025, Math.min(1.5, duration));
    try {
      const src = add(v, ac.createBufferSource()), filter = add(v, ac.createBiquadFilter()), gain = add(v, ac.createGain());
      src.buffer = noiseBuffer; filter.type = o.type || 'highpass'; filter.frequency.value = o.cutoff || 900;
      envelope(gain, t, o.vol ?? 0.045, 0.008, duration);
      src.connect(filter); filter.connect(gain); gain.connect(comp);
      finishSource(v, src, t, t + duration + 0.035); return true;
    } catch { releaseVoice(v, true); return false; }
  }
  function formant(f0, duration, profile, vowel, delay = 0, vol = 0.045, bus = comp) {
    if (!ready()) return false;
    const v = reserveVoice(); if (!v) return false;
    const t = ac.currentTime + Math.max(0, delay), end = t + duration;
    try {
      const osc = add(v, ac.createOscillator()), f1 = add(v, ac.createBiquadFilter()), f2 = add(v, ac.createBiquadFilter());
      const g1 = add(v, ac.createGain()), g2 = add(v, ac.createGain()), env = add(v, ac.createGain());
      const [a,b] = vowel;
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(f0 * 0.78, t); osc.frequency.exponentialRampToValueAtTime(f0 * 1.08, end);
      f1.type = f2.type = 'bandpass'; f1.frequency.value = profile.f1 * a; f2.frequency.value = profile.f2 * b;
      f1.Q.value = 2.4; f2.Q.value = 3.1; g1.gain.value = 0.72; g2.gain.value = 0.48;
      envelope(env, t, vol*7, 0.006, duration);
      osc.connect(f1); osc.connect(f2); f1.connect(g1); f2.connect(g2); g1.connect(env); g2.connect(env); env.connect(bus);
      finishSource(v, osc, t, end + 0.04); return true;
    } catch { releaseVoice(v, true); return false; }
  }
  function playGibberish(voiceType = 'player', syllableCount = 4, opts = {}) {
    if (!ready()) { stats.ignoredBeforeUnlock++; return false; }
    const p = VOICES[voiceType] || VOICES.player, n = Math.max(3, Math.min(6, Math.floor(Number(syllableCount) || 4)));
    const length = (opts.hurt ? 0.072 : 0.105) * p.rate, gap = 0.085 * p.rate;
    for (let i = 0; i < n; i++) {
      const vowel = VOWELS[Math.floor(Math.random() * VOWELS.length)];
      formant(p.base * (0.88 + Math.random() * 0.24), length, p, vowel, i * gap, opts.hurt ? 0.055 : 0.045, inputBus('voice'));
    }
    return true;
  }
  function throttled(name, opts) {
    const gap = ({fire:50,zap:50,laser:50,burn:50,cluck:90,harp:100})[name] || 0;
    if (!gap) return false;
    const now = globalThis.performance?.now?.() ?? Date.now(), prev = last.get(name) ?? -Infinity;
    if (now - prev < gap) { stats.throttled++; return true; }
    last.set(name, now); return false;
  }
  function playFuse(progress) {
    const p = Math.max(0, Math.min(1, Number(progress) || 0)), count = Math.round(3 + p * 4);
    let delay = 0;
    for (let i = 0; i < count; i++) {
      tone(1050 + p * 260, 1050 + p * 260, 0.035, {type:'square',filter:'bandpass',cutoff:1800 + p * 900,q:2.5,vol:0.24 + p * 0.06,delay});
      delay += (0.16 - p * 0.105) * (1 - i / (count + 2));
    }
  }
  function playHarp(progress) {
    const p = Math.max(0, Math.min(1, Number(progress) || 0)), scale = [523.25,587.33,659.25,783.99,880,1046.5,1174.7];
    const f = scale[Math.min(scale.length - 1, Math.floor(p * scale.length))];
    tone(f, f * 0.985, 0.23, {type:'sine',filter:'lowpass',cutoff:4200,vol:0.085,attack:0.004});
    if (p >= 0.92) { tone(1318.5,1318.5,0.32,{type:'sine',filter:'bandpass',cutoff:3200,q:2,vol:0.055,delay:0.08}); tone(1568,1568,0.26,{type:'triangle',vol:0.035,delay:0.12}); }
  }
  function play(name, pos, opts = {}) {
    name = String(name || ''); opts = opts && typeof opts === 'object' ? opts : {};
    if (!ready()) { stats.ignoredBeforeUnlock++; return false; }
    if (name === 'gibberish') {
      if (playSfx('chatter', { pos, listener, vol: 0.9, gap: opts.gap })) { stats.sounds++; return true; }
      return playGibberish(opts.voice || 'player', opts.n ?? 4, opts);
    }
    if (throttled(name, opts)) return false;
    stats.sounds++;
    const defer = !Object.hasOwn(PRESETS, name) && !['fuse', 'harp', 'victory', 'defeat', 'anvil100t', 'baa', 'cluck'].includes(name);
    if (playSfx(name, { pos, listener, small: opts.small, gap: opts.gap, defer })) return true;
    if (name === 'fuse') { playFuse(opts.progress); return true; }
    if (name === 'harp') { playHarp(opts.progress); return true; }
    if (name === 'victory') {
      [523.25,659.25,783.99].forEach((f,i) => tone(f,f,0.42,{type:'triangle',filter:'lowpass',cutoff:2600,vol:0.062,delay:i*0.055})); return true;
    }
    if (name === 'defeat') {
      [392,370,349.23,311.13].forEach((f,i) => tone(f,f*0.985,0.24,{type:'triangle',filter:'lowpass',cutoff:1250,q:1.2,vol:0.11,delay:i*0.205})); return true;
    }
    if (name === 'anvil100t') {
      [[720,0,0.38],[1438,0.01,0.3],[2175,0.025,0.25]].forEach(([f,d,v]) => tone(f,f*0.72,0.36,{type:'triangle',filter:'bandpass',cutoff:f*2,q:5,vol:v,delay:d})); return true;
    }
    if (name === 'baa') {
      const big = !!opts.big, p = VOICES.sheep, v = big ? 0.078 : 0.056;
      formant(big ? 128 : 158,0.18,p,[0.9,1],0,v); formant(big ? 112 : 138,0.2,p,[1.25,1.42],0.13,v*0.82); return true;
    }
    if (name === 'cluck') {
      const p = VOICES.chicken; formant(350,0.075,p,[0.72,1.35],0,0.05); formant(295,0.09,p,[1.26,0.92],0.085,0.048);
      hiss(0.045,{type:'bandpass',cutoff:1650,vol:0.018,delay:0.045}); return true;
    }
    if (!Object.hasOwn(PRESETS, name)) return true;
    const [a,b] = PRESETS[name] || [280,120];
    const duration = name === 'whistle' ? 0.5 : name === 'laser' ? 0.13 : name === 'portal' ? 0.52 : name === 'overload' ? 0.42 : 0.2;
    const type = ['ice','zap','clang','ding','boing','charge','portal','overload'].includes(name) ? 'triangle' : ['boom','anvil','thud','splat'].includes(name) ? 'sine' : 'sawtooth';
    const volume = opts.small ? 0.052 : ['boom','anvil'].includes(name) ? 0.11 : 0.09;
    tone(a,b,duration,{type,vol:volume,cutoff:name === 'whistle' ? 5200 : 3000,q:name === 'clang' ? 3 : 0.8});
    if (['fire','fireball','water','steam','whoosh','splat','burn'].includes(name)) hiss(duration*0.9,{cutoff:name === 'fire' || name === 'burn' ? 520 : 900,vol:0.04});
    if (name === 'whistle') tone(850,180,0.5,{type:'sine',filter:'bandpass',cutoff:2400,q:1.2,vol:0.12});
    if (name === 'boing') tone(320,740,0.16,{type:'triangle',vol:0.075,delay:0.1});
    if (name === 'ding') { tone(a*2,a*1.97,0.16,{type:'sine',filter:'bandpass',cutoff:4000,q:3,vol:0.045}); }
    if (name === 'portal') { tone(380,980,0.42,{type:'sine',filter:'bandpass',cutoff:1900,q:1.4,vol:0.065,delay:0.035}); hiss(0.3,{cutoff:1200,vol:0.035}); }
    if (name === 'overload') { tone(440,110,0.36,{type:'sawtooth',filter:'lowpass',cutoff:1100,vol:0.055,delay:0.045}); tone(880,220,0.28,{type:'square',filter:'bandpass',cutoff:1600,q:2.4,vol:0.024,delay:0.02}); hiss(0.26,{cutoff:1400,vol:0.022}); }
    return true;
  }
  function stopAll() {
    stopSpeech?.();
    stopAllSfx();
    for (const v of [...active]) { releaseVoice(v,true); stats.stopped++; }
  }
  function setMuted(value) {
    muted = !!value;
    if (muted) stopAll();
    if (master && ac) { master.gain.cancelScheduledValues(ac.currentTime); master.gain.setValueAtTime(muted ? 0 : MASTER_VOLUME,ac.currentTime); }
    return muted;
  }
  function toggleMute() { return setMuted(!muted); }
  function setListener(fn) { listener = fn; }
  function debugSnapshot() {
    return Object.freeze({initialized:!!ac,unlocked:!!(unlocked && ac?.state === 'running'),contextState:ac?.state ?? 'uninitialized',muted,activeVoices:active.size,maxVoices:MAX_VOICES,...stats});
  }
  return { play, playGibberish, toggleMute, setMuted, setListener, stopAll, unlock, get muted(){return muted;}, get debugState(){return debugSnapshot();} };
}
