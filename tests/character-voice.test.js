import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createCharacterVoice } from '../src/characterVoice.js';
import { clips } from '../src/studio/voices.js';

function actor(look,distance) {
  const face = {look,voice(mode){ this.mode = mode; }};
  return {visual:{m:{face}},body:{pos:new Vector3(distance,0,0)}};
}

function dialogue(look='spring') {
  const speaker = actor(look,0), partner = actor('postcoon',7), listener = actor('doubao',0);
  const cast = [speaker,listener,partner];
  const played = [];
  const track = {currentTime:0,async play(){ played.push(this.src); },pause(){ this.currentTime = 0; }};
  const captions = [];
  const speech = createCharacterVoice(track,()=>cast,undefined,line=>captions.push(line));
  function ask(event='ult') {
    const rolls = [0,.999,.999];
    speech.play(speaker,event,listener,()=>rolls.shift());
    assert.deepEqual(played,[clips.snapAntWhere.url]);
  }
  return {speaker,partner,listener,cast,played,track,speech,ask,captions};
}

test('战斗原声问答的气泡跟随说话人，静音收起，结算不弹气泡',()=>{
  const {speaker,partner,track,speech,ask,captions} = dialogue();
  ask();
  assert.deepEqual(captions.at(-1),{actor:speaker,text:'蚁人去哪了？',mood:'sus'});
  track.onended();
  assert.deepEqual(captions.at(-1),{actor:partner,text:'蚁人在老地方',mood:'sly'});
  speech.stop();
  assert.equal(captions.at(-1),null);
  const ending = dialogue();
  ending.ask('victory');
  ending.track.onended();
  assert.deepEqual(ending.captions,[]);
});

test('灭建国问完后只接一次，答句切换到同场搭档的脸和距离',()=>{
  for (const look of ['spring','armor']) {
    for (const event of ['ult','kill','victory']) {
      const {speaker,partner,listener,played,track,speech,ask} = dialogue(look);
      ask(event);
      assert.equal(speaker.visual.m.face.mode,'sus');
      const endQuestion = track.onended;
      track.currentTime = clips.snapAntWhere.duration;
      speech.update();
      speech.play(listener,'ult',listener,()=>0);
      assert.equal(played.length,1);
      endQuestion();
      assert.equal(speaker.visual.m.face.mode,null);
      assert.equal(partner.visual.m.face.mode,'sly');
      assert.equal(track.volume,event==='victory' ? .64 : .32);
      speech.play(listener,'kill',listener,()=>0);
      endQuestion();
      assert.deepEqual(played,[clips.snapAntWhere.url,clips.snapAntPlace.url]);
      track.onended();
      assert.equal(partner.visual.m.face.mode,null);
      assert.equal(track.onended,null);
    }
  }
});

test('搭档缺席、问话中离场或倒地、静音、音频失败都取消接话',()=>{
  for (const reason of ['absent','left','downed','dead','muted','error']) {
    const {speaker,partner,cast,played,track,speech,ask} = dialogue();
    if (reason==='absent') cast.pop();
    ask();
    const endQuestion = track.onended;
    if (reason==='absent') cast.push(partner);
    if (reason==='left') cast.shift();
    if (reason==='downed') partner.state = 'downed';
    if (reason==='dead') speaker.dead = true;
    if (reason==='muted') speech.stop();
    if (reason==='error') track.onerror();
    speech.update();
    endQuestion();
    assert.equal(played.length,1,reason);
    assert.equal(speaker.visual.m.face.mode,null);
  }
});

test('其他台词不会触发回答，旧问句的结束事件不打断新语音',()=>{
  const {speaker,listener,played,track,speech,ask} = dialogue();
  ask();
  const endQuestion = track.onended;
  speech.stop();
  speech.play(speaker,'ult',listener,()=>0);
  endQuestion();
  track.onended();
  assert.deepEqual(played,[clips.snapAntWhere.url,clips.snapNow.url]);
});
