// 锯齿电弧 / 光束渲染：所有电弧段共用一个 InstancedMesh（1 次 draw call），每段带寿命与颜色
import * as THREE from 'three';

const MAX = 700;
const UP = new THREE.Vector3(0, 1, 0);
const dir = new THREE.Vector3();
const burstA = new THREE.Vector3();
const burstB = new THREE.Vector3(); // burst 专用起点/终点：不能复用 dir / sc，否则 zap() 内部改写 dir 会把终点拉回世界原点 (0, 0, 0)
const q = new THREE.Quaternion();
const sc = new THREE.Vector3();
const m4 = new THREE.Matrix4();
const col = new THREE.Color();
const pts = Array.from({ length: 24 }, () => new THREE.Vector3());

export class Arcs {
  constructor(scene) {
    const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const mat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, col.set('#ffffff'));
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
    scene.add(this.mesh);
    this.segs = [];
    this.pool = [];
  }

  seg(a, b, w, color, life) {
    if (this.segs.length >= MAX) return;
    const s = this.pool.pop() || { a: new THREE.Vector3(), b: new THREE.Vector3(), color: new THREE.Color() };
    s.a.copy(a);
    s.b.copy(b);
    s.w = w;
    s.color.set(color);
    s.life = s.max = life;
    this.segs.push(s);
  }

  // 一道锯齿闪电：中段抖动大、两端收拢；外层彩色粗线 + 内层白芯 + 随机小分叉
  zap(from, to, o = {}) {
    const color = o.color ?? '#ffe135';
    const life = o.life ?? 0.18;
    const w = o.width ?? 0.07;
    const len = from.distanceTo(to);
    const n = Math.min(22, Math.max(3, Math.round(len / (o.step ?? 0.55))));
    const jag = (o.jag ?? 0.32) * Math.min(1.6, 0.5 + len * 0.12);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const k = Math.sin(Math.PI * t) * jag;
      pts[i].lerpVectors(from, to, t);
      if (i > 0 && i < n) pts[i].add(dir.set(Math.random() - 0.5, (Math.random() - 0.5) * 0.7, Math.random() - 0.5).multiplyScalar(k * 2));
    }
    for (let i = 0; i < n; i++) {
      if (o.ground && (!Number.isFinite(o.ground(pts[i].x,pts[i].z)) || !Number.isFinite(o.ground(pts[i+1].x,pts[i+1].z)))) continue;
      this.seg(pts[i], pts[i + 1], w * 2.4, color, life);
      this.seg(pts[i], pts[i + 1], w, '#ffffff', life * 0.8);
      if (!o.ground && o.branches !== false && Math.random() < 0.22) {
        const end = dir.copy(pts[i]).add(sc.set(Math.random() - 0.5, Math.random() * 0.4 - 0.1, Math.random() - 0.5).multiplyScalar(len * 0.25 + 0.4));
        this.seg(pts[i], end, w * 1.2, color, life * 0.7);
      }
    }
  }

  // 身上炸开的锯齿小电弧（触电时）
  burst(center, count = 4, color = '#ffe135') {
    for (let i = 0; i < count; i++) {
      const a = burstA.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar(0.25);
      const b = burstB.set(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).normalize().multiplyScalar(0.75 + Math.random() * 0.5);
      this.zap(a.add(center), b.add(center), { color, life: 0.12, width: 0.035, step: 0.25, jag: 0.5, branches: false });
    }
  }

  // 粗光束（激光）：单帧有效，每帧重新提交
  beam(from, to, width, color, life = 0.03) {
    this.seg(from, to, width, color, life);
  }

  update(dt) {
    let n = 0;
    const list = this.segs;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      s.life -= dt;
      if (s.life <= 0) { this.pool.push(s); continue; }
      dir.subVectors(s.b, s.a);
      const len = dir.length();
      if (len < 1e-4) { this.pool.push(s); continue; }
      q.setFromUnitVectors(UP, dir.divideScalar(len));
      const k = s.life / s.max;
      m4.compose(s.a, q, sc.set(s.w * (0.6 + 0.4 * k), len, s.w * (0.6 + 0.4 * k)));
      this.mesh.setMatrixAt(n, m4);
      this.mesh.setColorAt(n, col.copy(s.color).multiplyScalar(0.35 + 0.65 * k));
      list[n++] = s;
    }
    list.length = n;
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  clear() {
    for (const s of this.segs) this.pool.push(s);
    this.segs.length = 0;
    this.mesh.count = 0;
  }
}
