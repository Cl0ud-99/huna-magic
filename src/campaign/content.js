// 战役纯内容：复用露台，通过敌人组合、增援和全队成长形成三层节奏。
import { ENEMIES, WAVES } from '../config.js';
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
  {id:1,name:'入门考核',theme:'追击、打断与元素克制',color:'#bd8b41',
    briefing:'看清举棒、投罐与鼓声。每层中段与层末提供全队成长。',
    waves:WAVES.map(w=>({...w,list:w.list.map(pair=>[...pair])}))},
  {id:2,name:'炼金失控',theme:'地面控场与阵线拉扯',color:'#398caa',
    briefing:'炼金师封锁落脚点，钩索惩罚直线后退。预警锁定后换方向，优先处理后排。',waves:[
    wave('药罐别踩','蓝圈锁定后离开落点，不在冰面久站。',[['goblin',6],['alchemist',2],['shield',2]]),
    wave('钩到谁算谁','横闪钩索或隔障碍；8秒后有一队增援。',[['goblin',5],['hooker',2],['thrower',2],['shield',2]],{reinforcements:[{at:8,list:[['goblin',3]]}]}),
    wave('熔炉头目','先打断后排，再围攻28HP头目。',[['elite',1],['alchemist',2],['goblin',4],['priest',1]],{eliteHp:28}),
    wave('交叉火力','盾阵掩护后排；9秒后野猪与追兵入场。',[['shield',4],['thrower',2],['alchemist',2],['hooker',1],['goblin',3]],{reinforcements:[{at:9,list:[['boar',2],['goblin',2]]}]}),
    wave('分批封锁','普通敌人 +1HP；10秒后第二批后排入场。',[['goblin',5],['shield',3],['alchemist',2],['priest',1],['slime',3]],{hpUp:1,reinforcements:[{at:10,list:[['hooker',2],['thrower',2]]}]}),
    wave('炼金监考官','冰面与水电交替，半血后连招；别忽视炼金援军。',[['shield',2],['alchemist',1]],{boss:true,bossId:'alchemist'}),
  ]},
  {id:3,name:'秘法终试',theme:'拆解保护与复合威胁',color:'#9166bd',
    briefing:'方框护符只抵消一次伤害。控制卫士或拉出其范围，拆开保护后再处理复合威胁。',waves:[
    wave('先拆护符','找到方框护符来源，打断卫士再拆盾阵。',[['goblin',5],['warden',1],['shield',3],['thrower',2]]),
    wave('拉扯阵线','脱离冰面后横闪钩索；9秒后盾兵补入。',[['hooker',2],['warden',1],['alchemist',2],['goblin',5],['boar',1]],{reinforcements:[{at:9,list:[['shield',2]]}]}),
    wave('双头目会考','两名24HP头目：拉开落点，不站重叠预警。',[['elite',2],['warden',1],['goblin',4]],{eliteHp:24}),
    wave('后排协奏','护符与战鼓混编；10秒后钩索兵入场。',[['warden',2],['priest',1],['thrower',2],['shield',3],['goblin',4]],{reinforcements:[{at:10,list:[['hooker',2]]}]}),
    wave('最后一场乱斗','普通敌人 +1HP；留出空间再引史莱姆连锁。',[['goblin',4],['shield',4],['alchemist',2],['hooker',2],['warden',1],['slime',2]],{hpUp:1,reinforcements:[{at:10,list:[['thrower',2],['boar',2]]}]}),
    wave('秘法总监','半血更换招式池；先清护符援军，再躲锁定红圈。',[['warden',1],['shield',2]],{boss:true,bossId:'archmage'}),
  ]},
];
export const CAMPAIGN_WAVES=FLOORS.flatMap(f=>f.waves.map((w,i)=>({...w,floor:f.id,floorName:f.name,stage:i+1,title:`${f.id}-${i+1} ${w.title}`})));
export const REWARD_ORDER=[['vitality','haste','rescue'],['mobility','fire','supply'],['haste','vitality','mobility'],['supply','rescue','fire'],['vitality','haste','mobility']];
export const PRACTICE_BUILDS={1:[],2:['vitality','haste'],3:['vitality','haste','rescue','mobility']};
export function waveSummary(def){
  const cfg={...ENEMIES,...CAMPAIGN_ENEMIES};
  const initial=(def.list??[]).reduce((n,[,c])=>n+c,0)+(def.boss?1:0);
  const rows=[...(def.list??[]),...(def.reinforcements??[]).flatMap(r=>r.list)];
  let count=0,hp=0;
  for(const [kind,n] of rows){count+=n;hp+=n*((kind==='elite'&&def.eliteHp?def.eliteHp:cfg[kind].hp)+(def.hpUp??0));}
  if(def.boss){count++;hp+=def.bossId?BOSS_PROFILES[def.bossId].cfg.hp:ENEMIES.boss.hp;}
  return {count,hp,initial,reinforcements:count-initial};
}
