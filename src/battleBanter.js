import { bosses, classmates, incidents, partners, solo } from './battleLines.js';
import { canSpeak, faceOf } from './characterVoice.js';
import { mouthLevel } from './mouthLevel.js';

const reactions = { angry:'shock', shock:'smirk', sad:'sad', laugh:'smirk', smirk:'deadpan', deadpan:'shock', talk:'smirk' };
const available = actor => canSpeak(actor) && actor.hp>0 && !actor.body.fallen && !actor.body.offIsland &&
  !(actor.body.statuses?.sheep>0) && faceOf(actor)?.voice;

export function createBattleBanter(say, roll = Math.random) {
  const recent = new Set();
  const pick = items => items[Math.floor(roll()*items.length)];
  let round, wave, active, pending, nextChat, nextEvent, opening;

  function draw(items) {
    const fresh = items.filter(item=>!recent.has(item));
    if (!fresh.length) {
      const last = [...recent].reverse().find(item=>items.includes(item));
      for (const item of items) if (item!==last || items.length===1) recent.delete(item);
    }
    const choice = pick(fresh.length ? fresh : items.filter(item=>!recent.has(item)));
    recent.add(choice);
    return choice;
  }

  function stop() {
    pending = null;
    if (!active) return;
    for (const line of active.lines) line.face.voice(null);
    active = null;
    say(null);
  }

  function trigger(kind,first,second) {
    if (active || !first || first===second || (pending && kind!=='revive')) return;
    pending = {kind,first,second};
  }

  function start(time,first,second,[text,reply,mood,replyMood]) {
    const lines = [{ actor:first,face:faceOf(first),text,mood }];
    if (second) lines.push({ actor:second,face:faceOf(second),text:reply,mood:replyMood });
    active = { lines, index:0, elapsed:0 };
    opening = false;
    nextEvent = time+7;
    nextChat = time+12+roll()*6;
    say(lines[0]);
  }

  function chat(time,team,boss,event) {
    const bossLines = bosses[faceOf(boss)?.look];
    if (bossLines && opening) {
      if (available(boss)) start(time,boss,team[0],draw(bossLines));
      return;
    }
    if (event && team.includes(event.first)) {
      const {kind,first,second} = event;
      if (second ? team.includes(second) : kind!=='friendly' && kind!=='revive') {
        const partner = second ?? pick(team.filter(hero=>hero!==first));
        return start(time,first,partner,draw(incidents[kind]));
      }
    }
    if (time<nextChat) return;
    if (bossLines && available(boss) && (team.length===1 || roll()<.5)) return start(time,boss,pick(team),draw(bossLines));
    if (team.length===1) {
      const [text,mood] = draw(solo);
      return start(time,team[0],null,[text,null,mood]);
    }
    const present = new Map(team.map(hero=>[faceOf(hero).look,hero]));
    const pairs = partners.filter(([first,second])=>present.has(first) && present.has(second));
    if (pairs.length && roll()<.6) {
      const [first,second,...dialogue] = draw(pairs);
      return start(time,present.get(first),present.get(second),dialogue);
    }
    const options = [...present.keys()].filter(look=>classmates[look]);
    if (!options.length) return;
    const look = draw(options), first = present.get(look);
    start(time,first,pick(team.filter(hero=>hero!==first)),classmates[look]);
  }

  function update(dt,battle,heroes,voicing) {
    if (round!==battle || wave!==battle.wave) {
      stop();
      if (round!==battle) recent.clear();
      round = battle;
      wave = battle.wave;
      opening = true;
      nextChat = nextEvent = 2.4;
    }
    const time = battle.waveTime;
    const event = pending;
    pending = null;
    if (voicing) return;
    if (!active && (time>=nextChat || (event && time>=nextEvent))) {
      const team = heroes.filter(available);
      if (team.length) chat(time,team,battle.boss,event);
    }
    if (!active) return;
    const {lines,index} = active;
    if (lines.some(({actor,face})=>!available(actor) || faceOf(actor)!==face ||
        (actor!==battle.boss && !heroes.includes(actor)))) return stop();
    active.elapsed += dt;
    if (active.elapsed>=2.15) {
      if (!lines[index+1]) return stop();
      lines[index].face.voice(lines[index].mood,0);
      active.index++;
      active.elapsed -= 2.15;
      say(lines[active.index],lines[index]);
    }
    const speaker = lines[active.index], listener = lines[1-active.index];
    speaker.face.voice(speaker.mood,mouthLevel(speaker.text,active.elapsed,2.15));
    if (listener && active.elapsed>=.34) listener.face.voice(reactions[speaker.mood],0);
  }

  return { update, trigger, stop };
}
