// 战役纯内容：关卡、场景提示、增援与全队成长。
import { ENEMIES } from '../config.js';
import { CAMPAIGN_ENEMIES } from './enemyProfiles.js';
import { BOSS_PROFILES } from './bossProfiles.js';

export const REWARDS = {
  vitality:{id:'vitality',name:'厚实课本',desc:'全队生命上限 +1，并回复新增的1颗心。',max:2,icon:'♥'},
  haste:{id:'haste',name:'快速默念',desc:'全队法术冷却缩短10%，保留角色原有特长。',max:2,icon:'✦'},
  rescue:{id:'rescue',name:'急救实习',desc:'全队救援速度每级提高25%，不改变救援距离。',max:2,icon:'✚'},
  mobility:{id:'mobility',name:'轻步练习',desc:'全队移速 +6%；玩家冲刺冷却缩短10%。',max:2,icon:'➶'},
  fire:{id:'fire',name:'元素笔记',desc:'全队火系命中伤害 +1，仍然可能误伤同伴。',max:1,icon:'♨'},
  supply:{id:'supply',name:'应急补给',desc:'清场额外回复1颗心，倒地队员也能获得。',max:1,icon:'✿'},
};
const wave=(title,sub,list,extra={})=>({title,sub,list,...extra});
export const FLOORS=[
  {id:1,name:'入门考核',arena:'浮空炼金露台',theme:'追击、打断与元素克制',color:'#bd8b41',
    briefing:'靠近四种元素石，或用同元素法术命中它们来加速充能。火石点燃敌人，雷石连锁电击，水石治疗灭火，岩石提供护盾。',
    waves:[
    wave('草坪热身',`靠近元素石充能，侧身避开${ENEMIES.boar.floorNames[1]}。`,[['goblin',8],['boar',1]]),
    wave('后排来袭',`投罐落点锁定后横移，绕过${ENEMIES.shield.floorNames[1]}打后排。`,[['goblin',6],['thrower',2],['shield',2]]),
    wave('战鼓初响',`先打断${ENEMIES.priest.floorNames[1]}敲鼓，再围攻${ENEMIES.elite.floorNames[1]}。`,[['elite',1],['goblin',4],['priest',1],['slime',2]],{eliteHp:18}),
    wave('战鼓盾阵',`留意第 8 秒的援军，绕盾引爆${ENEMIES.slime.floorNames[1]}。`,[['goblin',5],['thrower',2],['priest',1],['shield',3],['slime',3]],{reinforcements:[{at:8,list:[['boar',1],['goblin',3]]}]}),
    wave('元素合奏',`引爆${ENEMIES.slime.floorNames[1]}，留一轮范围法术迎接第 9 秒的增援。`,[['goblin',5],['thrower',2],['priest',1],['shield',3],['slime',3],['boar',1]],{reinforcements:[{at:9,list:[['goblin',3],['boar',1],['slime',2]]}]}),
    wave('老院长','半血后留意被污染的元素石，用法术命中即可净化。',[['shield',2],['goblin',2]],{boss:true,bossConfig:{firstSummon:5,summonCount:2,summonCap:5,telegraph:.8,chainDelay:.7,stompWindup:.8,stompCd:4.2}}),
  ]},
  {id:2,name:'炼金失控',arena:'双桥工坊',theme:'分路、击退与水电联动',color:'#18726c',
    terrain:'两岸靠两座宽桥相连。深沟能摔落追兵，也能摔落你。矮铜罐可以挡钩索和低空弹道。桥面红圈提前 1.6 秒亮起，蒸汽击飞圈内目标，英雄受 1 伤，敌人受 2 伤。每次只喷一座桥。第 4 关起，击破青色冷却管会留下 6 秒水洼，雷电能沿同一片水传导，队友也会触电。',
    briefing:'每关随机两人一组，分驻上下平台。两座绿色补给炉自动充能，每炉 15 秒充满，3 米内每名队员加快一倍，在圈内成功施法再充 20%（每炉每 0.5 秒一次）。双炉充满时，存活队员各回 1 心、灭火、法术剩余冷却减少 2 秒。',waves:[
    wave('双桥开炉','各守一岸，靠近绿圈施法。双炉充满，全队回血。',[['goblin',6],['alchemist',2],['shield',2]]),
    wave('桥口钩索','矮铜罐能挡钩索，8 秒后两个平台都有增援。',[['goblin',5],['hooker',1],['thrower',2],['shield',2]],{reinforcements:[{at:8,list:[['hooker',1],['goblin',3]]}]}),
    wave('双桥守卫',`${ENEMIES.elite.floorNames[2]}随机落在一侧，另一组可过桥支援。`,[['elite',1],['alchemist',1],['goblin',5],['priest',1]],{eliteHp:26}),
    wave('冷却液事故',`打破冷却管，积水能导电 6 秒。9 秒后${ENEMIES.boar.floorNames[2]}入场。`,[['shield',3],['thrower',2],['alchemist',1],['hooker',1],['goblin',4]],{reinforcements:[{at:9,list:[['boar',2],['goblin',3]]}]}),
    wave('锅炉过载','普通敌人 +1 HP。蒸汽加快，10 秒后援军入场。',[['goblin',5],['shield',3],['alchemist',2],['priest',1],['slime',3]],{hpUp:1,reinforcements:[{at:10,list:[['hooker',1],['thrower',2],['goblin',1]]}]}),
    wave('炼金监考官','双桥分流、蒸汽与冷却水洼交错；半血后连招。',[['shield',1],['goblin',2]],{boss:true,bossId:'alchemist'}),
  ]},
  {id:3,name:'秘法终试',arena:'星轨观测台',theme:'过星桥抢星印，截停星轨扫射',color:'#65458e',
    terrain:'四座星桥从中央通向四翼，金边外就是虚空。沿青色箭头过桥，在星印内连续站稳 1 秒。存活且能回能的队员各得 2 能量，6 米内敌人受 3 点基础伤害，同时中断星轨。受控、离地或出圈会中断蓄能。6 秒无人占领就换翼，成功后等 4.5 秒再亮，总监半血后等 3 秒，过载时等 2 秒。',
    briefing:'紫红圈预警 1.6 秒后星陨砸落，可引敌入圈。中央星轨提前 2 秒预警，跳跃（默认空格）或退到翼台可避开。先打断卫士，再拆方框护符。',waves:[
    wave('星盘初醒','沿青色箭头过星桥，在星印里站稳 1 秒。小心桥边！',[['goblin',5],['warden',1],['shield',3],['thrower',2]]),
    wave('群星坠落','把星陨引到敌群，紫圈锁定后离开。',[['hooker',1],['warden',1],['alchemist',2],['goblin',6],['boar',1]],{reinforcements:[{at:9,list:[['shield',2],['goblin',2]]}]}),
    wave('双星守卫',`两名${ENEMIES.elite.floorNames[3]}各有 24 HP。跳过光束，抢星印停掉扫射。`,[['elite',2],['warden',1],['goblin',4]],{eliteHp:24}),
    wave('星轨失控',`星陨和光束交替出现，10 秒后小心${CAMPAIGN_ENEMIES.hooker.floorNames[3]}的钩索。`,[['warden',2],['priest',1],['thrower',2],['shield',3],['goblin',4]],{reinforcements:[{at:10,list:[['hooker',1],['goblin',4]]}]}),
    wave('天体大乱斗','普通敌人 +1 HP。星陨和光束会同时出现。',[['goblin',5],['shield',3],['alchemist',2],['hooker',1],['warden',1],['slime',2]],{hpUp:1,reinforcements:[{at:10,list:[['thrower',2],['boar',2],['goblin',2]]}]}),
    wave('秘法总监','半血启动星轨，剩 20% 进入过载，星印加速刷新。',[['warden',1],['shield',1],['goblin',1]],{boss:true,bossId:'archmage'}),
  ]},
];
export const CAMPAIGN_WAVES=FLOORS.flatMap(f=>f.waves.map((w,i)=>({...w,floor:f.id,floorName:f.name,arena:f.arena,stage:i+1,title:`${f.id}-${i+1} ${w.title}`})));
export const REWARD_ORDER=[['vitality','haste','rescue'],['mobility','fire','supply'],['haste','vitality','mobility'],['supply','rescue','fire'],['vitality','haste','mobility'],['fire','rescue','haste']];
export const PRACTICE_BUILDS={1:[],2:['vitality','haste'],3:['vitality','haste','rescue','mobility']};
export function waveSummary(def){
  const cfg={...ENEMIES,...CAMPAIGN_ENEMIES};
  const initial=(def.list??[]).reduce((n,[,c])=>n+c,0)+(def.boss?1:0);
  const rows=[...(def.list??[]),...(def.reinforcements??[]).flatMap(r=>r.list)];
  let count=0,hp=0;
  for(const [kind,n] of rows){count+=n;hp+=n*((kind==='elite'&&def.eliteHp?def.eliteHp:cfg[kind].hp)+(def.hpUp??0));}
  if(def.boss){count++;hp+=def.bossHp??(def.bossId?BOSS_PROFILES[def.bossId].cfg.hp:ENEMIES.boss.hp);}
  return {count,hp,initial,reinforcements:count-initial};
}
