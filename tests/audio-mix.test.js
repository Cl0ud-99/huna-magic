import test from 'node:test';
import assert from 'node:assert/strict';
import { clips } from '../src/studio/voices.js';
import levels from '../src/classroom/loudness.json' with { type:'json' };
import { clipGain, defaults, inputBus, mixLevels, setLevel } from '../src/audioMix.js';
import { loadSfxBuffer, playSfx, stopAllSfx } from '../src/soundBank.js';

test('所有语音和全部三套配乐按实测响度校正，保留峰值余量',()=>{
  const battleTracks = ['A', 'B', 'C'].flatMap((alb) => Array.from({ length: 14 }, (_, i) => `${alb}${String(i + 1).padStart(2, '0')}`));
  for (const id of [...Object.keys(clips),'assembly','rollcall','multiverse',...battleTracks]) {
    assert.ok(levels[id],id);
    const [loudness,peak] = levels[id];
    const music = id==='assembly' || id==='rollcall' || id==='multiverse' || battleTracks.includes(id);
    for (const volume of music ? [.32,.36,.42] : [.64]) {
      const delta = 20*Math.log10(clipGain(id,music?'music':'voice',volume)*volume);
      assert.ok(Math.abs(loudness+delta-(music ? -26.5 : -23))<.01,id);
      assert.ok(peak+delta<=-1.49,id);
    }
  }
});

test('各分轨独立，非法音量不会写入混音器',()=>{
  setLevel('music',-1);
  setLevel('voice',150);
  setLevel('master',NaN);
  setLevel('effects',32);
  setLevel('unknown',5);
  assert.deepEqual(mixLevels(),{...defaults,music:0,voice:100,effects:32});
});

test('近处小怪优先，首领预警压低战斗杂音，低血量提示和语音不跟着压低', async task=>{
  const started=[];
  const node=()=>({connect(next){this.output=next;},disconnect(){}});
  const audio={
    currentTime:2, state:'running',
    createGain:()=>({...node(),gain:{
      value:1, changes:[],
      cancelScheduledValues(time){this.changes=this.changes.filter(change=>change.time<time);},
      setTargetAtTime(value,time){this.changes.push({value,time});},
    }}),
    createBufferSource:()=>({...node(),start(){started.push(this);},stop(){this.stopped=true;}}),
    decodeAudioData:async()=>({sampleRate:48000,length:1,getChannelData:()=>[1]}),
  };
  const previous=globalThis.fetch;
  globalThis.window={AudioContext:class { constructor(){return audio;} }};
  globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});
  task.after(()=>{stopAllSfx();globalThis.fetch=previous;delete globalThis.window;});
  for (const id of ['mob.1.0','mob.1.1','mob.1.2','mob.1.3','clawFanCue','low','fire.hit']) await loadSfxBuffer(id);
  const mob=(slot,distance)=>playSfx(`mob.1.${slot}`,{pos:{x:0,z:distance},listener:{x:0,z:0}});
  mob(0,40);
  mob(0,12);
  mob(1,6);
  mob(2,9);
  mob(3,16);
  assert.equal(started.length,3);
  mob(3,2);
  assert.equal(started.length,4);
  assert.ok(started[0].stopped);
  const combat=started[1].output.output;
  const effects=inputBus('effects');
  assert.equal(combat.output,effects);
  playSfx('clawFanCue');
  const alert=started.at(-1);
  assert.equal(alert.output.output,effects);
  assert.ok(combat.gain.changes[0].value<.6);
  assert.ok(combat.gain.changes[1].time>audio.currentTime);
  assert.equal(combat.gain.changes[1].value,1);
  playSfx('low');
  assert.equal(started.at(-1).output.output,effects);
  assert.deepEqual(inputBus('voice').gain.changes,[]);
  for(let index=0;index<55;index++)playSfx('fire.hit',{gap:0});
  assert.equal(started.at(-1).output.output,combat);
  assert.equal(started.filter(source=>!source.stopped).length,48);
  assert.ok(!alert.stopped);
  stopAllSfx();
  assert.ok(started.every(source=>source.stopped));
  assert.deepEqual(combat.gain.changes,[]);
  assert.equal(combat.gain.value,1);
});
