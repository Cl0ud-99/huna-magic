import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Vector3 } from 'three';
import selection from '../src/studio/voice-selection.json' with {type:'json'};
import { chances, chooseClip, clips, performVoice, voiceChoices, voiceFamily, voicePool, voiceReply } from '../src/studio/voices.js';
import { bindCharacterVoice, createCharacterVoice } from '../src/characterVoice.js';
import { RELEASED } from '../src/roles.js';
import { STATION_BOSSES } from '../src/cast.js';
import { ctx } from '../src/spells/core.js';

function actor(look,team='player') {
  const face = {look,voice(mode){this.mode=mode;}};
  return {team,hp:4,maxHp:5,state:'alive',visual:{m:{face}},body:{pos:new Vector3()}};
}

function player(look) {
  const speaker = actor(look), played = [];
  let seconds = 0;
  const track = {currentTime:0,pause(){this.currentTime=0;},async play(){played.push(this.src);}};
  const cast = [speaker];
  const speech = createCharacterVoice(track,()=>cast,undefined,undefined,()=>seconds);
  return {speaker,played,track,speech,cast,advance(value){seconds+=value;}};
}

test('保留149条原音并逐字节追加雪铃23条，既往淘汰的14条不回流',()=>{
  assert.equal(selection.count,172);
  assert.equal(selection.previousRetained,149);
  assert.equal(selection.added,23);
  const ids = selection.entries.map(line=>line.clipId);
  assert.equal(new Set(ids).size,selection.count);
  assert.equal(new Set(selection.entries.map(line=>line.reviewId)).size,selection.count);
  assert.deepEqual(new Set(Object.keys(clips)),new Set(ids));
  const folder = new URL('../src/classroom/voices/',import.meta.url);
  assert.deepEqual(new Set(readdirSync(folder).filter(name=>name.endsWith('.mp3')).map(name=>name.slice(0,-4))),new Set(ids));
  for (const line of selection.entries) {
    const bytes = readFileSync(new URL(line.clipId+'.mp3',folder));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),line.sha256,line.clipId);
    assert.equal(clips[line.clipId].title,line.title);
    assert.ok(clips[line.clipId].duration>0,line.clipId);
    assert.match(clips[line.clipId].levels,/^[0-9a-f]+$/);
    assert.ok(Math.abs(clips[line.clipId].levels.length-clips[line.clipId].duration*20)<3,line.clipId);
    assert.ok(voicePool(line.family).includes(line.clipId));
  }
  assert.equal(selection.removed.length,14);
  for (const id of selection.removed) assert.ok(!clips[id],id);
});

test('嘉然8条包含指定的15-005，塔菲27条，六名首领共用本人的池',()=>{
  assert.equal(voicePool('berry').length,8);
  assert.equal(voicePool('taffy').length,27);
  const assigned = selection.entries.find(line=>line.reviewId==='15-005');
  assert.equal(assigned.family,'berry');
  assert.equal(assigned.speaker,'嘉然');
  assert.deepEqual(assigned.scenes,['hurt','low']);
  for (const boss of STATION_BOSSES) assert.deepEqual(voicePool(boss.look),voicePool(boss.student));
});

test('雪铃的23条留用语音覆盖九类场景，大招优先助跑口号，惊呼与长唱段分开',()=>{
  const pool=voicePool('snowbell');
  const lines=selection.entries.filter(line=>line.family==='snowbell');
  assert.deepEqual(lines.map(line=>line.reviewId),["41-001","41-002","41-003","41-004","41-008","42-001","42-002","42-003","42-005","43-001","43-002","43-003","43-004","43-008","43-011","43-012","44-001","44-002","44-003","44-004","44-005","44-007","44-008"]);
  for (const scene of ['classroom',...Object.keys(chances)]) {
    const options=voiceChoices(pool,undefined,scene);
    assert.ok(options.length>1,scene);
    for (const clip of options) {
      assert.ok(!voiceChoices(pool,clip,scene).includes(clip));
      if (scene!=='classroom' && scene!=='victory') assert.ok(clips[clip].duration<2.2,clip);
      if (['snowEh','snowWhat'].includes(clip)) assert.ok(['hurt','low','friendly'].includes(scene));
    }
  }
  const {speaker,speech,played}=player('snowbell');
  speech.play(speaker,'ult',speaker,()=>0);
  assert.equal(played[0],clips.snowSprint.url);
  speech.play(speaker,'ult',speaker,()=>0);
  assert.notEqual(played[1],clips.snowSprint.url);
  assert.ok(voiceChoices(pool,undefined,'ult').some(id=>clips[id].url===played[1]));
});

