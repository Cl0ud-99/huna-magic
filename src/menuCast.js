// 主菜单露台小剧场：师父、阿呆、阿焰、阿圆四人待机。纯视觉：不进物理、不参与战斗，只在 MENU 状态显示。
// 四人站在镜头这一侧、喷泉外的露台上（屏幕上落在菜单卡片下方，脚下各有一块选角名牌），跟着环绕镜头慢慢绕喷泉散步。
// 师父东张西望；阿呆拿法杖给地面浇水；阿焰隔几秒放个小火花，把师父吓得帽子一抖；阿圆闲不住，时不时蹦一下冒电火花。
// 当前选中的角色面朝镜头；换人时被选中的那位弹一下、说句台词。
import * as THREE from 'three';
import { WizardVisual } from './entities/wizard.js';
import { ROLES, ROLE_ORDER, MENU_ORDER } from './roles.js';
import { PLAYER } from './config.js';

// 站位按屏幕排：量菜单卡片底边和键位条顶边，二分出离岛中心的距离 dist，让帽尖（连同一个说话气泡的空间）落在卡片下方、
// 脚下名牌落在键位条上方；左右间距 side 保证四块名牌不互相压住，也不超出屏幕。
const SIDE = 3.25;
const D_MIN = 3.6, D_MAX = 17; // 喷泉外沿约 3 米；再远会撞上外圈建筑
const HAT = PLAYER.height + 0.6; // 帽尖高度
const TALK_ROOM = 58, MIN_ROOM = 12; // 卡片底边到帽尖：留出一个气泡的高度；放不下时至少留 12px
const PLATE_GAP = 13;
const NO_STATUS = Object.freeze({ wet: 0, burn: 0, shock: 0, squashed: 0, sheep: 0 });
const WATER = ['#c4f5ff', '#7fe3ff', '#29c7ff'];
const DRIP = 0.05; // 每隔多少秒抛一颗水珠
const rnd = (a, b) => a + (b - a) * Math.random();

