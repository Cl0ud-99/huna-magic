// 地面区域场的视觉：冰晶贴片、带电水洼（跳跃小电弧）、火径火苗、翻滚浓白蒸汽云
// 区域本体（物理效果与生命周期）在 physics/zones.js；这里只负责跟随区域年龄淡入淡出。
import * as THREE from 'three';
import { ZONES } from '../config.js';
import { ctx } from './core.js';
import { freeTarget } from './aim.js';
import { glowMaterial } from '../util.js';

const visuals = [];
const DISC = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2);
const EDGE = new THREE.RingGeometry(.955,1,64).rotateX(-Math.PI/2);
const SPIKE = new THREE.ConeGeometry(0.16, 0.6, 5).translate(0, 0.3, 0);
const PUFF = new THREE.IcosahedronGeometry(1, 2);
const tmp = new THREE.Vector3();
const tmp2 = new THREE.Vector3();
const rnd = (a, b) => a + (b - a) * Math.random();

export function castZone(type, caster, mode) {
  const point = mode === 'nova' ? caster.body.pos : freeTarget(caster, 10);
  const air = !Number.isFinite(ctx.physics.groundAt(point.x, point.z));
  return addZone(type, point.x, point.z, caster.body, air ? { air, y: point.y } : {});
}

export function addZone(type, x, z, by = null, extra = {}) {
  const ground = ctx.physics.groundAt(x, z);
  if (type !== 'fog' && !Number.isFinite(ground) && !extra.air) return null;
  const zone = ctx.physics.addZone({ type, x, z, y: Math.max(0, ground), by, ...ZONES[type], ...extra });
  const g = new THREE.Group();
  g.position.set(x, zone.y, z);
  const v = { zone, g, mats: [], puffs: [], t: 0 };
  if (type === 'ice') {
    const mat = new THREE.MeshStandardMaterial({ color: '#d4f3ff', emissive: '#7fd6ff', emissiveIntensity: 0.3, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.78, depthWrite: false });
    const disc = new THREE.Mesh(DISC, mat);
    disc.scale.setScalar(zone.radius);
    disc.position.y = 0.05;
    disc.receiveShadow = true;
    const spikeMat = glowMaterial('#bff0ff', { transparent: true, opacity: 0.9 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rnd(-0.2, 0.2);
      const s = new THREE.Mesh(SPIKE, spikeMat);
      s.position.set(Math.cos(a) * zone.radius * rnd(0.75, 0.97), 0.02, Math.sin(a) * zone.radius * rnd(0.75, 0.97));
      s.rotation.set(rnd(-0.4, 0.4), rnd(0, 6), rnd(-0.4, 0.4));
      s.scale.setScalar(rnd(0.6, 1.4));
      g.add(s);
    }
    g.add(disc);
    v.mats.push([mat, 0.78], [spikeMat, 0.9]);
  } else if (type === 'shock') {
    const mat = new THREE.MeshStandardMaterial({ color: '#5fe0ff', emissive: '#2aa8ff', emissiveIntensity: 0.55, roughness: 0.08, transparent: true, opacity: 0.72, depthWrite: false });
    const disc = new THREE.Mesh(DISC, mat);
    disc.scale.setScalar(zone.radius);
    disc.position.y = 0.05;
    g.add(disc);
    v.mats.push([mat, 0.72]);
    const rim=glowMaterial('#ffdf42',{transparent:true,depthWrite:false});
    const edge=new THREE.Mesh(EDGE,rim);
    edge.position.y=.068;
    edge.scale.setScalar(zone.radius);
    edge.renderOrder=3;
    g.add(edge);
    v.mats.push([rim,1]);
  } else if (type === 'chili') {
    const sauce = glowMaterial('#ff5025',{transparent:true,depthWrite:false});
    const disc = new THREE.Mesh(DISC,sauce);
    disc.scale.setScalar(zone.radius);
    disc.position.y=.06;
    g.add(disc);
    v.mats.push([sauce,.38]);
  } else if (type === 'fog') {
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eef2ff', emissiveIntensity: 0.35, roughness: 1, transparent: true, opacity: 0.88, depthWrite: false });
    for (let i = 0; i < 11; i++) {
      const p = new THREE.Mesh(PUFF, mat);
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * zone.radius * 0.8;
      p.userData = { x: Math.cos(a) * r, z: Math.sin(a) * r, y: rnd(0.4, 1.8), s: rnd(0.9, 1.7), ph: rnd(0, 6), sp: rnd(-1, 1) };
      g.add(p);
      v.puffs.push(p);
    }
    v.mats.push([mat, 0.88]);
  }
  if (type !== 'fog' && !zone.air && ctx.physics.clipGround) for (const [material] of v.mats) ctx.physics.clipGround(material);
  ctx.scene.add(g);
  visuals.push(v);
  return zone;
}

export function updateZoneFx(dt) {
  const { particles, arcs } = ctx;
  for (let i = visuals.length - 1; i >= 0; i--) {
    const v = visuals[i];
    const z = v.zone;
    v.t += dt;
    if (z.dead) { dispose(v); visuals.splice(i, 1); continue; }
    const fadeIn = Math.min(1, z.age / 0.25);
    const fadeOut = Math.min(1, (z.life - z.age) / 0.7);
    const k = z.type==='shock' ? 1 : Math.min(fadeIn,fadeOut);
    for (const [m, base] of v.mats) m.opacity = base * k;
    if (z.type === 'ice') v.g.scale.setScalar(0.4 + 0.6 * fadeIn);
    if (z.type === 'shock' && Math.random() < 0.55) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * z.radius * 0.9;
      tmp.set(z.x + Math.cos(a) * r, z.y + 0.08, z.z + Math.sin(a) * r);
      tmp2.set(tmp.x + rnd(-0.9, 0.9), z.y + 0.1 + Math.random() * 0.25, tmp.z + rnd(-0.9, 0.9));
      arcs.zap(tmp, tmp2, { ground: !z.air && ctx.physics.clipGround && ctx.physics.groundAt, color: Math.random() < 0.5 ? '#fff6a8' : '#bff6ff', life: 0.1, width: 0.03, step: 0.2, jag: 0.6, branches: false });
    } else if (z.type === 'fire' && k > 0.2) {
      tmp.set(z.x + rnd(-0.45, 0.45), 0.08, z.z + rnd(-0.45, 0.45));
      if (!Number.isFinite(ctx.physics.groundAt(tmp.x,tmp.z))) continue;
      particles.spawn({ pos: tmp, vel: tmp2.set(rnd(-0.3, 0.3), rnd(1.5, 2.6), rnd(-0.3, 0.3)), life: rnd(0.3, 0.5), size: 0.16 * k, sizeEnd: 0.03, color: Math.random() < 0.5 ? '#ff7a2a' : '#ffc24a', glow: true });
    } else if (z.type === 'fog') {
      for (const p of v.puffs) {
        const u = p.userData;
        const s = u.s * (0.85 + 0.15 * Math.sin(v.t * 1.6 + u.ph)) * (0.5 + 0.5 * fadeIn);
        p.position.set(u.x + Math.sin(v.t * 0.7 + u.ph) * 0.35, u.y + Math.sin(v.t * 0.9 + u.ph) * 0.15, u.z + Math.cos(v.t * 0.6 + u.ph) * 0.35);
        p.rotation.y += u.sp * dt;
        p.scale.set(s, s * 0.8, s);
      }
    }
  }
}

function dispose(v) {
  ctx.scene.remove(v.g);
  for (const [m] of v.mats) m.dispose();
}

export function clearZoneFx() {
  for (const v of visuals) dispose(v);
  visuals.length = 0;
  ctx.physics.clearZones();
}
