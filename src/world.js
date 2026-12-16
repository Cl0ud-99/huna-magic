// 《浮空炼金露台》场景组装：地形高度函数 + 天空云海 + 岛体 + 喷泉 + 护栏 + 互动道具（爆炸水晶 / 木箱 / 弹跳蘑菇）
import * as THREE from 'three';
import { ISLAND } from './config.js';
import { APOTHEM, octagonExtent } from './physics.js';
import { createSky } from './world/sky.js';
import { createArena } from './world/arena.js';
import { createIslandTop } from './world/island.js';
import { createIslandBase } from './world/islandBase.js';
import { createFountain } from './world/fountain.js';
import { createRailings } from './world/fence.js';
import { createProps } from './world/props.js';
import { createContactShadows } from './world/contactShadows.js';
import { createGroundDetail } from './world/groundDetail.js';
import { createVista } from './world/vista.js';
import { createElementStones } from './world/elementStones.js';
import { ctx } from './spells/core.js';

const POOL2 = ISLAND.poolRadius ** 2;
const RIM2 = ISLAND.rimOuter ** 2;

// 地表高度：水池底 / 池沿 / 石台 / 岛外（-Infinity = 无支撑，会坠崖）
export function groundAt(x, z) {
  const r2 = x * x + z * z;
  if (r2 < POOL2) return ISLAND.poolFloorY;
  if (r2 < RIM2) return ISLAND.rimY;
  return octagonExtent(x, z) <= APOTHEM ? ISLAND.topY : -Infinity;
}

export function createWorld({ scene, physics, particles }) {
  physics.setGround(groundAt);
  // ?bare：只看地面。建筑、道具（含炸药桶）、炼金锅、装饰小物件、地面细节、接触阴影全部藏起来；物理和玩法照旧，只是看不见
  const BARE = typeof location !== 'undefined' && new URLSearchParams(location.search).has('bare');
  const hidden = [];
  const hide = (fn) => {
    if (!BARE) return fn();
    const before = new Set(scene.children);
    const out = fn();
    for (const o of scene.children) if (!before.has(o)) { o.visible = false; hidden.push(o); }
    return out;
  };
  const sky = createSky(scene);
  const terrace = new THREE.Group();
  scene.add(terrace);
  const top = createIslandTop(terrace);
  const ground = hide(() => createGroundDetail(BARE ? scene : terrace, top)); // 砖缝青苔、裂砖、碎石、落叶、草丛和小花
  const island = new THREE.Group(), decor = new THREE.Group();
  island.add(decor); scene.add(island); decor.visible = !BARE;
  const base = createIslandBase(island);
  const vista = createVista(island, particles, base.layers);
  const stones = createElementStones(decor);
  const fountain = createFountain(island, physics, particles);
  const railings = createRailings(island, physics, particles);
  const props = createProps(decor, physics, particles);
  function setIsland(enabled) {
    island.visible = enabled;
    for (const part of [fountain, railings, props]) part.setEnabled(enabled);
  }
  // 接触阴影：刚体脚下 + 蘑菇底下的暗片（见 contactShadows.js）
  const fixedSpots = [
    ...props.mushrooms.map((m) => ({ x: m.root.position.x, z: m.root.position.z, yaw: 0, hx: 0.34, hz: 0.34, rr: 0.34, spread: 0.6, a: 0.85 })),
  ];
  const spots = [];
  const contact = hide(() => createContactShadows(scene, physics, {
    statics: () => {
      spots.length = 0;
      if (island.visible) spots.push(...fixedSpots);
      return spots;
    },
  }));

  const v = new THREE.Vector3();

  // 通用环境反馈：对所有物理实体生效（玩家、道具、未来的怪物）
  physics.on('splash', (e) => {
    particles.emit('splash', v.set(e.x, e.y, e.z), { strength: e.strength });
    fountain.ripple(e.x, e.z, 0.6 + e.strength * 0.08);
    if (arena.floor === 1 && e.x * e.x + e.z * e.z <= POOL2) ctx.sfx('fountain', v, { gap: 240 });
  });
  physics.on('land', (e) => {
    const b = e.body;
    if (b.inWater) {
      particles.emit('splash', v.set(b.pos.x, ISLAND.waterY, b.pos.z), { strength: e.impact });
      fountain.ripple(b.pos.x, b.pos.z, 0.5 + e.impact * 0.05);
      if (arena.floor === 1 && b.pos.x * b.pos.x + b.pos.z * b.pos.z <= POOL2) ctx.sfx('fountain', v, { gap: 240 });
    } else if (e.impact > 3) {
      particles.emit('land', v.copy(b.pos), { radius: b.radius, strength: e.impact });
    }
  });

  function update(dt, t) {
    for (const o of hidden) o.visible = false; // 建筑修复 / 道具重置会把自己设回可见
    sky.update(dt, t);
    if (island.visible) {
      ground.update(t);
      base.update(dt, t);
      vista.update(dt, t);
      stones.update(t);
      fountain.update(dt, t);
      props.update(dt);
    }
    contact.update();
    for (const b of physics.bodies) {
      const ud = b.userData;
      // 穿过云海时喷出一团云雾
      if (b.pos.y < -3.4 && !ud.cloudDived) {
        ud.cloudDived = true;
        particles.emit('cloud', b.pos);
      } else if (b.grounded) {
        ud.cloudDived = false;
      }
      // 在水里走动时留下涟漪
      if (b.inWater && Math.hypot(b.vel.x, b.vel.z) > 1) {
        ud.rippleT = (ud.rippleT ?? 0) - dt;
        if (ud.rippleT <= 0) {
          ud.rippleT = 0.28;
          fountain.ripple(b.pos.x, b.pos.z, 0.45);
          particles.emit('wade', v.set(b.pos.x, ISLAND.waterY, b.pos.z));
        }
      }
    }
  }

  const arena = createArena({ scene, physics, particles, sky, fountain, base: terrace, setIsland });
  const noStones = { stones: [] };
  return { update, arena, sun: sky.sun, props, railings, fountain, contact, ground, vista,
    get groundAt() { return physics.groundAt; },
    get stones() { return island.visible ? stones : noStones; },
    reset() { const active = island.visible; arena.reset(); if (active) props.reset(); railings.reset(); },
  };
}
