import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture, clay, mulberry32, pick } from '../util.js';
import { windy } from './foliage.js';
import { LAWN_EDGE, LAWN_Y, lawnClearance, lawnDetailWeight } from './sundial.js';

const TURN = Math.PI * 2;
const HEIGHT = .265;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function daisyAtlas() {
  const random = mulberry32(118);
  return canvasTexture(512, 512, (context) => {
    const petal = context.createLinearGradient(0, 512, 0, 0);
    petal.addColorStop(0, '#a56126');
    petal.addColorStop(.21, '#e1b36c');
    petal.addColorStop(.38, '#f3e2da');
    petal.addColorStop(.73, '#fffdfb');
    petal.addColorStop(1, '#efc8dc');
    context.fillStyle = petal;
    context.fillRect(0, 0, 256, 512);
    for (let vein = 0; vein < 42; vein++) {
      const offset = (random() - .5) * 256;
      context.strokeStyle = vein % 3 ? '#78467338' : '#ffffffa0';
      context.lineWidth = 1 + random() * 3;
      context.beginPath();
      context.moveTo(128 + offset * .4, 512);
      context.quadraticCurveTo(128 + offset, 290, 128 + offset, random() * 180);
      context.stroke();
    }
    const pollen = context.createRadialGradient(384, 128, 4, 384, 128, 116);
    pollen.addColorStop(0, '#94511a');
    pollen.addColorStop(.7, '#ffb013');
    pollen.addColorStop(1, '#c06308');
    context.fillStyle = pollen;
    context.fillRect(256, 0, 256, 256);
    for (let floret = 0; floret < 265; floret++) {
      const angle = floret * GOLDEN_ANGLE, distance = 7 * Math.sqrt(floret);
      const centerX = 384 + distance * Math.cos(angle), centerY = 128 + distance * Math.sin(angle);
      context.beginPath();
      context.arc(centerX, centerY, 6, 0, TURN);
      context.fillStyle = '#9d490c';
      context.fill();
      context.beginPath();
      context.arc(centerX - 1, centerY - 1.5, 4.8, 0, TURN);
      context.fillStyle = pick(['#ffca12', '#ffe261', '#ffb40c', '#ffdf36'], random);
      context.fill();
    }
    const leaf = context.createLinearGradient(256, 0, 512, 0);
    leaf.addColorStop(0, '#659e30');
    leaf.addColorStop(.47, '#337136');
    leaf.addColorStop(.5, '#9aca47');
    leaf.addColorStop(.53, '#468532');
    leaf.addColorStop(1, '#80b53c');
    context.fillStyle = leaf;
    context.fillRect(256, 256, 256, 256);
  });
}

const PETAL_WIDTH = [.25, .47, .71, .9, 1, .96, .52];

function blade(leaf, length, lift, distant) {
  const geometry = distant ? new THREE.PlaneGeometry(1, 1, 1, 2) : new THREE.PlaneGeometry(1, 1, 2, 6);
  const { position, uv } = geometry.attributes;
  for (let vertex = 0; vertex < position.count; vertex++) {
    const across = uv.getX(vertex) * 2 - 1, along = 1 - uv.getY(vertex);
    const width = leaf ? .023 * Math.sin(Math.PI * along) : .020 * PETAL_WIDTH[Math.round(along * 6)];
    const arch = Math.sin(along * Math.PI) * (leaf ? .029 : .012);
    const height = arch + lift * along + across ** 2 * width * .34;
    position.setXYZ(vertex, across * width, height, (leaf ? 0 : .021) + length * along - across ** 2 * width * .21);
    uv.setXY(vertex, (leaf ? .75 : .25) + .22 * across, .04 + along * (leaf ? .42 : .92));
  }
  geometry.computeVertexNormals();
  return geometry;
}

