// 战役首领纯数据：content 可直接读取 hp，不引入 Three、DOM 或战斗运行时。
// spells.el 使用元素 id；createCampaignBoss 在构造前解析为 ELEMENTS。
export const BOSS_PROFILES = {
  alchemist: {
    id: 'alchemist', name: '炼金监考官', hp: 84,
    cfg: {
      hp: 84, speed: 2.5, castEvery: 2.8, telegraph: .9,
      stompWindup: .8, stompCd: 4.2,
      summonEvery: 15, firstSummon: 7, summonCap: 5, summonCount: 2,
      enrageAt: .5, chainDelay: .9, backfire: .05,
      enrage: {cast: 1, summon: 1, stomp: 1, speed: 1.08},
      corrupt: false,
    },
    spells: [
      {id: 'shockPuddle', el: ['water', 'lightning'], name: '锁点漏电试剂', radius: 3.2, range: 10, lockTarget: true},
      {id: 'iceRink', el: ['water', 'water'], name: '锁点冷凝试剂', radius: 3.8, range: 10, lockTarget: true},
      {id: 'anvil', el: ['rock', 'rock'], name: '天降实验砝码', radius: 1.3, range: 12},
    ],
    rageSpells: [
      {id: 'shockPuddle', el: ['water', 'lightning'], name: '锁点漏电试剂', radius: 3.2, range: 10, lockTarget: true},
      {id: 'iceRink', el: ['water', 'water'], name: '锁点冷凝试剂', radius: 3.8, range: 10, lockTarget: true},
    ],
    summons: ['goblin', 'alchemist'], rageSummons: ['hooker', 'goblin'],
    palette: {robe: '#287864', robeTrim: '#ecb76b', hat: '#195549', face: '#e3c3a2', glove: '#ceefb6', staff: '#b17843'},
    aura: {color: '#57e6ab', inner: '#edc06c', rage: '#75dcff', rageInner: '#e4ff96'},
    appearance: {hatScale: 1.12, hatTilt: .2, beard: false, stars: false},
    messages: {
      rage: '双剂交替！躲开锁定的试验区！',
      summon: '实验助手，准备试剂！', rageSummon: '钩住他们，双剂试验！',
      backfire: '试剂混错了！咩！',
    },
  },
  archmage: {
    id: 'archmage', name: '秘法总监', hp: 110,
    cfg: {
      hp: 110, speed: 2.7, castEvery: 2.6, telegraph: .85,
      stompWindup: .7, stompCd: 3.8,
      summonEvery: 13, firstSummon: 6, summonCap: 6, summonCount: 2,
      enrageAt: .5, chainDelay: .85, backfire: .03,
      enrage: {cast: 1, summon: 1, stomp: 1, speed: 1.08},
      meteor: {count: 4, dmg: 1, warn: 1.1, gap: .32, radius: 1.7},
      corrupt: false,
    },
    spells: [
      {id: 'anvil', el: ['rock', 'rock'], name: '裁决铁砧', radius: 1.3, range: 12},
      {id: 'laser', el: ['fire', 'lightning'], name: '秘法高压激光', channel: 1.6},
    ],
    rageSpells: [
      {id: 'meteor', el: ['fire', 'fire'], name: '四重星陨裁决', meteor: true},
      {id: 'shockPuddle', el: ['water', 'lightning'], name: '秘法漏电封路', radius: 3.2, range: 10},
    ],
    summons: ['goblin', 'warden'], rageSummons: ['hooker', 'warden'],
    palette: {robe: '#233b75', robeTrim: '#c2ecff', hat: '#19264c', face: '#dcc8b0', glove: '#b6e3ff', staff: '#778cc1'},
    aura: {color: '#77aeff', inner: '#c2ecff', rage: '#f391ff', rageInner: '#ffda7a'},
    appearance: {hatScale: 1.55, hatTilt: 0, beard: true, stars: true},
    messages: {
      rage: '终审开始：先看星陨落点，再避漏电！',
      summon: '护法守卫，列阵！', rageSummon: '护法封路，钩手就位！',
      backfire: '秘法失算了！咩！',
    },
  },
};
