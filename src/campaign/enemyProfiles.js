// 战役后两层普通敌人纯资料：content 可读取，不引入模型、Canvas 或运行时战斗代码。
export const CAMPAIGN_ENEMIES = {
  alchemist: { name: '炼金师', floorNames: { 2: '冷凝药师', 3: '霜露占星师' },
    hp: 4, radius: .38, height: 1.1, mass: .8, speed: 2.6, dmg: 1, reach: 1.2, attackCd: 2.5, windup: .6 },
  hooker: { name: '钩索兵', floorNames: { 2: '绞盘钩工', 3: '捞月客' },
    hp: 4, radius: .4, height: 1.15, mass: 1, speed: 3.2, dmg: 1, reach: 1.25, attackCd: 2.5, windup: .6 },
  warden: { name: '符文卫士', floorNames: { 3: '晶冠护法' },
    hp: 5, radius: .42, height: 1.25, mass: 1.2, speed: 2.3, dmg: 1, reach: 1.25, attackCd: 2.6, windup: .65 },
};
