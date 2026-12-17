import { recess } from './recess.js';
export { mouthLevel } from '../mouthLevel.js';

export const conversations = {
  homework: [
    [['doubao','奶龙，你的作业呢？',null,'talk','smirk'], ['nailong','在我头上。',null,'smirk','shock'], ['doubao','那是马桶搋子。',null,'deadpan','laugh'], ['nailong','对，吸住了。',null,'smirk','deadpan']],
    [['nailong','豆包，帮我写个请假条。',null,'sad'], ['doubao','请假理由呢？',null,'talk'], ['nailong','我想早点去吃午饭。',null,'smirk'], ['doubao','已为你设好下课闹钟。',null,'deadpan','shock']],
    [['nailong','豆包，接住我的作业！','plane','smirk','shock'], ['doubao','收到一张白纸。',null,'deadpan'], ['nailong','翻过来！',null,'shock','smirk'], ['doubao','这面也白。',null,'deadpan','sad']],
    [['doubao','奶龙，请用一句话造句。'], ['nailong','我是一只奶龙。',null,'smirk'], ['doubao','换一个。',null,'angry'], ['nailong','你不是奶龙。',null,'deadpan','shock']],
    [['nailong','豆包，帮我保守个秘密。',null,'smirk'], ['doubao','好。'], ['nailong','我忘了。',null,'shock'], ['doubao','保密工作做得真好。',null,'smirk','laugh']],
    [['doubao','你为什么交了两份检讨？',null,'shock'], ['nailong','一份预习。',null,'deadpan'], ['doubao','预习什么？'], ['nailong','我等会儿要干的事。',null,'smirk','shock']],
    [['nailong','这道题我会，选西瓜。',null,'smirk'], ['doubao','请在甲乙丙丁里选。',null,'deadpan'], ['nailong','那我选丁，西瓜丁。',null,'smirk','angry']],
    [['doubao','请把黑板上的字擦掉。'], ['nailong','吸住了，接下来呢？',null,'smirk','shock'], ['doubao','先把黑板放回墙上。',null,'angry','sad']],
  ],
  delivery: [
    [['postcoon','灭建国，签收！','plane','sly','sus'], ['spring','我没点外卖。',null,'sus','smirk'], ['postcoon','你的检讨，老师退回来了。',null,'laugh','sob']],
    [['spring','我打个响指，作业少一半。',null,'smirk','shock'], ['postcoon','停！先让我把名字写完！',null,'angry'], ['spring','……浣彩，谁叫浣彩？',null,'sus','deadpan']],
    [['postcoon','谁把我的包裹变小了？',null,'angry','smirk'], ['spring','好带吧？',null,'smirk','angry'], ['postcoon','你把快递柜也一起缩了！',null,'angry','shock']],
    [['spring','彩霞，把纸条传回来。'], ['postcoon','到付，两个鸡腿。','note','sly','sus'], ['spring','那我走过去拿。',null,'deadpan','laugh']],
    [['postcoon','收件人，紫色弹簧。',null,'smirk','angry'], ['spring','我有名字！',null,'rage'], ['postcoon','寄件人写的。',null,'deadpan'], ['spring','……我上周寄的。',null,'sad','laugh']],
    [['spring','帮我寄到昨天，急件。','note'], ['postcoon','昨天就退回来了。',null,'smirk'], ['spring','为什么？',null,'sus'], ['postcoon','昨天的你也没写完。',null,'sly','sob']],
    [['postcoon','摘下手套按个手印。'], ['spring','六颗宝石盖六个章行吗？',null,'smirk'], ['postcoon','上回你盖完，只剩半张单。',null,'deadpan','shock']],
    [['spring','我的隐身斗篷到了吗？'], ['postcoon','到了，就在桌上。',null,'smirk','sus'], ['spring','桌上什么都没有啊。',null,'shock'], ['postcoon','质量好吧？',null,'sly','deadpan']],
  ],
  cat: [
    [['leopard','雪豹，闭嘴！',null,'angry','shock'], ['maodie','哈？',null,'angry','shock'], ['leopard','没说你，刚刚谁在学你？',null,'talk','sly'], ['maodie','汪。',null,'silly','shock']],
    [['maodie','哈——',null,'angry','smirk'], ['leopard','老师，它说它到。',null,'sly','deadpan'], ['maodie','哈！',null,'angry'], ['leopard','还替我答了一声。',null,'laugh','angry']],
    [['leopard','耄耋，借我块橡皮。'], ['maodie','……',null,'deadpan','sad'], ['leopard','你把爪子抬一下就行。',null,'sad','smirk']],
    [['leopard','这是谁的梅花印？'], ['maodie','喵。',null,'smirk'], ['leopard','卷子上还有一排。',null,'shock'], ['maodie','喵喵喵喵。',null,'sly','deadpan']],
    [['maodie','哈——啾！',null,'shock'], ['leopard','谁把猫毛吹我这边了？',null,'angry'], ['maodie','……哈。',null,'smirk'], ['leopard','行，还你。',null,'sly','shock']],
    [['leopard','我家珍珠会认路。'], ['maodie','喵？'], ['leopard','你也会？',null,'shock'], ['maodie','食堂，左转。',null,'deadpan','laugh']],
    [['maodie','给你留了半条鱼。',null,'sly'], ['leopard','另一半呢？'], ['maodie','我说的是鱼刺。',null,'laugh','deadpan']],
    [['leopard','纸箱借我装一下书。'], ['maodie','满了。',null,'deadpan'], ['leopard','就一只猫。',null,'shock'], ['maodie','对，满了。',null,'smirk','deadpan']],
  ],
  club: [
    [['anon_school','排练啦！我数四拍。',null,'laugh'], ['gugugaga','咕、咕、嘎、嘎！',null,'smirk','shock'], ['taffy','谁抢了我的前奏？',null,'angry'], ['chili','锅铲能打拍子吗？',null,'smirk'], ['berry','那我敲饭碗！',null,'laugh','smirk']],
    [['berry','午饭老地方，谁去占座？'], ['taffy','我负责望风。'], ['anon_school','我负责拍合照！'], ['chili','所以又是我去？'], ['gugugaga','嘎！']],
    [['chili','五份麻婆豆腐，几份辣？'], ['berry','我那份少辣！'], ['gugugaga','嘎……'], ['taffy','它说它那份要鱼。']],
    [['taffy','爱音，暗号还记得吗？',null,'smirk'], ['anon_school','嘘，别让老师听见。',null,'shock'], ['gugugaga','咕咕嘎嘎！',null,'laugh','shock'], ['berry','好，全班都记住了。',null,'deadpan','sad']],
    [['anon_school','乐队名字写好了，传一下！','note','smirk','shock'], ['berry','怎么全是感叹号？','note'], ['chili','正好，咱们一人一个！',null,'laugh']],
    [['chili','谁把锅盖拿去当镲了？',null,'angry'], ['taffy','主唱说缺点金属味。',null,'smirk','shock'], ['anon_school','我说的是吉他！',null,'sob','laugh']],
    [['gugugaga','咕咕嘎！'], ['berry','她说第一排要留五个座。'], ['taffy','那谁上台演？'], ['gugugaga','嘎。'], ['berry','她说放录像。']],
    [['taffy','抽签，谁去找老师借音箱？','note','smirk'], ['chili','怎么每张都写神乐？','note','shock'], ['berry','翻面。',null,'smirk','deadpan'], ['chili','背面写的七奈！',null,'angry','laugh']],
    [['anon_school','合照，大家喊茄子！'], ['chili','麻婆！'], ['berry','豆腐！'], ['gugugaga','嘎！'], ['taffy','好，五个人四张嘴在嚼。']],
    [['berry','给你们留了最后一口。','sweet'], ['gugugaga','咕？','sweet'], ['anon_school','怎么又传回来了？'], ['berry','谁都舍不得吃呀。']],
    [['gugugaga','嘎，嘎，嘎……'], ['taffy','发条拧好了，再试试！'], ['gugugaga','咕咕咕咕咕！'], ['chili','慢点，我锅都颠冒烟了。']],
    [['taffy','社团活动室批下来了！'], ['berry','几楼？'], ['anon_school','前排空座，桌子底下。'], ['chili','锅倒是能放进去。']],
  ],
  relay: [
    [['snowbell','耄耋，帮我看着起跑线。',null,'talk'], ['maodie','喵。',null,'smirk'], ['snowbell','你怎么趴下了？',null,'shock'], ['maodie','压住了。风吹不跑。',null,'deadpan','laugh']],
    [['taffy','雪铃，计时器修好啦！','note','smirk'], ['snowbell','零秒？我还没跑呢！',null,'shock'], ['taffy','所以你还没输呀。',null,'smirk'], ['snowbell','那咱俩并列第一！',null,'laugh','laugh']],
    [['anon_school','雪铃，借你的铃铛录一拍。',null,'smirk'], ['snowbell','叮！够吗？',null,'talk'], ['anon_school','再来八小节。',null,'talk'], ['snowbell','好！我跑两圈！',null,'laugh','shock']],
    [['gugugaga','咕咕，嘎！','sweet','smirk'], ['snowbell','给我的冲线奖励？',null,'shock'], ['gugugaga','嘎嘎！','sweet','laugh'], ['snowbell','懂了，一人一半。','sweet','smirk'], ['gugugaga','咕～',null,'laugh','laugh']],
    [['snowbell','课桌接力，第一棒！','note','smirk'], ['maodie','爪印盖好。下一棒。','note','deadpan'], ['taffy','加个小火箭，咻！','plane','laugh'], ['anon_school','接住啦！咕咕，冲线！','plane','smirk'], ['gugugaga','咕咕嘎嘎！','note','laugh'], ['snowbell','第一名是……我们五个！',null,'laugh','laugh']],
  ],
  recess,
};

