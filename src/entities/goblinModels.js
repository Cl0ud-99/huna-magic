import * as THREE from 'three';
import { clay } from '../util.js';
import { ball, band, block, drum, hoop, painted } from './clayParts.js';
import { bead, crest, gold, ice, ink, ivory, leaves, outfits, rig, sides, stack, star } from './enemyDetails.js';

function face(floor, elite) {
  const { skin, trim } = outfits[floor];
  const parts = [[ball(.296, .252, .259), skin]];
  for (const side of sides) {
    parts.push([drum(0, .107, .32, 5).rotateZ(-side * 1.16), skin, side * .338, .034, 0]);
    if (floor === 1) {
      parts.push([ball(.074, .086, .055), ivory, side * .114, .012, .228],
        [ball(.033, .048, .023), ink, side * .105, .008, .273],
        [drum(0, .036, .08, 5), ivory, side * .097, -.118, .224]);
    } else if (floor === 2) {
      parts.push([hoop(.09, .026, 10), trim, side * .111, .012, .229],
        [ball(.085, .082, .049), '#112337', side * .111, .012, .233],
        [bead(.03, .045, .017), ice, side * .11, .018, .278]);
    } else {
      parts.push([star(.079).scale(.7, 1.15, .6), ivory, side * .115, .016, .268],
        [drum(0, .05, .26, 5).rotateZ(-side * 1.16), gold, side * .36, .044, .043]);
    }
    if (elite || floor === 1) parts.push([block(.157, .042, .046).rotateZ(side * .31), ink, side * .122, .092, .255]);
  }
  if (floor === 1) parts.push([ball(.067, .055, .067), '#51952f', 0, -.053, .247],
    [ball(.097, .026, .015), '#4f2630', 0, -.12, .22]);
  if (floor === 2) parts.push([drum(.078, .072, .102, 8).rotateX(1.57), '#de6f30', 0, -.105, .25],
    [block(.096, .034, .019), ink, 0, -.105, .298]);
  if (floor === 3) parts.push([ball(.25, .166, .097), '#191638', 0, -.016, .168]);
  return parts;
}

function headdress(model, kind) {
  const { floor } = model;
  const { cap, trim, coat } = outfits[floor];
  const elite = kind === 'elite', priest = kind === 'priest', thrower = kind === 'thrower';
  const hat = [];
  if (floor === 1) {
    if (priest) {
      hat.push([band(.265, .053), gold, 0, .148], [drum(.09, .287, .28, 7), '#a13473', 0, .283]);
      for (const side of sides) hat.push([ball(.073, .235, .046).rotateZ(-side * .58), '#ff8c40', side * .18, .348, -.06]);
    } else if (thrower) {
      hat.push([ball(.328, .19, .314), '#b65329', 0, .157], [band(.312, .047), '#703921', 0, .137],
        [drum(.055, .074, .1, 7).rotateZ(-.45), '#77391d', 0, .357]);
    } else {
      hat.push([ball(.381, .092, .35), ivory, 0, .167], [ball(.396, .16, .368), cap, 0, .205]);
      for (let index = 0; index < 5; index++) {
        const angle = index * Math.PI * .4;
        hat.push([bead(.067, .025, .06), ivory, .245 * Math.sin(angle), .327, .233 * Math.cos(angle)]);
      }
    }
  } else if (floor === 2) {
    hat.push([drum(.231, .318, .162, 10), priest ? coat : cap, 0, .213], [band(.314, .033), trim, 0, .138]);
    if (priest || elite) {
      for (const side of sides) hat.push(...stack(priest ? .29 : .17).map(([shape, color, , height]) =>
        [shape, color, side * .23, height + .193, -.094]));
    } else if (thrower) {
      hat.push([hoop(.137, .027), trim, 0, .302, -.031], [block(.26, .066, .104), ink, 0, .242, .154]);
    } else {
      hat.push([block(.114, .052, .243), trim, 0, .277, -.13], [block(.106, .068, .107), ink, 0, .27, .147]);
    }
  } else {
    hat.push([ball(.316, .176, .314), priest ? '#d66acc' : thrower ? '#53cdee' : cap, 0, .159], [band(.302, .027), trim, 0, .126],
      [star(.105), gold, 0, .16, .315]);
    if (priest || thrower) {
      hat.push([drum(0, .24, priest ? .39 : .265, 6).rotateZ(.32), coat, -.032, .32]);
      if (priest) hat.push([star(.094), ivory, -.094, .493]);
    }
  }
  if (elite) {
    hat.push([drum(.267, .23, .098, 10), gold, 0, .302], [ball(.068, .09, .038), floor === 3 ? ice : '#ed364c', 0, .317, .261]);
    for (let index = 0; index < 6; index++) {
      const angle = index * Math.PI / 3;
      hat.push([drum(0, .103, .145, 4), gold, Math.sin(angle) * .208, .4, Math.cos(angle) * .208]);
    }
  }
  return hat;
}

