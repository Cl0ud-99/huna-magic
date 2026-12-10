// 胡闹魔法 · 全局配置：色板 / 物理参数 / 元素定义 / 键位
// 后续轮次（战斗、敌人、元素组合）只在这里扩展数据，不改动模块接口。

export const PALETTE = {
  skyTop: '#4fa6e6',
  skyMid: '#8fd3f0',
  skyHorizon: '#dcf6f0',
  fog: '#c9ecf0',
  cloud: '#ffffff',
  cloudShade: '#c8b6ea',
  stoneA: '#d3c6ae',
  stoneB: '#bdae96',
  stoneC: '#e6d8b9',
  stoneDark: '#9a8b78',
  slab: '#a39079',
  cliffTop: '#a8927a',
  cliffMid: '#8a7264',
  cliffDeep: '#5d4b63',
  moss: '#86ad5c',
  vine: '#5c8f45',
  leaf: '#78b552',
  waterShallow: '#58e0e6',
  waterDeep: '#1f8fb8',
  poolStone: '#7f9c98',
  statue: '#cbc1b0',
  statueHat: '#8f86ad',
  robe: '#24348c',
  robeTrim: '#f2c14e',
  hat: '#28307e',
  face: '#191530',
  glove: '#fbf8f2',
  staff: '#7a4e2d',
  barrel: '#d43a2f',
  hoop: '#5c6068',
  hazard: '#ffcf26',
  crate: '#cf9a5c',
  crateDark: '#8e5c33',
  mushroomCap: '#e8423a',
  mushroomDot: '#fff6ea',
  mushroomStem: '#f4e7cf',
  cauldron: '#2d2a36',
  potion: '#7dff6a',
  potionPurple: '#b46bff',
  flagA: '#5b3fa8',
  flagB: '#f2c14e',
  wood: '#6d4a32',
  sun: '#ffd49a',
  hemiSky: '#a3d6ff',
  hemiGround: '#b9a3cc',
  rim: '#a9d9ff',
  pillar: '#ffc266',
};

// 统一物理参数（physics.js 唯一的数据来源）
export const PHYSICS = {
  fixedDt: 1 / 120, // 固定步长
  maxSubSteps: 10,
  gravity: -26,
  defaultFriction: 12, // 地面摩擦：速度向目标速度收敛的速率 (1/s)
  iceFriction: 0.02, // 冰面摩擦：实体 friction 被临时压到这个值，零摩擦漂移
  iceControl: 0.55, // 冰面上仍保留的一点点操控（玩家/AI 有输入时）
  maxSpeed: 42, // 单个实体速度上限（防止叠加冲击把实体打成 NaN）
  airControl: 1.6, // 空中操控收敛速率
  airDrag: 0.15,
  knockbackDecay: 0.35, // 被击飞（stun）期间摩擦倍率，越小滑得越远
  stunTime: 0.45,
  stepHeight: 0.42, // 可自动跨上的台阶高度（水池底 → 池沿 0.38）
  bounceThreshold: 2.5, // 落地冲击速度超过此值才会按 restitution 反弹
  cliffY: -0.6, // 低于此高度且无支撑 → 判定坠崖
  killY: -18,
};

// 浮空岛几何（八边形外接圆半径 25.35 = 原 13 × 1.95，四人小队后又放大 30%）。scale 只用于摆放与地形：中央喷泉、角色与法术尺寸不变
export const ISLAND = {
  scale: 1.95,
  radius: 13 * 1.95,
  topY: 0,
  railEdges: [0, 1, 2, 3, 4, 5, 6, 7], // 一圈 8 条边都有护栏，每段挨一下就碎（src/world/fence.js）
  railHeight: 1.0,
  poolRadius: 2.6,
  rimOuter: 2.98,
  poolFloorY: -0.24,
  waterY: -0.06,
  rimY: 0.14,
  spawn: { x: 3.4 * 1.95, z: 3.4 * 1.95 },
  spawnHeight: 11,
};

