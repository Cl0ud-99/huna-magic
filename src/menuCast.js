// 主菜单露台小剧场：师父、阿呆、阿焰三人待机。纯视觉：不进物理、不参与战斗，只在 MENU 状态显示。
// 三人站在镜头这一侧、喷泉外的露台上（屏幕上落在按钮下方），跟着环绕镜头慢慢绕喷泉散步。
// 师父面朝镜头东张西望；阿呆拿法杖给地面浇水；阿焰隔几秒放个小火花，把师父吓得帽子一抖。
import * as THREE from 'three';
import { WizardVisual } from './entities/wizard.js';
import { AHDAI, AYAN } from './ai.js';
import { PLAYER } from './config.js';

const DIST = 6.2; // 离岛中心的距离（喷泉外沿约 3 米）
const SIDE = 2.3; // 阿呆 / 阿焰在师父左右两侧的间距
const NO_STATUS = Object.freeze({ wet: 0, burn: 0, shock: 0, squashed: 0, sheep: 0 });
const WATER = ['#c4f5ff', '#7fe3ff', '#29c7ff'];
const DRIP = 0.05; // 每隔多少秒抛一颗水珠
const rnd = (a, b) => a + (b - a) * Math.random();
// 鼠标悬停时轮流说的台词
const LINES = {
  master: ['别戳我，我在构思战术。', '这次考核……应该不会误伤吧？', '阿焰，把火收一收！', '为师的帽子很贵的。'],
  ahdai: ['我在浇花！虽然这里没有花。', '这次一定不把师父冲下悬崖！', '法杖好像漏水了……', '师父，这算工伤吗？'],
  ayan: ['火力支援，随时待命！', '点我干嘛？想看烟花？', '误伤？那叫战术覆盖。', '师父的帽子看起来很好烧。'],
};

