import { readdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { basename } from 'node:path';

const directory = new URL('./', import.meta.url);
const voices = readdirSync(new URL('voices/', directory)).filter(name=>name.endsWith('.mp3')).sort();
const battleTracks = readdirSync(new URL('../../public/audio/music/', directory)).filter(name=>/^[ABC]\d{2}\.mp3$/.test(name)).sort();
const levels = {};
for (const path of [
  ...voices.map(name=>'voices/'+name),
  'rollcall.mp3',
  'menu/assembly.mp3',
  '../../public/audio/music/multiverse.mp3',
  ...battleTracks.map(name=>'../../public/audio/music/'+name),
]) {
  const file = fileURLToPath(new URL(path, directory));
  const result = spawnSync('ffmpeg', ['-hide_banner','-nostats','-threads','1','-i',file,
    '-af','loudnorm=I=-19:TP=-1.5:LRA=7:print_format=json','-f','null','-'], {encoding:'utf8', windowsHide:true});
  if (result.status!==0) throw result.error ?? new Error(result.stderr);
  const measurement = JSON.parse(result.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/)[0]);
  const integrated = Number(measurement.input_i);
  const peak = Number(measurement.input_tp);
  if (!Number.isFinite(peak)) throw new Error('无法测量 '+path);
  levels[basename(path,'.mp3')] = [Number.isFinite(integrated) ? integrated : null, peak];
}
const values = Object.values(levels).slice(0,voices.length).map(([level])=>level).filter(Number.isFinite);
console.log({voices:voices.length, measured:values.length, min:Math.min(...values), max:Math.max(...values),
  rollcall:levels.rollcall,assembly:levels.assembly});
writeFileSync(new URL('loudness.json',directory), '{\n'+Object.entries(levels).map(([name,pair])=>
  `  ${JSON.stringify(name)}: ${JSON.stringify(pair)}`).join(',\n')+'\n}\n');
