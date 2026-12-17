// 地面区域场（SurfaceZone）：冰面 / 带电水洼 / 火径 / 浓雾 的生命周期与实体叠加检测
// 每个固定步长先把实体的地表状态复位，再按所在区域叠加效果；进入区域时发出 'zoneEnter'，
// 停留期间每 tickEvery 秒发出 'zoneTick'（伤害、点燃油桶等玩法逻辑由法术模块订阅处理）。
import { PHYSICS } from '../config.js';

export function makeZone(z) {
  return { age: 0, life: 5, radius: 2, tickEvery: 1, y: 0, air: false, airHeight: 3, ...z, inside: new Set(), last: new Map(), dead: false };
}

export function atZoneHeight(world, zone, pos, height = 0) {
  if (zone.air) return Math.abs(pos.y + height * 0.5 - zone.y) <= zone.airHeight * 0.5;
  return Math.abs(pos.y - world.groundAt(pos.x, pos.z)) <= 0.35;
}

export function inZone(world, zone, body) {
  if (body.offIsland || body.fallen) return false;
  const radius = world.clipGround ? zone.radius : zone.radius + body.radius * 0.5;
  return (body.pos.x - zone.x) ** 2 + (body.pos.z - zone.z) ** 2 <= radius ** 2
    && atZoneHeight(world, zone, body.pos, body.height);
}

export function resolveZones(world, h) {
  for (const b of world.bodies) {
    b.onIce = false;
    b.surfaceFriction = 1;
    b.slow = b.chillUntil>world.time ? .75 : 1;
  }
  const zones = world.zones;
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i];
    z.age += h;
    if (z.age >= z.life || z.dead) {
      z.dead = true;
      zones.splice(i, 1);
      continue;
    }
    if (z.type === 'fog') continue; // 浓雾只遮挡视线，不影响物理
    const now = new Set();
    for (const b of world.bodies) {
      if (!inZone(world, z, b)) continue;
      now.add(b.id);
      applyZone(z, b);
      if (!z.inside.has(b.id)) {
        z.last.set(b.id, world.time);
        world.emit('zoneEnter', { zone: z, body: b });
      } else if (world.time - (z.last.get(b.id) ?? 0) >= z.tickEvery) {
        z.last.set(b.id, world.time);
        world.emit('zoneTick', { zone: z, body: b });
      }
    }
    z.inside = now;
  }
}

function applyZone(z, b) {
  const s = b.statuses;
  if (z.type === 'snare') {
    if (b.userData.actor?.team==='player') b.slow=Math.min(b.slow,.55);
  } else if (z.type === 'chili') {
    if (b.userData.actor?.team==='enemy') b.slow=Math.min(b.slow,.75);
  } else if (z.type === 'ice') {
    if (b.userData.actor?.perks?.iceGrip) return;
    // 冰面：把实体摩擦临时压到 PHYSICS.iceFriction（0.02），变成刹不住的冰壶
    b.onIce = true;
    b.surfaceFriction = PHYSICS.iceFriction / Math.max(0.01, b.friction);
  } else if (z.type === 'shock') {
    // 带电水洼：只负责打湿 + 减速。僵直交给 spells.js 的进入 / 每秒电击（走 core.js hit()，我方角色有 3 秒水电保护期）
    s.wet = Math.max(s.wet, 2);
    b.slow = Math.min(b.slow, 0.3);
  } else if (z.type === 'fire') {
    if (s.wet > 0) s.wet = 0;
    else s.burn = Math.max(s.burn, 1.6);
  }
}
