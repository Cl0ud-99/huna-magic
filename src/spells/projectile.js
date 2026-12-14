// 通用弹道：重力 / 地面弹跳或贴地滚动 / 撞墙反弹 / 命中实体回调 / 拖尾 / 借用点光源
// 所有飞行法术球（火球、石头、水柱、保龄球、雷球、泥球）都基于它，磁力奇点也能统一吸住它们。
import * as THREE from 'three';
import { floorEntry, sweepProjectile } from '../physics/projectileSweep.js';
import { ctx, grabLight, releaseLight } from './core.js';

export const projectiles = new Set();
const n = new THREE.Vector3();
const MAX_WALL_BOUNCES = 4;

function staticOffset(s, p, out) {
  if (s.ax === undefined) return out.set(p.x - s.x, 0, p.z - s.z);
  const ex = s.bx - s.ax, ez = s.bz - s.az;
  const t = THREE.MathUtils.clamp(((p.x - s.ax) * ex + (p.z - s.az) * ez) / (ex * ex + ez * ez || 1), 0, 1);
  return out.set(p.x - (s.ax + ex * t), 0, p.z - (s.az + ez * t));
}

function outwardNormal(s, offset) {
  if (offset.lengthSq() < 1e-8) offset.set(s.nx ?? 1, 0, s.nz ?? 0);
  return offset.normalize();
}

export function staticNormal(s, p, out) { return outwardNormal(s, staticOffset(s, p, out)); }

export class Projectile {
  // o: { pos, vel, radius, gravity, life, caster, immune, object, light, lightPower, trail(proj),
  //      ground: 'end' | 'bounce' | 'roll', groundE, maxBounces, wall: 'end' | 'bounce', wallE,
  //      pierce, onBody(body, proj) → true 表示结束, onEnd(proj, reason, body), onStep(proj, dt) }
  constructor(o) {
    this.o = o;
    this.pos = o.pos.clone();
    this.vel = o.vel.clone();
    this.motionFrom = new THREE.Vector3();
    this.motionTo = new THREE.Vector3();
    this.radius = o.radius ?? 0.25;
    this.age = 0;
    this.bounces = 0;
    this.done = false;
    this.hitIds = new Set();
    // 发射时正在结算的法术（spells.js castSpell 写入 ctx.castKey），元素石按它判断是不是同元素
    this.castKey = ctx.castKey ?? null;
    if (this.castKey) ctx.castShots = (ctx.castShots ?? 0) + 1;
    this.object = o.object ?? null;
    if (this.object) { this.object.position.copy(this.pos); ctx.scene.add(this.object); }
    this.light = o.light ? grabLight(o.light, o.lightPower ?? 6) : null;
    projectiles.add(this);
  }

  update(dt) {
    if (this.done) return;
    const o = this.o, startAge = this.age;
    this.age += dt;
    if (this.age > (o.life ?? 2)) return this.end('expire');
    this.motionFrom.copy(this.pos);
    this.vel.y += (o.gravity ?? 0) * dt;
    this.pos.addScaledVector(this.vel, dt);
    o.onStep?.(this, dt);
    if (this.done) return;

    this.motionTo.copy(this.pos);
    this.trace(dt, startAge);
    if (this.done) return;
    if (this.object) this.object.position.copy(this.pos);
    if (this.light) this.light.light.position.copy(this.pos);
    o.trail?.(this);
  }

