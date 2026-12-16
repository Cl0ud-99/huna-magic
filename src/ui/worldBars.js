// 角色 / 建筑头顶血条。屏幕投影 DOM，节点按对象复用；Boss 用顶部大血条，这里不画。
// 队友血条常驻；小怪与建筑只在掉血后显示 3 秒（再挨打会续时），避免满屏都是血条。
// 倒地的队友改为显示金色救援进度（靠近自动拉起时逐渐填满）。
import * as THREE from 'three';
import { text, flag, width } from './hudDom.js';
import { createSpellMarks } from './spellMarks.js';
import { MARKER_GAP, MARKER_LIFT, syncPlayerMarker } from './playerMarker.js';
import { overheadHeight } from '../entities/battleSize.js';

const v = new THREE.Vector3();
const LOW = 0.4; // 队友血量比例 ≤ 40% 时血条闪烁
const SHOW = 3; // 小怪 / 建筑掉血后血条停留秒数
const FADE = 0.4; // 最后这段时间淡出

export function createWorldBars(root) {
  const layer = document.createElement('div');
  layer.className = 'hm-hpbars';
  layer.setAttribute('aria-hidden', 'true');
  root.appendChild(layer);
  const marks = createSpellMarks(layer);
  const casts = new Map();
  const bars = new Map();
  const memo = new Map(); // 非队友：上次看到的血量与剩余显示时间
  let actors = [];

  function make(a) {
    const hero = a.team === 'player';
    const kind = hero ? 'ally' : a.body?.type === 'building' ? 'bld' : 'foe';
    const el = document.createElement('div');
    const me = hero && a.body.type === 'player';
    el.className = `hm-hpbar ${kind}${me ? ' me' : ''}`;
    el.innerHTML = '<b></b><div class="hm-hpbar-track"><i></i></div><div class="hm-hpbar-shield"><i></i></div>';
    const marker = me ? document.createElement('span') : null;
    if (marker) {
      marker.className = 'hm-player-marker';
      marker.style.marginBottom = `${MARKER_GAP}px`;
      el.prepend(marker);
    }
    if (hero && a.seat) {
      el.dataset.seat = a.seat;
      const badge = document.createElement('span');
      badge.className = 'hm-seat';
      badge.textContent = a.seat;
      el.appendChild(badge);
    }
    layer.appendChild(el);
    const bar = { el, kind, marker, label: el.querySelector('b'), fill: el.querySelector('i'), track: el.querySelector('.hm-hpbar-track'), shield: el.querySelector('.hm-hpbar-shield i'), n: -1, shown: false };
    bars.set(a, bar);
    return bar;
  }

  function hide(bar) { if (bar.shown) { bar.el.style.display = 'none'; bar.shown = false; } }

  function onCast(hero, name, channel) {
    if (hero?.team === 'player' && hero.seat) casts.set(hero, { name, channel, time: .8 });
  }

  function sync(list) {
    actors = list.filter(Boolean);
    const keep = new Set(actors);
    for (const [a, bar] of bars) if (!keep.has(a)) { bar.el.remove(); bars.delete(a); }
    for (const a of [...memo.keys()]) if (!keep.has(a)) memo.delete(a);
    for (const hero of casts.keys()) if (!keep.has(hero)) casts.delete(hero);
  }

  // 非队友只在最近掉过血时显示；返回透明度（0 = 不显示）
  function recent(a, dt) {
    let m = memo.get(a);
    if (!m) { m = { hp: a.hp, t: 0 }; memo.set(a, m); }
    if (a.hp < m.hp) m.t = SHOW;
    else m.t = Math.max(0, m.t - dt);
    m.hp = a.hp;
    return Math.min(1, m.t / FADE);
  }

  function update(camera, dt = 0) {
    const step = Number.isFinite(dt) ? Math.max(0, dt) : 0;
    const w = window.innerWidth, h = window.innerHeight;
    const seen = new Set();
    const placed = [];
    for (const [hero, cast] of casts) {
      cast.time -= step;
      if (hero.downed || (cast.time <= 0 && (!cast.channel || cast.channel.done))) casts.delete(hero);
    }
    for (const a of actors) {
      const body = a.body;
      if (!body || a.kind === 'boss') continue;
      const hero = a.team === 'player';
      const max = a.maxHp ?? a.cfg?.hp;
      if (!(max > 0) || !Number.isFinite(a.hp)) continue;
      if (!hero && (a.dead || a.hp <= 0)) continue;
      const alpha = hero ? 1 : recent(a, step);
      if (alpha <= 0) continue;
      if (hero && a.state === 'falling') continue;
      const p = a.visualRoot?.position ?? body.pos;
      v.set(p.x, p.y + overheadHeight(body, camera) + (hero ? 0.25 : 0.3), p.z).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 1.15 || Math.abs(v.y) > 1.15) continue;
      seen.add(a);
      const bar = bars.get(a) ?? make(a);
      if (bar.n !== max) { bar.n = max; bar.track.style.setProperty('--n', String(Math.min(12, Math.ceil(max)))); }
      const me = !!bar.marker;
      if (me) syncPlayerMarker(bar.marker, a);
      const down = hero && !!a.downed;
      const cast = casts.get(a);
      const hp = Math.min(max, Math.max(0, a.hp));
      const rescue = Math.min(1, Math.max(0, a.reviveProgress ?? 0));
      width(bar.fill, Math.round((down ? rescue : hp / max) * 1000) / 10);
      const label = me ? '' : hero ? a.shortName ?? a.name : a.name;
      text(bar.label, down ? (rescue > 0 ? '拉起中…' : '倒地 · 快来拉我') : cast?.name || label || '');
      flag(bar.el, 'casting', !!cast);
      flag(bar.el, 'down', down);
      flag(bar.el, 'low', hero && !down && hp / max <= LOW);
      // 石甲护盾：血条下面一根石蓝色细条，随剩余时间缩短
      const sh = !down && (a.shield ?? 0) > 0;
      flag(bar.el, 'shielded', sh);
      flag(bar.el, 'shield-low', sh && (a.shieldT ?? 0) < 1.5);
      if (sh) width(bar.shield, Math.round(Math.min(1, Math.max(0, (a.shieldT ?? 0) / (a.shieldDur || 1))) * 1000) / 10);
      const op = alpha >= 1 ? '' : alpha.toFixed(2);
      if (bar.el.style.opacity !== op) bar.el.style.opacity = op;
      placed.push({ actor: a, bar, x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h,
        w: hero ? (down || cast?.name ? 112 : me ? 92 : 78) : bar.kind === 'bld' ? 58 : Math.max(38, bar.label.textContent.length * 12 + 4),
        hgt: (bar.label.textContent ? 30 : hero ? 21 : 14) + (sh ? 10 : 0) + (me ? MARKER_LIFT : 0) });
    }
    // 屏幕空间避让：挨得近时，靠上的血条往上错开，不叠在一起
    placed.sort((p, q) => q.y - p.y);
    for (let i = 0; i < placed.length; i++) {
      const p = placed[i];
      for (let guard = 0; guard < placed.length; guard++) {
        let moved = false;
        for (let j = 0; j < i; j++) {
          const q = placed[j];
          if (Math.abs(p.x - q.x) >= (p.w + q.w) / 2 + 2) continue;
          if (p.y <= q.y - q.hgt || p.y - p.hgt >= q.y) continue;
          p.y = q.y - q.hgt - 2;
          moved = true;
        }
        if (!moved) break;
      }
      p.bar.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`;
      if (!p.bar.shown) { p.bar.el.style.display = 'block'; p.bar.shown = true; }
    }
    for (const [a, bar] of bars) if (!seen.has(a)) hide(bar);
    if (actors.length) marks.update(camera, placed);
    return placed;
  }

  return { sync, update, onCast, clear() { sync([]); marks.clear(); } };
}
