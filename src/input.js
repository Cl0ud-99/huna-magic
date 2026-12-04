// 输入：移动鼠标到屏幕左右边缘转动视角、按住右键朝准星移动、左键前放、中键自放、
//       Shift 冲刺、W/A/S/D 装填元素（Q/F/E/R 旧键位别名；2 槽，第 3 个触发过载）
import * as THREE from 'three';
import { KEYS, ELEMENT_LIST, ELEMENT_ALIASES, PLAYER, CAMERA } from './config.js';

class Emitter {
  constructor() { this.listeners = new Map(); }
  on(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }
  emit(type, data) {
    const list = this.listeners.get(type);
    if (list) for (const fn of list) fn(data);
  }
}

// 元素槽：最多 2 个；装满后再按 → 'overload'，锁定直到被清空
export class ElementSlots extends Emitter {
  constructor(max = PLAYER.maxSlots) {
    super();
    this.max = max;
    this.list = [];
    this.locked = false;
  }
  push(el) {
    if (this.locked) return 'locked';
    if (this.list.length < this.max) {
      this.list.push(el);
      this.emit('change', [...this.list]);
      return 'added';
    }
    this.locked = true;
    this.emit('overload', el);
    return 'overload';
  }
  take() {
    const out = [...this.list];
    this.clear();
    return out;
  }
  clear() {
    this.list = [];
    this.locked = false;
    this.emit('change', []);
  }
}

const interactive = [
  'input, textarea, select, button, a[href], area[href], summary, [inert], [tabindex]:not(canvas)',
  '[contenteditable]:not([contenteditable="false"]), [role="button"], [role="link"], [role="textbox"]',
  '[role="combobox"], [role="listbox"], [role="slider"], [role="spinbutton"], [role="checkbox"], [role="radio"], [role="switch"]',
  '[role="tab"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="treeitem"]',
].join(', ');
const isControl = (target) => target instanceof Element && (target.isContentEditable || target.closest(interactive));

export class Input extends Emitter {
  constructor(dom, camera) {
    super();
    this.dom = dom;
    this.camera = camera;
    this.enabled = true;
    this.keys = new Set();
    this.ndc = new THREE.Vector2(0, -0.25);
    this.slots = new ElementSlots();
    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.aimPoint = new THREE.Vector3(0, 0, 0);
    this.moveDir = new THREE.Vector3();
    this.byCode = new Map(ELEMENT_LIST.map((e) => [e.code, e]));
    for (const [code, id] of Object.entries(ELEMENT_ALIASES)) this.byCode.set(code, ELEMENT_LIST.find((e) => e.id === id));
    this.walkHeld = false; // 右键按住：朝准星移动
    this.overControl = false; // 光标悬在界面按钮上：游戏不接管鼠标
    this.inside = true; // 光标是否在窗口内

    dom.tabIndex = 0;
    dom.setAttribute('aria-label', '胡闹魔法游戏画布：鼠标移到屏幕左右边缘转动视角，按住右键朝准星移动，Shift 冲刺，W 火、A 水、S 雷、D 石装填，左键前放、中键自放，Tab 查看法术图鉴。');
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => this.clearPressed());
    window.addEventListener('focusin', (e) => { if (isControl(e.target)) this.clearPressed(); });
    // 指针位置在 window 上跟踪：光标滑到 HUD 按钮上时才知道它停在哪，避免视角按旧位置一直转。
    window.addEventListener('pointermove', (e) => this.onPointer(e));
    // 光标移出窗口：不能按最后一个位置一直转视角
    document.documentElement.addEventListener('pointerleave', () => { this.inside = false; });
    // 按键用 mouse 事件而不是 pointer 事件：按住右键时再按左键，pointer 只会发 pointermove，
    // 而 mousedown / mouseup 对每个键的按下与松开都会单独触发，边走边放才有效。
    dom.addEventListener('mousedown', (e) => this.onMouseDown(e));
    window.addEventListener('mouseup', (e) => this.onMouseUp(e));
    dom.addEventListener('contextmenu', (e) => { if (this.enabled) e.preventDefault(); });
  }

  clearPressed() {
    this.keys.clear();
    this.walkHeld = false;
    this.moveDir.set(0, 0, 0);
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) this.clearPressed();
  }

  onKey(e, down) {
    // 松键必须先处理：即使暂停中或焦点已移到按钮，也不能残留按键。
    if (!down) {
      this.keys.delete(e.code);
      return;
    }
    if (!this.enabled || e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || isControl(e.target)) return;
    // 模态窗关闭后，旧按键的自动重复不能重新生效；需重新按下。
    if (e.repeat && !this.keys.has(e.code)) return;
    this.keys.add(e.code);
    if (e.code === KEYS.reset) {
      e.preventDefault();
      if (!e.repeat) this.emit('reset');
      return;
    }
    if (e.repeat) return;
    if (e.code === KEYS.squash) {
      this.emit('squash');
      return;
    }
    if (KEYS.dash.includes(e.code)) {
      e.preventDefault();
      this.emit('dash');
      return;
    }
    const el = this.byCode.get(e.code);
    if (el) this.slots.push(el);
  }

  onMouseDown(e) {
    this.dom.focus({ preventScroll: true });
    if (!this.enabled || isControl(e.target)) return;
    this.onPointer(e);
    // 中键默认会触发浏览器自动滚动，右键会弹出菜单
    if (e.button === 1 || e.button === 2) e.preventDefault();
    if (e.button === 0) this.emit('cast', { mode: 'bolt' });
    else if (e.button === 1) this.emit('cast', { mode: 'nova' });
    else if (e.button === 2) this.walkHeld = true;
  }

  onMouseUp(e) {
    if (e.button === 2) this.walkHeld = false;
  }

  onPointer(e) {
    // 禁用期间也记录位置：恢复时准星直接对应当前光标，而不是停在上次的位置。
    const r = this.dom.getBoundingClientRect();
    if (!r.width || !r.height) return; // 画布尚未拿到尺寸，比例会算出 NaN
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.overControl = isControl(e.target);
    this.inside = true;
  }

  pressed(codes) { return this.enabled && codes.some((c) => this.keys.has(c)); }

  // 当前视角转速（弧度/秒，带符号）；随光标位置即时计算，没有滞后状态
  get turnRate() { return this.enabled ? this.edgeTurn() : 0; }

  // 屏幕左右边缘：越靠边转得越快，边缘带内平滑加速
  edgeTurn() {
    if (this.overControl || !this.inside) return 0;
    const edge = CAMERA.turnEdge * 2;
    const off = Math.abs(this.ndc.x) - (1 - edge);
    if (off <= 0) return 0;
    const k = Math.min(1, off / edge);
    return -Math.sign(this.ndc.x) * k * k * CAMERA.turnSpeed;
  }

  // 每帧调用：准星射线 → 地面瞄准点；右键按住 → 朝准星移动
  update(origin, groundY = 0) {
    if (!this.enabled) { this.clearPressed(); return; }
    this.plane.constant = -groundY;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    this.raycaster.ray.intersectPlane(this.plane, this.aimPoint);
    this.moveDir.set(0, 0, 0);
    if (this.walkHeld) {
      this.moveDir.set(this.aimPoint.x - origin.x, 0, this.aimPoint.z - origin.z);
      if (this.moveDir.lengthSq() > 0.25) this.moveDir.normalize();
      else this.moveDir.set(0, 0, 0); // 准星落在脚下时不乱动
    }
  }
}
