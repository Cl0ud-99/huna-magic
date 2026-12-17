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

  // The movie intro runs once. Pausing after two loops must preserve the
  // position relative to the start of the music, including the intro offset.
  let clock = null;
  menu.setTrack('multiverse', 'multiverse', 2.5, () => clock);
  menu.open();
  await settle();
  assert.equal(sources.length, 5);
  clock = 1.25;
  await menu.play();
  const theme = sources.at(-1);
  assert.equal(theme.offset, 1.25);
  assert.equal(theme.loopStart, 2.5);
  audio.currentTime += 2 * (theme.buffer.duration - 2.5) + 4;
  assert.equal(menu.position('multiverse'), 5.25);
  menu.setMuted(true);
  assert.equal(menu.position('multiverse'), null);
  menu.setMuted(false);
  await settle();
  assert.equal(sources.at(-1).offset, 5.25);
  menu.close();
  menu.open();
  await settle();
  assert.equal(sources.at(-1).offset, 2.5);
  menu.setTrack('assembly', 'assembly');
  await settle();
  assert.equal(sources.at(-1).loopStart, 0);
  assert.equal(sources.at(-1).offset, 0);
});