export const PLAYER = {
  radius: 0.42,
  height: 1.35,
  mass: 1,
  speed: 5.6,
  squashedSpeed: 1.4,
  squashTime: 2,
  respawnDelay: 1.2,
  respawnRestitution: 0.42, // 空降时弹两下
  maxSlots: 2,
  overloadTime: 0.45,
  dashSpeed: 17, // Shift 冲刺的瞬时速度
  dashCooldown: 0.9,
  dashStun: 0.16, // 冲刺期间忽略常规移动输入
};

// 四元素：Q 火 / F 水 / E 雷 / R 石（左手停在 W/A/S/D 上也能够到）
export const ELEMENTS = {
  fire: { id: 'fire', name: '火', key: 'Q', code: 'KeyQ', color: '#ff5a2a' },
  water: { id: 'water', name: '水', key: 'F', code: 'KeyF', color: '#29c7ff' },
  lightning: { id: 'lightning', name: '雷', key: 'E', code: 'KeyE', color: '#ffe135' },
  rock: { id: 'rock', name: '石', key: 'R', code: 'KeyR', color: '#b5895a' },
};
export const ELEMENT_LIST = Object.values(ELEMENTS);
// 备用装填键（code → 元素 id）；W/A/S/D 与方向键负责移动，不能出现在这里
export const ELEMENT_ALIASES = {};

export const KEYS = {
  reset: 'Backspace',
  squash: 'KeyT',
  dash: ['ShiftLeft', 'ShiftRight'],
  // 移动：以镜头朝向为准，方向键与 W/A/S/D 等价
  move: {
    up: ['KeyW', 'ArrowUp'],
    down: ['KeyS', 'ArrowDown'],
    left: ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight'],
  },
};

export const CAMERA = {
  fov: 34,
  pitchDeg: 48,
  yawDeg: 45, // 初始朝向：从 +X+Z 方向俯瞰
  distance: 25, // 岛放大后稍微拉远，看得到更多周围
  followDamping: 5,
  aimOffset: 2.0,
  fallFollowMinY: -6,
  dragTurn: 0.005, // 按住中键左右拖动：每像素转动的弧度（拖 400 像素约 115°）
};

export const SPELLS = {
  neutralColor: '#c99cff',
  boltSpeed: 19,
  boltLife: 1.5,
  boltRadius: 0.22,
  boltImpulse: 7,
  boltLift: 3.5,
  recoil: 1.6,
  novaRadius: 4.8,
  novaImpulse: 10,
  novaLift: 13,
};

