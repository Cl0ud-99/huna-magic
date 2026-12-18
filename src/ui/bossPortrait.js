import {
  Box3,
  DirectionalLight,
  Group,
  HemisphereLight,
  OrthographicCamera,
  Plane,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { buildWizard } from '../studio/entities/wizardModel.js';
import { signatures } from '../studio/signatures.js';
import { portraitUrl } from './portraits.js';
import { isBossLook } from '../cast.js';

const PORTRAIT_SIZE = 220;
const PAPER_PAD = 10;
const INK_PAD = 4;
const cache = new Map();
let unavailable = false;
let rig = null;

function makeLayer(size = PORTRAIT_SIZE) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

function ensureRenderer() {
  if (unavailable || typeof document === 'undefined') return null;
  if (rig) return rig;
  try {
    const renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(PORTRAIT_SIZE, PORTRAIT_SIZE, false);
    renderer.setClearColor(0x000000, 0);
    const scene = new Scene();
    const frame = new Group();
    // Brighter, flatter lighting enhances the matte printed paper-cutout feel.
    const keyLight = new DirectionalLight(0xfff9ee, 1.15);
    keyLight.position.set(0.9, 2.4, 5.5);
    const rimLight = new DirectionalLight(0xffe6f2, 0.55);
    rimLight.position.set(-2.2, 1.5, -2.0);
    scene.add(frame, keyLight, rimLight, new HemisphereLight(0xffffff, 0xfff0f5, 2.55));
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
    rig = {
      renderer,
      scene,
      frame,
      camera,
      layers: {
        work: makeLayer(),
        paper: makeLayer(),
        ink: makeLayer(),
        out: makeLayer(),
      },
    };
    return rig;
  } catch {
    unavailable = true;
    return null;
  }
}

function visibleBounds(root, target = new Box3()) {
  root.updateMatrixWorld(true);
  const localBox = new Box3();
  root.traverseVisible((part) => {
    if (!part.isMesh || !part.geometry) return;
    if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
    if (!part.geometry.boundingBox || part.geometry.boundingBox.isEmpty()) return;
    localBox.copy(part.geometry.boundingBox).applyMatrix4(part.matrixWorld);
    target.union(localBox);
  });
  return target;
}

function clippedBounds(root, minY) {
  root.updateMatrixWorld(true);
  const target = new Box3();
  const vert = new Vector3();
  root.traverseVisible((part) => {
    if (!part.isMesh || !part.geometry) return;
    const pos = part.geometry.attributes?.position;
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      vert.fromBufferAttribute(pos, i).applyMatrix4(part.matrixWorld);
      if (vert.y >= minY) target.expandByPoint(vert);
    }
  });
  return target.isEmpty() ? visibleBounds(root) : target;
}

const SEAMLESS_CUT = { nailong: 1.03, nailong_baby: 0.55, lubi: 0.48 };

function disposeObject(root) {
  if (!root) return;
  const geometries = new Set();
  const materials = new Set();
  root.traverse((node) => {
    if (node.isSprite) return;
    if (node.geometry) geometries.add(node.geometry);
    for (const mat of [node.material].flat()) {
      if (mat) materials.add(mat);
    }
  });
  for (const geo of geometries) geo.dispose();
  for (const mat of materials) mat.dispose();
}

function resolveLook(boss) {
  return boss?.m?.studio?.face?.look || boss?.visual?.m?.face?.look || boss?.look || null;
}

function normalizeExpr(mood) {
  if (mood === 'shock') return 'shock';
  if (mood === 'neutral') return 'neutral';
  return 'angry';
}

export function bossPortraitKey(boss, mood = 'angry') {
  if (!boss) return null;
  const look = resolveLook(boss);
  const expr = normalizeExpr(mood);
  const variant = mood === 'rage' ? 'rage' : expr;
  if (look) return `studio:${look}:${variant}`;
  if (boss?.visual?.m?.yaw) return `wizard:${boss.profileId || boss.name || 'boss'}:${mood === 'rage' ? 'rage' : 'normal'}`;
  if (boss?.m?.yaw) return `elite:${boss.floor ?? 0}:${boss.kind ?? ''}:${boss.name ?? ''}:${mood === 'rage' ? 'rage' : 'normal'}`;
  return null;
}

function dilateSilhouette(srcCanvas, dstLayer, radius, fillColor, steps = 24) {
  const { canvas, ctx } = dstLayer;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(srcCanvas, 0, 0);
  for (const r of [radius * 0.55, radius]) {
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      ctx.drawImage(srcCanvas, Math.cos(a) * r, Math.sin(a) * r);
    }
  }
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = fillColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'source-over';
}

