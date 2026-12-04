// 输入：WASD（屏幕相对）移动、鼠标地面射线瞄准、Q/F/E/R 元素装填（2 槽，第 3 个触发过载）、左/右键施法
import * as THREE from 'three';
import { KEYS, ELEMENT_LIST, PLAYER } from './config.js';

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

const tmpF = new THREE.Vector3();
const tmpR = new THREE.Vector3();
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
    this.ndc = new THREE.Vector2(-0.15, -0.25);
    this.slots = new ElementSlots();
    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.aimPoint = new THREE.Vector3(0, 0, 0);
    this.moveDir = new THREE.Vector3();
    this.byCode = new Map(ELEMENT_LIST.map((e) => [e.code, e]));

    dom.tabIndex = 0;
    dom.setAttribute('aria-label', '胡闹魔法游戏画布：WASD 移动，Q 火、F 水、E 雷、R 石装填，鼠标左键前放、右键自放，Tab 查看法术图鉴。');
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => this.clearPressed());
    window.addEventListener('focusin', (e) => { if (isControl(e.target)) this.clearPressed(); });
    dom.addEventListener('pointermove', (e) => this.onPointer(e));
    dom.addEventListener('pointerdown', (e) => {
      dom.focus({ preventScroll: true });
      if (!this.enabled || isControl(e.target)) return;
      this.onPointer(e);
      if (e.button === 0) this.emit('cast', { mode: 'bolt' });
      else if (e.button === 2) this.emit('cast', { mode: 'nova' });
    });
    dom.addEventListener('contextmenu', (e) => { if (this.enabled) e.preventDefault(); });
  }

  clearPressed() {
    this.keys.clear();
    this.moveDir.set(0, 0, 0);
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) this.clearPressed();
  }

  onKey(e, down) {
    // 松键必须先处理：即使暂停中或焦点已移到按钮，也不能残留移动键。
    if (!down) {
      this.keys.delete(e.code);
      return;
    }
    if (!this.enabled || e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || isControl(e.target)) return;
    // 模态窗关闭后，旧按键的自动重复不能重新启动移动；需重新按下。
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
    const el = this.byCode.get(e.code);
    if (el) this.slots.push(el);
  }

  onPointer(e) {
    if (!this.enabled) return;
    const r = this.dom.getBoundingClientRect();
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }

  pressed(codes) { return this.enabled && codes.some((c) => this.keys.has(c)); }

  // 每帧调用：计算屏幕相对移动方向与地面瞄准点
  update(groundY = 0) {
    if (!this.enabled) { this.clearPressed(); return; }
    this.camera.getWorldDirection(tmpF);
    tmpF.y = 0;
    tmpF.normalize();
    tmpR.set(-tmpF.z, 0, tmpF.x);
    const fx = (this.pressed(KEYS.right) ? 1 : 0) - (this.pressed(KEYS.left) ? 1 : 0);
    const fy = (this.pressed(KEYS.up) ? 1 : 0) - (this.pressed(KEYS.down) ? 1 : 0);
    this.moveDir.set(0, 0, 0).addScaledVector(tmpF, fy).addScaledVector(tmpR, fx);
    if (this.moveDir.lengthSq() > 0) this.moveDir.normalize();

    this.plane.constant = -groundY;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    this.raycaster.ray.intersectPlane(this.plane, this.aimPoint);
  }
}
