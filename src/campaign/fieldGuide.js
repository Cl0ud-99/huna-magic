import { ENEMIES } from '../config.js';
import { STATION_BOSSES } from '../cast.js';
import { CAMPAIGN_MAPS, stationWaves } from './route.js';
import { CAMPAIGN_ENEMIES } from './enemyProfiles.js';
import { bossTechniques, techniqueWindup } from './bossTechniques.js';
import { BOSS_PROFILES } from './bossProfiles.js';

const moveNames = [
  '伞尖扑打 豌豆滚击 花瓣格挡 青苔护壳 橡果抛罐 双籽分飞 苹果冲撞 青柠爆开 花鼓催阵 蜜糖急救 卷须回拉 篱笆缠脚 菌伞跳砸 瓢虫发球',
  '锅盖飞拍 螺母突进 齿轮铁壁 风箱护罩 红罐空投 铆钉双发 双缸冲锋 汽泡引爆 汽笛鼓舞 冷凝冰池 绞盘牵引 阀门泄压 铜锅重坠 发条重炮',
  '星帽飞扑 月牙抢跑 星盘反盾 镜壳护卫 投星入圈 双弦齐射 彗尾冲撞 超新星爆裂 逐月鼓舞 霜露冰阵 捞月飞钩 晶冠护符 摘星跳砸 日食扇舞',
  '弹珠飞扑 保龄滚击 木盾格挡 瓶盖遮护 彩罐抛投 玻璃弹射 橡皮冲撞 汽水喷发 磁力收场 票券护身 弹簧钩索 奶油黏地 弹簧落震 保龄直冲',
  '羽毛扑击 松鼠抢跑 伞面格挡 磨坊掩护 谷穗飞罐 纸翼双投 陀螺冲锋 蒲绒爆风 风笛催阵 缝帆牵护 绕线飞钩 草垛陷阱 风口吸震 独轮横扫',
  '墨点扑击 折纸突进 书架格挡 精装护页 飞书直射 标点双发 尺子冲锋 墨水溅落 批注鼓舞 装订修补 书签回勾 橡皮黏地 复写落印 错字盖章',
].map(row=>row.split(' '));

const fieldCards = new WeakMap();
const lineups = new Map();

function mainWaves(floor) {
  if (!lineups.has(floor)) {
    const station=CAMPAIGN_MAPS.findIndex(map=>map.id===floor)+1;
    lineups.set(floor,[0,1].map(team=>stationWaves(floor,station,team)));
  }
  return lineups.get(floor);
}

function attack(name,shape,wind,detail,cue,impact,options={}) {
  return {name,shape,wind,detail,cue,impact,...options};
}

