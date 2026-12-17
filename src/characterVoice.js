import { chances, chooseClip, clips, performVoice, voiceChoices, voiceFamily, voiceLevel, voicePool, voiceReply } from './studio/voices.js';
import { routeMedia } from './audioMix.js';

export const faceOf = actor => actor?.visual?.m?.face ?? actor?.m?.studio?.face;
export const canSpeak = actor => actor && !actor.dead && !actor.downed && (!actor.state || actor.state==='alive');
export const canVoice = (actor,event) => canSpeak(actor) && voiceChoices(voicePool(faceOf(actor)?.look),undefined,event).length>0;

export function bindCharacterVoice(events,speak) {
  const actorOf = source => source?.userData?.actor ?? source;
  events.on('ult',({hero})=>speak(hero,'ult'));
  events.on('bossCast',({boss,result})=>{ if (result) speak(boss,'ult'); });
  for (const event of ['enemyKilled','bossKilled']) events.on(event,({by})=>speak(actorOf(by),'kill'));
  events.on('downed',({hero,by})=>{
    const killer = actorOf(by);
    if (killer && killer!==hero && killer.team!==hero.team) speak(killer,'kill');
  });
  events.on('damage',({victim,by,dmg})=>{
    if (!(dmg>0) || !canSpeak(victim) || !(victim.hp>0)) return;
    const attacker = actorOf(by);
    const friendly = attacker && attacker!==victim && attacker.team===victim.team;
    speak(victim,friendly ? 'friendly' : victim.hp<=1 || victim.hp/victim.maxHp<=.25 ? 'low' : 'hurt');
  });
  events.on('revive',({hero})=>speak(hero,'revive'));
}

export function createCharacterVoice(track = new Audio(), participants = () => null, onStart = () => {}, onDialogue = () => {}, clock = () => performance.now()/1000) {
  const previous = new Map();
  const reactionAfter = new WeakMap();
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
    const present = participants();
    if (!canSpeak(actor) || faceOf(actor)!==face || present && !present.includes(actor)) return stop();
    if (active.partner && (!canSpeak(active.partner) || present && !present.includes(active.partner))) active.partner = null;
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
    const present = participants() ?? [];
    const partner = reply && (replyingTo && present.includes(replyingTo) && matchesReply(replyingTo)
      ? replyingTo
      : present.find(matchesReply));
    if (!answering) previous.set(voiceFamily(face.look)+':'+event,clip);
    const caption = event!=='victory' && (answering || !!partner);
    const line = { actor, listener, face, clip, event, partner, answering, caption };
    active = line;
    track.src = clips[clip].url;
    routeMedia(track,clip);
    track.onended = () => {
      if (active!==line) return;
      stop();
      if (!line.partner || !canSpeak(actor) || !canSpeak(partner)) return;
      const present = participants() ?? [];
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
    const reaction = event==='hurt' || event==='low' || event==='friendly';
    if (!face || !canVoice(actor,event) || !(chances[event]>0)) return;
    const present = participants();
    if (present && !present.includes(actor)) return;
    if (active && event!=='victory' && (event!=='ult' || active.partner || active.answering)) return;
    if (reaction && clock()<(reactionAfter.get(actor)??0) || roll()>=chances[event]) return;
    const clip = chooseClip(face.look,event,previous.get(voiceFamily(face.look)+':'+event),roll);
    if (clip) {
      if (reaction) reactionAfter.set(actor,clock()+6);
      playLine(actor,event,listener,clip);
    }
  }

  return { play, stop, update, get active() { return !!active; } };
}
