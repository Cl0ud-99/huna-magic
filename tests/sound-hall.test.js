import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { bossTechniques } from '../src/campaign/bossTechniques.js';

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(String(k), String(v)); },
    removeItem: (k) => { data.delete(k); },
    clear: () => { data.clear(); },
  };
}

globalThis.localStorage ??= memoryStorage();

const { default: soundCatalog } = await import('../src/soundCatalog.json', { with: { type: 'json' } });
const { resolveSfxId, sfxCount, FLOOR_MAP_SFX, sfxIdsByGroup, floorMobSfx } = await import('../src/soundBank.js');
const { floorMusicId, floorAirId, bossMusicId, bossIntroId, resultMusicId } = await import('../src/soundtrack.js');
const { setSetting, getSetting } = await import('../src/settings.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = path.join(ROOT, 'public');

test('soundCatalog covers 45 music tracks across 3 battle albums, 10 ambient beds, and 395 SFX', () => {
  assert.equal(soundCatalog.albums.length, 3);
  assert.deepEqual(soundCatalog.albums.map((a) => a.id), ['A', 'B', 'C']);
  assert.equal(soundCatalog.music.length, 45);
  const multiverse = soundCatalog.music.find(track => track.id === 'multiverse');
  assert.equal(multiverse.album, 'campus');
  assert.equal(multiverse.loopStart, 2.5);
  assert.equal(multiverse.duration - multiverse.loopStart, 80);
  assert.equal(Object.keys(soundCatalog.air).length, 10);
  assert.equal(sfxCount(), 395);

  for (const m of soundCatalog.music) {
    if (m.file) {
      const fp = path.join(PUBLIC_DIR, m.file);
      assert.ok(fs.existsSync(fp), `missing music MP3 ${fp}`);
      assert.ok(fs.statSync(fp).size > 2000, `music MP3 too small: ${fp}`);
    }
  }

  for (const [id, entry] of Object.entries(soundCatalog.air)) {
    const fp = path.join(PUBLIC_DIR, entry.file);
    assert.ok(fs.existsSync(fp), `missing air MP3 for ${id}: ${fp}`);
    assert.ok(fs.statSync(fp).size > 2000, `air MP3 too small: ${fp}`);
  }

  for (const [id, entry] of Object.entries(soundCatalog.sfx)) {
    const fp = path.join(PUBLIC_DIR, entry.file);
    assert.ok(fs.existsSync(fp), `missing sfx MP3 for ${id}: ${fp}`);
    assert.ok(fs.statSync(fp).size > 200, `sfx MP3 too small: ${fp}`);
  }

  for (const [legacyKey, targetId] of Object.entries(soundCatalog.oldEvents)) {
    assert.ok(soundCatalog.sfx[targetId], `oldEvents.${legacyKey} -> ${targetId} missing in sfx`);
    assert.equal(resolveSfxId(legacyKey), targetId);
  }
});

test('global musicAlbum switches floor, boss, and settlement tracks across Albums A/B/C', () => {
  const prev = getSetting('musicAlbum');
  try {
    setSetting('musicAlbum', 'A');
    assert.equal(floorMusicId(1), 'A01');
    assert.equal(floorMusicId(4), 'A02');
    assert.equal(floorAirId(1), 'amb.terrace');
    assert.equal(bossMusicId({ look: 'maodie_maid' }), 'A07');
    assert.equal(bossMusicId({ look: 'xuewang' }), 'A10');
    assert.equal(resultMusicId('VICTORY'), 'A13');
    assert.equal(resultMusicId('DEFEAT'), 'A14');

    setSetting('musicAlbum', 'B');
    assert.equal(floorMusicId(1), 'B01');
    assert.equal(bossMusicId({ look: 'maodie_maid' }), 'B07');
    assert.equal(resultMusicId('VICTORY'), 'B13');

    setSetting('musicAlbum', 'C');
    assert.equal(floorMusicId(1), 'C01');
    assert.equal(floorMusicId(3), 'C06');
    assert.equal(bossMusicId({ look: 'xuewang' }), 'C10');
    assert.equal(bossMusicId({ home: 4 }), 'C08');
    assert.equal(resultMusicId('DEFEAT'), 'C14');
    assert.equal(bossIntroId({ look: 'armor' }), 'intro6');
  } finally {
    setSetting('musicAlbum', prev);
  }
});

test('Theme C reverted cleanly and Music Box exposes 3-album global toggle, playlist & favorites', () => {
  const midnightSrc = fs.readFileSync(path.join(ROOT, 'src', 'classroom', 'menu', 'midnight.js'), 'utf8');
  assert.ok(!midnightSrc.includes('starwars'), 'midnight.js should not reference starwars');
  assert.ok(midnightSrc.includes('orbit-wheel'), 'midnight.js should render original star dial');

  const musicBoxSrc = fs.readFileSync(path.join(ROOT, 'src', 'classroom', 'musicBox.js'), 'utf8');
  assert.match(musicBoxSrc, /export const allTracks/);
  assert.match(musicBoxSrc, /export const menuTrack/);
  assert.ok(musicBoxSrc.includes('data-album'));
  assert.ok(musicBoxSrc.includes('musicAlbum'));
  assert.ok(musicBoxSrc.includes('player-playlist'));
  assert.ok(musicBoxSrc.includes('data-fav'));

  const stickersCss = fs.readFileSync(path.join(ROOT, 'src', 'classroom', 'stickers.css'), 'utf8');
  assert.match(stickersCss, /\.hm-player\{[^}]*overflow:hidden/);
});

test('十二个首领副技能各用独立的预警与落击录音', () => {
  const ids = Object.values(bossTechniques).flat().flatMap(skill => [skill.cue, skill.impact]);
  assert.equal(new Set(ids).size, 24);
  assert.deepEqual(ids.sort(), sfxIdsByGroup('technique').sort());
  const recordings = ids.map(id => fs.readFileSync(path.join(PUBLIC_DIR, soundCatalog.sfx[id].file), 'base64'));
  assert.equal(new Set(recordings).size, 24);
});

test('Sound Hall SFX have source references and preloader helpers cover map and mob groups', () => {
  const mapCatalogIds = Object.entries(soundCatalog.sfx)
    .filter(([, entry]) => entry.group === 'map')
    .map(([id]) => id);
  const preloadedMapIds = new Set(Object.values(FLOOR_MAP_SFX).flat());
  for (const id of mapCatalogIds) {
    assert.ok(preloadedMapIds.has(id), `FLOOR_MAP_SFX missing map SFX ${id}`);
  }

  for (let floor = 1; floor <= 6; floor += 1) {
    const mobIds = floorMobSfx(floor);
    assert.equal(mobIds.length, 14, `floor ${floor} should expose 14 mob SFX`);
    for (const id of mobIds) assert.ok(soundCatalog.sfx[id], `unknown mob SFX ${id}`);
  }
  const uiClassIds = sfxIdsByGroup('ui', 'class');
  assert.ok(uiClassIds.length > 0);
  for (const id of uiClassIds) assert.ok(soundCatalog.sfx[id]);

  function walkJs(dir) {
    let out = '';
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out += walkJs(full);
      else if (entry.name.endsWith('.js') && entry.name !== 'soundBank.js') {
        out += `\n${fs.readFileSync(full, 'utf8')}`;
      }
    }
    return out;
  }
  const src = walkJs(path.join(ROOT, 'src'));
  const reverseOld = new Map();
  for (const [oldKey, targetId] of Object.entries(soundCatalog.oldEvents)) {
    if (!reverseOld.has(targetId)) reverseOld.set(targetId, []);
    reverseOld.get(targetId).push(oldKey);
  }

  const missing = [];
  for (const id of Object.keys(soundCatalog.sfx)) {
    const base = id.replace(/\.[0-9]+$/, '');
    const keys = [id, base, ...(reverseOld.get(id) || []), ...(reverseOld.get(base) || [])];
    let wired = keys.some((k) => src.includes(`'${k}'`) || src.includes(`"${k}"`) || src.includes(`\`${k}\``));
    if (!wired && /^mob\.[1-6]\.(?:[0-9]|1[0-3])$/.test(id)) {
      wired = src.includes('mob.${this.monster.floor}.${this.monster.slot}');
    }
    if (!wired && id.startsWith('hero.')) {
      wired = src.includes('hero.${actor.look}') || src.includes('hero.${look}');
    }
    if (!wired && /^cast\.(fire|water|lightning|rock)\.(cast|air|hit|nova)(\.[0-9]+)?$/.test(id)) {
      const [, el, ph] = id.match(/^cast\.(fire|water|lightning|rock)\.(cast|air|hit|nova)/);
      wired = src.includes(`${el}.${ph}`) || src.includes(`\${el}.${ph}`);
    }
    if (!wired && id.startsWith('step.')) {
      wired = src.includes('`step.${') || src.includes(`step.${id.split('.')[1]}`);
    }
    if (!wired && /^seat[1-4]$/.test(id)) wired = src.includes('`seat${');
    if (!wired && id.startsWith('vox.')) {
      wired = src.includes(`'${id.split('.')[1]}'`) || src.includes(`"${id.split('.')[1]}"`);
    }
    if (!wired) missing.push(id);
  }
  assert.deepEqual(missing, [], `unwired SFX IDs: ${missing.join(', ')}`);
});