function daisyModel(distant) {
  const random = mulberry32(540);
  const stem = new THREE.CylinderGeometry(.004, .006, HEIGHT, distant ? 3 : 6, distant ? 2 : 3, true).translate(0, HEIGHT / 2, 0);
  const { position, uv } = stem.attributes;
  for (let vertex = 0; vertex < position.count; vertex++) {
    const fraction = position.getY(vertex) / HEIGHT;
    position.setX(vertex, position.getX(vertex) + Math.sin(fraction * Math.PI) * .016);
    uv.setXY(vertex, .57 + uv.getX(vertex) * .12, .08 + .36 * fraction);
  }
  stem.computeVertexNormals();
  const parts = [stem, blade(true, .105, .059, distant).translate(.01, .041, 0),
    blade(true, .082, .054, distant).rotateY(2.5).translate(.016, .102, 0)];
  for (let petal = 0; petal < 16; petal++) {
    const angle = TURN * petal / 16 + random() * .055;
    const ray = blade(false, .088 + .026 * random(), random() * .032 - .019, distant);
    parts.push(ray.rotateY(angle).translate(0, HEIGHT + (petal % 2) * .006, 0));
  }
  const disc = new THREE.SphereGeometry(1, distant ? 8 : 16, distant ? 3 : 5, 0, TURN, 0, Math.PI * .64);
  const surface = disc.attributes.position;
  for (let vertex = 0; vertex < surface.count; vertex++) {
    disc.attributes.uv.setXY(vertex, .75 + surface.getX(vertex) * .22, .75 + surface.getZ(vertex) * .22);
  }
  parts.push(disc.scale(.04, .027, .04).translate(0, HEIGHT + .009, 0));
  return mergeGeometries(parts);
}

export function createDaisies(free, perimeterBlooms = []) {
  const random = mulberry32(1917);
  const patches = [], blooms = [];
  const clear = (worldX, worldZ) => lawnClearance(worldX, worldZ) > .22 && lawnDetailWeight(worldX, worldZ) > .45 && free(worldX, worldZ);
  for (let attempt = 0; attempt < 160 && patches.length < 46; attempt++) {
    const centerX = (2 * random() - 1) * LAWN_EDGE, centerZ = (2 * random() - 1) * LAWN_EDGE;
    if (!clear(centerX, centerZ) || patches.some(([prevX, prevZ]) => Math.hypot(prevX - centerX, prevZ - centerZ) < 2.3)) continue;
    patches.push([centerX, centerZ]);
    const count = 1 + Math.floor(random() * 4), start = random() * TURN;
    const tint = pick(['#fffefd', '#ffffff', '#ffd3e2', '#fff0bf'], random);
    for (let index = 0; index < count; index++) {
      const angle = start + index * GOLDEN_ANGLE, distance = index ? .31 + .22 * random() : 0;
      const worldX = centerX + distance * Math.cos(angle), worldZ = centerZ + distance * Math.sin(angle);
      if (clear(worldX, worldZ)) blooms.push([worldX, LAWN_Y, worldZ, tint, index ? .68 + random() * .35 : 1.05 + random() * .24]);
    }
  }
  blooms.push(...perimeterBlooms);
  const material = windy(clay('#ffffff', { map: daisyAtlas(), side: THREE.DoubleSide, roughness: .81 }), .14);
  const flowers = new THREE.InstancedMesh(daisyModel(false), material, blooms.length);
  flowers.castShadow = flowers.receiveShadow = true;
  const transform = new THREE.Object3D(), tint = new THREE.Color();
  blooms.forEach(([worldX, worldY, worldZ, color, scale], index) => {
    transform.position.set(worldX, worldY - .005, worldZ);
    transform.rotation.set(random() * .55 - .275, random() * TURN, random() * .55 - .275);
    transform.scale.set(scale, scale * (.82 + random() * .36), scale);
    transform.updateMatrix();
    flowers.setMatrixAt(index, transform.matrix);
    flowers.setColorAt(index, tint.set(color));
  });
  const distant = flowers.clone();
  distant.geometry = daisyModel(true);
  const group = new THREE.LOD();
  group.name = 'Meadow daisies';
  group.addLevel(flowers, 0).addLevel(distant, 18, .05);
  return { group, count: blooms.length };
}
