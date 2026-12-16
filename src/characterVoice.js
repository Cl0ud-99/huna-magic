import { chances, chooseClip, clips, performVoice, voiceFamily, voiceLevel, voiceReply } from './studio/voices.js';
import { routeMedia } from './audioMix.js';

export const faceOf = actor => actor?.visual?.m?.face ?? actor?.m?.studio?.face;
export const canSpeak = actor => actor && !actor.dead && !actor.downed && (!actor.state || actor.state==='alive');

export function createCharacterVoice(track = new Audio(), participants = () => [], onStart = () => {}, onDialogue = () => {}) {
  const previous = new Map();
  let active;

  function stop() {
    if (!active) return;
    track.onended = track.onerror = null;
    track.pause();
    active.face.voice(null);
    if (active.caption) onDialogue(null);
    active = null;
  }

  function update() {
    if (!active) return;
    const { actor, listener, face, clip, event } = active;
    if (!canSpeak(actor) || faceOf(actor)!==face) return stop();
    if (active.partner && !canSpeak(active.partner)) active.partner = null;
    const distance = event === 'victory' ? 0 : actor.body.pos.distanceTo(listener.body.pos);
    track.volume = .64 * voiceLevel(distance);
    performVoice(face,clip,track.currentTime,event);
  }

  function playLine(actor, event, listener, clip, answering = false, replyingTo = null) {
    stop();
    onStart();
    const face = faceOf(actor);
    const reply = voiceReply(face.look,clip);
    const matchesReply = other => canSpeak(other) && voiceFamily(faceOf(other)?.look)===reply.look;
    const partner = reply && (replyingTo && participants().includes(replyingTo) && matchesReply(replyingTo)
      ? replyingTo
      : participants().find(matchesReply));
    if (!answering) previous.set(face.look,clip);
    const caption = event!=='victory' && (answering || !!partner);
    const line = { actor, listener, face, clip, event, partner, answering, caption };
    active = line;
    track.src = clips[clip].url;
    routeMedia(track,clip);
    track.onended = () => {
      if (active!==line) return;
      stop();
      if (!line.partner || !canSpeak(actor) || !canSpeak(partner)) return;
      const present = participants();
      if (present.includes(actor) && present.includes(partner) && faceOf(actor)===face && matchesReply(partner)) {
        playLine(partner,event,listener,reply.clip,true,actor);
      }
    };
    track.onerror = () => { if (active===line) stop(); };
    update();
    if (caption) onDialogue({actor,text:clips[clip].title,mood:face.mode});
    track.play().catch(track.onerror);
  }

  function play(actor, event, listener, roll = Math.random) {
    const face = faceOf(actor);
    if (!face || !canSpeak(actor) || (active && (event==='kill' || active.partner || active.answering)) || roll() >= chances[event]) return;
    const clip = chooseClip(face.look,event,previous.get(face.look),roll);
    if (clip) playLine(actor,event,listener,clip);
  }

  return { play, stop, update, get active() { return !!active; } };
}
