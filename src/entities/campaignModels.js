// 后两层小怪：前方为 +Z。只拆分需要独立运动的关节，每只独占一份受击材质。
import * as THREE from 'three';
import { rig } from './enemyModels.js';
import { ball, band, block, drum, hoop, painted, piece, pipe } from './clayParts.js';

const ink = '#202038', copper = '#e48946', cream = '#fff4c9', cyan = '#57e5ff', mint = '#91ffda';
const sides = [-1, 1];

function build(body, head, height) {
  const m = rig();
  const clay = m.mat('#ffffff', { vertexColors: true });
  for (const s of sides) body.push([ball(.105, .095, .135), ink, s * .14, .095, .055]);
  piece(m.yaw, 'coat', painted(body), clay).castShadow = true;
  m.head = piece(m.yaw, 'head', painted(head), clay, 0, height, 0);
  m.head.castShadow = true;
  return m;
}

function alchemist() {
  // 梨形围裙、大护目镜、偏置的冷凝罐，亮蓝烧瓶与地面水圈呼应。
  const teal = '#187479';
  const head = [
    [ball(.265, .25, .25), teal], [band(.249, .035), copper, 0, .055],
    [drum(.11, .15, .11), copper, 0, .236], [drum(.082, .08, .045), ink, 0, .295],
    [ball(.065, .045, .064), '#fff1c8', 0, -.052, .25],
  ];
  for (const s of sides) head.push(
    [hoop(.099, .026, 10), copper, s * .111, .048, .231],
    [ball(.092, .092, .05), '#183352', s * .111, .048, .236],
    [ball(.043, .055, .018), cyan, s * .111, .055, .28]
  );
  const m = build([
    [ball(.325, .34, .295), teal, 0, .405], [ball(.22, .25, .065), cream, 0, .376, .245],
    [block(.18, .095, .034), copper, 0, .34, .304], [ball(.1), cream, -.32, .395, .14],
    [drum(.13, .13, .44), '#30bcdd', -.24, .58, -.24],
    [drum(.12, .145, .09), copper, -.24, .824, -.24], [drum(.145, .12, .09), copper, -.24, .36, -.24],
    [pipe(.037, [[-.24,.85,-.24],[-.25,.98,-.24],[-.14,1.04,-.22],[0,.94,-.16]]), copper],
  ], head, .805);
  m.arm = piece(m.yaw, 'flask', painted([
    [ball(.1), cream], [ball(.16, .165, .16), '#30c4ff', 0, .167, .055],
    [band(.148, .019, 10), cyan, 0, .199, .055], [drum(.062, .083, .14), cyan, 0, .338, .055],
    [drum(.085, .085, .044), cream, 0, .404, .055], [drum(.047, .046, .06), copper, 0, .45, .055],
    [ball(.029, .044, .018), '#ffffff', -.042, .215, .197],
  ]), m.head.material, .36, .39, .18);
  return m;
}

function hooker() {
  // 低矮护面、朝后飘的双尾巾，左手线轴与右手银钩分开动。
  const iron = '#485477', scarf = '#ed5533', rope = '#ffbf52', silver = '#dbf2ff';
  const head = [
    [ball(.294, .25, .259), iron], [ball(.253, .135, .095), ink, 0, -.02, .19],
    [drum(.27, .325, .09), rope, 0, .093], [drum(.14, .26, .118), iron, 0, .187],
    [block(.085, .094, .48), silver, 0, .221, -.006],
  ];
  for (const s of sides) head.push(
    [ball(.038, .058, .018).rotateZ(s * -.32), cream, s * .092, -.012, .273],
    [drum(.085, .085, .08).rotateZ(Math.PI / 2), copper, s * .275, -.018, 0]
  );
  const m = build([
    [drum(.322, .268, .425), '#804036', 0, .386], [band(.278, .048), ink, 0, .255],
    [block(.13, .105, .05), rope, 0, .258, .307], [band(.255, .086), scarf, 0, .624],
    [ball(.29, .07, .086).rotateZ(.32), scarf, -.365, .69, -.19],
    [ball(.24, .056, .075).rotateZ(-.22), '#ff913f', -.329, .578, -.23],
    [ball(.112), iron, -.31, .408, .083],
  ], head, .829);
  m.reel = piece(m.yaw, 'reel', painted([
    [drum(.193, .193, .105).rotateX(Math.PI / 2), ink],
    [hoop(.136, .036), rope, 0, 0, .056], [hoop(.076, .029, 10), copper, 0, 0, .069],
    [block(.046, .162, .043), silver, 0, .04, .099], [ball(.041), rope, 0, .126, .123],
  ]), m.head.material, -.328, .422, .208);
  m.arm = piece(m.yaw, 'grapple', painted([
    [ball(.105), iron], [drum(.046, .054, .225), rope, 0, .099],
    [pipe(.045, [[0,.19,0],[0,.36,0],[.056,.45,0],[.171,.472,0],[.247,.387,0],[.229,.303,0]]), silver],
    [drum(.074, 0, .145, 6).rotateZ(-.39), silver, .208, .263],
    [drum(.071, .071, .066), copper, 0, .185],
  ]), m.head.material, .324, .411, .126);
  return m;
}

