export const BOSS_SCALE = 1.65;
export const DEFAULT_LOOKS = ['taffy', 'xuewang_ball', 'maodie', 'anon_school'];

export const STATION_BOSSES = [
  { home:5, skill:'suction', look:'maodie_maid', name:'耄耋·女仆长·洁癖模式', student:'maodie',
    hint:'吸气时向外撤，躲爪风钻空隙，扫尾时冲进内圈。' },
  { home:4, skill:'charge', look:'taffy_cat', name:'年糕魔王·糯米装甲', student:'taffy',
    hint:'横移避冲锋和连弹，双槌落下时走两条红线之间。' },
  { home:6, skill:'copy', look:'anon', name:'千早爱音·缝线巨像', student:'anon_school',
    hint:'躲开掌印和交叉线，回针三连朝前后闪。半血会复写法术。' },
  { home:2, look:'xuewang', name:'雪王·冰冠君临', student:'xuewang_ball',
    hint:'冰锥间有空隙，碎冰环中心安全。湿身时远离漏电区。' },
  { home:3, look:'dario_xmas', name:'达里奥·冬季终审官', student:'dario',
    hint:'横移躲激光，穿过双列之间的空隙，交叉封印亮起时离开红线。' },
  { home:1, look:'armor', name:'灭建国·金甲天穹', student:'spring',
    hint:'震地三连要横移，五道裂隙要往远处的空隙躲。半血后小心连招。', messages:{
    rage:'金甲过载！接招吧！', summon:'金甲护卫，列阵！', rageSummon:'金甲护卫，包围他们！', backfire:'手套失灵了！咩！',
  } },
];
export const MAP_BOSSES = Object.fromEntries(STATION_BOSSES.map(boss=>[boss.home,boss]));

const studentLooks = new Map(STATION_BOSSES.map(boss => [boss.look, boss.student]));
export const isBossLook = look => studentLooks.has(look);
const hiddenLooks = new Set(['nailong_baby','melon','fizz','dario']);
export const isStudentLook = look => look !== 'digger' && !isBossLook(look) && !hiddenLooks.has(look);
export const studentName = (look,label) => look==='nailong_baby' ? '团子奶龙' : label.split('·')[0];

export function restoreStudentLooks(looks) {
  if (!Array.isArray(looks) || looks.length > DEFAULT_LOOKS.length || new Set(looks).size !== looks.length) return looks;
  const restored = looks.map(look => {
    if (look === 'digger') return 'snowbell';
    if (look === 'nailong_baby' && hiddenLooks.has(look)) return 'nailong';
    return studentLooks.get(look) ?? look;
  });
  const spare = DEFAULT_LOOKS.filter(look => !restored.includes(look));
  return restored.map((look,index) => {
    if (hiddenLooks.has(look) || (look !== looks[index] && looks.includes(look))) return spare.shift();
    return look;
  });
}