// —— 第 2 轮：14 种法术元数据（组合键与元素顺序无关；键名按本项目键位 Q火 F水 E雷 R石）——
// key：元素 id 按 fire < water < lightning < rock 排序后用 '+' 连接
export const SPELL_BOOK = {
  fire: { combo: 'Q', name: '喷火术', color: '#ff5a2a', cd: 0.3, desc: '左：扇形喷火点燃一切｜右：火环烘干自己' },
  water: { combo: 'F', name: '高压水枪', color: '#29c7ff', cd: 0.3, desc: '左：水柱把东西冲下悬崖｜右：给自己浇个透心凉' },
  lightning: { combo: 'E', name: '折线闪电', color: '#ffe135', cd: 0.3, desc: '左：闪电命中再弹射一次｜右：电弧环（湿身必反噬）' },
  rock: { combo: 'R', name: '扔大石头', color: '#b5895a', cd: 0.35, desc: '左：抛石撞人、砸碎木箱｜右：石甲护盾挡 1 点伤害（6 秒），顺手震开身边' },
  'fire+fire': { combo: 'Q+Q', name: '后坐力大爆弹', color: '#ff7a1a', cd: 0.6, desc: '左：巨型火球，后坐力把自己崩飞｜右：脚下引爆火箭跳' },
  'water+water': { combo: 'F+F', name: '零摩擦滑冰场', color: '#a8f0ff', cd: 0.5, desc: '左：瞄准处铺 8 秒冰面｜右：脚下铺冰 + 滑铲' },
  'lightning+lightning': { combo: 'E+E', name: '抽风闪电球', color: '#fff27a', cd: 0.6, desc: '左：乱窜雷球专劈最近的人｜右：两颗迷你抽风球' },
  'rock+rock': { combo: 'R+R', name: '天降巨型铁砧', color: '#7a7f8c', cd: 0.8, desc: '左：1.1 秒后铁砧砸落压扁｜右：砸在自己头顶' },
  'fire+water': { combo: 'Q+F', name: '蒸汽大炮', color: '#f4f8ff', cd: 0.6, desc: '左：扇形气浪吹飞 + 浓雾｜右：全向蒸汽冲浪' },
  'fire+lightning': { combo: 'Q+E', name: '失控高压激光', color: '#ff9a3c', cd: 0.9, desc: '左：1.6 秒乱抖激光｜右：360° 旋转扫射' },
  'fire+rock': { combo: 'Q+R', name: '弹跳保龄火球', color: '#ff6a3a', cd: 0.6, desc: '左：弹跳火球撞墙反弹｜右：碎石火爆掀翻自己' },
  'water+lightning': { combo: 'F+E', name: '漏电洗脚盆', color: '#7fe9ff', cd: 0.6, desc: '左：6 秒带电水洼｜右：铺在自己脚下' },
  'water+rock': { combo: 'F+R', name: '滚动大泥球', color: '#8a6a4a', cd: 0.6, desc: '左：越滚越大，粘住一切｜右：把自己裹进泥球' },
  'lightning+rock': { combo: 'E+R', name: '磁力乱吸怪', color: '#c08cff', cd: 0.8, desc: '左：磁力奇点吸拢再炸开｜右：以自己为吸力中心' },
};
export const ELEMENT_ORDER = ['fire', 'water', 'lightning', 'rock'];

export const ZONES = {
  ice: { radius: 3.8, life: 8 },
  shock: { radius: 3.2, life: 6 },
  fire: { radius: 0.75, life: 1.6 },
  fog: { radius: 2.6, life: 4.5 },
};

export const PROPS_FX = {
  fuse: 0.55, // 爆炸水晶（原油桶）引信期
  chainRadius: 4.2, // 引燃半径
  blastRadius: 4.4,
  blastPower: 13,
  blastLift: 12,
  shardCount: [6, 8],
  shardLife: 2,
};

