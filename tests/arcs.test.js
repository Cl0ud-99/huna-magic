import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { Arcs } from '../src/spells/arcs.js';

// 回归：burst() 曾与 zap() 共用模块级临时向量 dir/sc，导致所有触电火花有一端被拉回世界原点 (0, 0, 0)（一层喷泉处）形成白黄粗光束
test('burst sparks stay centered on target instead of pulling to world origin', () => {
  const arcs = new Arcs({ add() {} });
  const center = new Vector3(8, 0.8, 6);

  for (let i = 0; i < 20; i++) {
    arcs.clear();
    arcs.burst(center, 5);
    assert.ok(arcs.segs.length > 0, 'burst emitted no segments');
    assert.deepEqual([center.x, center.y, center.z], [8, 0.8, 6], 'burst mutated center vector');
    for (const seg of arcs.segs) {
      const distA = seg.a.distanceTo(center);
      const distB = seg.b.distanceTo(center);
      assert.ok(distA < 2.5, `seg.a spawned ${distA.toFixed(2)}m away from center at (${seg.a.x.toFixed(2)}, ${seg.a.y.toFixed(2)}, ${seg.a.z.toFixed(2)})`);
      assert.ok(distB < 2.5, `seg.b spawned ${distB.toFixed(2)}m away from center at (${seg.b.x.toFixed(2)}, ${seg.b.y.toFixed(2)}, ${seg.b.z.toFixed(2)})`);
    }
  }
});

test('update drops degenerate zero-length segments without leaving stale instances', () => {
  const arcs = new Arcs({ add() {} });
  arcs.seg(new Vector3(4, 1, 2), new Vector3(4, 1, 2), 0.05, '#ffe135', 0.2);
  arcs.update(0.016);
  assert.equal(arcs.segs.length, 0);
  assert.equal(arcs.mesh.count, 0);

  arcs.seg(new Vector3(4, 1, 2), new Vector3(5, 1, 2), 0.05, '#ffe135', 0.2);
  arcs.update(0.016);
  assert.equal(arcs.segs.length, 1);
  assert.equal(arcs.mesh.count, 1);
});