function stylizePaperSticker(ctxRig, isRage) {
  const { renderer, layers } = ctxRig;
  const { work, paper, ink, out } = layers;
  const w = work.canvas.width;
  const h = work.canvas.height;

  work.ctx.clearRect(0, 0, w, h);
  work.ctx.filter = 'contrast(1.06) saturate(1.12) brightness(1.06)';
  work.ctx.drawImage(renderer.domElement, 0, 0);
  work.ctx.filter = 'none';

  const paperColor = isRage ? '#ffe078' : '#fff9ea';
  dilateSilhouette(work.canvas, paper, PAPER_PAD, paperColor, 24);
  dilateSilhouette(paper.canvas, ink, INK_PAD, '#2b1f3d', 20);

  out.ctx.clearRect(0, 0, w, h);
  // Crisp cardstock cut drop shadow -> outer ink outline -> cream paper margin -> boss head print
  out.ctx.globalAlpha = 0.92;
  out.ctx.drawImage(ink.canvas, 2, 5);
  out.ctx.globalAlpha = 1;
  out.ctx.drawImage(ink.canvas, 0, 0);
  out.ctx.drawImage(paper.canvas, 0, 0);
  out.ctx.drawImage(work.canvas, 0, 0);

  // Subtle matte cardstock light-to-shade sheen clipped to the sticker silhouette
  out.ctx.globalCompositeOperation = 'source-atop';
  const sheen = out.ctx.createLinearGradient(0, 0, w, h);
  sheen.addColorStop(0, 'rgba(255, 255, 245, 0.16)');
  sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(1, 'rgba(48, 26, 64, 0.11)');
  out.ctx.fillStyle = sheen;
  out.ctx.fillRect(0, 0, w, h);
  out.ctx.globalCompositeOperation = 'source-over';

  return out.canvas.toDataURL('image/png');
}

function stylizeAvatarSticker(ctxRig) {
  const { renderer, layers } = ctxRig;
  const { work, paper, ink, out } = layers;
  const w = work.canvas.width;
  const h = work.canvas.height;

  work.ctx.clearRect(0, 0, w, h);
  work.ctx.filter = 'contrast(1.04) saturate(1.08) brightness(1.03)';
  work.ctx.drawImage(renderer.domElement, 0, 0);
  work.ctx.filter = 'none';

  dilateSilhouette(work.canvas, paper, 9, '#ffffff', 24);
  dilateSilhouette(paper.canvas, ink, 4.5, '#2b1f3d', 20);

  out.ctx.clearRect(0, 0, w, h);
  out.ctx.globalAlpha = 0.9;
  out.ctx.drawImage(ink.canvas, 2, 4.5);
  out.ctx.globalAlpha = 1;
  out.ctx.drawImage(ink.canvas, 0, 0);
  out.ctx.drawImage(paper.canvas, 0, 0);
  out.ctx.drawImage(work.canvas, 0, 0);

  return out.canvas.toDataURL('image/png');
}

function renderFramedBox(ctx, box, offsetYFactor = -0.02, padFactor = 0.68, camOffsetY = 0.06, isRage = false, whiteHighlight = false) {
  const { renderer, scene, camera } = ctx;
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const centerY = center.y + size.y * offsetYFactor;
  const half = Math.max(size.x, size.y, 0.25) * padFactor;
  camera.left = -half;
  camera.right = half;
  camera.top = half;
  camera.bottom = -half;
  camera.position.set(center.x, centerY + half * camOffsetY, 6);
  camera.lookAt(center.x, centerY, 0);
  camera.updateProjectionMatrix();
  renderer.clear();
  renderer.render(scene, camera);
  return whiteHighlight ? stylizeAvatarSticker(ctx) : stylizePaperSticker(ctx, isRage);
}

function renderStudioPortrait(ctx, look, expr, isRage) {
  const { frame } = ctx;
  const model = buildWizard({ look, accessories: false, ground: false });
  if (model.crystalHalo) model.crystalHalo.visible = false;
  if (model.pointer) model.pointer.visible = false;
  try { model.setExpression?.(expr); } catch {}
  model.root.updateMatrixWorld(true);

  const head = model.rig?.head ?? model.root;
  if (head !== model.root) {
    // Reparent ONLY the head so torso/dress/collar geometry is cleanly cropped out.
    head.position.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
  }
  frame.clear();
  frame.rotation.set(0, -0.11, 0);
  frame.add(head);
  try {
    frame.updateMatrixWorld(true);
    const box = visibleBounds(head);
    if (box.isEmpty()) return null;
    return renderFramedBox(ctx, box, -0.02, 0.68, 0.06, isRage);
  } finally {
    frame.clear();
    disposeObject(model.root);
    if (head !== model.root) disposeObject(head);
  }
}

function walkPair(source, clone, visit) {
  visit(source, clone);
  const count = Math.min(source.children.length, clone.children.length);
  for (let i = 0; i < count; i++) {
    walkPair(source.children[i], clone.children[i], visit);
  }
}

