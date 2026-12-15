import * as THREE from 'three';
import { clay } from '../util.js';
import { band, block, drum, painted, piece } from './clayParts.js';

export const ink = '#201c35', gold = '#ffbe44', ivory = '#fff2cb', ice = '#66f6ff';
export const sides = [-1, 1];
export const outfits = {
  1: { coat: '#17634b', trim: '#ffb233', skin: '#8ed945', cap: '#e74229', boot: '#633227', scarf: '#ff8723' },
  2: { coat: '#236573', trim: '#ffb14a', skin: '#36435b', cap: '#dc642c', boot: '#273141', scarf: '#dd4124' },
  3: { coat: '#7042be', trim: '#ffcf63', skin: '#342466', cap: '#af93ff', boot: '#382570', scarf: '#35ccf7' },
  4: { coat: '#c33648', trim: '#ffce43', skin: '#75395d', cap: '#fe8a46', boot: '#44334a', scarf: '#48e4d4' },
  5: { coat: '#18928b', trim: '#ffe181', skin: '#406586', cap: '#fcffdd', boot: '#304562', scarf: '#ee8644' },
  6: { coat: '#753372', trim: '#ecb86e', skin: '#42244c', cap: '#df5771', boot: '#482334', scarf: '#f3e7c5' },
};

export function enemyFloor(env) {
  return env.waves?.[env.wave - 1]?.floor ?? env.world?.arena?.floor ?? 1;
}

export function bead(width, height = width, depth = width) {
  return new THREE.SphereGeometry(1, 8, 5).scale(width, height, depth);
}

export function rig(floor) {
  const root = new THREE.Group(), squash = new THREE.Group(), yaw = new THREE.Group();
  root.add(squash);
  squash.add(yaw);
  const mats = [];
  function mat(color, options) {
    const material = clay(color, options);
    mats.push(material);
    return material;
  }
  const paint = mat('#ffffff', { vertexColors: true, roughness: floor === 2 ? .48 : .72 });
  function part(parent, name, parts, east = 0, height = 0, front = 0) {
    const mesh = piece(parent, name, painted(parts), paint, east, height, front);
    mesh.castShadow = true;
    return mesh;
  }
  return { root, squash, yaw, floor, mats, mat, paint, part };
}

export function star(size, depth = .035) {
  const points = [];
  for (let index = 0; index < 8; index++) {
    const angle = index * Math.PI / 4, radius = index % 2 ? size * .32 : size;
    points.push(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
  }
  points.push(0, 0, depth, 0, 0, -depth);
  const faces = [];
  for (let index = 0; index < 8; index++) {
    const next = (index + 1) % 8;
    faces.push(8, index, next, 9, next, index);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(20), 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

export function petals(count, radius, width, length, color, height = 0, front = 0) {
  return Array.from({ length: count }, (_, index) => {
    const angle = index * Math.PI * 2 / count;
    return [drum(width, width, length, 6).scale(1, 1, .48).rotateZ(-angle), color,
      radius * Math.sin(angle), height + radius * Math.cos(angle), front];
  });
}

export function leaves(height, front, size = 1) {
  return sides.map(side => [bead(.068 * size, .16 * size, .043 * size).rotateZ(-side * 1.02),
    side === 1 ? '#a5e43e' : '#31b864', side * .108 * size, height, front]);
}

export function stack(height, width = .075) {
  return [
    [drum(width, width * 1.22, height, 8), ink, 0, height / 2],
    [drum(width * 1.36, width * 1.36, .065, 8), '#ef8640', 0, height - .025],
    [drum(width * .86, width * .86, .023, 8), '#361c29', 0, height + .003],
    [band(width * 1.16, .021, 8), gold, 0, height * .32],
  ];
}

export function crest(model, parent, height, radius, east = 0, front = 0) {
  const { floor, part } = model;
  let ornament;
  if (floor === 1) {
    ornament = part(parent, 'sprout', leaves(.025, 0, radius / .25), east, height, front);
  } else if (floor === 2) {
    ornament = part(parent, 'valve', [
      [drum(.043, .05, .1, 8), gold, 0, -.045], [band(radius, .028, 12), '#ff3723'],
      [block(.044, .036, radius * 2), '#ff5035'], [block(radius * 2, .036, .044), '#ff5035'],
      [drum(.041, .041, .057, 6), ivory],
    ], east, height, front);
  } else {
    ornament = part(parent, 'orbit', [
      [band(radius, .019, 22), gold], [bead(.068), ice, radius],
      [bead(.041), '#ff92cc', -radius], [bead(.027), ivory, 0, 0, radius],
    ], east, height, front);
  }
  ornament.castShadow = false;
  model.animateCrest = (actor, speed) => {
    const rush = actor.windT > 0 || actor.mode?.endsWith('Wind') || actor.mode === 'paw' || actor.fuse > 0;
    const motion = rush ? 1 : Math.min(1, speed / 3);
    if (floor === 1) {
      ornament.rotation.z = Math.sin(actor.t * 8) * (.11 + .27 * motion);
      ornament.rotation.x = -.2 - .36 * motion;
    } else if (floor === 2) {
      ornament.rotation.y = actor.t * 1.9 + Math.sin(actor.t * 11) * motion * .57;
      ornament.position.y = height + (.005 + motion * .018) * Math.sin(actor.t * 17);
    } else {
      ornament.rotation.set(.08 * Math.sin(actor.t * 3), actor.t * 2.2, -.29 - .11 * motion, 'ZXY');
      ornament.position.y = height + .021 * Math.sin(actor.t * 4);
    }
  };
}
