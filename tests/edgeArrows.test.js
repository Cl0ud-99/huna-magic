import assert from 'node:assert/strict';
import test from 'node:test';
import { edgePlacement, EDGE_MARGIN } from '../src/ui/edgeArrows.js';

const W = 1280, H = 800, M = EDGE_MARGIN;

test('on-screen targets get no edge arrow', () => {
  assert.equal(edgePlacement(0, 0, false, W, H), null);
  assert.equal(edgePlacement(0.9, -0.9, false, W, H), null);
});

test('a target off the right edge is pinned to the right edge, pointing right', () => {
  const p = edgePlacement(3, 0, false, W, H);
  assert.ok(Math.abs(p.x - (W - M)) < 1e-6 && Math.abs(p.y - H / 2) < 1e-6, JSON.stringify(p));
  assert.ok(Math.abs(p.angle) < 1e-9);
});

test('a target behind the camera is mirrored to the opposite side', () => {
  const p = edgePlacement(0.2, 0, true, W, H);
  assert.ok(Math.abs(p.x - M) < 1e-6, JSON.stringify(p));
  assert.ok(Math.abs(Math.abs(p.angle) - Math.PI) < 1e-9);
  const centre = edgePlacement(0, 0, true, W, H);
  assert.ok(Math.abs(centre.y - (H - M)) < 1e-6, JSON.stringify(centre));
});

test('every placement stays inside the margin box, even on tiny viewports', () => {
  for (const [w, h] of [[W, H], [320, 568], [812, 375]]) {
    for (let i = 0; i < 500; i++) {
      const p = edgePlacement((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, Math.random() < 0.3, w, h);
      if (!p) continue;
      assert.ok(p.x >= M - 1e-6 && p.x <= w - M + 1e-6 && p.y >= M - 1e-6 && p.y <= h - M + 1e-6, `${w}x${h} ${JSON.stringify(p)}`);
    }
  }
});