function renderClonedYawPortrait(ctx, sourceYaw, mats, angleY, isClassicWizard, isRage) {
  const { frame } = ctx;
  const clone = sourceYaw.clone();
  clone.position.set(0, 0, 0);
  clone.rotation.set(0, 0, 0);
  clone.scale.set(1, 1, 1);

  if (isClassicWizard) {
    const hideMats = new Set([mats?.robe, mats?.glove, mats?.staff, mats?.crystal].filter(Boolean));
    walkPair(sourceYaw, clone, (srcNode, cloneNode) => {
      if (srcNode.isSprite) {
        cloneNode.visible = false;
        return;
      }
      if (!srcNode.isMesh) return;
      if (hideMats.has(srcNode.material) || (mats?.trim && srcNode.material === mats.trim && srcNode.parent === sourceYaw)) {
        cloneNode.visible = false;
      }
    });
  }

  frame.clear();
  frame.rotation.set(0, angleY, 0);
  frame.add(clone);
  try {
    if (isClassicWizard) {
      // Tilt head up slightly so the glowing eyes under the wide brim read clearly and the tall hat tip fits cleanly.
      clone.rotation.x = -0.28;
    }
    frame.updateMatrixWorld(true);
    const fullBox = visibleBounds(clone);
    if (fullBox.isEmpty()) return null;
    return renderFramedBox(ctx, fullBox, isClassicWizard ? -0.04 : 0, 0.68, 0.04, isRage);
  } finally {
    frame.clear();
  }
}

function renderStudentHead(ctx, look) {
  const { frame, renderer } = ctx;
  const model = buildWizard({ look, accessories: true, ground: false });
  if (model.rig?.staff) model.rig.staff.visible = false;
  if (model.staff) model.staff.visible = false;
  if (model.crystalHalo) model.crystalHalo.visible = false;
  if (model.pointer) model.pointer.visible = false;
  try { model.setExpression?.('neutral'); } catch {}
  model.root.updateMatrixWorld(true);

  if (look === 'spring' && model.rig?.hatSegs?.[0]) model.rig.hatSegs[0].scale.set(0.85, 0.52, 0.85);
  if (look === 'nailong' && model.rig?.hatSegs?.[0]) model.rig.hatSegs[0].scale.y = 0.65;

  const clonedMats = [];
  let head = null;
  frame.clear();
  frame.rotation.set(0, -0.09, 0);
  try {
    if (Object.hasOwn(SEAMLESS_CUT, look)) {
      const cutY = SEAMLESS_CUT[look];
      for (const partName of ['armL', 'armR', 'legL', 'legR', 'tail', 'cape']) {
        if (model.rig?.[partName]) model.rig[partName].visible = false;
      }
      const plane = new Plane(new Vector3(0, 1, 0), -cutY);
      model.rig?.spine?.traverse((node) => {
        if (!node.isMesh || !node.material) return;
        const cloneMat = (mat) => {
          const cloned = mat.clone();
          cloned.clippingPlanes = [plane];
          cloned.clipShadows = false;
          clonedMats.push(cloned);
          return cloned;
        };
        node.material = Array.isArray(node.material) ? node.material.map(cloneMat) : cloneMat(node.material);
      });
      frame.add(model.root);
      renderer.localClippingEnabled = true;
      const box = clippedBounds(frame, cutY);
      if (box.isEmpty()) return null;
      return renderFramedBox(ctx, box, -0.02, 0.65, 0.05, false, true);
    }

    head = model.rig?.head ?? model.root;
    if (head !== model.root) {
      head.position.set(0, 0, 0);
      head.rotation.set(0, 0, 0);
    }
    frame.add(head);
    const box = visibleBounds(head);
    if (box.isEmpty()) return null;
    return renderFramedBox(ctx, box, -0.02, 0.65, 0.05, false, true);
  } finally {
    renderer.localClippingEnabled = false;
    frame.clear();
    disposeObject(model.root);
    if (head && head !== model.root) disposeObject(head);
    for (const mat of clonedMats) mat.dispose();
  }
}

export function getStudentPortrait(look) {
  if (!look || !Object.hasOwn(signatures, look)) return null;
  const baked = portraitUrl(look);
  if (baked) return baked;
  const key = `avatar:${look}`;
  if (cache.has(key)) return cache.get(key);
  const ctx = ensureRenderer();
  if (!ctx) return null;

  let dataUrl = null;
  try {
    dataUrl = renderStudentHead(ctx, look);
  } catch {
    dataUrl = null;
  }
  cache.set(key, dataUrl);
  return dataUrl;
}

export function getBossPortrait(boss, mood = 'angry') {
  const key = bossPortraitKey(boss, mood);
  if (!key) return null;
  if (cache.has(key)) return cache.get(key);
  const look = resolveLook(boss);
  if (isBossLook(look)) return portraitUrl(look,mood==='rage'?'rage':normalizeExpr(mood));
  const ctx = ensureRenderer();
  if (!ctx) return null;

  let dataUrl = null;
  const isRage = mood === 'rage';
  try {
    if (look) {
      dataUrl = renderStudioPortrait(ctx, look, normalizeExpr(mood), isRage);
    } else if (boss?.visual?.m?.yaw) {
      dataUrl = renderClonedYawPortrait(ctx, boss.visual.m.yaw, boss.visual.m.mats, -0.14, true, isRage);
    } else if (boss?.m?.yaw) {
      dataUrl = renderClonedYawPortrait(ctx, boss.m.yaw, null, -0.16, false, isRage);
    }
  } catch {
    dataUrl = null;
  }
  cache.set(key, dataUrl);
  return dataUrl;
}