// —— 可破坏建筑（已移出游戏，代码在 archive/world/buildings.js；参数留着备用）——
// shed 木棚：怕火，着火后持续掉血；tower 石塔：只吃重击（石头 / 爆炸 / 铁砧 / 高速撞击）；stall 药剂摊：很脆，塌了会殉爆
export const BUILDINGS = {
  shed: { name: '木棚', hp: 6, radius: 1.3, height: 2.7, flammable: true },
  tower: { name: '石塔', hp: 10, radius: 1.15, height: 4.7, armored: true },
  stall: { name: '药剂摊', hp: 3, radius: 1.05, height: 2.1, volatile: true },
  // 新建筑：foot 是接触阴影 / 铺地避让用的底面轮廓（hx / hz 半宽，rr 圆角）；road: false 的不修路
  greenhouse: { name: '炼金温室', hp: 4, radius: 1.2, height: 2.6, foot: { hx: 1.02, hz: 0.88, rr: 0.08 } },
  well: { name: '水井', hp: 7, radius: 0.9, height: 2.4, armored: true, road: false, foot: { hx: 0.78, hz: 0.78, rr: 0.78 } },
  observatory: { name: '观星台', hp: 6, radius: 1.1, height: 2.6, foot: { hx: 1.04, hz: 1.04, rr: 1.04 } },
  bookstall: { name: '书亭', hp: 4, radius: 1.0, height: 2.7, flammable: true, road: false, foot: { hx: 0.88, hz: 0.68, rr: 0.06 } },
  coop: { name: '鸡舍', hp: 3, radius: 0.9, height: 1.6, flammable: true, feathers: true, road: false, foot: { hx: 0.62, hz: 0.48, rr: 0.05 } },
  windmill: { name: '风车磨坊', hp: 9, radius: 1.3, height: 5.4, flammable: true, road: false, foot: { hx: 1.2, hz: 1.2, rr: 1.2 } },
  // [类型, x, z, 朝向]：门都朝向岛中心，避开油桶 / 木箱 / 蘑菇 / 炼金锅 / 出生点与刷怪圈；每种建筑只留一座
  // （木棚 / 石塔 / 药剂摊原来各两座，降低密度时各去了一座）
  sites: [['shed', 0, -15, 0], ['tower', -12.3, 8.6, 2.18], ['stall', 13, 7.5, -2.09],
    // 新建筑：位置由扫描选出，离刷怪圈（半径约 18.4）、路、道具都留了余量；门同样朝向岛中心
    ['greenhouse', 9.5, -12.5, -0.65], ['observatory', 6, 14.5, -2.749], ['well', -15, -5.5, 1.219],
    ['bookstall', -10, -12.5, 0.675], ['coop', -0.5, 16, 3.11], ['windmill', 20.5, 4.5, -1.787]],
  burnTime: 4, // 木棚着火持续秒数（再被点燃会续时）
  burnTick: 1.2, // 燃烧中每隔多少秒掉 1 点
  slamMin: 7, // 物体撞墙速度超过此值才算撞击伤害
};

export const OVERLOAD = { sheepRadius: 5, sheepTime: 2, chickens: 4 }; // 炸膛变羊 2 秒（原 3 秒）

// —— 第 3 轮：战斗参数 ——
export const COMBAT = {
  heroHp: 5,
  invuln: 0.7,
  stoneArmor: { hp: 1, time: 6 }, // 石系右键石甲：能挡几点伤害、持续几秒
  friendlyFireScale: 0.5, // 队友误伤倍率（向下取整）：1 = 全额，0.5 = 减半（1 点误伤不掉血），0 = 不掉血
  reviveRadius: 2.6,
  reviveTime: 1.4,
  reviveHp: 3,
  respawnDelay: 1.0,
  waveBreak: 3,
  maxMinions: 6,
};

// —— 大招能量（ultimates.js）：对敌人每 1 点伤害 +perDamage，救起队友 +perRevive；满 max 可放；放完 lockout 秒内不回能 ——
// aiPatience：AI 能量满了超过这么多秒还没等到好时机，就放宽到“附近有 1 个目标就放”，免得攒着到局末
export const ULT = { max: 8, perDamage: 1, perRevive: 3, lockout: 3, heal: 2, aiPatience: 6 };