function jar(floor) {
  if (floor === 1) return [[ball(.19, .178, .19), '#cf633c'], [drum(.108, .138, .065), ivory, 0, .14],
    [drum(.09, .072, .035), '#613321', 0, .173], ...leaves(.2, 0, .52)];
  if (floor === 2) return [[drum(.16, .16, .259, 8), '#cc4623'], [band(.153, .026, 8), gold, 0, -.107],
    [band(.153, .026, 8), gold, 0, .107], [drum(.09, .105, .097, 6), '#293545', 0, .17]];
  return [[ball(.182), '#c365e6'], [band(.203, .023).rotateZ(-.45), gold], [star(.088), ice, 0, .019, .18],
    [drum(.086, .112, .065, 8), ivory, 0, .174]];
}

export function stonePot(floor = 1) {
  return new THREE.Mesh(painted(jar(floor)), clay('#ffffff', { vertexColors: true }));
}

function baton(floor, kind) {
  const priest = kind === 'priest';
  const handle = [[drum(.036, .045, .4, 7), floor === 1 ? '#7a3920' : ink, 0, .154]];
  if (priest) return [...handle, [bead(.093), ivory, 0, .369]];
  if (floor === 1) return [...handle, [drum(.109, .073, .209, 7), '#ad5930', 0, .369],
    [band(.084, .018, 7), gold, 0, .293], ...leaves(.494, 0, .55)];
  if (floor === 2) return [...handle, [drum(.1, .1, .314, 8).rotateZ(1.57), '#e78339', 0, .39],
    ...sides.map(side => [drum(.109, .109, .058, 8).rotateZ(1.57), '#43546e', side * .144, .39])];
  return [...handle, [drum(.126, .052, .185, 5), '#7bd7ff', 0, .339],
    [drum(0, .126, .138, 5), ivory, 0, .5], [band(.112, .025, 5), gold, 0, .428]];
}

export function goblinModel(floor = 1, kind = 'goblin') {
  const model = rig(floor);
  const { coat, boot, trim, scarf, skin } = outfits[floor];
  const elite = kind === 'elite', priest = kind === 'priest', thrower = kind === 'thrower';
  const body = [
    [drum(.219, .314, .39, 10), priest ? '#802d73' : coat, 0, .333], [band(.298, .032), trim, 0, .171],
    [band(.225, .062), scarf, 0, .53], [bead(.107, .102, .107), skin, -.301, .382, .116],
    [block(.125, .107, .062), trim, 0, .288, .273],
  ];
  for (const side of sides) body.push([ball(.104, .095, .138), boot, side * .141, .095, .047]);
  if (thrower) body.push([block(.422, .368, .208), boot, 0, .397, -.25], [block(.454, .118, .246), scarf, 0, .523, -.266]);
  if (elite) for (const side of sides) body.push([ball(.177, .105, .18), gold, side * .28, .5]);
  if (floor === 2) body.push(...stack(.44).map(([shape, color, , height]) => [shape, color, -.21, height + .436, -.283]));
  if (floor === 3 && thrower) body.push([star(.127), ivory, 0, .39, -.379]);
  else if (floor === 3) body.push([ball(.325, .256, .084).rotateX(-.45), '#943aaf', 0, .34, -.284],
    [star(.145).rotateX(-.45), ivory, 0, .33, -.374]);
  model.part(model.yaw, 'coat', body);
  model.head = model.part(model.yaw, 'head', [...face(floor, elite), ...headdress(model, kind)], 0, .733, .008);
  if (floor === 3) crest(model, model.head, .218, elite ? .441 : .379);
  else if (!elite) {
    if (floor === 1) crest(model, model.head, priest ? .46 : .365, priest ? .237 : .194, 0, -.045);
    else if (!thrower) crest(model, model.head, .365, .15);
  }
  const hand = [[bead(.094), skin]];
  if (!thrower) hand.push(...baton(floor, kind));
  model.arm = model.part(model.yaw, 'arm', hand, .324, .396, .14);
  model.arm.rotation.z = -.31;
  if (thrower) {
    model.pot = model.part(model.arm, 'pot', jar(floor), 0, .225, .046);
    model.arm.rotation.z = -.52;
  }
  if (priest) {
    const shell = [[drum(.275, .236, .278, 12), floor === 1 ? '#993c2a' : coat]];
    for (const side of sides) shell.push([drum(.282, .282, .034, 12), ivory, 0, side * .138],
      [band(.262, .023, 12), trim, 0, side * .105]);
    if (floor === 1) shell.push(...leaves(0, .257, .58));
    if (floor === 2) shell.push([hoop(.081, .026, 8), gold, 0, 0, .257], [block(.036, .124, .033), scarf, 0, 0, .272]);
    if (floor === 3) shell.push([star(.125), ice, 0, 0, .271]);
    model.drum = model.part(model.yaw, 'drum', shell, -.035, .423, .36);
    model.drum.rotation.x = .35;
  }
  if (elite) model.yaw.scale.setScalar(1.45);
  return model;
}

export function swingBaton(actor, speed) {
  const { arm, head } = actor.m;
  const raised = actor.windT > 0 || actor.mode === 'lungeWind' || actor.leap;
  const swing = Math.sin(actor.t * (actor.elite ? 10 : 12)) * .4 * Math.min(1, speed / 2);
  arm.position.y = raised ? .637 : .396;
  arm.rotation.x = raised ? -.85 : actor.mode === 'lunge' ? 1.36 : swing;
  head.rotation.z = Math.sin(actor.t * (actor.elite ? 5 : 7)) * .1;
}
