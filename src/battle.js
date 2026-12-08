// 波次管理：紫色传送门召唤敌人、第一层 6 波（见 config.js 的 WAVES：第 3 波精英、第 6 波老院长）、波次间补 4 桶 + 3 箱
import * as THREE from 'three';
import { WAVES, ISLAND } from './config.js';
import { APOTHEM } from './physics.js';
import { ENEMY_CLASSES } from './entities/enemies.js';
import { Headmaster } from './entities/boss.js';
import { glowMaterial, haloSprite } from './util.js';
import { spellCtx as ctx } from './spells.js';

const portals = [];
const tmp = new THREE.Vector3();

function makePortal(scene, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0.08, z);
  const mat = glowMaterial('#a55bff', { transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.09, 8, 32), mat);
  ring.rotation.x = Math.PI / 2;
  const inner = new THREE.Mesh(new THREE.CircleGeometry(0.66, 32), glowMaterial('#6d36c8', { transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }));
  inner.rotation.x = -Math.PI / 2;
  g.add(ring, inner, haloSprite('#a55bff', 2.2, 0.75));
  scene.add(g);
  const p = { g, ring, mat, t: 0, life: 1.25, x, z };
  portals.push(p);
  ctx.sfx('portal', tmp.set(x, 0.1, z));
  return p;
}

export class Battle {
  constructor(env) {
    Object.assign(this, env);
    this.enemies = [];
    this.boss = null;
    this.wave = 0;
    this.done = false;
    this.completed = false;
    this.spawnEnemy = this.spawnEnemy.bind(this);
  }

  // 顶部大血条显示谁：老院长优先，其次活着的精英怪
  get champion() { return this.boss ?? this.enemies.find((e) => e.elite && !e.dead && e.hp > 0) ?? null; }

  position(i, n) {
    const a = (i / Math.max(1, n)) * Math.PI * 2 + Math.random() * 0.35;
    const r = APOTHEM - 2.6 * ISLAND.scale; // 与岛同比例：刷新点离边缘的距离也放大
    return { x: Math.sin(a) * r, z: Math.cos(a) * r };
  }

  spawnEnemy(kind, x, z) {
    if (kind === 'boss') {
      this.boss = new Headmaster(this, x, z);
      this.enemies.push(this.boss);
      return this.boss;
    }
    const Type = ENEMY_CLASSES[kind];
    if (!Type) return null;
    const e = new Type(this, x, z);
    this.enemies.push(e);
    return e;
  }

  startWave(index) {
    this.wave = index;
    this.world.props.refill('barrel', index > 1 ? 4 : 0);
    this.world.props.refill('crate', index > 1 ? 3 : 0);
    this.completed = false;
    const def = WAVES[index - 1];
    if (!def) return;
    const lead = def.boss ? 1 : 0; // Boss 占第一个刷新点，护卫排在后面
    const kinds = (def.list ?? []).flatMap(([kind, count]) => Array.from({ length: count }, () => kind)).filter((k) => k !== 'boss');
    if (def.boss) {
      const p = this.position(0, kinds.length + 1);
      makePortal(this.scene, p.x, p.z);
      this.spawnEnemy('boss', p.x, p.z);
    }
    kinds.forEach((kind, i) => {
      const p = this.position(i + lead, kinds.length + lead);
      if (i % 3 === 0) makePortal(this.scene, p.x, p.z);
      const e = this.spawnEnemy(kind, p.x, p.z);
      if (e && def.hpUp) { e.hp += def.hpUp; e.maxHp += def.hpUp; }
    });
  }

  clear() {
    for (const e of this.enemies) {
      if (e.remove) e.remove();
      else if (e.body) { this.physics.remove(e.body); this.scene.remove(e.visualRoot); }
    }
    this.enemies.length = 0;
    this.boss = null;
    this.wave = 0;
    this.completed = false;
    this.done = false;
    for (const p of portals) { this.scene.remove(p.g); p.mat.dispose(); }
    portals.length = 0;
  }

  update(dt, t, heroes) {
    for (let i = portals.length - 1; i >= 0; i--) {
      const p = portals[i];
      p.t += dt;
      p.ring.rotation.z += dt * 2;
      p.g.scale.setScalar(1 + Math.sin(p.t * 14) * 0.08);
      p.mat.opacity = Math.max(0, 0.8 * (1 - p.t / p.life));
      if (p.t > p.life) { this.scene.remove(p.g); p.mat.dispose(); portals.splice(i, 1); }
    }
    for (const e of [...this.enemies]) {
      if (e.dead) continue;
      e.control(dt, heroes);
      e.update?.(dt, t);
    }
    this.enemies = this.enemies.filter((e) => !e.dead);
    if (this.boss?.dead) this.boss = null;
    if (this.wave > 0 && this.enemies.length === 0 && !this.completed) {
      this.completed = true;
      this.onWaveClear?.(this.wave);
    }
  }
}
