export const BOSS_SCALE = 1.65;
export const DEFAULT_LOOKS = ['taffy', 'xuewang_ball', 'maodie', 'anon_school'];

export const STATION_BOSSES = [
  { home:5, skill:'suction', look:'maodie_maid', name:'耄耋·女仆长·洁癖模式', student:'maodie',
    hint:'吸气时向圈外撤，躲开震击后有 4 秒反击时间。' },
  { home:4, skill:'charge', look:'taffy_cat', name:'年糕魔王·糯米装甲', student:'taffy',
    hint:'侧移躲开冲锋，冲空后有 4 秒破绽。半血后小心第二次冲锋。' },
  { home:6, skill:'copy', look:'anon', name:'千早爱音·缝线巨像', student:'anon_school',
    hint:'让掌印落空，抓住 5 秒破绽。半血后会复写你们的法术元素。' },
  { home:2, look:'xuewang', name:'雪王·冰冠君临', student:'xuewang_ball',
    hint:'离开锁定圈，半血后避开交替出现的漏电区和冰面。' },
  { home:3, look:'dario_xmas', name:'达里奥·冬季终审官', student:'dario',
    hint:'横移躲激光，半血后注意四重星陨与漏电区。剩 20% 血量时施法加快。' },
  { home:1, look:'armor', name:'灭建国·金甲天穹', student:'spring',
    hint:'躲开跺脚和流星雨，半血后留意连续施法与金甲护卫。', messages:{
    rage:'金甲过载！接招吧！', summon:'金甲护卫，列阵！', rageSummon:'金甲护卫，包围他们！', backfire:'手套失灵了！咩！',
  } },
];
export const MAP_BOSSES = Object.fromEntries(STATION_BOSSES.map(boss=>[boss.home,boss]));

const studentLooks = new Map(STATION_BOSSES.map(boss => [boss.look, boss.student]));
export const isBossLook = look => studentLooks.has(look);
const hiddenLooks = new Set(['nailong_baby','melon','fizz','dario']);
export const isStudentLook = look => !isBossLook(look) && !hiddenLooks.has(look);
export const studentName = (look,label) => look==='nailong_baby' ? '团子奶龙' : label.split('·')[0];

export function restoreStudentLooks(looks) {
  if (!Array.isArray(looks) || looks.length > DEFAULT_LOOKS.length || new Set(looks).size !== looks.length) return looks;
  const restored = looks.map(look => look==='nailong_baby' && hiddenLooks.has(look) ? 'nailong' : studentLooks.get(look) ?? look);
  const spare = DEFAULT_LOOKS.filter(look => !restored.includes(look));
  return restored.map((look,index) => {
    if (hiddenLooks.has(look) || (look !== looks[index] && looks.includes(look))) return spare.shift();
    return look;
  });
}
