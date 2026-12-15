import * as THREE from 'three';
import { glowMaterial } from '../util.js';
import { ball, band, block, drum, hoop, painted, piece, pipe } from './clayParts.js';
import { crest, gold, ice, ink, ivory, leaves, outfits, petals, rig, sides, stack, star } from './enemyDetails.js';
export { goblinModel } from './goblinModels.js';

function shieldFace(floor) {
  const plate = (radius, color, depth, segments = 20) => [drum(radius, radius, .079, segments).rotateX(Math.PI / 2), color, 0, 0, depth];
  if (floor === 1) {
    return [plate(.416, '#6e3622', 0), [hoop(.406, .037, 16), '#d7873e', 0, 0, .034],
      ...petals(10, .239, .077, .204, ivory, 0, .081), [ball(.162, .162, .071), gold, 0, 0, .098]];
  }
  if (floor === 2) {
    return [plate(.418, '#2d485b', 0, 12), ...petals(12, .433, .066, .118, '#ee833c'),
      [hoop(.381, .047, 12), gold, 0, 0, .042], plate(.263, '#ffe7ac', .038),
      [block(.049, .206, .027).rotateZ(-.61), '#b32219', .051, .076, .092],
      [drum(.069, .069, .061, 8).rotateX(1.57), ink, 0, 0, .107]];
  }
  return [plate(.458, '#34235f', 0, 8), [hoop(.439, .031, 8), gold, 0, 0, .043],
    [hoop(.29, .018, 20), '#8a86ff', 0, 0, .052], [star(.334).rotateZ(.785), '#ac78ff', 0, 0, .059],
    [star(.416, .085), ivory, 0, 0, .086], [ball(.087), ice, 0, 0, .154]];
}

export function shieldModel(floor = 1) {
  const model = rig(floor);
  const { coat, trim, boot } = outfits[floor];
  const body = [[drum(.305, .398, .61, 10), coat, 0, .47], [band(.386, .034), trim, 0, .2],
    [band(.312, .044), trim, 0, .739], [block(.17, .362, .066), boot, 0, .466, .337]];
  const head = [[ball(.315, .3, .306), coat], [band(.292, .045), trim, 0, .061],
    [ball(.231, .126, .089), ink, 0, -.056, .217]];
  for (const side of sides) {
    body.push([ball(.133, .121, .179), boot, side * .195, .121, .067],
      [drum(.139, .19, .174, 8), trim, side * .332, .69], [ball(.11), boot, side * .352, .456, .148]);
    head.push([ball(.036, .061, .019).rotateZ(-side * .23), floor === 3 ? ice : ivory, side * .084, -.028, .304]);
  }
  if (floor === 1) head.push([ball(.351, .187, .344), '#a55529', 0, .159],
    [band(.339, .04), '#623424', 0, .151], ...leaves(.3, -.111, 1.29));
  if (floor === 2) head.push([drum(.217, .331, .226, 8), '#d76029', 0, .184],
    [drum(.206, .235, .041, 8), ink, 0, .309]);
  if (floor === 3) head.push([star(.131), ivory, 0, .114, .299], ...sides.map(side =>
    [drum(0, .104, .373, 5).rotateZ(-side * .57), '#bb9cff', side * .268, .206, 0]));
  model.part(model.yaw, 'armor', body);
  model.head = model.part(model.yaw, 'head', head, 0, 1.049);
  crest(model, model.head, floor === 3 ? .206 : .412, floor === 3 ? .433 : .19);
  model.shield = model.part(model.yaw, 'shield', shieldFace(floor), .026, .513, .476);
  model.shield.rotation.x = -.14;
  return model;
}

