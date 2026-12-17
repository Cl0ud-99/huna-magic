// 法师视觉控制器：果冻挤压弹跳、移动倾斜、帽尖弹簧阻尼甩动、眼珠追随瞄准、手套摆动、坠崖翻滚
import * as THREE from 'three';
import { PLAYER, SPELLS } from '../config.js';
import { buildWizard, buildAimRing } from './wizardModel.js';
import { buildWizard as buildStudent, animateWizardRig } from '../studio/entities/wizardModel.js';
import { updateOrbs, updateStatusFx } from './wizardFx.js';
import { damp } from '../util.js';

const SEG_K = [170, 125, 95, 72];
const SEG_C = [11, 9, 7.5, 6];
const SEG_GAIN = [0.4, 0.55, 0.7, 0.85];
const clamp = THREE.MathUtils.clamp;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class WizardVisual {
  constructor(scene, particles, opts = {}) {
    this.m = opts.look ? buildStudent({look:opts.look, accessories:true, ground:opts.look.startsWith('xuewang')}) : buildWizard(opts);
    this.castTime = this.hurtTime = this.cheerTime = 0;
    this.tilt = new THREE.Euler();
    this.aim = buildAimRing();
    this.showAim = opts.aimRing !== false;
    scene.add(this.m.root);
    if (this.showAim) scene.add(this.aim.group);
    this.particles = particles;
    const { mats } = this.m;
    this.base = { robe: mats.robe.color.clone(), hat: mats.hat.color.clone(), glove: mats.glove.color.clone() };
    this.yawAngle = 0;
    this.phase = 0;
    this.sq = 0;
    this.sqV = 0;
    this.pancake = 0;
    this.wasSquashed = false;
    this.lean = new THREE.Vector2();
    this.tumble = new THREE.Vector2();
    this.hat = this.m.hatSegs.map(() => ({ x: 0, vx: 0, z: 0, vz: 0 }));
    this.prevVel = new THREE.Vector3();
    this.acc = new THREE.Vector3();
    this.recoil = 0;
    this.overload = 0;
    this.char = 0;
    this.blink = 2;
    this.fxT = 0;
    this.slots = [];
  }

  dispose() {
    const resources = new Set();
    for (const root of [this.m.root,this.aim.group]) {
      root.removeFromParent();
      root.traverse(node => {
        if (node.geometry && !node.isSprite) resources.add(node.geometry);
        for (const material of [node.material].flat()) {
          if (!material) continue;
          resources.add(material);
          if (material.map && !node.isSprite) resources.add(material.map);
        }
      });
    }
    for (const resource of resources) resource.dispose();
  }

  setSlots(elements) {
    this.slots = elements;
    const c = elements.length ? elements[elements.length - 1].color : SPELLS.neutralColor;
    const m = this.m;
    m.mats.crystal.color.set(c);
    m.mats.crystal.emissive.set(c);
    m.crystalHalo.material.color.set(c);
    m.crystalLight.color.set(c);
    this.aim.mat.color.set(c);
    m.pointerMat.color.set(c);
  }

  kick(type, amount = 1) {
    if (type === 'recoil' || type === 'nova') this.castTime = .62*(1-(this.windProgress ?? 0));
    if (type === 'hurt') { this.hurtTime = .36; this.cheerTime = 0; }
    if (type === 'respawn') this.castTime = this.hurtTime = this.cheerTime = 0;
    const rnd = () => Math.random() * 2 - 1;
    if (type === 'land') {
      this.sq -= Math.min(0.5, amount * 0.035);
      this.hat.forEach((h, i) => (h.vx += amount * 0.25 * (i + 1)));
    } else if (type === 'recoil') {
      this.recoil = 1;
      this.hat.forEach((h) => (h.vx -= 2));
    } else if (type === 'nova') {
      this.sq -= 0.3;
      this.hat.forEach((h, i) => { h.vx += rnd() * 4 * (i + 1); h.vz += rnd() * 4 * (i + 1); });
    } else if (type === 'overload') {
      this.overload = PLAYER.overloadTime;
    } else if (type === 'boom') {
      this.sq -= 0.35;
      this.char = Math.max(this.char, 0.55);
      this.hat.forEach((h, i) => { h.vx += rnd() * 6 * (i + 1); h.vz += rnd() * 6 * (i + 1); });
    } else if (type === 'cheer') {
      this.cheerTime = 1.15;
      this.sq = 0.28;
      this.sqV = 3.6;
      this.hat.forEach((h, i) => { h.vx -= 2.2 * (i + 1); h.vz += rnd() * 2.5 * (i + 1); });
    } else if (type === 'respawn') {
      this.tumble.set(0, 0);
      this.sq = 0;
      this.sqV = 0;
    }
  }

  update(dt, t, s) {
    const m = this.m;
    m.root.position.copy(s.pos);

    // 朝向瞄准方向（带阻尼），脚下箭头即时指向
    const dx = s.aimPoint.x - s.pos.x;
    const dz = s.aimPoint.z - s.pos.z;
    const aimYaw = Math.atan2(dx, dz);
    this.yawAngle += wrap(aimYaw - this.yawAngle) * (1 - Math.exp(-12 * dt));
    m.yaw.rotation.y = this.yawAngle;
    m.pointer.rotation.y = aimYaw;

    // 果冻行走：每一步挤压-拉伸 + 小跳，落脚冒灰
    const hs = Math.hypot(s.vel.x, s.vel.z);
    const mv = s.grounded ? Math.min(1.2, hs / PLAYER.speed) : 0;
    const prevStep = Math.floor(this.phase / Math.PI);
    this.phase += dt * hs * 2.1;
    if (Math.floor(this.phase / Math.PI) !== prevStep && mv > 0.3 && !s.inWater) this.particles.emit('dust', s.pos);
    const hop = Math.abs(Math.sin(this.phase)) * 0.12 * mv;
    const walkSq = -0.09 * Math.cos(2 * this.phase) * mv;
    this.sqV += (-230 * this.sq - 11 * this.sqV) * dt;
    this.sq += this.sqV * dt;

    // 压扁薄饼 → 结束时"啵"地弹回
    if (s.statuses.squashed > 0) {
      this.pancake = damp(this.pancake, 1, 28, dt);
      this.wasSquashed = true;
    } else if (this.wasSquashed) {
      this.wasSquashed = false;
      this.pancake = 0;
      this.sq = -0.75;
      this.sqV = 0;
      this.particles.emit('land', s.pos, { radius: 0.55, strength: 6 });
      this.hat.forEach((h, i) => (h.vx += (Math.random() - 0.5) * 8 * (i + 1)));
    }
    let sy = Math.max(0.15, (1 + walkSq) * (1 + this.sq));
    let sxz = 1 / Math.sqrt(sy);
    if (this.pancake > 0.001) {
      sy = THREE.MathUtils.lerp(sy, 0.12 + Math.sin(t * 30) * 0.008, this.pancake);
      sxz = THREE.MathUtils.lerp(sxz, 1.75, this.pancake);
    }
    this.cheerTime = Math.max(0, this.cheerTime - dt);
    const cheerHop = this.cheerTime > 0 && s.grounded && !s.downed ? Math.sin((1 - this.cheerTime / 1.15) * Math.PI * 2) ** 2 * 0.28 : 0;
    m.squash.scale.set(sxz, sy, sxz);
    m.squash.position.y = (hop + cheerHop) * (1 - this.pancake);

    // 身体朝移动方向微倾；坠崖时四脚朝天翻滚
    this.acc.subVectors(s.vel, this.prevVel).divideScalar(Math.max(dt, 1e-4)).clampLength(0, 60);
    this.prevVel.copy(s.vel);
    if (s.falling) {
      this.tumble.x += dt * 9;
      this.tumble.y += dt * 4;
      m.tilt.rotation.set(this.tumble.x, 0, this.tumble.y);
    } else if (s.downed) {
      // 倒地：仰面躺平，微微抽动
      this.lean.x = damp(this.lean.x, -1.35, 8, dt);
      m.tilt.rotation.set(this.lean.x + Math.sin(t * 3) * 0.04, 0, 0.18);
    } else {
      this.lean.x = damp(this.lean.x, clamp(s.vel.z * 0.035, -0.3, 0.3) * (1 - this.pancake), 10, dt);
      this.lean.y = damp(this.lean.y, clamp(-s.vel.x * 0.035, -0.3, 0.3) * (1 - this.pancake), 10, dt);
      m.tilt.rotation.set(this.lean.x, 0, this.lean.y);
    }

    if (m.rig?.gesture) {
      this.castTime = Math.max(0,this.castTime-dt);
      this.hurtTime = Math.max(0,this.hurtTime-dt);
      const hurt = s.statuses.shock > 0 || this.hurtTime > 0;
      const cheering = this.cheerTime > 0 && !s.downed && !hurt && !this.castTime && this.pancake <= 0.35;
      this.windProgress = s.windProgress;
      const casting = this.castTime>0 || s.windProgress!=null;
      const action = s.downed ? 'down' : hurt ? 'hit' : casting ? 'cast' : mv > .12 ? 'run' : cheering ? 'victory' : 'idle';
      const progress = action === 'cast' ? s.windProgress ?? (1-this.castTime/.62) : undefined;
      this.tilt.copy(m.tilt.rotation);
      m.face.react(s.downed ? 'sad' : this.pancake > .35 ? 'deadpan' : hurt || this.overload > 0 ? 'shock' : this.castTime ? 'angry' : cheering ? 'laugh' : null);
      animateWizardRig(m,dt,{action,progress});
      if (!s.downed) m.tilt.rotation.copy(this.tilt);
      m.squash.scale.x *= sxz;
      m.squash.scale.y *= sy;
      m.squash.scale.z *= sxz;
      m.crystalHalo.visible = this.slots.length > 0;
    } else this.updateBoss(dt,t,s,dx,dz,mv);
    m.crystal.rotation.y += dt * 2;
    m.crystalLight.intensity = 1.5 + Math.sin(t * 4) * 0.3;
    updateOrbs(this, dt, t, s);
    updateStatusFx(this, dt, t, s);
    const ag = this.aim.group;
    ag.visible = this.showAim && !s.falling && !s.downed;
    ag.position.set(s.aimPoint.x, s.aimY + 0.035, s.aimPoint.z);
    ag.scale.setScalar(1 + Math.sin(t * 5) * 0.05);
    this.aim.ring.rotation.y += dt * 1.2;
    m.pointer.visible = !s.falling && this.pancake < 0.5;
  }

  updateBoss(dt,t,s,dx,dz,mv) {
    const m = this.m;
    const ca = Math.cos(this.yawAngle);
    const sa = Math.sin(this.yawAngle);
    const lvx = ca * s.vel.x - sa * s.vel.z;
    const lvz = sa * s.vel.x + ca * s.vel.z;
    const lax = ca * this.acc.x - sa * this.acc.z;
    const laz = sa * this.acc.x + ca * this.acc.z;
    const tX = clamp(-(lvz * 0.055 + laz * 0.01), -0.7, 0.7);
    const tZ = clamp(lvx * 0.055 + lax * 0.01, -0.7, 0.7);
    this.hat.forEach((h, i) => {
      h.vx += (SEG_K[i] * (tX * SEG_GAIN[i] - h.x) - SEG_C[i] * h.vx) * dt;
      h.x += h.vx * dt;
      h.vz += (SEG_K[i] * (tZ * SEG_GAIN[i] - h.z) - SEG_C[i] * h.vz) * dt;
      h.z += h.vz * dt;
      m.hatSegs[i].rotation.set(h.x, 0, h.z);
    });

    // 眼珠滴溜转：瞳孔领先身体看向鼠标；坠崖时转圈圈
    const dist = Math.hypot(dx, dz) || 1;
    let px = clamp(((ca * dx - sa * dz) / dist) * 0.04, -0.03, 0.03);
    let py = clamp((dist - 5) * 0.006, -0.028, 0.015);
    if (s.falling) { px = Math.cos(t * 14) * 0.03; py = Math.sin(t * 14) * 0.03; }
    this.blink -= dt;
    let ey = 1.15;
    if (this.blink < 0) { ey = 0.12; if (this.blink < -0.12) this.blink = 2 + Math.random() * 3; }
    const wide = s.statuses.shock > 0 || s.falling ? 1.3 : 1;
    for (const e of m.eyes) {
      e.pupil.position.x = damp(e.pupil.position.x, px, 20, dt);
      e.pupil.position.y = damp(e.pupil.position.y, py, 20, dt);
      e.pupil.visible = ey > 0.5;
      e.white.scale.set(wide, ey * wide, 0.8);
    }

    // 手套摆动 / 施法后坐 / 坠崖乱挥
    const sw = Math.sin(this.phase) * mv;
    const fl = s.falling ? 1 : 0;
    this.recoil = damp(this.recoil, 0, 9, dt);
    m.handL.position.set(-0.56 - fl * 0.14, 0.42 + Math.sin(t * 3) * 0.03 + fl * (0.3 + Math.sin(t * 24) * 0.18), 0.1 + sw * 0.12);
    m.handR.position.set(0.56 + fl * 0.14, 0.46 + Math.sin(t * 3 + 1) * 0.03 + fl * (0.3 + Math.cos(t * 22) * 0.18), 0.16 - sw * 0.08 - this.recoil * 0.22);
    m.staff.rotation.x = 0.15 - this.recoil * 0.5;
  }
}
