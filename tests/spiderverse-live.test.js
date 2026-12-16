import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { buildSpiderverseMarkup } from '../src/classroom/menu/spiderverseMarkup.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSET_DIR = path.join(ROOT, 'src', 'classroom', 'menu', 'spiderverse');
const MANIFEST_PATH = path.join(ASSET_DIR, 'manifest.json');

test('spiderverse menu manifest and WebP assets are complete and non-empty', () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));

  for (const mode of ['land', 'port']) {
    const info = manifest[mode];
    assert.ok(info, `missing ${mode} entry in manifest.json`);
    assert.ok(info.layers && Object.keys(info.layers).length > 0, `missing ${mode} layers`);
    assert.ok(info.blinks && Object.keys(info.blinks).length > 0, `missing ${mode} blink rects`);
    assert.ok(info.layers.bg, `${mode} missing bg layer`);
    assert.ok(info.layers['city-mist'], `${mode} missing city-mist layer`);
    assert.ok(info.layers.nailong_baby, `${mode} missing upside-down nailong_baby hero layer`);
    assert.ok(info.blinks.nailong_baby, `${mode} missing nailong_baby blink`);
    assert.ok(info.layers.nailong, `${mode} missing plunger nailong wall layer`);
    assert.ok(info.blinks.nailong, `${mode} missing plunger nailong blink`);
    assert.ok(info.layers.taffy, `${mode} missing taffy layer`);
    assert.ok(info.wall && info.wall.length >= 16, `${mode} staring wall cast too small`);
    assert.ok(Number.isFinite(info.webAnchor?.x), `${mode}.webAnchor.x must be finite`);
    assert.ok(Number.isFinite(info.webAnchor?.topPct), `${mode}.webAnchor.topPct must be finite`);

    const posterPath = path.join(ASSET_DIR, `spiderverse-${mode}.webp`);
    assert.ok(fs.existsSync(posterPath), `missing fallback poster ${posterPath}`);
    assert.ok(fs.statSync(posterPath).size > 500, `fallback poster too small: ${posterPath}`);

    for (const [key, layer] of Object.entries(info.layers)) {
      const layerPath = path.join(ASSET_DIR, layer.file || `${mode}-${key}.webp`);
      assert.ok(fs.existsSync(layerPath), `missing layer WebP ${layerPath}`);
      assert.ok(fs.statSync(layerPath).size > 200, `layer WebP too small: ${layerPath}`);
    }

    for (const [key, blink] of Object.entries(info.blinks)) {
      const blinkPath = path.join(ASSET_DIR, blink.file || `${mode}-${key}-blink.webp`);
      assert.ok(fs.existsSync(blinkPath), `missing blink WebP ${blinkPath}`);
      assert.ok(fs.statSync(blinkPath).size > 150, `blink WebP too small: ${blinkPath}`);
    }
  }
});

test('buildSpiderverseMarkup emits live Spider-Verse parallax, pendulum hero, portal, and FX canvas', () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const urls = {
    'spiderverse-land': '/assets/spiderverse-land.webp',
    'spiderverse-port': '/assets/spiderverse-port.webp',
  };
  for (const mode of ['land', 'port']) {
    for (const key of Object.keys(manifest[mode].layers)) {
      urls[`${mode}-${key}`] = `/assets/${mode}-${key}.webp`;
    }
    for (const key of Object.keys(manifest[mode].blinks)) {
      urls[`${mode}-${key}-blink`] = `/assets/${mode}-${key}-blink.webp`;
    }
  }

  const html = buildSpiderverseMarkup(urls);
  for (const marker of [
    'sv-land',
    'sv-port',
    'sv-portal-hex',
    'sv-pendulum',
    'sv-web-line',
    'sv-city-mist',
    'data-hero="nailong_baby"',
    'data-hero="nailong"',
    'data-hero="taffy"',
    '<canvas class="sv-fx"',
    'poster-fallback',
    'hero-quip',
  ]) {
    assert.ok(html.includes(marker), `expected markup to contain ${marker}`);
  }
});

test('Theme B wiring in journal, main, ornaments, and style preserves liveMenu toggle and Theme C intact', () => {
  const menuDir = path.join(ROOT, 'src', 'classroom', 'menu');
  const journalSrc = fs.readFileSync(path.join(menuDir, 'journal.js'), 'utf8');
  const mainSrc = fs.readFileSync(path.join(menuDir, 'main.js'), 'utf8');
  const styleSrc = fs.readFileSync(path.join(menuDir, 'style.css'), 'utf8');
  const ornamentsSrc = fs.readFileSync(path.join(menuDir, 'ornaments.js'), 'utf8');
  const svCssSrc = fs.readFileSync(path.join(menuDir, 'spiderverse.css'), 'utf8');

  assert.match(journalSrc, /renderSpiderverseMarkup\s+as\s+journal/);
  assert.match(journalSrc, /attachSpiderverseWallpaper\s+as\s+journalMotion/);
  assert.match(mainSrc, /journalMotion\(menu\)/);
  assert.match(mainSrc, /name:\s*'纵横宇宙'/);
  assert.match(mainSrc, /object:\s*'时空蛛丝'/);
  assert.ok(ornamentsSrc.includes('纵横抽象宇宙'));
  assert.ok(styleSrc.includes('url(./spiderverse/spiderverse-land.webp)'));
  assert.ok(svCssSrc.includes(':root[data-live-menu="off"] #foyer[data-scene=B]'));
});