export function boarModel(floor = 1) {
  const model = rig(floor);
  const fur = ['#8c4025', '#35445c', '#7544af'][floor - 1] ?? outfits[floor].coat;
  const mane = ['#ff7825', '#d15527', '#c791ff'][floor - 1] ?? outfits[floor].trim;
  const body = [[ball(.484, .407, .61), fur, 0, .548, -.064],
    [hoop(.421, .041).scale(1.075, .93, 1), gold, 0, .554, .135]];
  const head = [[ball(.351, .319, .335), fur], [ball(.184, .129, .104), floor === 2 ? '#e78940' : '#f58f89', 0, -.069, .33]];
  for (const side of sides) {
    head.push([ball(.038, .052, .022), ink, side * .066, -.068, .427],
      [drum(.006, .063, .259, 6).rotateZ(-side * .64), ivory, side * .212, -.049, .262],
      [drum(.016, .106, .225, 5).rotateZ(-side * .65), mane, side * .249, .235, -.045],
      [ball(.065, .067, .045), ivory, side * .149, .098, .28],
      [ball(.032, .041, .022), ink, side * .141, .098, .319],
      [block(.172, .048, .057).rotateZ(side * .34), ink, side * .145, .156, .266]);
    if (floor === 1) body.push([ball(.128, .257, .076).rotateX(-.93).rotateZ(-side * .36), '#6da338', side * .163, .924, -.208]);
    if (floor === 2) body.push(...stack(.387, .093).map(([shape, color, , height]) => [shape, color, side * .232, .713 + height, -.306]),
      [drum(.189, .189, .11, 10).rotateZ(1.57), mane, side * .442, .53, -.134]);
    if (floor === 3) body.push([drum(0, .14, .579, 5).rotateX(-1.02).rotateZ(-side * .42), ice, side * .261, .846, -.368]);
  }
  if (floor === 1) body.push([ball(.19, .129, .186), '#e93627', 0, .979, -.087], [ball(.067, .024, .065), ivory, 0, 1.1, -.069]);
  if (floor === 2) head.push([drum(.19, .311, .153, 8), mane, 0, .234], [band(.302, .026, 8), gold, 0, .169]);
  if (floor === 3) head.push([star(.14), gold, 0, .186, .264]);
  model.part(model.yaw, 'saddle', body);
  model.head = model.part(model.yaw, 'head', head, 0, .552, .481);
  crest(model, model.yaw, floor === 1 ? 1.105 : .997, floor === 3 ? .384 : .172, 0, -.094);
  model.legs = [];
  for (const front of [.257, -.379]) for (const side of sides) {
    const leg = model.part(model.yaw, 'hoof', [[drum(.101, .085, .225, 7), fur, 0, -.095],
      [drum(.093, .104, .103, 7), ink, 0, -.268]], side * .243, .32, front);
    leg.castShadow = false;
    model.legs.push(leg);
  }
  model.alert = new THREE.Mesh(new THREE.PlaneGeometry(.34, .6), glowMaterial('#ff2a2a', { transparent: true, depthWrite: false, map: bangTexture() }));
  model.alert.position.y = 1.55;
  model.alert.visible = false;
  model.root.add(model.alert);
  return model;
}

let bang;
function bangTexture() {
  if (bang) return bang;
  const canvas = document.createElement('canvas');
  canvas.width = 64; canvas.height = 112;
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff';
  context.font = '900 104px Arial Black, Impact, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('!', 32, 60);
  bang = new THREE.CanvasTexture(canvas);
  bang.colorSpace = THREE.SRGBColorSpace;
  return bang;
}

export function slimeModel(floor = 1) {
  const model = rig(floor);
  const color = ['#7adc27', '#15ddd8', '#ee73e9'][floor - 1];
  const jelly = model.mat(color, { roughness: .15, emissive: color, emissiveIntensity: .1 });
  model.blob = piece(model.yaw, 'jelly', new THREE.SphereGeometry(1, 20, 12), jelly, 0, .354, 0);
  model.blob.scale.set(.46, .38, .46);
  model.blob.castShadow = true;
  const face = [[ball(.14, .053, .076), ink, 0, -.207, .986], [ball(.119, .143, .047), ivory, -.477, .475, .76]];
  for (const side of sides) face.push([ball(.176, .248, .122), ivory, side * .328, .216, .9],
    [ball(.085, .154, .085), ink, side * .307, .205, .991]);
  model.part(model.blob, 'face', face).castShadow = false;
  const barrel = [[drum(.475, .457, .804, 12), floor === 1 ? '#af4924' : floor === 2 ? '#c62e25' : '#4a225c'],
    [drum(.41, .45, .084, 12), ink, 0, .401], [pipe(.039, [[0,.4,0],[0,.636,0],[.116,.75,0],[.266,.71,0]]), ink],
    [star(.149), '#ff9227', .271, .72, 0]];
  for (const side of sides) barrel.push([band(.47, .049, 12), gold, 0, side * .302]);
  if (floor === 1) barrel.push(...leaves(.545, -.156, 1.5), [ball(.139, .139, .061), ivory, 0, 0, .462]);
  if (floor === 2) barrel.push([hoop(.19, .049, 10), ink, 0, 0, .476], [ball(.154, .154, .048), ivory, 0, 0, .47],
    [block(.044, .143, .051).rotateZ(-.45), '#ed3522', .027, .033, .518]);
  if (floor === 3) barrel.push([star(.253), ice, 0, 0, .471]);
  model.barrelMat = model.mat('#ffffff', { vertexColors: true });
  model.barrel = piece(model.yaw, 'barrel', painted(barrel), model.barrelMat, 0, .782, -.03);
  model.barrel.scale.setScalar(.42);
  model.barrel.rotation.z = .157;
  if (floor === 2) crest(model, model.barrel, .482, .327);
  if (floor === 3) crest(model, model.yaw, .723, .385);
  return model;
}
