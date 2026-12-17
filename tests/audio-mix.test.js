import test from 'node:test';
import assert from 'node:assert/strict';
import { clips } from '../src/studio/voices.js';
import levels from '../src/classroom/loudness.json' with { type:'json' };
import { clipGain, defaults, mixLevels, setLevel } from '../src/audioMix.js';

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
