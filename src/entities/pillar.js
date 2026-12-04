// 暖色魔法光柱：重生时从露台中央直冲天际（复活时换成金色细光束复用）
import * as THREE from 'three';
import { PALETTE } from '../config.js';
import { glowMaterial } from '../util.js';

export class LightPillar {
  constructor(scene, color = PALETTE.pillar) {
    this.uniforms = { uColor: { value: new THREE.Color(color) }, uAlpha: { value: 0 }, uTime: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uColor; uniform float uAlpha, uTime; varying vec2 vUv;
        void main(){
          float fade = pow(1.0 - vUv.y, 1.8);
          float bands = 0.75 + 0.25 * sin(vUv.y * 40.0 - uTime * 18.0);
          gl_FragColor = vec4(uColor * fade * bands * uAlpha * 1.6, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.group = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.25, 26, 32, 1, true).translate(0, 13, 0), mat);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 26, 16, 1, true).translate(0, 13, 0), mat);
    this.ringMat = glowMaterial(color, { transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 1.4, 40).rotateX(-Math.PI / 2), this.ringMat);
    this.ring.position.y = 0.05;
    this.group.add(outer, core, this.ring);
    this.group.visible = false;
    this.group.renderOrder = 6;
    scene.add(this.group);
    this.t = 0;
  }

  play(x, z) {
    this.group.position.set(x, 0, z);
    this.t = 0;
    this.group.visible = true;
  }

  update(dt, particles) {
    if (!this.group.visible) return;
    this.t += dt;
    const k = this.t / 1.8;
    if (k >= 1) { this.group.visible = false; return; }
    const a = k < 0.12 ? k / 0.12 : Math.pow(1 - (k - 0.12) / 0.88, 1.5);
    this.uniforms.uAlpha.value = a;
    this.uniforms.uTime.value = this.t;
    this.ringMat.opacity = a * 0.8;
    this.ring.scale.setScalar(1 + k * 1.5);
    this.group.scale.set(1 + Math.sin(this.t * 25) * 0.04, 1, 1 + Math.sin(this.t * 25) * 0.04);
    particles.emit('pillar', this.group.position);
  }
}