const friendGroups = Object.entries(conversations)
  .filter(([name])=>name!=='recess' && name!=='relay')
  .map(([,stories])=>new Set(stories.flat().map(([id])=>id)));
const relayPairs = new Map(conversations.relay.slice(0,-1).map(lines=>[
  lines.find(([id])=>id!=='snowbell')[0],lines,
]));

export function classmates(look) {
  const friends = new Set();
  for (const group of friendGroups) {
    if (group.has(look)) for (const id of group) if (id!==look) friends.add(id);
  }
  if (look==='snowbell') return [...relayPairs.keys()];
  if (relayPairs.has(look)) friends.add('snowbell');
  return [...friends];
}

export function relayOnPick(team,added) {
  if (!team.includes('snowbell')) return null;
  if (added==='snowbell') return relayPairs.get(team.find(id=>relayPairs.has(id))) ?? conversations.relay.at(-1);
  return relayPairs.get(added) ?? null;
}

export const caught = {
  doubao:'正在切换到听讲模式。', nailong:'老师，我头上什么都没有！',
  spring:'手没响，真的。', postcoon:'老师，您也有一件。', maodie:'……喵。', leopard:'它先说的。',
  anon_school:'……我在听！', taffy:'老师，我们在对口型。', gugugaga:'咕。', chili:'锅我收好了！', berry:'我把饭盒合上了。',
  lubi:'我在对表。', laoda:'我只负责接。', xuewang_ball:'老师，您几分糖？', zhuzhuxia:'我没偷吃！', snowbell:'老师，我只是在热身！',
};

