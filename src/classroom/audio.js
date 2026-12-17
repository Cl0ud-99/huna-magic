import { sharedAudio, inputBus, clipGain } from '../audioMix.js';

export function schoolAudio() {
  try {
    const context = sharedAudio();
    if (!context) return null;
    if (context.state !== 'running') context.resume().catch(() => {});
    return context;
  } catch {
    return null;
  }
}

export function createSchoolMusic(url, level=.36, trackId) {
  let active = false, muted = false, ducked = false;
  let loading = null;
  let watched = false;
  let source, volume, startedAt, context;
  let offset = 0;
  let loopStart = 0;
  let introClock = null;
  let suspended = false;
  const audible = ()=>active && !muted && !suspended && !document.hidden;
  const gain = ()=>ducked ? level*.4 : level;

  // Browsers keep audio suspended until the first click, tap or key press anywhere on the page.
  const gestures = ['pointerdown','keydown','touchend'];
  function wake() {
    const audio = schoolAudio();
    if (audio) audio.resume().then(play,()=>{});
  }
  function listen(on) {
    for (const gesture of gestures) {
      if (on) window.addEventListener(gesture,wake,{capture:true,passive:true});
      else window.removeEventListener(gesture,wake,{capture:true});
    }
  }

  // Decoding works on a suspended context, so the track is ready before the first gesture arrives.
  function load(audio) {
    if (loading) return loading;
    const request = fetch(url)
      .then(response=>{ if (!response.ok) throw new Error(response.statusText); return response.arrayBuffer(); })
      .then(data=>audio.decodeAudioData(data))
      .catch(error=>{
        if (loading===request) loading = null;
        console.warn('学院音乐未能加载', error);
      });
    loading = request;
    return request;
  }

  async function play() {
    if (!audible() || source) return;
    const audio = schoolAudio();
    if (!audio) return;
    if (!watched) {
      watched = true;
      audio.addEventListener('statechange',()=>{ if (audio.state==='running') void play(); });
    }
    const request = load(audio);
    const buffer = await request;
    if (!buffer || request!==loading || !audible() || source) return;
    if (audio.state !== 'running') { listen(true); return; }
    listen(false);
    // First playback can arrive late after decoding or unlocking audio.
    // Join the animation at its current frame, or skip straight to the loop.
    if (offset < loopStart) {
      const current = introClock ? introClock() : loopStart;
      if (current === null) return;
      offset = Math.min(current, loopStart);
    }
    try {
      const now = audio.currentTime;
      context = audio;
      const trim = audio.createGain();
      trim.gain.value = clipGain(trackId,'music',level);
      volume = audio.createGain();
      volume.gain.setValueAtTime(0, now);
      volume.gain.linearRampToValueAtTime(gain(), now + .08);
      source = audio.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = loopStart;
      source.connect(volume);
      volume.connect(trim);
      trim.connect(inputBus('music'));
      source.start(now, offset);
      startedAt = now - offset;
    } catch (error) {
      source = null;
      console.warn('学院音乐未能播放', error);
    }
  }

  function position() {
    const elapsed = context.currentTime - startedAt;
    if (elapsed < loopStart) return elapsed;
    return loopStart + (elapsed - loopStart) % (source.buffer.duration - loopStart);
  }

  function stop(fade) {
    if (!source) return;
    const now = context.currentTime;
    offset = position();
    volume.gain.cancelScheduledValues(now);
    volume.gain.setTargetAtTime(0, now, fade / 5);
    source.stop(now + fade);
    source = null;
  }

  function sync() {
    if (audible()) void play();
    else {
      listen(false);
      stop(.025);
    }
  }
  document.addEventListener('visibilitychange', sync);

  return {
    play,
    position(id) {
      return source && trackId === id && context.state === 'running' ? position() : null;
    },
    open() {
      active = true;
      sync();
    },
    setMuted(value) {
      muted = value;
      sync();
    },
    setSuspended(value) {
      suspended = value;
      sync();
    },
    setTrack(next, id, start = 0, clock = null) {
      if (next === url && start === loopStart) return;
      stop(.025);
      url = next;
      trackId = id;
      loopStart = start;
      introClock = clock;
      loading = null;
      offset = 0;
      sync();
    },
    setDucked(value) {
      if (ducked===value) return;
      ducked = value;
      if (source) volume.gain.setTargetAtTime(gain(),context.currentTime,ducked ? .025 : .12);
    },
    close() {
      active = false;
      listen(false);
      stop(.28);
      loading = null;
      offset = loopStart;
    },
  };
}