function mobNotes({floor,slot,kind},cfg) {
  const name=moveNames[floor-1][slot];
  const cue=`mob.${floor}.${slot}`;
  const note=(role,danger,trait,counter,shape,wind,detail,damage=1,impact='bonk',options={})=>({
    role,danger,trait,counter,damage,moves:[attack(name,shape,wind,detail,cue,impact,options)],
  });
  if (slot<2) return note(slot?'游击':'近战',1,
    slot?'中距离侧身逼近，贴近后突然发力。':'喜欢结队追人，贴得太近就会挥棒。',
    slot?'先别沿直线后退，等它压低身子再向侧面冲。':'引到一起，等它们举棒时用石头把前排推回去。',
    'dash',.4,'相距 1.4 至 2.6 米时蓄力，沿锁定的直线扑向你。',1,'bonk',{reach:4});
  if (slot===2) return note('正面格挡',2,'盾面能挡住迎面飞来的火焰和石块，背后没有防护。',
    '雷击拆盾并造成双倍伤害。等同伴围上来再电，还能连到旁边。',
    'cone',cfg.windup,'举盾逼近后近身敲击，贴脸时别一直站在正前方。',cfg.dmg,'guard',{radius:cfg.reach});
  if (slot===3) return note('护卫',2,'给 5 米内的一名同伴套上护罩，保护最多 3 秒。',
    '雷击、激光和爆炸能穿过护罩。把护卫推远也能拆开它们。',
    'shield',.85,'护罩可替同伴挡一次火、水或普通飞石。离开保护范围就失效。',0,'guard',{radius:5});
  if (slot===4 && floor!==6) return note('抛投',2,'隔着前排抛出陶罐，碎片连自己人也会打到。',
    '等落点定住再横移，把罐子留给追兵。贴近后它会优先后撤。',
    'lob',.6,'向 4 至 10 米内的目标抛罐，飞行约 0.65 秒，落地后碎开。',1,'pot',{radius:1,flight:.65});
  if (slot===4 || slot===5) {
    if (floor===4) return note('反弹射手',3,'弹丸碰到普通墙面会反弹一次，靠墙也不安全。',
      '斜着走出预警线，再看一眼身后的回弹路线。',
      'bounce',.85,'向前打出一颗弹丸，碰到弹板或再次撞墙就消失。',1,'bowling');
    const split=slot===5 && [1,3,5].includes(floor);
    const double=slot===5 && !split;
    return note(split?'分裂射手':double?'双速射手':'直线射手',2,
      split?'两枚弹丸同时散开，越远间隙越大。':double?'同一路线连出两颗弹丸，前快后慢。':'从后排发射一枚快速直线弹丸。',
      split?'远处可以从两弹中间穿过。贴近时向外侧闪。':double?'第一颗擦身后继续走，别急着回到原位。':'横向挪开半步，再用远程法术反打。',
      split?'split':double?'double':'shot',.85,'锁定前方 10 米的射线。每颗弹丸各造成 1 点伤害。',1,'foeHit');
  }
  if (slot===6) {
    const boar=floor<=3;
    return note('冲锋',3,boar?'先刨地再直冲，冲完会短暂发晕。':'冲刺时不再追踪，撞到障碍就停。',
      boar?'让它对准障碍物，再横着躲。趁它发晕追击。':'把它引向墙角，离开直线后从侧面打。',
      'dash',boar?cfg.paw:.85,`锁定方向后以每秒 ${boar?cfg.chargeSpeed:12} 米冲出，命中时把人顶飞。`,1,'charge');
  }
  if (slot===7) {
    const fuse=floor<=3;
    return note(fuse?'自爆':'近身爆发',3,
      fuse?'遇到火、电、激光或致命伤会点燃引信。':'蓄力后原地炸开，附近的小怪也会被弹飞。',
      fuse?'点燃后立刻拉开，用水弹推回怪群。推下悬崖可避开爆炸。':
        floor===6?'爆开后地上还会留下墨迹，等它消失再回头。':'把它留在同伴中间，自己退到圈外。',
      'burst',fuse?.55:.85,fuse?'原地引爆，波及 3.2 米内的目标。':'震开 2.3 米内的目标，爆发后还能再次蓄力。',
      fuse?2:1,'blast',{radius:fuse?3.2:2.3});
  }
  if (slot===8) {
    if (floor===4) return note('聚拢',2,'会把附近小怪拉成一团，自己留在阵心。',
      '看准聚拢的时机，把范围法术砸向圆心。','pull',2,'持续吸引 8 米内的同伴，不直接伤害玩家。',0,'magnet',{radius:8});
    return note('鼓舞',3,'附近至少有两名合适的同伴时开始敲鼓。',
      '鼓响第二拍前电晕鼓手，或把前排推出鼓圈。','buff',1,'为 6 米内最多 3 名同伴加速 25%，效果持续 2 秒。',0,'land',{radius:6});
  }
  if (kind==='alchemist') return note('冰面控制',3,'在远处瞄准脚下，砸出一片留在地上的冰。',
    '等圆圈停下再走。别沿着冰面冲向岛边，贴身可以逼它换招。','ice',.9,
    '水弹落地时造成伤害，留下半径 1.9 米的冰面，持续 3.5 秒。',1,'water.hit',{radius:1.9});
  if (slot===9) {
    const healing=floor===1 || floor===6;
    return note(healing?'治疗':'掩护',3,healing?'优先挑选附近最虚弱的伤员。':'替身边一名同伴抵消一次带冲量的攻击。',
      healing?'先集火治疗者，或在读条时推开伤员。':'雷击和激光能绕过保护，推开施法者也能破盾。',
      healing?'heal':'shield',.85,healing?'为 5 米内的一名同伴回复 1 心，不会治疗精英。':'保护最多持续 3 秒，走出 5 米范围立即失效。',
      0,healing?'heal':'guard',{radius:5});
  }
  if (slot===10) return note('钩索',3,'盯住中距离目标，沿直线把人拉回身边。',
    floor===1?'横穿钩线或站进水池，打断它的瞄准。':'最后一刻向侧面闪，别把背后留给悬崖。',
    'hook',.8,'在 3 至 8 米内举钩瞄准，最后 0.3 秒锁定方向。',1,'hook',{reach:8});
  if (kind==='warden') return note('护符',3,'给近处最多两名同伴挂上一次性护符。',
    '小伤害也能消耗护符。先打断施法，再集中火力。','shield',1,
    '护符持续 4 秒，下次受击少受 1 点伤害，最低仍受 1 点。',0,'ritual',{radius:5});
  if (slot===11) return note('封路',2,'脚下的紫色标记会变成一片减速区。',
    '看到标记就侧移，别把退路堵住。击倒施法者能清掉陷阱。','snare',.85,
    '在 7 米内铺设陷阱，持续 2.5 秒。踩中后移速降至 55%。',0,'mud',{radius:1.55});
  if (slot===12) {
    if (floor===4) return note('跳砸精英',4,'弹向落点，落地时把人震开。',
      '把落点引到弹板边，落地撞到弹板会露出 3 秒破绽。','jump',1.35,'跳向锁定位置，落地震开 3.4 米内的目标。',1,'eliteFall',{radius:3.4});
    if (floor===5) return note('吸附精英',4,'跑到风道出口，借风把人拖近。',
      '顺着风向撤到圈外，等震波结束再靠近。','pull',2,'持续吸附附近玩家，结束时震开 5 米内的目标。',1,'catQuake',{radius:5});
    if (floor===6) return note('复写精英',4,'记下近期可复写的法术，把元素效果印在落点。',
      '离开标记再出手。刚用过水法术时尤其要防雷。','stamp',1.35,'锁定后落印，影响 2.3 米内的目标。',1,'print',{radius:2.3});
    const result=note('重装精英',4,'中距离跳砸，贴身改用震地。起跳和蓄力时很难推走。',
      '等落点出现再离圈，落地后从侧面打。','jump',cfg.leap.warn,
      `起跳后约 ${cfg.leap.air} 秒落地，震开 ${cfg.leap.radius} 米内的目标。`,cfg.leap.dmg,'eliteFall',{radius:cfg.leap.radius,flight:cfg.leap.air});
    result.moves.push(attack('近身震地','burst',cfg.windup,`重砸脚下 ${cfg.slamRadius} 米内的所有目标。`,cue,'bonk',{radius:cfg.slamRadius}));
    return result;
  }
  if (floor<=2) return note('炮击精英',4,'远处瞄准，正面弹道比普通射手更宽。',
    '看到瞄准线立刻横移，等大弹丸飞过再还手。','shot',1.25,'朝前方 10 米发射一颗重弹。',1,'foeHit');
  if (floor===4) return note('冲锋精英',4,'瞄准后沿直线高速滚出。',
    '靠近障碍物再横闪。等它停住后集中攻击。','dash',1.25,'以每秒 12 米滚出，撞到地形会提前停下。',1,'charge');
  if (floor===6) return note('落印精英',4,'锁住脚下的落点，第六站还会追加一次。',
    '连续移动两次，等第二个圈消失再回头。','stamp',1.25,'在瞄准点盖下半径 2.6 米的印章。',1,'print',{radius:2.6,repeat:2});
  return note('扇击精英',4,'先朝向目标，再横扫正前方。',
    '绕到背后，或离开扇形边缘后反打。','cone',1.25,'扫过正前方 5.5 米的扇形区域，把人向外推。',1,'bonk',{radius:5.5});
}