function warden() {
  // 宽肩石像、双塔冠与悬空的方印。护符展开时两臂对称托起。
  const stone = '#62659c', jade = '#218779', gold = '#ffcf72';
  const body = [
    [drum(.288, .391, .575, 8), '#343563', 0, .44], [drum(.374, .393, .063, 8), jade, 0, .215],
    [block(.21, .53, .06), jade, 0, .445, .326], [band(.299, .054, 8), gold, 0, .694],
  ];
  const head = [
    [drum(.279, .241, .356, 8), stone], [ball(.228, .113, .079), ink, 0, -.025, .188],
    [drum(.298, .31, .066, 8), gold, 0, .149], [block(.13, .13, .119).rotateZ(Math.PI/4), mint, 0, .209, .191],
  ];
  for (const s of sides) {
    body.push([drum(.147, .2, .204, 6), stone, s * .34, .678], [drum(.194, .199, .043, 6), gold, s * .34, .581]);
    head.push([block(.123, .28, .19).rotateZ(-s * .26), jade, s * .23, .188],
      [ball(.035, .064, .021), mint, s * .081, -.021, .26]);
  }
  const m = build(body, head, .949);
  const mitten = x => piece(m.yaw, 'gauntlet', painted([
    [drum(.099, .119, .14, 6), jade], [ball(.108), stone, 0, -.103], [band(.103, .024, 8), gold, 0, -.052],
  ]), m.head.material, x, .536, .132);
  m.arm = mitten(.396); m.left = mitten(-.396);
  m.seal = piece(m.yaw, 'seal', painted([
    [block(.33, .33, .078), gold], [block(.28, .28, .065), ink, 0, 0, .024],
    [hoop(.115, .027, 4), mint, 0, 0, .069], [block(.067, .067, .027), mint, 0, 0, .07],
  ]), m.head.material, 0, .483, .405);
  return m;
}

export function campaignModel(kind) {
  return { alchemist, hooker, warden }[kind]();
}

// 从已有蓄力剩余时间取姿势，不累积状态；中断、压扁或变羊下一帧即收回。
function charge(e, mode, duration) {
  return e.mode === mode ? 1 - THREE.MathUtils.smoothstep(e.modeT, 0, duration) : 0;
}
const swing = (e, speed) => e.windT > 0 ? -1.1 : Math.sin(e.t * 10) * .24 * Math.min(1, speed / 2);

export function shakeFlask(e, speed) {
  const { arm, head } = e.m, k = charge(e, 'waterWind', .9);
  arm.position.y = .39 + .39 * k;
  arm.rotation.set(.25 + swing(e, speed) + k * .67, 0, -.18 + k * Math.sin(e.t * 26) * .43);
  head.rotation.z = -.16 * k;
}

export function windReel(e, speed) {
  const { arm, reel, head } = e.m, k = charge(e, 'hookWind', .8);
  reel.rotation.z = k * 2 * Math.PI;
  arm.position.set(.324 + .058 * k, .411 + .23 * k, .126 + .16 * k);
  arm.rotation.set(.24 + swing(e, speed) + k * 1.28, -.36 * k, -.19 * (1 - k));
  head.rotation.x = .13 * k;
}

export function raiseSeal(e, speed) {
  const { arm, left, seal } = e.m, k = charge(e, 'runeWind', 1);
  arm.rotation.x = swing(e, speed) - 2.18 * k;
  left.rotation.x = -2.18 * k;
  arm.rotation.z = .65 * k; left.rotation.z = -.65 * k;
  seal.position.set(0, .483 + .203 * k, .405 + .097 * k);
  seal.rotation.set(-.32 - k * .56, 0, (1 - k) * Math.PI / 4);
  seal.scale.setScalar(1 + .35 * k);
}
