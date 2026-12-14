// 四人小队角色表：任意一位都可以由玩家操控，另外三位交给 AI（出招习惯见 ai.js 的 BRAINS）。
// perks 是角色特长，玩家和 AI 操控时都生效：fireBonus = 火系伤害加成（spells/core.js），cdMul = 法术冷却倍率（spells.js，AI 操控时还会乘到出手间隔上，见 ai.js），
// reviveMul = 拉起队友的速度倍率（entities/hero.js 的 reviveTick）。
// hp = 该角色的生命上限（颗心），不写就用 COMBAT.heroHp。
// lines 里的 {p} 会替换成玩家当前操控角色的简称。
// card 只给主菜单放大后的角色属性卡用：role = 定位，rates = 火力 / 控制 / 救援 / 手速 的 1–5 档评分（展示用，不影响数值），habit = AI 操控时的出招习惯。
import { ISLAND } from './config.js';

const S = ISLAND.scale;
const ORANGE = { robe: '#ef762e', robeTrim: '#ffe27a', hat: '#a84922', face: '#302333', glove: '#e8bd71', staff: '#794524' };
const CRIMSON = { robe: '#d8344a', robeTrim: '#ffd08a', hat: '#7a1f3a', face: '#302333', glove: '#f0c27a', staff: '#5a2a1c' };
const AMBER = { robe: '#e9b829', robeTrim: '#fff4b8', hat: '#3a5fb0', face: '#302333', glove: '#f2d08a', staff: '#4b3b7a' };

export const ROLES = {
  master: {
    id: 'master', statsId: 'master', name: '师父', shortName: '师父', voice: 'player', color: '#b46bff',
    trait: '均衡全能', blurb: '四系元素样样会，没有特长也没有短板（误伤除外）。',
    ult: { name: '铁砧雨', desc: '朝准星连砸 5 个铁砧，砸扁一片', cry: '看为师的铁砧雨！' },
    card: { role: '全能', rates: [3, 3, 2, 3], habit: '近身用石头开路，偶尔示范三连装填——然后炸膛' },
    visual: {}, spawn: ISLAND.spawn, perks: {}, hp: 6,
    range: 11, follow: 3.4, engage: 3.8, extinguish: false,
    lines: {
      friendly: ['{p}，为师不是故意的。', '这叫战术性误伤！'], fell: '为师的帽子——！', squashed: '为师……被压成薄饼了……',
      hurt: ['为师顶得住！', '嘶——这届考官下手真狠。'],
    },
    menuLines: ['别戳我，我在构思战术。', '这次考核……应该不会误伤吧？', '阿焰，把火收一收！', '为师的帽子很贵的。'],
  },
  ahdai: {
    id: 'ahdai', statsId: 'ahdai', name: '学徒阿呆', shortName: '阿呆', voice: 'ahdai', color: '#29c7ff',
    trait: '救人 +25%', blurb: '扶人速度快 25%；队友一着火就冲上去浇水，谁倒下都第一个跑去拉。',
    ult: { name: '全场浇水', desc: '倒地的全拉起来，全队回 2 颗心、浇灭身上的火，顺手冲飞身边的怪', cry: '大家都浇透啦！' },
    card: { role: '辅助 · 救援', rates: [2, 3, 5, 3], habit: '队友一着火就冲上去浇水，谁倒地都第一个去拉' },
    visual: { palette: ORANGE, hatScale: 1.55, hatTilt: 0.48 }, spawn: { x: -2.1 * S, z: 1.6 * S }, perks: { reviveMul: 1.25 },
    range: 11.5, follow: 3.6, engage: 3.2, extinguish: true, rescueNear: 7, // 爱救人：救援距离放宽
    lines: {
      friendly: ['{p}你瞄哪呢！', '这算工伤吗？'], fell: '啊啊啊鞋掉了——', squashed: '救命！我变成纸片了！',
      hurt: ['这算工伤吗？', '救命！我变成纸片了！'],
    },
    menuLines: ['我在浇花！虽然这里没有花。', '这次一定不把师父冲下悬崖！', '法杖好像漏水了……', '师父，这算工伤吗？'],
  },
  ayan: {
    id: 'ayan', statsId: 'ayan', name: '师姐阿焰', shortName: '阿焰', voice: 'ayan', color: '#ff7a2a',
    trait: '火伤 +2', blurb: '每一发火都多烧 2 点血；从不帮人灭火，最爱贴脸莽冲。',
    ult: { name: '烈焰环', desc: '原地连环大爆炸——敌我不分', cry: '都给我烧起来！' },
    card: { role: '近身输出', rates: [5, 2, 1, 3], habit: '贴脸莽冲，从不帮人灭火' },
    visual: { palette: CRIMSON, hatScale: 1.15, hatTilt: -0.32 }, spawn: { x: 2.4 * S, z: -2.2 * S }, perks: { fireBonus: 2 }, hp: 4,
    range: 10, follow: 3.0, engage: 1.9, extinguish: false,
    lines: {
      friendly: ['火力支援，误伤免责！', '{p}你站错位置了！'], fell: '我的帽子着火了——不对，是我掉下去了！',
      squashed: '谁把铁砧扔我头上的！', hurt: ['痛！但是很燃！', '再来！'],
    },
    menuLines: ['火力支援，随时待命！', '点我干嘛？想看烟花？', '误伤？那叫战术覆盖。', '师父的帽子看起来很好烧。'],
  },
  ayuan: {
    id: 'ayuan', statsId: 'ayuan', name: '小师妹阿圆', shortName: '阿圆', voice: 'ayuan', color: '#ffe135',
    trait: '冷却 −20%', blurb: '全队手速第一，法术冷却短 20%；最爱先把人打湿再通电。',
    ult: { name: '连锁闪电', desc: '一道闪电连劈最多 7 个敌人', cry: '一串带走！' },
    card: { role: '远程连招', rates: [3, 4, 2, 5], habit: '站得最远，最爱先打湿再通电' },
    visual: { palette: AMBER, hatScale: 0.95, hatTilt: 0.22 }, spawn: { x: -2.6 * S, z: -2.4 * S }, perks: { cdMul: 0.8 },
    range: 12, follow: 4.2, engage: 5.2, extinguish: false,
    lines: {
      friendly: ['手滑了手滑了！', '{p}你导电性也太好了！'], fell: '我的辫子——还有我——', squashed: '扁、扁了……但手速还在！',
      hurt: ['电得我头发都竖起来了！', '不疼不疼！'],
    },
    menuLines: ['手速是魔法师的第一生产力！', '我放三个法术的时间，阿焰才放两个。', '静电？那是我在跟你打招呼。', '师父，你头发又竖起来了。'],
  },
};

export const ROLE_ORDER = ['master', 'ahdai', 'ayan', 'ayuan'];
export const MENU_ORDER = ['ahdai', 'master', 'ayan', 'ayuan'];