function monsterCard(entry) {
  const {floor,slot,kind}=entry;
  const cfg=CAMPAIGN_ENEMIES[kind] ?? ENEMIES[kind];
  const waves=mainWaves(floor).flat().filter(wave=>
    [wave,...wave.reinforcements].some(batch=>batch.list.some(unit=>unit[2]===slot)));
  const stages=[...new Set(waves.map(wave=>wave.stage))].sort();
  const hp=[...new Set(waves.map(wave=>(kind==='elite'?wave.eliteHp:cfg.hp)+wave.hpUp))].sort((first,next)=>first-next);
  const map=CAMPAIGN_MAPS.find(area=>area.id===floor);
  const speed=floor===5 && slot===12?6:floor>=4 && slot===12 || floor===4 && slot===8?3.7:cfg.speed;
  return {...mobNotes(entry,cfg),speed,hp:hp.join(' / ') || cfg.hp,
    location:`${map.arena} · 第 ${stages.join('、')} 关`,area:map.arena};
}

const bossNotes = {
  maodie_maid:{
    role:'吸附震地',trait:'借风吸住全队，收招时向外震飞。半血后副招的预警更短。',
    counter:'风车谷里趁它吸气让金铃命中，能打出 4 秒破绽。客场可引诱震地落空。',
    moves:[attack('吸气大扫除','pull',2.35,'持续吸附 9 米内的玩家。收招震地造成 2 点伤害，尽早向外撤。','catBreath','catQuake',{radius:9})],
  },
  taffy_cat:{
    role:'冲撞反弹',trait:'直线冲刺时把人撞飞。半血后小心撞菇反弹，客场还会折返。',
    counter:'弹球乐园里把它引向两枚标记菇，撞齐可打出 4 秒破绽。客场躲过整轮冲锋再追。',
    moves:[attack('年糕冲锋','dash',.85,'锁定方向后以每秒 19 米直冲，命中造成 2 点伤害。看见路线就横移。','riceWind','riceRush',{reach:13})],
  },
  anon:{
    role:'法术复写',trait:'记住你最近的法术，半血后交替打出重印和带元素的复写。',
    counter:'在大书库把重印引到纸墙上，趁 5 秒破绽反击。复写落点出现后别走回头路。',
    moves:[
      attack('巨掌重印','stamp',1.12,'在脚下盖出半径 3.4 米的重印，命中造成 2 点伤害。','thread','print',{radius:3.4}),
      attack('墨迹复写','stamp',1.12,'狂怒时复制火、水或雷的效果。落印半径 2.3 米，命中造成 1 点伤害。','imprint','print',{radius:2.3}),
    ],
  },
  xuewang:{
    role:'冰电封路',trait:'锁住脚下的位置投试剂。半血后交替制造带电水洼和冰面。',
    counter:'把试剂引到平台外沿，给桥头留一条干路。先避开水洼再放雷。',
  },
  dario_xmas:{
    role:'星陨封路',trait:'半血后用四颗陨星和漏电水洼封路，生命剩两成时进一步加快施法。',
    counter:'激光起手时横移，星陨时绕场小步走。先清护法，再追打首领。',
  },
  armor:{
    role:'连招召唤',trait:'被围攻时会闪现。半血后法术接连出手，还会污染元素石。',
    counter:'预留一次冲刺躲第二招。先清增援，等它闪现落地再瞄准。',
  },
};

