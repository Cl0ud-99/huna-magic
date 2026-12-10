// 过载炸膛惩罚（第 3 颗元素塞进已满的槽位）：清空槽位后随机触发一种 —— 全员变羊 / 100t 铁砧砸头 / 4 只自爆鸡
import * as THREE from 'three';
import { OVERLOAD } from '../config.js';
import { ctx, ctrlScale } from './core.js';
import { dropAnvil } from './anvil.js';
import { spawnChickens } from '../entities/chickens.js';

const KINDS = ['sheep', 'anvil', 'chickens'];
const HEAD = { sheep: '炸膛！全员变羊！', anvil: '炸膛！100 吨铁砧！', chickens: '炸膛！自爆鸡出笼！' };

export function overload(caster, forced = null) {
  const b = caster.body;
  const kind = forced ?? KINDS[Math.floor(Math.random() * KINDS.length)];
  ctx.say(b, HEAD[kind], '#ff6a4a', { big: true });
  ctx.shake(0.35);
  ctx.sfx('overload', b.pos);
  ctx.events.emit('overload', { caster: b, kind });
  if (kind === 'sheep') {
    for (const t of ctx.physics.bodies) {
      const a = t.userData.actor;
      if (!a?.visualRoot || a.canSheep === false) continue;
      if (Math.hypot(t.pos.x - b.pos.x, t.pos.z - b.pos.z) > OVERLOAD.sheepRadius) continue;
      t.statuses.sheep = OVERLOAD.sheepTime * ctrlScale(t); // 韧性缩短变羊时间
      t.statuses.burn = 0;
    }
    return null;
  }
  if (kind === 'anvil') {
    return dropAnvil(new THREE.Vector3(b.pos.x, 0, b.pos.z), { by: b, label: true, scale: 1.45, warn: 0.4 });
  }
  spawnChickens(b, OVERLOAD.chickens);
  return null;
}