export function lineExpressions(lines,index) {
  const [,text,pass,mood,reaction] = lines[index];
  const ending = index===lines.length-1;
  const speaking = mood ?? (
    /别动|不许|出来！|闭嘴|谁敢|我没偷吃/.test(text) ? 'angry' :
    /怎么|什么都|快藏|等一下|慢着|扶一下|糟了|谁把/.test(text) ? 'shock' :
    /……|嘘|睡|没写/.test(text) ? 'deadpan' :
    /？/.test(text) ? 'talk' :
    /！/.test(text) ? 'laugh' :
    ending || pass ? 'smirk' : 'talk');
  const listening = reaction ?? (
    pass==='plane' || pass==='paper' || speaking==='angry' ? 'shock' :
    speaking==='shock' ? 'deadpan' : speaking==='laugh' ? 'smirk' :
    ending ? 'laugh' : speaking==='smirk' ? 'shock' : 'smirk');
  return {speaking,listening};
}

export function createConversations(students, roll=Math.random) {
  const {recess,...favorites} = conversations;
  const recent = new Set();
  function deck(items, getLines = item=>item) {
    let remaining = [], last;
    return () => {
      if (!remaining.length) remaining = items.slice();
      const fresh = remaining.length>1 ? remaining.filter(item=>item!==last) : remaining;
      const different = fresh.filter(item=>!getLines(item).some(([actor])=>recent.has(actor)));
      const choices = different.length ? different : fresh;
      last = choices[Math.floor(roll()*choices.length)];
      remaining.splice(remaining.indexOf(last),1);
      return last;
    };
  }
  const available = stories => stories.filter(lines=>lines.every(([id])=>students.has(id)));
  const circles = Object.values(favorites).map(available).filter(stories=>stories.length);
  const other = available(recess);
  const drawCircle = deck(circles.map(stories=>({draw:deck(stories),lines:stories.flat()})),circle=>circle.lines);
  const drawOther = deck(other);
  let nextCircle;
  return () => {
    if (!circles.length && !other.length) return null;
    let familiar = !!circles.length;
    if (circles.length && other.length) {
      familiar = nextCircle ?? roll()<.5;
      nextCircle = nextCircle===undefined ? !familiar : undefined;
    }
    const lines = familiar ? drawCircle().draw() : drawOther();
    recent.clear();
    for (const [actor] of lines) recent.add(actor);
    return lines;
  };
}

export function facePartner(student,partner) {
  return {
    turn:Math.max(-.46,Math.min(.46,(student.angle-partner.angle)*2.4)),
    nod:(student.level-partner.level)*.1,
  };
}