// —— 第 3 轮：怪物 / Boss / 波次 ——
export const ENEMIES = {
  goblin: { name: '哥布林', hp: 2, radius: 0.36, height: 0.95, mass: 0.6, speed: 3.6, dmg: 1, reach: 1.05, attackCd: 1.3, windup: 0.35 },
  shield: { name: '铁盾兵', hp: 4, radius: 0.46, height: 1.3, mass: 1.6, speed: 2.4, dmg: 1, reach: 1.25, attackCd: 1.6, windup: 0.45 },
  boar: { name: '冲锋野猪', hp: 3, radius: 0.55, height: 0.95, mass: 2.2, speed: 3.0, dmg: 1, reach: 1.2, attackCd: 1.5, windup: 0.3, paw: 0.8, chargeSpeed: 13, chargeTime: 1.5, chargeRange: 9 },
  slime: { name: '油桶史莱姆', hp: 2, radius: 0.45, height: 0.9, mass: 1.0, speed: 2.6, dmg: 1, reach: 1.1, attackCd: 1.4, windup: 0.3 },
  // 精英「哥布林头目」：抬手 windup 秒（脚下红圈预警）后原地猛砸，slamRadius 内的英雄全挨 dmg 并被震开；目标在 leap.min～max 米外就跳过去砸（落点先出红圈）；
  // 血量降到 rallyAt 各喊一次 rallyCount 只哥布林；frenzyAt 以下狂暴：连砸两下、走得更快；击退只吃 knock 倍，抬手 / 跳砸时霸体
  elite: { name: '哥布林头目', hp: 20, radius: 0.55, height: 1.5, mass: 2.4, speed: 3.1, dmg: 2, reach: 1.7, attackCd: 1.8, windup: 0.55, slamRadius: 2.4,
    rallyCount: 3, rallyAt: [0.5, 0.25], knock: 0.5, tenacity: 0.5, frenzyAt: 0.5, frenzy: { speed: 1.2, attackCd: 0.85 },
    leap: { min: 4.5, max: 11, cd: 5, first: 2.5, warn: 0.6, air: 0.7, radius: 2.6, dmg: 2 } },
  // 老院长：边走边打，和最近的英雄保持 keep 米左右并绕着走；有人贴脸就跺脚（stompRadius，预警 stompWindup 秒）；
  // 开场 firstSummon 秒后第一次召怪，之后每 summonEvery 秒一次；血量 ≤ enrageAt 进入狂怒：施法 / 召怪 / 跺脚更勤、走得更快
  // knock = 击退倍率；summonCap 只数召来的小怪（护卫不算）；狂怒后每招接一招（chainDelay），每 corruptEvery 秒污染一块元素石；
  // meteor = 流星雨；blink = 闪现（cd 冷却，身边 mob 个英雄或 hitWindow 秒内挨 hits 下算被围攻，被推出岛外也会闪）
  boss: { name: '老院长', hp: 70, radius: 0.75, height: 2.4, mass: 6, speed: 2.4, keep: 4.5, castEvery: 2.0, telegraph: 0.65, knock: 0.3, tenacity: 0.7,
    summonEvery: 9, firstSummon: 3, summonCount: 3, stompRadius: 2.8, stompWindup: 0.55, stompCd: 3.2,
    enrageAt: 0.5, enrage: { cast: 0.7, summon: 0.65, speed: 1.3, stomp: 0.75 }, backfire: 0.05, sheepTime: 3, sheepScale: 2.1,
    summonCap: 8, chainDelay: 0.5, corruptEvery: 14,
    meteor: { count: 6, radius: 1.7, warn: 0.9, gap: 0.28, dmg: 2 },
    blink: { cd: 5, first: 3, mob: 2, mobRadius: 3.2, hits: 4, hitWindow: 2, minGap: 5, castAfter: 0.35 } },
};

// 第一层：6 波，逐波变难。第 3 波来一个精英怪；第 5 波每只怪多 hpUp 点血；第 6 波老院长，带四个铁盾兵护卫
// 小怪（哥布林、铁盾兵、油桶史莱姆）数量是原来的 2 倍；冲锋野猪、精英怪、老院长不翻倍（元素石上线后加的）
export const WAVES = [
  { title: '第 1 波', sub: '热身：哥布林小分队', list: [['goblin', 8], ['boar', 1]] },
  { title: '第 2 波', sub: '野猪和铁盾兵来了', list: [['goblin', 10], ['boar', 2], ['shield', 2]] },
  { title: '第 3 波', sub: '精英来袭：哥布林头目！', list: [['elite', 1], ['goblin', 8], ['slime', 4]] },
  { title: '第 4 波', sub: '铁盾兵方阵 + 油桶史莱姆', list: [['goblin', 8], ['shield', 6], ['slime', 6], ['boar', 1]] },
  { title: '第 5 波', sub: '全员加厚：每只怪多 1 点血', list: [['goblin', 10], ['shield', 6], ['slime', 6], ['boar', 3]], hpUp: 1 },
  { title: '第 6 波', sub: '老院长亲自考核！', list: [['shield', 4]], boss: true },
];
