import { Vector3 } from 'three';
import { CAMERA } from '../config.js';

const slope = Math.tan(CAMERA.pitchDeg * Math.PI / 180);
const point = new Vector3();
const viewUp = new Vector3();

function projectedHeight(offset, camera) {
  if (camera?.matrixWorld) {
    viewUp.setFromMatrixColumn(camera.matrixWorld, 1);
    if (viewUp.y > 0.1) return offset.dot(viewUp) / viewUp.y;
  }
  return offset.y + Math.hypot(offset.x, offset.z) * slope;
}

const proportions = {
  doubao:       [1.26, 1.23],
  laoda:        [1.36, 1.20, 1.54],
  spring:       [1.26, 1.12, 1.32],
  anon_school:  [1.26, 1.18],
  taffy:        [1.25, 1.15],
  xuewang_ball: [1.23, 1.25],
  maodie:       [1.34, 1.24],
  nailong:      [1.28, 1.16, 1.44],
  snowbell:     [1.26, 1.13, 1.29],
  chili:        [1.31, 1.16, 1.35],
  leopard:      [1.34, 1.17, 1.42],
  berry:        [1.30, 1.18, 1.35],
  gugugaga:     [1.25, 1.16],
  postcoon:     [1.27, 1.18],
  lubi:         [1.24, 1.23],
  zhuzhuxia:    [1.24, 1.26],

  maodie_maid:  [1.33, 1.24, 1.36],
  taffy_cat:    [1.27, 1.16],
  anon:         [1.28, 1.19],
  xuewang:      [1.34, 1.26],
  dario_xmas:   [1.26, 1.13, 1.32],
  armor:        [1.24, 1.25],
};

export function fitBattleModel(model) {
  const size = proportions[model.face?.look];
  if (!size) return;
  const [width, height, depth = width] = size;
  model.yaw.scale.set(width, height, depth);
  const { root, rig: { head } } = model;
  head.updateWorldMatrix(true, true);
  let top = 0, rest = 0;
  head.traverseVisible(node => {
    if (!node.isMesh || node.material.map) return;
    const positions = node.geometry.attributes.position;
    for (let index = 0; index < positions.count; index++) {
      point.fromBufferAttribute(positions, index).applyMatrix4(node.matrixWorld).sub(root.position);
      top = Math.max(top, point.y);
      rest = Math.max(rest, projectedHeight(point));
    }
  });
  const crown = head.worldToLocal(new Vector3(0, top, 0).add(root.position));
  return { root, head, crown, rest, clearance: rest - top };
}

export function overheadHeight(body, camera) {
  const actor = body.userData?.actor;
  const anchor = actor?.labelAnchor;
  if (!anchor || actor.downed || body.statuses?.sheep > 0 || body.statuses?.squashed > 0) return body.height;
  anchor.head.localToWorld(point.copy(anchor.crown)).sub(anchor.root.position);
  return Math.max(body.height, anchor.rest, projectedHeight(point, camera) + anchor.clearance);
}