// 鼠标悬停时轮流说的台词在 roles.js 的 menuLines 里
export function createMenuCast({ scene, particles, ui, world, onSpeak, getBuildings = () => [], getRole = () => 'master', getLayout = null, placePlates = null }) {
  const make = (id) => {
    const { visual, color, voice, menuLines: lines } = ROLES[id];
    const slot = MENU_ORDER.indexOf(id) - (MENU_ORDER.length - 1) / 2;
    const v = new WizardVisual(scene, particles, { ...visual, aimRing: false });
    v.look = visual.look;
    v.setSlots([{ color }]);
    v.slots = []; // 只给水晶上色，不在身边挂元素球
    v.m.root.visible = false; // 第一次摆好位置之前不显示
    const c = { id, v, slot, side: slot * SIDE, voice, lines, li: 0, cool: 0, hover: false, pos: new THREE.Vector3(), prev: new THREE.Vector3(), vel: new THREE.Vector3(), aim: new THREE.Vector3(), placed: false, hold: 0 };
    c.anchor = { pos: c.pos, height: PLAYER.height }; // 气泡跟随的目标（和刚体一样有 pos / height）
    return c;
  };
  const byId = Object.fromEntries(ROLE_ORDER.map((id) => [id, make(id)]));
  const { master, ahdai, ayan, ayuan } = byId;
  const members = ROLE_ORDER.map((id) => byId[id]);
  const seal = new THREE.Group();
  for (const [inner, outer, color] of [[.72, .8, '#fff6ab'], [.87, .91, '#ffbd47']]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 48), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2;
    seal.add(ring);
  }
  seal.position.y = .05;

  const f = new THREE.Vector3(), r = new THREE.Vector3(), crystal = new THREE.Vector3(), target = new THREE.Vector3(), V = new THREE.Vector3();
  let visible = true, glancing = false, glanceT = rnd(3, 5), sparkT = 1.6, startleT = -1, dripT = 0, wadeT = 0, zapT = 2.6, picked = null;
  let hovered = null;
  const P0 = new THREE.Vector3(), P1 = new THREE.Vector3();
  let dist = 6.2, side = SIDE, fitted = false, talker = null, orbitOffset = 0;
  const talk = { pos: new THREE.Vector3(), height: PLAYER.height }; // 四人共用的气泡锚点：同一时间只有一个气泡
  const Q = new THREE.Vector3(), S0 = { x: 0, y: 0, ok: false }, S1 = { x: 0, y: 0, ok: false };
  const sight = new THREE.Line3(), nearestPoint = new THREE.Vector3(), obscuring = [];

  function restoreProps() {
    for (const pivot of obscuring) pivot.visible = true;
    obscuring.length = 0;
  }

  function clearSight(pivot, radius) {
    if (!pivot.visible) return;
    sight.closestPointToPoint(pivot.position, true, nearestPoint);
    if (nearestPoint.distanceToSquared(pivot.position) >= radius * radius) return;
    pivot.visible = false;
    obscuring.push(pivot);
  }

  function place(c) {
    c.side = c.slot * side;
    c.pos.set(f.x * dist + r.x * c.side, 0, f.z * dist + r.z * c.side);
    for (const b of getBuildings()) { // 别站进木棚 / 石塔里
      const dx = c.pos.x - b.x, dz = c.pos.z - b.z, d = Math.hypot(dx, dz) || 1, min = (b.cfg?.radius ?? 1) + 0.9;
      if (d < min) c.pos.set(b.x + (dx / d) * min, 0, b.z + (dz / d) * min);
    }
  }

  function toScreen(out, x, y, z, camera) {
    Q.set(x, y, z).project(camera);
    out.x = (Q.x + 1) / 2 * innerWidth; out.y = (1 - Q.y) / 2 * innerHeight; out.ok = Q.z < 1;
    return out;
  }
  const yAt = (d, h, camera) => toScreen(S0, f.x * d, h, f.z * d, camera).y;
  // 越靠近镜头（d 越大）屏幕上越靠下，所以可以二分
  function nearest(camera, limit, height) {
    if (yAt(D_MAX, height, camera) < limit) return D_MAX;
    let lo = D_MIN, hi = D_MAX;
    for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (yAt(m, height, camera) >= limit) hi = m; else lo = m; }
    return hi;
  }
  function farthest(camera, limit) { // 脚底高于 limit 的最大 d
    if (yAt(D_MIN, 0, camera) > limit) return D_MIN;
    let lo = D_MIN, hi = D_MAX;
    for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (yAt(m, 0, camera) <= limit) lo = m; else hi = m; }
    return lo;
  }
  // 实在放不下时优先保证帽子不钻进卡片（名牌可能压到键位条）
  function fit(camera, dt, scale) {
    const L = getLayout?.();
    if (!L) return;
    const far = farthest(camera, L.bottom - PLATE_GAP - L.plateH - 6);
    const height = HAT * scale;
    const roomAbove = Math.max(TALK_ROOM, (L.bottom - L.top) * .26);
    const want = Math.max(nearest(camera, L.top + MIN_ROOM, height), Math.min(nearest(camera, L.top + roomAbove, height), far));
    const a = toScreen(S0, f.x * want, 0, f.z * want, camera).x;
    const b = toScreen(S1, f.x * want + r.x, 0, f.z * want + r.z, camera).x;
    const ppm = Math.max(1, Math.abs(b - a)); // 站位处每米多少像素
    const room = Math.max(1, (innerWidth - 24 - L.plateW) / (3 * ppm));
    const sideWant = Math.min(Math.max(SIDE, (L.plateW + 16) / ppm), room);
    const k = fitted ? 1 - Math.exp(-8 * dt) : 1;
    dist += (want - dist) * k;
    side += (sideWant - side) * k;
    fitted = true;
  }

  function update(dt, t, camera, { az = null, zoom = 0 } = {}) {
    if (!visible || dt <= 0) return;
    const camPos = camera.position;
    camera.updateMatrixWorld(); // 投影要用本帧的镜头矩阵
    const viewAngle = Math.atan2(camPos.x, camPos.z);
    if (az === null) az = viewAngle;
    if (zoom <= .01) orbitOffset = viewAngle - az;
    az += orbitOffset;
    f.set(Math.sin(az), 0, Math.cos(az)); // 指向镜头
    r.set(Math.cos(az), 0, -Math.sin(az)); // 屏幕右方
    const scale = 1 + (1 - zoom) * THREE.MathUtils.clamp((innerHeight - 400) / 800, 0, .36);
    if (zoom <= .01) fit(camera, dt, scale);
    talk.height = PLAYER.height * scale;
    for (const c of members) {
      if (c.v.look !== ROLES[c.id].look) {
        if (c.id === picked) {
          seal.removeFromParent();
          picked = null;
        }
        c.v.dispose();
        Object.assign(c,make(c.id));
      }
      c.v.m.root.scale.setScalar(scale);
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
    // 阿圆：闲不住，隔几秒原地一蹦，水晶冒一串电火花
    ayuan.aim.copy(ayuan.pos).addScaledVector(f, 4);
    zapT -= dt;
    const zap = zapT <= 0;
    if (zap) { zapT = rnd(2.8, 4.4); ayuan.v.kick('land', 6); ayuan.v.kick('recoil'); }
    // 选中的角色：换人时弹一下、说句台词（第一次显示时不说）
    const role = getRole();
    restoreProps();
    if (world && zoom > .45) {
      sight.start.copy(camPos);
      sight.end.copy(byId[role].pos).setY(.55);
      for (const prop of world.props.props) clearSight(prop.pivot, 1.15);
      for (const stone of world.stones.stones) clearSight(stone.pivot, 1.9);
    }
    if (role !== picked) {
      const was = picked;
      picked = role;
      byId[role].v.m.root.add(seal);
      if (was && byId[role]) speak(byId[role]);
    }

    // 鼠标悬停的那位和当前选中的角色转过来看镜头
    for (const c of members) { c.cool -= dt; if (c.hover || c.id === picked) c.aim.copy(c.pos).addScaledVector(f, 4); }

    for (const c of members) {
      c.v.update(dt, t, { pos: c.pos, vel: c.vel, grounded: true, aimPoint: c.aim, aimY: 0, statuses: NO_STATUS, falling: false, inWater: false, downed: false });
      c.v.m.pointer.visible = false; // 脚下的瞄准箭头是战斗用的
      c.v.m.root.visible = true;
    }
    if (talker) talk.pos.copy(talker.pos);
    // 名牌挂在脚下：把脚底投影到屏幕交给 UI
    placePlates?.(members.map((c) => {
      toScreen(S0, c.pos.x, 0, c.pos.z, camera);
      return { id: c.id, x: S0.x, y: S0.y + PLATE_GAP, ok: S0.ok };
    }));

    if (fire) {
      ayan.v.m.crystal.getWorldPosition(crystal);
      particles.emit('spark', crystal, { count: 12 });
      for (let i = 0; i < 4; i++) particles.emit('ember', crystal);
    }
    if (zap) {
      ayuan.v.m.crystal.getWorldPosition(crystal);
      particles.emit('spark', crystal, { count: 10 });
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
      restoreProps();
      if (hovered) hovered.hover = false;
      hovered = null;
      talker = null;
      ui?.clearFloaters?.();
    }
    visible = on;
    if (!on) { fitted = false; placePlates?.(members.map((c) => ({ id: c.id, x: 0, y: 0, ok: false }))); }
    if (!on) for (const c of members) { c.v.m.root.visible = false; c.placed = false; }
  }

  // 屏幕坐标命中测试：按脚底到帽尖的投影高度估算一个竖条
  function hitTest(x, y, camera) {
    let best = null, bd = Infinity;
    for (const c of members) {
      if (!c.v.m.root.visible) continue;
      P0.copy(c.pos).project(camera);
      P1.copy(c.pos).setY(HAT * c.v.m.root.scale.y).project(camera);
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
    // 共用一个锚点：新的一句直接顶掉旧气泡；气泡贴着帽尖（卡片和帽尖之间留了一个气泡的高度）
    talker = c;
    talk.pos.copy(c.pos);
    ui?.bubble(talk, c.lines[c.li++ % c.lines.length], { life: 2.2, lift: 4 });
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

  // 菜单镜头凑近时看的点：k = 0 四人中心，k = 1 选中角色的脚底
  function focus(id, out, k = 1) {
    out.set(0, 0, 0);
    for (const c of members) out.add(c.pos);
    out.multiplyScalar(1 / members.length);
    if (byId[id]) out.lerp(byId[id].pos, k);
    return out;
  }

  return { update, setVisible, hover, focus, members };
}
