import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDINGS, ISLAND } from '../src/config.js';
import { APOTHEM, octagonExtent } from '../src/physics.js';
import { CAULDRON_POS } from '../src/world/cauldron.js';
import { BARRELS, CRATES, MUSHROOMS } from '../src/world/props.js';
import { ROAD_COUNT, roadAt, roadEdge } from '../src/world/roads.js';
import { DECOR_SITES, DECOR_FOOT, SPAWN_RING, decorProblems, footSamples } from '../src/world/decorSites.js';

const near = (list, x, z, r) => list.some(([px, pz, pr = 0]) => Math.hypot(px - x, pz - z) < r + pr);

test('every decor site passes the placement check', () => {
  const problems = decorProblems();
  assert.deepEqual(problems, []);
});

test('there is something to look at, and every kind has a footprint entry', () => {
  assert.ok(DECOR_SITES.length >= 60, `only ${DECOR_SITES.length} decor sites`);
  for (const s of DECOR_SITES) {
    assert.ok(DECOR_FOOT[s.kind], `no footprint for ${s.kind}`);
    assert.ok(Number.isFinite(s.x) && Number.isFinite(s.z) && Number.isFinite(s.yaw), `bad site ${s.kind}`);
    assert.ok(octagonExtent(s.x, s.z) < APOTHEM, `${s.kind} is off the island`);
  }
  for (const kind of ['lamp', 'bench', 'signpost', 'noticeBoard', 'barrels', 'sacks', 'hay', 'firewood', 'flowerBed', 'planter', 'clothesline', 'fence', 'dummy', 'rack', 'books', 'garden', 'potionCrate']) {
    assert.ok(DECOR_SITES.some((s) => s.kind === kind), `no ${kind} placed`);
  }
});

test('no decor footprint overlaps a road', () => {
  for (const s of DECOR_SITES) for (const [x, z] of footSamples(s)) assert.ok(roadEdge(x, z) >= 0.1, `${s.kind} at ${s.x.toFixed(1)},${s.z.toFixed(1)} reaches the road`);
});

test('nothing sits on the monster spawn ring, props, cauldron or spawn point', () => {
  const props = [...BARRELS, ...CRATES].map(([x, z]) => [x, z, 0.8]).concat(MUSHROOMS.map(([x, z]) => [x, z, 1.0]));
  for (const s of DECOR_SITES) {
    const r = DECOR_FOOT[s.kind].r, d = Math.hypot(s.x, s.z);
    assert.ok(Math.abs(d - SPAWN_RING) >= 1.0 + r * 0.3, `${s.kind} on the spawn ring`);
    assert.ok(!near(props, s.x, s.z, r * 0.6), `${s.kind} on a prop`);
    assert.ok(Math.hypot(s.x - CAULDRON_POS.x, s.z - CAULDRON_POS.z) >= 1.9 + r * 0.5, `${s.kind} against the cauldron`);
    assert.ok(Math.hypot(s.x - ISLAND.spawn.x, s.z - ISLAND.spawn.z) >= 1.8 + r * 0.5, `${s.kind} on the spawn point`);
  }
});

test('doorways stay clear so nobody walks into a lamp', () => {
  for (const s of DECOR_SITES) {
    for (const [, bx, bz, yaw = 0] of BUILDINGS.sites) {
      const dx = s.x - bx, dz = s.z - bz, lx = dx * Math.cos(yaw) - dz * Math.sin(yaw), lz = dx * Math.sin(yaw) + dz * Math.cos(yaw);
      assert.ok(!(Math.abs(lx) < 0.7 + DECOR_FOOT[s.kind].r * 0.3 && lz > 0 && lz < 2.4), `${s.kind} blocks a doorway`);
    }
  }
});

test('the placement check catches a site dropped on a road', () => {
  const p = roadAt(0, 0.5);
  const bad = [{ kind: 'bench', x: p.x, z: p.z, yaw: 0 }];
  assert.ok(decorProblems(bad).some((m) => m.includes('路面')), 'a bench on the road was not flagged');
});

test('every road gets its own lamps', () => {
  assert.ok(ROAD_COUNT >= BUILDINGS.sites.filter(([k]) => BUILDINGS[k].road !== false).length, 'road count');
  const lamps = DECOR_SITES.filter((s) => s.kind === 'lamp');
  assert.ok(lamps.length >= 12, `only ${lamps.length} lamps`);
  for (const l of lamps) assert.ok(/^#[0-9a-f]{6}$/i.test(l.glow), `lamp glow ${l.glow}`);
});