const spellMoves = {
  shockPuddle:['shock','锁定地面后留下带电水洼，踩中会湿身、减速并触电。','crownLock','crownZap'],
  iceRink:['ice','在锁定位置铺出冰场，离开冰面再转向。','crownLock','crownIce'],
  anvil:['lob','铁砧从标记上方落下，别让落点压住你和同伴。','anvilMark','anvilHeavy'],
  laser:['beam','沿瞄准方向持续扫射。向侧面走，别沿着光束跑。','target','verdict'],
  meteor:['meteor','地面依次亮圈，每个落点造成 2 点伤害。不断移动，别折返。','fourStars','meteor'],
  bowling:['bounce','火球撞墙后反弹，横移避开去路，提防回头球。','target','bowling'],
};

function bossSpells(entry) {
  const profile=BOSS_PROFILES[entry.look==='xuewang'?'alchemist':'archmage'];
  const armor=entry.look==='armor';
  const cfg=armor ? {...ENEMIES.boss,...mainWaves(1)[0].find(wave=>wave.boss)?.bossConfig} : profile.cfg;
  const spells=armor ? [
    {id:'anvil',name:'天降巨型铁砧',radius:1.3},{id:'bowling',name:'弹跳保龄火球'},
    {id:'laser',name:'慢速高压激光'},{id:'iceRink',name:'零摩擦滑冰场',radius:3.8},{id:'meteor',name:'流星雨'},
  ] : [...new Set([...profile.spells,...profile.rageSpells].map(spell=>spell.id))]
    .map(id=>[...profile.spells,...profile.rageSpells].find(spell=>spell.id===id));
  const moves=spells.map(spell=>{
    const [shape,detail,cue,impact]=spellMoves[spell.id];
    const meteor=spell.id==='meteor' ? cfg.meteor : null;
    return attack(spell.name,shape,cfg.telegraph,detail,armor?'armorChain':cue,
      armor && meteor?'armorRain':impact,{radius:spell.radius??meteor?.radius,repeat:meteor?.count,gap:meteor?.gap,flight:meteor?.warn});
  });
  moves.push(attack('近身跺脚','burst',cfg.stompWindup,'贴得太近会被跺脚震开，命中造成 2 点伤害。','target',armor?'armorStomp':'bonk',{radius:ENEMIES.boss.stompRadius}));
  moves.push(attack('召来护卫','summon',0,'传送门亮起后增援出现。趁它们还没分散，用范围法术一起清理。',armor?'armorGuard':'summon','portal'));
  return moves;
}