export function createMenuCast({ scene, particles, ui, onSpeak, getBuildings = () => [] }) {
  const make = (visual, color, side, voice, lines) => {
    const v = new WizardVisual(scene, particles, { ...visual, aimRing: false });
    v.setSlots([{ color }]);
    v.slots = []; // 只给水晶上色，不在身边挂元素球
    v.m.root.visible = false; // 第一次摆好位置之前不显示
    const c = { v, side, voice, lines, li: 0, cool: 0, hover: false, pos: new THREE.Vector3(), prev: new THREE.Vector3(), vel: new THREE.Vector3(), aim: new THREE.Vector3(), placed: false, hold: 0 };
    c.anchor = { pos: c.pos, height: PLAYER.height }; // 气泡跟随的目标（和刚体一样有 pos / height）
    return c;
  };
  const master = make({}, '#b46bff', 0, 'player', LINES.master);
  const ahdai = make(AHDAI.visual, '#29c7ff', -SIDE, AHDAI.voice, LINES.ahdai);
  const ayan = make(AYAN.visual, '#ff7a2a', SIDE, AYAN.voice, LINES.ayan);
  const members = [master, ahdai, ayan];

  const f = new THREE.Vector3(), r = new THREE.Vector3(), crystal = new THREE.Vector3(), target = new THREE.Vector3(), V = new THREE.Vector3();
  let visible = true, glancing = false, glanceT = rnd(3, 5), sparkT = 1.6, startleT = -1, dripT = 0, wadeT = 0;
  let hovered = null;
  const P0 = new THREE.Vector3(), P1 = new THREE.Vector3();

  function place(c) {
    c.pos.set(f.x * DIST + r.x * c.side, 0, f.z * DIST + r.z * c.side);
    for (const b of getBuildings()) { // 别站进木棚 / 石塔里
      const dx = c.pos.x - b.x, dz = c.pos.z - b.z, d = Math.hypot(dx, dz) || 1, min = (b.cfg?.radius ?? 1) + 0.9;
      if (d < min) c.pos.set(b.x + (dx / d) * min, 0, b.z + (dz / d) * min);
    }
  }

  function update(dt, t, camPos) {
    if (!visible || dt <= 0) return;
    const az = Math.atan2(camPos.x, camPos.z);
    f.set(Math.sin(az), 0, Math.cos(az)); // 指向镜头
    r.set(Math.cos(az), 0, -Math.sin(az)); // 屏幕右方
    for (const c of members) {
      c.prev.copy(c.pos);
      place(c);
      if (!c.placed) { c.prev.copy(c.pos); c.placed = true; }
      c.vel.subVectors(c.pos, c.prev).divideScalar(dt).setY(0); // 跟着镜头挪动时自然迈两步
    }

    // 师父：平时面朝镜头，隔几秒扭头看看阿焰在搞什么
    glanceT -= dt;
    if (glanceT <= 0) { glancing = !glancing; glanceT = glancing ? rnd(1, 1.6) : rnd(3, 5); }
    if (glancing) master.aim.copy(ayan.pos); else master.aim.copy(master.pos).addScaledVector(f, 4);
    // 阿呆：低头给左前方的地面浇水
    target.copy(ahdai.pos).addScaledVector(f, 1.1).addScaledVector(r, -0.9);
    ahdai.aim.copy(target);
    // 阿焰：面朝镜头，隔几秒朝身前放个小火花
    sparkT -= dt;
    let fire = false;
    if (sparkT <= 0) {
      sparkT = rnd(2.4, 3.8);
      fire = true;
      ayan.hold = 0.8;
      ayan.aim.copy(ayan.pos).addScaledVector(f, 2.2).addScaledVector(r, rnd(-1.2, 1.4));
      ayan.v.kick('recoil');
      ayan.v.kick('land', 5);
      startleT = 0.25;
    }
    ayan.hold -= dt;
    if (ayan.hold <= 0) ayan.aim.copy(ayan.pos).addScaledVector(f, 4);
    // 火花一响，师父帽子一抖，扭头瞪她
    if (startleT > 0 && (startleT -= dt) <= 0) { master.v.kick('nova'); glancing = true; glanceT = 1.3; }

    // 鼠标悬停的那位转过来看镜头
    for (const c of members) { c.cool -= dt; if (c.hover) c.aim.copy(c.pos).addScaledVector(f, 4); }

    for (const c of members) {
      c.v.update(dt, t, { pos: c.pos, vel: c.vel, grounded: true, aimPoint: c.aim, aimY: 0, statuses: NO_STATUS, falling: false, inWater: false, downed: false });
      c.v.m.pointer.visible = false; // 脚下的瞄准箭头是战斗用的
      c.v.m.root.visible = true;
    }

    if (fire) {
      ayan.v.m.crystal.getWorldPosition(crystal);
      particles.emit('spark', crystal, { count: 12 });
      for (let i = 0; i < 4; i++) particles.emit('ember', crystal);
    }
    // 浇水：从阿呆的水晶抛出一串水珠，0.5 秒后正好落在目标点，溅起小水花
    dripT += dt;
    if (dripT >= DRIP) {
      ahdai.v.m.crystal.getWorldPosition(crystal);
      const T = 0.5;
      while (dripT >= DRIP) {
        dripT -= DRIP;
        V.set((target.x - crystal.x) / T + rnd(-0.25, 0.25), (6 * T * T - crystal.y) / T, (target.z - crystal.z) / T + rnd(-0.25, 0.25));
        particles.spawn({ pos: crystal, vel: V, life: T + 0.05, size: rnd(0.05, 0.08), sizeEnd: 0.03, color: WATER[Math.floor(Math.random() * WATER.length)], gravity: -12 });
      }
    }
    wadeT += dt;
    if (wadeT >= 0.3) { wadeT = 0; particles.emit('wade', target); }
  }

  function setVisible(on) {
    if (!on && visible) { // 离开菜单：收起悬停状态和三人的气泡
      if (hovered) hovered.hover = false;
      hovered = null;
      ui?.clearFloaters?.();
    }
    visible = on;
    if (!on) for (const c of members) { c.v.m.root.visible = false; c.placed = false; }
  }

  // 屏幕坐标命中测试：按脚底到帽尖的投影高度估算一个竖条
  function hitTest(x, y, camera) {
    let best = null, bd = Infinity;
    for (const c of members) {
      if (!c.v.m.root.visible) continue;
      P0.copy(c.pos).project(camera);
      P1.copy(c.pos).setY(PLAYER.height + 0.6).project(camera);
      if (P0.z > 1) continue;
      const fx = (P0.x + 1) / 2 * innerWidth, fy = (1 - P0.y) / 2 * innerHeight;
      const hx = (P1.x + 1) / 2 * innerWidth, hy = (1 - P1.y) / 2 * innerHeight;
      const cx = (fx + hx) / 2, hw = Math.max(18, (fy - hy) * 0.34), d = Math.abs(x - cx);
      if (y > fy + 8 || y < hy || d > hw) continue;
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }

  function speak(c) {
    ui?.bubble(c.anchor, c.lines[c.li++ % c.lines.length], { life: 2.2, below: true });
    c.v.kick('nova'); // 被点名，弹一下
    c.cool = 1.2;
    onSpeak?.(c);
  }

  // 鼠标移到某位身上：转头看镜头 + 冒一句台词；同一位要移开再移回来才会说下一句
  function hover(x, y, camera) {
    if (!visible) return null;
    const c = hitTest(x, y, camera);
    if (c !== hovered) {
      if (hovered) hovered.hover = false;
      hovered = c;
      if (c) { c.hover = true; if (c.cool <= 0) speak(c); }
    }
    return c;
  }

  return { update, setVisible, hover, members };
}
