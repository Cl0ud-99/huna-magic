export function mouthLevel(text,seconds,duration=2.35) {
  const phrase = text.replace(/[。！？]+$/,'');
  const length = Math.min(duration-.18,.24+phrase.length*.19);
  if (seconds<.06 || seconds>=length) return 0;
  const progress = (seconds-.06)/(length-.06);
  if (/[，、…。！？]/.test(phrase[Math.floor(progress*phrase.length)])) return 0;
  const beats = Math.min(8,phrase.length);
  return Math.abs(Math.sin(progress*beats*Math.PI))*(1.04+.25*Math.sin(seconds*11));
}
