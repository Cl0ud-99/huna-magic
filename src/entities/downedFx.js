// 倒地 / 压扁时头顶旋转的黄色小星星；被拉起时的金色光束 + 地面进度环
import * as THREE from 'three';
import { glowMaterial } from '../util.js';

const STAR = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.045 : 0.11;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }).center();
})();
const SEGS = 24;

export class DownedFx {
  constructor(scene) {
    this.stars = new THREE.Group();
    const mat = glowMaterial('#ffe135');
    for (let i = 0; i < 5; i++) this.stars.add(new THREE.Mesh(STAR, mat));
    this.stars.visible = false;
    this.beamMat = glowMaterial('#ffd24a', { transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.6, 9, 20, 1, true).translate(0, 4.5, 0), this.beamMat);
    this.beam.visible = false;
    this.ring = new THREE.Group();
    const segMat = glowMaterial('#ffd24a', { transparent: true, opacity: 0.95, depthWrite: false });
    const segGeo = new THREE.BoxGeometry(0.2, 0.03, 0.08);
    for (let i = 0; i < SEGS; i++) {
      const a = (i / SEGS) * Math.PI * 2;
      const m = new THREE.Mesh(segGeo, segMat);
      m.position.set(Math.sin(a) * 1.0, 0.06, Math.cos(a) * 1.0);
      m.rotation.y = a + Math.PI / 2;
      this.ring.add(m);
    }
    this.ring.visible = false;
    this.ringBg = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.08, 48).rotateX(-Math.PI / 2), glowMaterial('#ffffff', { transparent: true, opacity: 0.25, depthWrite: false }));
    this.ringBg.position.y = 0.05;
    this.ring.add(this.ringBg);
    scene.add(this.stars, this.beam, this.ring);
    this.t = 0;
  }

  // stars: 是否显示星星；headY：头顶高度；progress：0~1 拉起进度
  update(dt, pos, stars, headY, progress) {
    this.t += dt;
    this.stars.visible = stars;
    if (stars) {
      this.stars.position.set(pos.x, pos.y + headY, pos.z);
      this.stars.children.forEach((s, i) => {
        const a = this.t * 3.2 + (i / 5) * Math.PI * 2;
        s.position.set(Math.cos(a) * 0.42, Math.sin(this.t * 6 + i) * 0.05, Math.sin(a) * 0.42);
        s.rotation.set(0, -a, this.t * 4);
      });
    }
    const on = progress > 0.001;
    this.beam.visible = on;
    this.ring.visible = on;
    if (on) {
      this.beam.position.set(pos.x, pos.y, pos.z);
      this.beamMat.opacity = 0.25 + progress * 0.45 + Math.sin(this.t * 20) * 0.05;
      this.beam.scale.set(1 + Math.sin(this.t * 12) * 0.05, 1, 1 + Math.sin(this.t * 12) * 0.05);
      this.ring.position.set(pos.x, pos.y, pos.z);
      const n = Math.round(progress * SEGS);
      for (let i = 0; i < SEGS; i++) this.ring.children[i].visible = i < n;
    }
  }

  hide() { this.stars.visible = false; this.beam.visible = false; this.ring.visible = false; }
}
