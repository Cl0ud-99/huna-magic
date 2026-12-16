// 2D 投影漂浮字（"潮湿导电！""后坐力太大！""炸膛！""咩！"）与角色头顶对话气泡（学徒阿呆 / 院长吐槽）
// 目标可以是物理刚体（跟随头顶）或固定的世界坐标 Vector3。DOM 节点池复用，最多同时 28 条漂浮字。
import * as THREE from 'three';
import { overheadHeight } from '../entities/battleSize.js';
import { MARKER_LIFT } from './playerMarker.js';

const MAX = 28;
const v = new THREE.Vector3();

export function createFloaters(root) {
  const layer = document.createElement('div');
  layer.className = 'hm-floaters';
  root.appendChild(layer);
  const pool = [];
  const live = [];
  const bubbles = new Map(); // target → { el, t, life }

  function anchorOf(target, out, camera) {
    if (target.isVector3) return out.copy(target);
    return out.set(target.pos.x, target.pos.y + overheadHeight(target, camera) + 0.35, target.pos.z);
  }

  function say(target, text, color = '#ffffff', o = {}) {
    if (!target) return;
    // 同一目标同一句话 0.35 秒内不重复刷
    for (const f of live) if (f.target === target && f.text === text && f.t < 0.35) return;
    let el = pool.pop();
    if (!el) { el = document.createElement('div'); el.className = 'hm-float'; }
    if (live.length >= MAX) recycle(live.shift());
    el.textContent = text;
    el.style.color = color;
    el.classList.toggle('big', !!o.big);
    el.style.display = 'block';
    layer.appendChild(el);
    const stack = live.filter((f) => f.target === target && f.t < 0.6).length;
    live.push({ el, target, text, t: 0, life: o.big ? 1.8 : 1.15, dx: (Math.random() - 0.5) * 26, stack, fixed: target.isVector3 ? target.clone() : null });
  }

  function recycle(f) {
    f.el.style.display = 'none';
    f.el.remove();
    pool.push(f.el);
  }

  function bubble(target, text, o = {}) {
    let b = bubbles.get(target);
    if (!b) {
      const el = document.createElement('div');
      el.className = 'hm-bubble';
      layer.appendChild(el);
      b = { el };
      bubbles.set(target, b);
    }
    b.el.textContent = text;
    b.el.classList.toggle('dean', o.style === 'dean');
    b.below = !!o.below; // 气泡放在脚下（主菜单：头顶上方是按钮）
    b.el.classList.toggle('below', b.below);
    b.t = 0;
    b.life = o.life ?? 2;
    b.lift = o.lift ?? 56; // 头顶气泡比锚点高出的像素（战斗里要让开头顶血条）
    b.el.style.display = 'block';
  }

  function project(world, camera, w, h) {
    v.copy(world).project(camera);
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, ok: v.z < 1 };
  }

  function update(dt, camera, dialogue) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = live.length - 1; i >= 0; i--) {
      const f = live[i];
      f.t += dt;
      if (f.t >= f.life) { recycle(f); live.splice(i, 1); continue; }
      const p = project(f.fixed ?? anchorOf(f.target, v, camera), camera, w, h);
      const k = f.t / f.life;
      const pop = f.t < 0.12 ? 0.6 + (f.t / 0.12) * 0.6 : 1.2 - Math.min(0.2, (f.t - 0.12) * 1.2);
      const rise = 34 + (f.target.type === 'player' ? MARKER_LIFT : 0) + f.stack * 22 + k * 46; // 起点让开头顶血条
      let left = p.x + f.dx * k;
      let top = p.y - rise;
      if (dialogue && top>dialogue.top-22 && top<dialogue.bottom+22) {
        const half = (f.el.textContent.length*.5+1)*(f.el.classList.contains('big') ? 26 : 18);
        if (left>dialogue.left-half && left<dialogue.right+half) {
          if (dialogue.top>48) top = dialogue.top-22;
          else left = dialogue.left> w-dialogue.right ? dialogue.left-half : dialogue.right+half;
        }
      }
      f.el.style.opacity = p.ok ? String(Math.min(1, (1 - k) * 3)) : '0';
      f.el.style.transform = `translate(${left}px, ${top}px) translate(-50%, -50%) scale(${pop})`;
    }
    for (const [target, b] of bubbles) {
      if (b.el.style.display === 'none') continue;
      b.t += dt;
      if (b.t >= b.life) { b.el.style.display = 'none'; continue; }
      const base = target.isVector3 ? target : target.pos;
      const p = b.below ? project(v.copy(base), camera, w, h) : project(anchorOf(target, v, camera).setY(v.y + 0.55), camera, w, h);
      const s = b.t < 0.15 ? 0.5 + (b.t / 0.15) * 0.5 : 1;
      b.el.style.opacity = p.ok ? String(Math.min(1, (b.life - b.t) * 4)) : '0';
      const lift = b.lift + (target.type === 'player' ? MARKER_LIFT : 0);
      b.el.style.transform = b.below
        ? `translate(${p.x}px, ${p.y + 16}px) translate(-50%, 0) scale(${s})`
        : `translate(${p.x}px, ${p.y - lift}px) translate(-50%, -100%) scale(${s})`;
    }
  }

  function clear() {
    for (const f of live) recycle(f);
    live.length = 0;
    for (const b of bubbles.values()) b.el.style.display = 'none';
  }

  return { say, bubble, update, clear };
}