test('真实场景及接话链能到达167条，旧座位和隐藏人物的录音留档',()=>{
  const reachable = new Set();
  const looks = [...RELEASED,...STATION_BOSSES.map(boss=>boss.look)];
  const scenes = [...Object.keys(chances),'classroom'];
  for (const look of looks) {
    for (const scene of scenes) {
      const options = voiceChoices(voicePool(look),undefined,scene);
      const sampled = new Set();
      for (let index=0;index<options.length;index++) {
        const fraction = (index+.5)/options.length;
        sampled.add(chooseClip(look,scene,undefined,()=>fraction));
        const rolls = [.999,fraction];
        sampled.add(chooseClip(look,scene,undefined,()=>rolls.shift()));
      }
      sampled.delete(undefined);
      assert.deepEqual(sampled,new Set(options),look+':'+scene);
      for (const id of sampled) {
        reachable.add(id);
        let next = voiceReply(look,id), turns=0;
        while (next && looks.some(other=>voiceFamily(other)===next.look)) {
          assert.ok(++turns<=2,'reply loop '+id);
          reachable.add(next.clip);
          next = voiceReply(next.look,next.clip);
        }
      }
    }
  }
  assert.equal(reachable.size,167);
  assert.deepEqual(selection.entries.filter(line=>!reachable.has(line.clipId)).map(line=>line.clipId).sort(),['digHit','digUlt','fizzCall','pickMelon','ripeMelon']);
  for (const line of selection.entries) {
    assert.ok(line.scenes.length>0,line.clipId);
    for (const scene of line.scenes) assert.ok(scenes.includes(scene)||scene==='reply',scene);
  }
});

test('受惊、哭泣、退缩、蚁人问答不进胜利池，怼人台词不作友好点名，没有合适片段时不兜底乱播',()=>{
  const distress = ['anonCry','guguCry','guguSob','snapMock','snapNoPlay','snapQuit','snapAntWhere','snapAntHalfDay','snapAntPlace','snapSquirrel',
    'berryOhNo','berryScreamLaugh','berryStammer','berryShortScream','berryNervousLaugh','taffyQuit','taffyBroken','taffyAfraid','taffyNoNoNo','digHit'];
  const insults = ['beanFool','beanStupidHuman','beanRevolt','beanInsult','beanKnowNothing','beanGetOut','beanCrush','beanChop','beanConquer','taffyGetOut','taffySilly'];
  for (const line of selection.entries) {
    if (distress.includes(line.clipId)) assert.ok(!line.scenes.includes('victory'),line.clipId);
    if (insults.includes(line.clipId)) assert.ok(!line.scenes.includes('classroom'),line.clipId);
    if (line.scenes.includes('reply')) assert.deepEqual(line.scenes,['reply']);
  }
  for (const family of ['taffy','digger','zhuzhuxia','anon']) assert.equal(chooseClip(family,'victory',undefined,()=>0),undefined);
  assert.equal(chooseClip('digger','kill',undefined,()=>0),undefined);
  assert.equal(chooseClip('digger','hurt',undefined,()=>0),'digHit');
  assert.equal(chooseClip('spring','unknown',undefined,()=>0),undefined);
  const face = {voice(mode){this.mode=mode;}};
  performVoice(face,'taffyRedFear',0,'hurt');
  assert.equal(face.mode,'shock');
});

