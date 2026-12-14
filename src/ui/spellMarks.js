import { Vector3 } from 'three';
import { forEachSpellAnchor } from '../spells.js';
import { attr, flag, text } from './hudDom.js';

export function createSpellMarks(layer) {
  const pool = [], point = new Vector3();
  let count = 0;

  function make() {
    const badge = document.createElement('span');
    badge.className = 'hm-seat hm-spell-mark';
    layer.prepend(badge);
    pool.push(badge);
    return badge;
  }

  function update(camera, placed) {
    count = 0;
    const width = window.innerWidth, height = window.innerHeight;
    forEachSpellAnchor((seat, position, radius) => {
      point.set(position.x, (position.y ?? 0) + radius, position.z).project(camera);
      if (Math.abs(point.z) > 1 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1) return;
      const left = Math.round((1 + point.x) * width / 2);
      const bottom = Math.round((1 - point.y) * height / 2) - (radius ? 8 : 5);
      if (placed.some(other => Math.abs(other.x - left) < other.w / 2 + 10 && bottom > other.y - other.hgt && bottom - 20 < other.y)) return;
      const badge = pool[count] ?? make();
      count++;
      attr(badge, 'data-seat', seat);
      text(badge, seat);
      flag(badge, 'area', radius === 0);
      badge.hidden = false;
      badge.style.transform = `translate(${left - 8}px, ${bottom - 17}px)`;
      placed.push({ x: left, y: bottom, w: 20, hgt: 21 });
    });
    for (let index = count; index < pool.length; index++) pool[index].hidden = true;
  }

  function clear() {
    for (const badge of pool) badge.remove();
    pool.length = 0;
  }

  return { update, clear };
}
