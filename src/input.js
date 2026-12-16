// 输入：W/A/S/D（或方向键）按镜头朝向移动、鼠标只负责瞄准、左键前放、右键自放、
//       按住中键拖动转视角、Shift 冲刺、Q/F/E/R 装填元素（2 槽，第 3 个触发过载）
import * as THREE from 'three';
import { GAME_TITLE, KEYS, PLAYER, CAMERA } from './config.js';
import { isMoveCode, moveCodes, matches, elementFor } from './keybinds.js'; // 移动 / 冲刺 / 元素 / 大招键可自定义
import { getSettings } from './settings.js';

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
  pop() {
    if (!this.list.length || this.locked) return null;
    const out = this.list.pop();
    this.emit('undo', out);
    this.emit('change', [...this.list]);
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
const UP = new THREE.Vector3(0, 1, 0);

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
    this.airPoint = new THREE.Vector3();
    this.aimPoint = new THREE.Vector3(0, 0, 0);
    this.airAim = false;
    this.moveDir = new THREE.Vector3();
    this.dragHeld = false; // 中键按住：左右拖动转视角
    this.dragX = 0; // 上一次拖动时的光标横坐标
    this.turnDelta = 0; // 已拖出、尚未被镜头取走的转角（弧度）
    this.forward = new THREE.Vector3(); // 镜头在地面上的前方，移动方向以它为准
    this.right = new THREE.Vector3();

    dom.tabIndex = 0;
    dom.setAttribute('aria-label', GAME_TITLE + '游戏画布：W/A/S/D 或方向键移动，鼠标瞄准，左键前放、右键自放，按住中键拖动转视角，Shift 冲刺，Q 火、F 水、E 雷、R 石装填，Tab 查看法术图鉴。');
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => this.clearPressed());
    window.addEventListener('focusin', (e) => { if (isControl(e.target)) this.clearPressed(); });
    // 指针位置在 window 上跟踪：拖动转视角时光标离开画布也能继续转。
    window.addEventListener('pointermove', (e) => this.onPointer(e));
    // 按键用 mouse 事件而不是 pointer 事件：已按住一个键时再按另一个，pointer 只会发 pointermove，
    // 而 mousedown / mouseup 对每个键的按下与松开都会单独触发，边拖视角边施法才有效。
    dom.addEventListener('mousedown', (e) => this.onMouseDown(e));
    window.addEventListener('mouseup', (e) => this.onMouseUp(e));
    dom.addEventListener('contextmenu', (e) => { if (this.enabled) e.preventDefault(); });
  }

  clearPressed() {
    this.keys.clear();
    this.dragHeld = false;
    this.turnDelta = 0;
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
    // 移动键只记录按住状态，由 update() 每帧换算成方向；方向键默认会滚动页面。
    if (isMoveCode(e.code)) {
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      return;
    }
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
    if (matches('jump', e.code)) {
      e.preventDefault();
      this.emit('jump');
      return;
    }
    if (matches('dash', e.code)) {
      e.preventDefault();
      this.emit('dash');
      return;
    }
    if (matches('ult', e.code)) {
      e.preventDefault();
      this.emit('ult');
      return;
    }
    const el = elementFor(e.code);
    if (el) this.slots.push(el);
  }

  onMouseDown(e) {
    this.dom.focus({ preventScroll: true });
    if (!this.enabled || isControl(e.target)) return;
    this.onPointer(e);
    // 中键默认会触发浏览器自动滚动，右键会弹出菜单
    if (e.button === 1 || e.button === 2) e.preventDefault();
    if (e.button === 0) this.emit('cast', { mode: 'bolt' });
    else if (e.button === 2) this.emit('cast', { mode: 'nova' });
    else if (e.button === 1) { this.dragHeld = true; this.dragX = e.clientX; }
  }

  onMouseUp(e) {
    if (e.button === 1) this.dragHeld = false;
  }

  onPointer(e) {
    // 向右拖 = 视角向右看（与原先右边缘转向一致）
    if (this.dragHeld) {
      const { cameraSensitivity, invertCameraDrag } = getSettings();
      const sign = invertCameraDrag ? 1 : -1;
      this.turnDelta += sign * (e.clientX - this.dragX) * CAMERA.dragTurn * cameraSensitivity;
      this.dragX = e.clientX;
    }
    // 禁用期间也记录位置：恢复时准星直接对应当前光标，而不是停在上次的位置。
    const r = this.dom.getBoundingClientRect();
    if (!r.width || !r.height) return; // 画布尚未拿到尺寸，比例会算出 NaN
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }

  pressed(codes) { return this.enabled && codes.some((c) => this.keys.has(c)); }

  // 镜头每帧取走累计的拖动转角（弧度，带符号）
  consumeTurn() {
    const d = this.enabled ? this.turnDelta : 0;
    this.turnDelta = 0;
    return d;
  }

  update(origin, groundY = 0, groundAt = null) {
    if (!this.enabled) { this.clearPressed(); return; }
    this.airAim = false;
    this.plane.constant = -groundY;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const ray = this.raycaster.ray;
    if (ray.intersectPlane(this.plane, this.aimPoint) && groundAt && !Number.isFinite(groundAt(this.aimPoint.x, this.aimPoint.z))) {
      this.airAim = true;
      this.plane.constant = -(groundY + 1.2);
      if (ray.intersectPlane(this.plane, this.airPoint) && !Number.isFinite(groundAt(this.airPoint.x, this.airPoint.z))) {
        this.aimPoint.copy(this.airPoint);
      } else {
        this.plane.constant = -groundY;
      }
    }
    this.moveDir.set(0, 0, 0);
    const x = Number(this.pressed(moveCodes('right'))) - Number(this.pressed(moveCodes('left')));
    const z = Number(this.pressed(moveCodes('up'))) - Number(this.pressed(moveCodes('down')));
    if (!x && !z) return;
    this.camera.getWorldDirection(this.forward).setY(0);
    if (this.forward.lengthSq() < 1e-8) this.forward.set(0, 0, -1);
    this.forward.normalize();
    this.right.crossVectors(this.forward, UP);
    this.moveDir.copy(this.forward).multiplyScalar(z).addScaledVector(this.right, x).normalize();
  }
}