  trace(remaining, age) {
    const o = this.o, { physics } = ctx;
    const from = this.motionFrom, to = this.motionTo;
    const mode = o.ground ?? 'end';
    let wallBounces = 0;
    for (;;) {
      const g = physics.groundAt(to.x, to.z);
      const lands = g !== -Infinity && to.y - this.radius < g && to.y > g - 1.2;
      const stopsAtFloor = lands && mode !== 'roll';
      if (lands && mode === 'roll') to.y = g + this.radius;
      const floorT = stopsAtFloor ? floorEntry(physics, from, to, this.radius) : 1;
      const immuneLeft = (o.immune ?? 0.2) - age;
      const casterStartsAt = immuneLeft <= 0 ? 0 : remaining > 0 ? immuneLeft / remaining : Infinity;
      const hits = sweepProjectile(physics, from, to, this.radius, { hitIds: this.hitIds, caster: o.caster, casterStartsAt });
      let nextLeg;
      for (const hit of hits) {
        if (stopsAtFloor && hit.t >= floorT) break;
        this.pos.lerpVectors(from, to, hit.t);
        if (hit.wall) {
          if (hit.wall.building || hit.wall.rail || hit.wall.coolant) ctx.events.emit('projectileWall', { wall: hit.wall, proj: this, by: o.caster ?? null });
          if (hit.wall.rail?.broken) continue; // 护栏被这一下打碎：法术弹穿过缺口继续飞
          if (o.wall !== 'bounce') return this.end('wall');
          this.reflect(hit.wall);
          // 防止在夹角中反复以 t=0 撞墙；下一帧从最后一个有效接触点继续。
          if (this.done || ++wallBounces >= MAX_WALL_BOUNCES) return;
          nextLeg = hit;
          break;
        }
        this.hitIds.add(hit.body.id);
        const { x, y, z } = this.vel;
        const stop = o.onBody?.(hit.body, this);
        if (stop !== false && !o.pierce) return this.end('body', hit.body);
        if (this.done) return;
        // 水弹穿过目标会减速，不能沿尚未减速的旧路径继续命中。
        if (this.vel.x !== x || this.vel.y !== y || this.vel.z !== z) { nextLeg = hit; break; }
      }
      if (!nextLeg) {
        this.pos.lerpVectors(from, to, floorT);
        if (lands) this.land(mode, physics.groundAt(this.pos.x, this.pos.z));
        if (!this.done && this.pos.y < -22) this.end('fell');
        return;
      }
      age += remaining * nextLeg.t;
      remaining *= 1 - nextLeg.t;
      if (remaining <= 1e-8) return;
      from.copy(this.pos);
      to.copy(from).addScaledVector(this.vel, remaining);
    }
  }

  land(mode, ground) {
    const o = this.o;
    this.pos.y = ground + this.radius;
    if (mode === 'roll') {
      if (this.vel.y < -3 && o.groundE) this.vel.y = -this.vel.y * o.groundE;
      else this.vel.y = Math.max(0, this.vel.y);
    } else if (mode === 'bounce' && this.bounces < (o.maxBounces ?? 1)) {
      this.vel.y = Math.abs(this.vel.y) * (o.groundE ?? 0.5);
      this.vel.x *= 0.8;
      this.vel.z *= 0.8;
      this.bounces++;
      o.onBounce?.(this);
    } else {
      this.pos.y = ground + this.radius * 0.5;
      this.end('ground');
    }
  }

  reflect(wall) {
    const distance = staticOffset(wall, this.pos, n).length();
    outwardNormal(wall, n);
    const vn = this.vel.dot(n);
    if (vn < 0) this.vel.addScaledVector(n, -vn * (1 + (this.o.wallE ?? 0.9)));
    // 也处理弹体起点已经重叠的情况，避免原地再次命中同一墙面。
    const reach = this.radius + (wall.thickness ?? wall.radius);
    this.pos.addScaledVector(n, Math.max(0, reach - distance) + 1e-4);
    if (vn < 0) this.o.onWall?.(this, wall);
  }

  end(reason, body = null) {
    if (this.done) return;
    this.o.onEnd?.(this, reason, body);
    this.dispose();
  }

  dispose() {
    if (this.done) return;
    this.done = true;
    projectiles.delete(this);
    if (this.object) ctx.scene.remove(this.object);
    releaseLight(this.light);
    this.o.onDispose?.(this);
  }
}