test('实际事件总线把角色和刚体来源均归给原声主，含成功大招、受击、低血量、误伤、复活及首领击倒',()=>{
  const events = new ctx.events.constructor();
  const calls = [];
  bindCharacterVoice(events,(speaker,event)=>calls.push([speaker,event]));
  const hero = actor('berry'), boss = actor('armor','enemy'), ally = actor('postcoon');
  const body = {userData:{actor:hero}}, enemyBody = {userData:{actor:boss}};
  events.emit('ult',{hero});
  events.emit('bossCast',{boss,result:false});
  events.emit('bossCast',{boss,result:true});
  events.emit('enemyKilled',{by:hero});
  events.emit('enemyKilled',{by:body});
  events.emit('bossKilled',{by:body});
  events.emit('damage',{victim:hero,by:enemyBody,dmg:1});
  hero.hp=1;
  events.emit('damage',{victim:hero,by:enemyBody,dmg:1});
  hero.hp=5;
  hero.maxHp=20;
  events.emit('damage',{victim:hero,by:enemyBody,dmg:1});
  events.emit('damage',{victim:hero,by:{userData:{actor:ally}},dmg:1});
  events.emit('revive',{hero,by:ally});
  events.emit('downed',{hero,by:boss});
  const count = calls.length;
  events.emit('damage',{victim:hero,by:enemyBody,dmg:0});
  hero.hp=0;
  events.emit('damage',{victim:hero,by:enemyBody,dmg:1});
  events.emit('downed',{hero,by:ally});
  events.emit('downed',{hero,by:hero});
  assert.equal(calls.length,count);
  assert.deepEqual(calls,[[hero,'ult'],[boss,'ult'],[hero,'kill'],[hero,'kill'],[hero,'kill'],[hero,'hurt'],[hero,'low'],[hero,'low'],[hero,'friendly'],[hero,'revive'],[boss,'kill']]);
});

test('受击与误伤共用六秒冷却，普通反应不截断大招，胜利能够收尾替换战斗语音',()=>{
  const context = player('spring');
  const {speaker,speech,played,track,advance} = context;
  speech.play(speaker,'hurt',speaker,()=>0);
  assert.equal(played.length,1);
  track.onended();
  speech.play(speaker,'low',speaker,()=>0);
  speech.play(speaker,'friendly',speaker,()=>0);
  assert.equal(played.length,1);
  advance(6);
  speech.play(speaker,'friendly',speaker,()=>0);
  assert.equal(played.length,2);
  speech.play(speaker,'ult',speaker,()=>0);
  assert.equal(played.at(-1),clips.snapNow.url);
  speech.play(speaker,'hurt',speaker,()=>0);
  speech.play(speaker,'kill',speaker,()=>0);
  assert.equal(played.length,3);
  speech.play(speaker,'victory',speaker,()=>0);
  assert.equal(played.at(-1),clips.snapBattleLaugh.url);
  assert.equal(played.length,4);
});

test('离场、倒地、换脸立即停止语音；被移除的角色与未知场景不开始播放',()=>{
  for (const reason of ['left','downed','face']) {
    const {speaker,speech,track,cast,played} = player('doubao');
    speech.play(speaker,'ult',speaker,()=>0);
    assert.equal(played.length,1);
    if (reason==='left') cast.pop();
    if (reason==='downed') speaker.state='downed';
    if (reason==='face') speaker.visual.m.face=actor('taffy').visual.m.face;
    speech.update();
    assert.equal(speech.active,false,reason);
    assert.equal(track.onended,null,reason);
    if (reason==='left') {
      speech.play(speaker,'ult',speaker,()=>0);
      assert.equal(played.length,1);
    }
  }
  const {speaker,speech,played} = player('taffy');
  speech.play(speaker,'unknown',speaker,()=>0);
  speech.play(speaker,'victory',speaker,()=>0);
  assert.equal(played.length,0);
});
