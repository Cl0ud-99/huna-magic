export const rows = [
  ['berry', 'maodie', 'taffy', 'anon_school', 'xuewang', 'chili'],
  ['fizz', 'lubi', null, 'gugugaga', 'leopard', 'doubao', null, 'zhuzhuxia', 'melon'],
  [null, 'dario', null, 'nailong_baby', null, 'spring', 'postcoon', null, 'laoda', 'digger'],
];

export const seats = rows.flatMap((row, level) => row.map((id, column) => ({
  id, level, column,
  x: (column - (row.length - 1) / 2) * [1.25, 1.2, 1.32][level],
  floor: [0, 0.91, 2.11][level],
  z: -[4.5, 6.35, 8.25][level],
})));

export const chatter = [
  [['taffy','嘘……你看后排。'], ['anon_school','谁把作业折成飞机了？'], ['nailong_baby','它自己学会飞的。'], ['laoda','那你让它自己飞回来啊。']],
  [['anon_school','塔菲，你嘴别动。'], ['taffy','我没动。'], ['anon_school','那怎么有人一直在笑？'], ['maodie','哈。']],
  [['spring','老师问起来就说是风。'], ['dario','窗户关着呢。'], ['spring','……那就是魔法。']],
  [['anon_school','帮我往后传一下。'], ['doubao','好的，要传给哪位同学？'], ['anon_school','……别念出来啊！']],
  [['maodie','哈——'], ['taffy','老师，它替我答过到了。']],
  [['zhuzhuxia','我书包怎么轻了？'], ['nailong_baby','午饭太重，我帮你吃了。']],
  [['gugugaga','咕咕？'], ['lubi','还没。'], ['gugugaga','嘎？'], ['lubi','下课我会叫你的。']],
  [['xuewang','冰系魔法，谁要试试？'], ['zhuzhuxia','我！少冰，三分糖。']],
  [['spring','我打个响指，作业就能少一半。'], ['doubao','上次没的是写完的那半。']],
  [['dario','谁又在传纸条？'], ['taffy','我在递申诉书。'], ['dario','驳回。']],
  [['taffy','后排在看什么？'], ['laoda','还差一秒。'], ['lubi','他在等铃响。']],
  [['anon_school','新歌想好名字了！'], ['xuewang','唱两句？'], ['anon_school','目前只想好了名字。']],
  [['nailong_baby','谁把飞机展开了？'], ['laoda','看看谁写的。'], ['nailong_baby','别看！我还没写呢！']],
  [['taffy','爱音，老师好像听见了。'], ['anon_school','不可能，我说得可小声了。'], ['doubao','需要我再复述一遍吗？']],
  [['melon','同桌，这瓜保熟吗？'], ['zhuzhuxia','那是我的午饭！'], ['melon','那我先尝一口。']],
  [['fizz','谁要跟我连麦？'], ['gugugaga','咕咕？'], ['fizz','这位观众，您配吗？']],
  [['postcoon','灭建国，签收！'], ['spring','我没点外卖。'], ['postcoon','是扎啤，嗝。']],
  [['leopard','雪豹，闭嘴！'], ['dario','它刚才什么都没说。'], ['leopard','它在心里说了。']],
  [['digger','下课开挖掘机！'], ['laoda','带我一个。'], ['digger','挖机只坐得下一个。']],
  [['berry','今天中午吃什么？'], ['chili','麻婆豆腐，加辣！'], ['maodie','哈。']],
];

export function chooseVoice(voices, previous, roll = Math.random) {
  const choices = voices.length > 1 ? voices.filter(clip => clip !== previous) : voices;
  return choices[Math.floor(roll() * choices.length)];
}

export function assign(team, slot, id) {
  const next = team.slice();
  const previous = next.indexOf(id);
  if (previous >= 0) next[previous] = null;
  else next[slot] = id;
  const empty = next.indexOf(null);
  return {team:next, slot:previous >= 0 ? previous : empty < 0 ? slot : empty};
}
