import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createBattleBanter } from '../src/battleBanter.js';
import { bosses, classmates, incidents, partners, solo } from '../src/battleLines.js';
import { createCharacterVoice, faceOf } from '../src/characterVoice.js';
import { STATION_BOSSES } from '../src/cast.js';
import { RELEASED } from '../src/roles.js';

function actor(look,routeBoss=false) {
  const face = {look,voice(mode,level){ this.mode=mode; this.level=level; }};
  const model = routeBoss ? {m:{studio:{face}}} : {visual:{m:{face}}};
  return { ...model, hp:4, body:{statuses:{},pos:new Vector3()} };
}

function stage(looks,roll=()=>0) {
  const heroes = looks.map(look=>actor(look));
  const battle = {wave:1,waveTime:0};
  const lines = [];
  const banter = createBattleBanter((current,previous)=>lines.push({current,previous}),roll);
  const track = {currentTime:0,async play(){},pause(){}};
  const voice = createCharacterVoice(track,()=>heroes,banter.stop);
  function step(seconds) {
    for (let index=0;index<Math.round(seconds*20);index++) {
      battle.waveTime = Math.round((battle.waveTime+.05)*20)/20;
      banter.update(.05,battle,heroes,voice.active);
    }
  }
  return {battle,banter,heroes,lines,step,voice,track};
}

test('战斗对话覆盖全部同学、三个搭档组、五人小团体及六站首领',()=>{
  assert.deepEqual(Object.keys(classmates).sort(),[...RELEASED].sort());
  assert.deepEqual(Object.keys(bosses),STATION_BOSSES.map(boss=>boss.look));
  const pairs = new Set(partners.map(([first,second])=>[first,second].sort().join('/')));
  const groups = [['nailong','doubao'],['spring','postcoon'],['leopard','maodie'],['anon_school','chili','gugugaga','taffy','berry']];
  for (const group of groups) for (const [index,first] of group.entries()) {
    for (const second of group.slice(index+1)) assert.ok(pairs.has([first,second].sort().join('/')));
  }
  assert.equal(pairs.size,13);
});

test('开场避开横幅，熟人按台词轮流变脸、动嘴和倾听，结束后释放表情',()=>{
  const {heroes,lines,step} = stage(['anon_school','nailong','doubao','taffy']);
  const [,dragon,assistant] = heroes;
  step(2.35);
  assert.equal(lines.length,0);
  step(.45);
  assert.equal(lines[0].current.actor,dragon);
  assert.equal(lines[0].current.text,'我能躲你后面吗？');
  assert.ok(faceOf(dragon).level>0);
  assert.equal(faceOf(assistant).mode,'sad');
  assert.equal(faceOf(assistant).level,0);
  step(2.15);
  assert.equal(lines[1].previous,lines[0].current);
  assert.equal(lines[1].current.actor,assistant);
  assert.equal(lines[1].current.text,'你比我宽两倍。');
  assert.equal(faceOf(assistant).mode,'deadpan');
  assert.equal(faceOf(dragon).mode,'shock');
  step(1.85);
  assert.equal(lines.at(-1).current,null);
  for (const hero of [dragon,assistant]) assert.equal(faceOf(hero).mode,null);
});

test('熟人轮换不连播同一段，普通同学也可以跨组接话',()=>{
  const {lines,step} = stage(['nailong','doubao']);
  step(55);
  const openings = lines.filter(line=>line.current && !line.previous).map(line=>line.current.text);
  assert.equal(new Set(openings.slice(0,4)).size,4);
  assert.notEqual(openings[3],openings[4]);
  const mixed = stage(['nailong','doubao','lubi'],()=>.8);
  mixed.step(5);
  assert.equal(mixed.lines[0].current.actor,mixed.heroes[2]);
  assert.equal(mixed.lines[1].current.actor,mixed.heroes[1]);
});

