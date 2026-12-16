import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as settle } from 'node:timers/promises';
import { createSchoolMusic } from '../src/classroom/audio.js';

test('教室和选图连续播放，静音、后台、退出与重新进入时不串曲',async context=>{
  const originalFetch = globalThis.fetch;
  context.after(()=>{
    globalThis.fetch = originalFetch;
    delete globalThis.window;
    delete globalThis.document;
  });
  const audio = new EventTarget();
  const sources = [], levels = [], requests = [];
  const delayed = Promise.withResolvers();
  Object.assign(audio,{
    currentTime:0, state:'running',
    async decodeAudioData(track) { return {track,duration:50}; },
    createGain() {
      return {connect(){}, gain:{setValueAtTime(){}, cancelScheduledValues(){},
        linearRampToValueAtTime(value){ levels.push(value); },
        setTargetAtTime(value){ levels.push(value); }}};
    },
    createBufferSource() {
      return {connect(node){return node;}, start(time,offset){this.offset=offset; sources.push(this);},
        stop(time){this.stopped=time;}};
    },
  });
  globalThis.window = new EventTarget();
  window.AudioContext = class { constructor(){ return audio; } };
  globalThis.document = new EventTarget();
  globalThis.fetch = async url=>{
    requests.push(url);
    return {ok:true, arrayBuffer:()=>url==='slow' ? delayed.promise : url};
  };
  const school = createSchoolMusic('rollcall',.32);
  const menu = createSchoolMusic('assembly');
  school.setMuted(false);
  menu.open();
  await settle();
  assert.deepEqual(requests,['assembly']);
  menu.close();
  school.open();
  await settle();
  assert.equal(sources[0].stopped,.28);
  assert.equal(sources[1].buffer.track,'rollcall');
  assert.equal(sources[1].loop,true);
  school.setDucked(true);
  assert.ok(levels.at(-1)>0 && levels.at(-1)<.32);
  school.open();
  school.setDucked(false);
  await settle();
  assert.equal(levels.at(-1),.32);
  assert.equal(sources.length,2);
  audio.currentTime = 53;
  school.setMuted(true);
  school.open();
  await settle();
  assert.equal(sources.length,2);
  assert.equal(sources[1].stopped,53.025);
  audio.currentTime = 60;
  school.setMuted(false);
  await settle();
  assert.equal(sources[2].offset,3);
  audio.currentTime = 65;
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  audio.currentTime = 70;
  document.hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  await settle();
  assert.equal(sources[3].offset,8);
  assert.deepEqual(requests,['assembly','rollcall']);
  school.close();
  school.setMuted(true);
  school.open();
  await settle();
  assert.equal(sources.length,4);
  school.setMuted(false);
  await settle();
  assert.equal(sources[4].offset,0);
  school.close();
  const slow = createSchoolMusic('slow');
  slow.open();
  slow.close();
  delayed.resolve('late');
  await settle();
  assert.equal(sources.length,5);
});