function techniqueText(skill) {
  switch(skill.pattern) {
    case 'fan':return `${skill.rays??3} 道攻击向前延伸 ${skill.reach} 米，站进两线之间。${skill.water?'命中会湿身。':''}`;
    case 'ring':return `危险环带距圆心 ${skill.inner} 至 ${skill.radius} 米，向内走进空心就能躲过。`;
    case 'rails':return `两条宽 ${skill.width} 米的平行红线同时落下，移到中间的空隙。`;
    case 'cross':return '两条红线交叉封路。走进两线之间，别沿斜线跑。';
    case 'trail':return `三个落点相隔 0.22 秒依次爆开，${skill.sideways?'向前后':'向左右'}闪出红圈。`;
  }
}

function bossCard(entry) {
  const rank=STATION_BOSSES.indexOf(entry);
  const map=CAMPAIGN_MAPS[rank];
  const bossWave=mainWaves(map.id)[0].find(wave=>wave.boss);
  const notes=bossNotes[entry.look];
  const specials=bossTechniques[entry.look].map(skill=>attack(skill.name,skill.pattern,techniqueWindup(skill),
    techniqueText(skill),skill.cue,skill.impact,{skill}));
  const primary=notes.moves ?? bossSpells(entry);
  return {...notes,area:map.arena,location:`主线第 ${rank+1} 站 · ${map.arena}`,danger:5,
    hp:bossWave.bossHp,teamHp:Math.round(bossWave.bossHp*1.36),
    moves:[...specials,...primary],student:entry.student};
}

export function fieldCard(entry) {
  if (!fieldCards.has(entry)) fieldCards.set(entry,entry.look?bossCard(entry):monsterCard(entry));
  return fieldCards.get(entry);
}
