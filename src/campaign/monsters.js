const names = [
  '红帽捣蛋菇 豌豆滚滚 雏菊卫兵 苔背蜗牛 橡果摔罐手 蒲公英邮差 苹果撞撞猪 青柠爆爆冻 花鼓小巫 蜂蜜护士 卷须园丁 篱笆裁缝 菌伞大王 瓢虫球手',
  '锅盖小工 螺母跑腿 齿轮门卫 风箱胖丁 红罐快递员 铆钉麻雀 双缸铁蹄 超压汽泡 汽笛鼓手 冷凝药师 绞盘钩工 阀门巡检员 铜锅大工头 发条蟹老板',
  '星眸小鬼 月牙跑童 星盘守望者 镜面贝壳 掷星童子 弦月琴师 彗尾獠兽 超新星软糖 逐月鼓师 霜露占星师 捞月客 晶冠护法 摘星领主 日食舞者',
  '弹珠小工 糖豆保龄兵 木盾兵 瓶盖守门员 彩罐投手 玻璃跳棋 橡皮球怪 拉环汽水怪 磁力小丑 票券兔 弹簧钓手 奶油裱花师 巨型弹簧怪 保龄皇后',
  '羽毛团 袜子松鼠 伞盾兵 磨坊背包客 谷穗投罐手 纸翼燕 陀螺山羊 蒲绒气囊 风笛羊倌 缝帆鸟 绕线鼹鼠 草垛筑巢师 风筝兽 独轮磨坊主',
  '墨点怪 折纸兔 书架守卫 精装寄居蟹 飞书 标点蝌蚪 尺子骑士 墨水瓶精 批注猫头鹰 装订蜘蛛 书签蛇 橡皮擦巨鼠 抄写员 错字校对官',
];

const plans = [
  ['aaaab','aabcei','maabf','abdgk/aah','nabjl/acf'],
  ['aaabbc','aabde/af','maabg/ah','abcfik/ag','nabjl/abef'],
  ['aaabe/ab','aabcd/afg','mabhi/aaf','abcfgk/abh','nabcjl/adeh'],
  ['aaabce/ag','aabdfk/abe','mabegi/abh','abcghl/adef','nabcj/afg/abd'],
  ['aabcge/abh','abdfik/abeg','mabcgl/abfh','abcehj/abf/ag','nabfik/adh/abe'],
  ['aabcef/abgh','abcgjl/aef/ab','mabdhk/abef/aa','abcegi/abfh/aad','nabfjk/adeh/abb'],
];

const kinds = ['goblin','goblin','shield','shield','thrower','thrower','boar','slime','priest','priest','hooker','hooker','elite','elite'];
export const monsters = names.map((row,index)=>row.split(' ').map((name,slot)=>{
  const floor = index+1;
  let kind = kinds[slot];
  if (slot===9 && [2,3].includes(floor)) kind='alchemist';
  if (slot===11 && floor===3) kind='warden';
  return {floor,slot,name,kind};
}));

export function formation(floor,station,stage,team) {
  if (stage===6) return {list:[],reinforcements:[]};
  const [list,...reserve]=plans[station-1][stage-1].split('/').map(batch=>{
    const counts=new Map();
    for (const letter of batch) {
      const slot=(letter.charCodeAt(0)-97)^team;
      counts.set(slot,(counts.get(slot)??0)+1);
    }
    return Array.from(counts,([slot,count])=>[monsters[floor-1][slot].kind,count,slot]);
  });
  return {list,reinforcements:reserve.map(group=>({at:0,remaining:2,list:group}))};
}

export function summonedMonster(wave,kind) {
  let slot=({shield:2,thrower:4,boar:6,slime:7,priest:8,alchemist:9,hooker:10,warden:11})[kind]??0;
  if (slot>=6 && wave.station<Math.floor(slot/2)-1) slot=0;
  return monsters[wave.floor-1][slot^wave.monsterTeam];
}
