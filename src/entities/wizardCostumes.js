import { ROLES, ROLE_ORDER } from '../roles.js';
import { clay } from '../util.js';
import { ball, band, block, drum, hoop, painted, piece, pipe } from './clayParts.js';

const gold = '#ffcc56', ivory = '#fff3bf', sky = '#53e4ff', indigo = '#302663';
const sides = [-1, 1];

// 只有帽饰用固定顶点色，不参与衣料变色。四种几何与一份材质常驻，换角不再分配。
const ornaments = new Map();
const enamel = clay('#ffffff', { vertexColors: true, roughness: .58 });
function ornament(id) {
  switch (id) {
    case 'master': // 斜插白羽与紫晶扣
      return [
        [ball(.102, .342, .061).rotateZ(.68), ivory, -.393, .356, .172],
        [ball(.082, .199, .05).rotateZ(.97), '#a690ff', -.39, .227, .193],
        [block(.026, .52, .026).rotateZ(.68), gold, -.372, .32, .228],
        [hoop(.098, .027, 10), gold, -.249, .157, .251],
        [ball(.08, .08, .049), '#b469ff', -.249, .157, .262],
      ];
    case 'ahdai': // 蓝底救护补丁，白十字和水滴
      return [
        [block(.219, .219, .053).rotateZ(-.31), '#32becb', .108, .196, .288],
        [block(.155, .049, .026).rotateZ(-.31), ivory, .108, .196, .324],
        [block(.049, .155, .024).rotateZ(-.31), ivory, .108, .196, .325],
        [ball(.083, .087, .078), sky, -.293, .17, .159],
        [drum(0, .079, .15, 8).rotateZ(-.35), sky, -.267, .267, .159],
        [ball(.022), '#ffffff', -.31, .19, .229],
      ];
    case 'ayan': // 一簇侧向火羽，明黄内焰
      return [
        [ball(.129, .202, .076).rotateZ(.49), '#ff5824', -.352, .287, .155],
        [drum(0, .121, .324, 8).rotateZ(.29), '#ff7930', -.439, .491, .155],
        [ball(.072, .233, .06).rotateZ(.97), '#ff9c28', -.475, .265, .154],
        [ball(.069, .16, .049).rotateZ(.61), ivory, -.364, .258, .213],
        [block(.148, .148, .065).rotateZ(.785), gold, -.25, .134, .231],
      ];
    case 'ayuan': // 两侧圆髻与折线闪电发卡
      return [
        ...sides.flatMap(s => [
          [ball(.157, .163, .145), '#653360', s * .404, .167, -.038],
          [band(.152, .024, 10).rotateZ(-s * .42), gold, s * .404, .167, -.038],
        ]),
        [block(.078, .175, .054).rotateZ(-.48), gold, -.021, .31, .309],
        [block(.164, .065, .055), ivory, 0, .238, .31],
        [block(.078, .175, .054).rotateZ(-.48), gold, .021, .165, .309],
      ];
  }
}

export function addOrnament(hat, palette) {
  // 菜单和 Hero 都只传 visual 的浅拷贝。师父使用默认色，其他人按角色表匹配。
  const id = ROLE_ORDER.find(key => ROLES[key].visual.palette?.robe === palette?.robe);
  if (!id) return;
  if (!ornaments.has(id)) ornaments.set(id, painted(ornament(id)));
  piece(hat, id, ornaments.get(id), enamel);
}

// 仍由 WizardVisual 的四节弹簧驱动。上窄下宽的蒸馏盔或收腰后外翻的冠冕。
export const crownSegments = {
  alchemist: [[.346,.372,.15], [.372,.298,.153], [.298,.124,.126], [.124,.125,.137]],
  archmage: [[.32,.26,.164], [.26,.292,.16], [.292,.358,.132], [.358,.09,.176]],
};

