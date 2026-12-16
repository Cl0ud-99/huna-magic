import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import manifest from '../src/classroom/menu/live/manifest.json' with { type: 'json' };
import { buildMorningMarkup } from '../src/classroom/menu/liveMarkup.js';
import { musicEnergy } from '../src/audioMix.js';

test('主菜单动态壁纸 manifest 与所有 WebP 分层资源完整存在', () => {
  const liveDir = new URL('../src/classroom/menu/live/', import.meta.url);
  for (const mode of ['land', 'port']) {
    const info = manifest[mode];
    assert.ok(info, mode);
    assert.equal(info.stones.length, 6, `${mode} stones`);
    assert.ok(info.guestEyes, `${mode} guestEyes`);
    for (const k of ['left', 'top', 'width', 'height', 'angle']) {
      assert.equal(typeof info.guestEyes[k], 'number', `${mode} guestEyes.${k}`);
    }
    for (const entry of Object.values(info.layers)) {
      const fileUrl = new URL(entry.file, liveDir);
      assert.ok(existsSync(fileUrl), entry.file);
      assert.ok(statSync(fileUrl).size > 500, entry.file);
    }
    for (const entry of Object.values(info.blinks)) {
      const fileUrl = new URL(entry.file, liveDir);
      assert.ok(existsSync(fileUrl), entry.file);
      assert.ok(statSync(fileUrl).size > 200, entry.file);
    }
  }
  assert.equal(manifest.land.pennants.length, 3, 'land pennants');
});

test('musicEnergy 在无浏览器音频上下文时安全返回 0', () => {
  assert.equal(musicEnergy(), 0);
});

test('buildMorningMarkup 生成横竖分层舞台、主角色交互与降级底图', () => {
  const stub = new Proxy({}, { get: (_, key) => `/stub/${String(key)}.webp` });
  const html = buildMorningMarkup(stub, '<polygon points="0,0 1,1"/>');
  for (const marker of [
    'class="poster-fallback"',
    'class="poster"',
    'class="live-stage live-land"',
    'class="live-stage live-port"',
    'class="live-fx"',
    'class="cast-actor"',
    'class="sky-castle-bob"',
    'class="delight"',
    'data-look="nailong_baby"',
    'data-hero="taffy"',
    'data-hero="armor"',
    'class="stones"',
    'class="cloud-track"',
  ]) {
    assert.ok(html.includes(marker), `missing ${marker}`);
  }
  assert.ok(!html.includes('class="cloud-pocket"'), 'cloud-pocket should be removed');
});
