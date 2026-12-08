import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { ParticleSystem } from '../src/entities/particles.js';

// 回归：smoke / cloud 曾经复用同一个临时向量，导致所有烟雾都生成在世界原点（喷泉上方）
for (const name of ['smoke', 'cloud', 'burst', 'land', 'splash', 'spark']) {
  test(`${name} particles spawn where they were emitted`, () => {
    const ps = new ParticleSystem({ add() {} });
    const at = new Vector3(9, 1.5, -7);
    ps.emit(name, at, { count: 12 });
    const all = ps.layers.flatMap((L) => L.list);
    assert.ok(all.length > 0, `${name} emitted nothing`);
    for (const p of all) {
      const d = Math.hypot(p.pos.x - at.x, p.pos.z - at.z);
      assert.ok(d < 2, `${name} particle spawned ${d.toFixed(2)} m away at (${p.pos.x.toFixed(2)}, ${p.pos.z.toFixed(2)})`);
    }
  });
}