test('单人可自嘲，六种首领都能主动搭话并收到回应',()=>{
  const {step,lines} = stage(['berry']);
  step(5);
  assert.equal(lines[0].current.text,solo[0][0]);
  assert.equal(lines[1].current,null);
  for (const profile of STATION_BOSSES) {
    const game = stage(['berry']);
    const boss = game.battle.boss = actor(profile.look,!!profile.skill);
    game.step(2.9);
    assert.equal(game.lines[0].current.actor,boss);
    assert.equal(faceOf(boss).mode,bosses[profile.look][0][2]);
    game.step(2);
    assert.equal(game.lines[1].current.actor,game.heroes[0]);
    assert.equal(game.lines[1].current.text,bosses[profile.look][0][1]);
    game.battle.boss = null;
    game.step(.1);
    assert.equal(game.lines.at(-1).current,null);
  }
});

test('首领开场变羊时等它恢复，队友不抢它的开场',()=>{
  const {battle,lines,step} = stage(['nailong','doubao']);
  const boss = battle.boss = actor('xuewang');
  boss.body.statuses.sheep = 1;
  step(3);
  assert.equal(lines.length,0);
  boss.body.statuses.sheep = 0;
  step(.1);
  assert.equal(lines[0].current.actor,boss);
});

test('受伤、获救和施法事故由当事人开口，有冷却且不会积压旧事',()=>{
  for (const [kind,dialogues] of Object.entries(incidents)) {
    const {step,heroes,banter,lines} = stage(['leopard','maodie','spring']);
    const [first,second,third] = heroes;
    step(3);
    banter.trigger(kind,second,third);
    step(4);
    banter.trigger(kind,second,third);
    step(3);
    assert.equal(lines.length,3);
    const specified = kind==='revive' || kind==='friendly';
    banter.trigger(kind,second,specified ? third : undefined);
    step(2.5);
    assert.equal(lines[3].current.actor,second);
    assert.equal(lines[4].current.actor,specified ? third : first);
    assert.equal(lines[3].current.text,dialogues[0][0]);
    assert.equal(lines[4].current.text,dialogues[0][1]);
  }
});

test('离场、倒地、掉下浮岛、变羊、换波或暂停都取消尚未说出的回应',()=>{
  for (const reason of ['left','downed','fallen','sheep','wave','pause']) {
    const {step,heroes,banter,battle,lines} = stage(['nailong','doubao']);
    const [dragon,assistant] = heroes;
    step(3);
    if (reason==='left') heroes.pop();
    if (reason==='downed') assistant.state='downed';
    if (reason==='fallen') dragon.body.fallen=true;
    if (reason==='sheep') dragon.body.statuses.sheep=1;
    if (reason==='wave') { battle.wave++; battle.waveTime=0; }
    if (reason==='pause') banter.stop();
    step(2);
    assert.equal(lines.length,2,reason);
    assert.equal(lines[1].current,null);
    assert.equal(faceOf(dragon).mode,null);
    assert.equal(faceOf(assistant).mode,null);
  }
});

test('原声提问立即打断嘴炮，自动接话结束前不抢表情',()=>{
  const {step,heroes,banter,voice,track,lines} = stage(['spring','postcoon']);
  step(3);
  const rolls = [0,.999,.999];
  voice.play(heroes[0],'start',heroes[0],()=>rolls.shift());
  assert.equal(voice.active,true);
  assert.equal(lines.at(-1).current,null);
  assert.equal(faceOf(heroes[0]).mode,'sus');
  track.onended();
  step(10);
  banter.trigger('friendly',...heroes);
  step(3);
  assert.equal(faceOf(heroes[1]).mode,'sly');
  assert.equal(lines.length,2);
  track.onended();
  step(3);
  assert.equal(faceOf(heroes[0]).mode,'angry');
  assert.equal(lines.length,2);
  track.onended();
  step(.1);
  assert.equal(voice.active,false);
  assert.equal(lines.length,3);
  assert.ok(!incidents.friendly.some(([text])=>text===lines[2].current.text));
});
