let context;

export function schoolAudio() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  try {
    context ??= new AudioContext();
    if (context.state !== 'running') context.resume().catch(() => {});
    return context;
  } catch {
    return null;
  }
}

export function createMenuMusic(url) {
  let enabled = false;
  let loading = null;
  let watched = false;
  let buffer, source, volume, startedAt;
  let offset = 0;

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
    loading ??= fetch(url)
      .then(response=>{ if (!response.ok) throw new Error(response.statusText); return response.arrayBuffer(); })
      .then(data=>audio.decodeAudioData(data))
      .then(decoded=>{ buffer = decoded; })
      .catch(error=>{ loading = null; console.warn('主菜单音乐未能加载', error); });
    return loading;
  }

  async function play() {
    if (!enabled || document.hidden || source) return;
    const audio = schoolAudio();
    if (!audio) return;
    if (!watched) {
      watched = true;
      audio.addEventListener('statechange',()=>{ if (audio.state==='running') void play(); });
    }
    await load(audio);
    if (!buffer || !enabled || document.hidden || source) return;
    if (audio.state !== 'running') { listen(true); return; }
    listen(false);
    try {
      const now = audio.currentTime;
      volume = audio.createGain();
      volume.gain.setValueAtTime(0, now);
      volume.gain.linearRampToValueAtTime(.36, now + .08);
      source = audio.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(volume).connect(audio.destination);
      source.start(now, offset);
      startedAt = now - offset;
    } catch (error) {
      source = null;
      console.warn('主菜单音乐未能播放', error);
    }
  }

  function stop(fade) {
    if (!source) return;
    const now = context.currentTime;
    offset = (now - startedAt) % buffer.duration;
    volume.gain.cancelScheduledValues(now);
    volume.gain.setTargetAtTime(0, now, fade / 5);
    source.stop(now + fade);
    source = null;
  }

  function sync() {
    if (!enabled || document.hidden) stop(.025);
    else void play();
  }
  document.addEventListener('visibilitychange', sync);

  return {
    play,
    setMuted(muted) {
      enabled = !muted;
      sync();
    },
    close() {
      enabled = false;
      listen(false);
      stop(.28);
      buffer = null;
      loading = null;
      offset = 0;
    },
  };
}