function distillery({ yaw, hat, staff, hatSegs }, metal) {
  const copper = '#db783c', dark = '#83402b', glass = '#22cdbc';
  const tanks = [
    [ball(.277,.296,.08), '#563729', 0,.391,.405],
    [band(.398,.046), copper, 0,.688],
    [hoop(.116,.025), gold, 0,.45,.487], [ball(.098,.098,.034), ivory, 0,.45,.49],
    [block(.022,.096,.021).rotateZ(-.56), dark, .021,.481,.525],
  ];
  for (const s of sides) {
    const x = s * .492;
    tanks.push(
      [drum(.152,.152,.608), s < 0 ? sky : glass, x,.86,-.277],
      [drum(.173,.134,.134), dark, x,.544,-.277], [drum(.105,.175,.16), copper, x,1.203,-.277],
      [pipe(.049, [[x,1.254,-.277],[x,1.485,-.277],[s*.39,1.57,-.255],[s*.204,1.49,-.158],[0,1.48,0]]), copper],
      [hoop(.102,.021,12), copper, s*.11,.86,.383]
    );
    for (const y of [.616,.835,1.11]) tanks.push([band(.154,.026,10), gold, x,y,-.277]);
  }
  piece(yaw, 'condensers', painted(tanks), metal).castShadow = true;
  piece(hat, 'boiler', painted([
    [band(.352,.051), copper, 0,.113], [band(.344,.024), gold, 0,.261],
    [drum(.116,.141,.125).rotateX(Math.PI/2), copper, 0,.233,.335],
  ]), metal);
  piece(hatSegs[3], 'vent', painted([
    [drum(.155,.161,.07), copper, 0,.115], [drum(.108,.108,.03), glass, 0,.164],
  ]), metal);
  piece(staff, 'retort', painted([
    [ball(.133,.131,.13), glass, 0,.683], [band(.126,.022), copper, 0,.715],
    [drum(.075,.068,.103), gold, 0,.81],
  ]), metal);
  const valve = piece(hat, 'valve', painted([
    [hoop(.159,.038), '#fa6435'], [block(.29,.039,.043), ivory], [block(.039,.29,.043), ivory],
    [ball(.06,.06,.046), gold, 0,0,.023],
  ]), metal, 0,.237,.432);
  valve.rotation.x = -.32;
  return valve;
}

function observatory({ yaw, hat, staff, hatSegs }, metal) {
  const mantle = [[band(.42,.076), indigo, 0,.705], [band(.441,.025), gold, 0,.668]];
  for (const s of sides) mantle.push(
    [ball(.275,.122,.257).rotateZ(.33*s), '#514197', .412*s,.72,-.093],
    [block(.088,.57,.041).rotateZ(-.251*s), gold, .106*s,.407,.457],
    [drum(.022,.135,.51,5).rotateZ(-s*.5), indigo, s*.441,.889,-.277]
  );
  mantle.push([hoop(.115,.025,4), gold, 0,.561,.489], [ball(.072,.093,.032), sky, 0,.561,.49]);
  piece(yaw, 'mantle', painted(mantle), metal).castShadow = true;
  const crown = [[band(.342,.046), gold, 0,.102]];
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7;
    crown.push([drum(.018,.087,i % 2 ? .265 : .36,5).rotateZ(-.315).rotateY(a - Math.PI/2),
      gold, .342*Math.sin(a),.228,.342*Math.cos(a)]);
  }
  piece(hat, 'diadem', painted(crown), metal);
  piece(hatSegs[3], 'poleStar', painted([
    [block(.151,.151,.151).rotateZ(Math.PI/4), gold, 0,.179], [band(.309,.032), gold, 0,.002],
  ]), metal);
  piece(staff, 'orrery', painted([
    [hoop(.208,.023,16), gold, 0,.97], [band(.213,.019,16).rotateZ(.49), ivory, 0,.97],
    [ball(.043), sky, -.185, .877],
  ]), metal);
  // 竖直后倾的镂空星盘，刻度、卫星及内轨作为一件绕局部法线公转。
  const orbit = [[hoop(.787,.035,32), gold], [hoop(.665,.019,28), ivory],
    [hoop(.727,.02,26).rotateX(.79), gold], [ball(.101), '#ac7aff', -.727,0,0]];
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    orbit.push([block(.056, i % 3 ? .109 : .218, .055).rotateZ(-a), gold, .785*Math.sin(a), .785*Math.cos(a)]);
  }
  const disk = piece(yaw, 'astrolabe', painted(orbit), metal, 0,1.134,-.392);
  disk.rotation.x = -.39;
  return disk;
}

export function addRegalia(m, id) {
  const metal = clay('#ffffff', { vertexColors: true, roughness: .52, metalness: .19 });
  const build = id === 'alchemist' ? distillery : observatory;
  return build(m, metal);
}
