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
  let loading = false;
  let buffer, source, volume, startedAt;
  let offset = 0;

  async function play() {
    if (!enabled || document.hidden) return;
    const audio = schoolAudio();
    if (!audio || source || loading) return;
    loading = true;
    try {
      if (!buffer) {
        const response = await fetch(url);
        if (!response.ok) throw new Error(response.statusText);
        const decoded = await audio.decodeAudioData(await response.arrayBuffer());
        if (!enabled || document.hidden) return;
        buffer = decoded;
      }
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
    } finally {
      loading = false;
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
    else if (context) void play();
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
      stop(.28);
      buffer = null;
      offset = 0;
    },
  };
}
