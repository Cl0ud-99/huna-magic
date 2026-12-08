// 屏幕边缘箭头：倒地的队友不在画面里时，在屏幕边缘显示一枚指向他的金色徽章（名字 + 距离 / 救援进度）。
// 队友回到画面内时不显示（头顶已有「倒地 · 快来拉我」）；玩家自己倒地时也不显示。
import * as THREE from 'three';
import { text } from './hudDom.js';

const v = new THREE.Vector3();
export const EDGE_MARGIN = 46; // 徽章中心离屏幕边缘的距离（px），徽章 + 下方小字都能留在屏幕内

// NDC 坐标 → 屏幕边缘位置；目标在画面内时返回 null。behind：目标在相机背后（投影需翻转）
export function edgePlacement(nx, ny, behind, w, h, margin = EDGE_MARGIN) {
  let x = nx, y = ny;
  if (behind) { x = -x; y = -y; }
  if (!behind && Math.abs(x) <= 0.96 && Math.abs(y) <= 0.96) return null;
  const sx = (x * w) / 2, sy = (-y * h) / 2;
  const hx = Math.max(1, w / 2 - margin), hy = Math.max(1, h / 2 - margin);
  if (Math.hypot(sx, sy) < 1e-6) return { x: w / 2, y: h / 2 + hy, angle: Math.PI / 2 }; // 正后方：放在底边
  const t = Math.min(hx / Math.max(Math.abs(sx), 1e-9), hy / Math.max(Math.abs(sy), 1e-9));
  return { x: w / 2 + sx * t, y: h / 2 + sy * t, angle: Math.atan2(sy, sx) };
}

export function createEdgeArrows(root) {
  const layer = document.createElement('div');
  layer.className = 'hm-edges';
  layer.setAttribute('aria-hidden', 'true');
  root.appendChild(layer);
  const els = new Map();
  let player = null, list = [];

  function make(a) {
    const el = document.createElement('div');
    el.className = 'hm-edge';
    el.innerHTML = '<i class="hm-edge-dir"></i><span class="hm-edge-tag"><b></b></span><small></small>';
    layer.appendChild(el);
    const item = { el, dir: el.querySelector('.hm-edge-dir'), name: el.querySelector('b'), info: el.querySelector('small'), shown: false };
    els.set(a, item);
    return item;
  }

  function hide(item) { if (item?.shown) { item.el.style.display = 'none'; item.shown = false; } }

  function sync(p, allies = []) {
    player = p;
    list = allies.filter(Boolean);
    for (const [a, item] of els) if (!list.includes(a)) { item.el.remove(); els.delete(a); }
  }

  function update(camera) {
    const w = window.innerWidth, h = window.innerHeight;
    for (const a of list) {
      let place = null;
      if (a.downed && a.body && player?.body && player.state === 'alive') {
        const p = a.visualRoot?.position ?? a.body.pos;
        v.set(p.x, p.y + a.body.height * 0.6, p.z).project(camera);
        place = edgePlacement(v.x, v.y, v.z > 1, w, h);
      }
      if (!place) { hide(els.get(a)); continue; }
      const item = els.get(a) ?? make(a);
      text(item.name, a.shortName ?? a.name ?? '队友');
      const d = Math.round(Math.hypot(a.body.pos.x - player.body.pos.x, a.body.pos.z - player.body.pos.z));
      text(item.info, (a.reviveProgress ?? 0) > 0 ? '拉起中…' : `倒地 · ${d} 米`);
      item.el.style.transform = `translate(${place.x.toFixed(1)}px, ${place.y.toFixed(1)}px)`;
      item.dir.style.transform = `rotate(${place.angle.toFixed(3)}rad)`;
      if (!item.shown) { item.el.style.display = 'block'; item.shown = true; }
    }
  }

  return { sync, update, clear: () => sync(null, []) };
}
