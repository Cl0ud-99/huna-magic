import {clips} from './clips.js';
export {clips};
export const chances={ult:.8,kill:.3,victory:.9};
const antReply={look:'postcoon',clip:'snapAntPlace'};
const antRetort={look:'spring',clip:'snapSquirrel'};
const pools={
  fizz:['fizzCall'],melon:['ripeMelon','pickMelon'],
  postcoon:[
    'rollCall','coonToday','coonDeserve','coonWakeUp','coonSkill','coonSaved','coonSpicy','coonUseless','coonEgg','coonTomorrow','coonWatch','coonAlive',
    'snapIntro','snapTooFar','snapBully','snapLaugh','zhapiSnow',antReply.clip
  ],
  berry:['heartSugar','waterBreak'],chili:['mapo','waitChef','whatChef','wowChef','chefLaugh'],
  leopard:['cheeseCat','catRoar','zood','zoodName','zoodPony','zoodFake','zoodBeg','zoodShop','zoodKnow','zoodVape'],digger:['digUlt','digHit'],
  maodie:['catHiss','catWoof','catSlow','catCalm','catJoin','catAccompany'],zhuzhuxia:['pigUlt','pigSilly','pigMatch','pigPlan','pigFire','pigWin'],
  nailong:['dragonLaugh','dragonUp','dragonShort','dragonBurst','dragonFinal'],
  lubi:['loopyStop','loopyFine','loopyBye','loopyWorry'],
  dario:['ban0','ban1','ban2','ban3','ban4'],
  anon:['anonKill','anonMid','anonEnd','anonCry'],
  laoda:['manUlt','manLaugh','manOut','manSay'],
  taffy:['taffyA','taffyB','taffyC','taffyD','taffyE','taffyF','taffyG'],
  spring:[
    'snapNow','snapAngry','snapQuit','snapGlove','snapMock',
    'snapPriest','snapFlavor','snapBackstab','snapZhapi','snapDadName','snapAssemble','snapGetOut','snapFools','snapNoPlay','snapNut','snapFoundYou','snapForceMe','snapBattleLaugh','snapShout',
    'snapWhatHappened','snapAntHalfDay','snapLostNut',
    'snapAntWhere',antRetort.clip
  ],
  doubao:['beanKnow','beanBlunt','beanHere','beanSafe','beanSimple','beanHard'],
  gugugaga:['guguCall','guguLaugh','guguHungry','guguCry','guguSob'],
  xuewang:['snowA','snowB','snowC','snowD']
};
const variants={dario_xmas:'dario',maodie_maid:'maodie',nailong_baby:'nailong',anon_school:'anon',taffy_cat:'taffy',armor:'spring',xuewang_ball:'xuewang'};
export const voiceFamily=key=>variants[key]??key;
export const voicePool=key=>pools[voiceFamily(key)]??[];
export function voiceReply(key,clip){
  const family=voiceFamily(key);
  if(family==='spring'&&(clip==='snapAntWhere'||clip==='snapAntHalfDay'))return antReply;
  if(family==='postcoon'&&clip==='snapAntPlace')return antRetort;
  return null;
}
export function voiceChoices(pool,previous){
  const choices=pool.filter(id=>id!==antReply.clip&&id!==antRetort.clip);
  return choices.length>1?choices.filter(id=>id!==previous):choices;
}
export function chooseClip(key,event,previous,roll=Math.random){
  if(key==='digger')return event==='ult'?'digUlt':'digHit';
  const options=voiceChoices(voicePool(key),previous);
  const family=voiceFamily(key);
  const preferred={ult:{postcoon:'rollCall',melon:'ripeMelon',berry:'heartSugar',chili:'mapo',leopard:'cheeseCat',laoda:'manUlt',spring:'snapNow',gugugaga:'guguCall',zhuzhuxia:'pigUlt',dario:'ban0',lubi:'loopyStop'},
    kill:{zhuzhuxia:'pigSilly',dario:'ban3',lubi:'loopyBye',spring:'snapGetOut',leopard:'zoodBeg',maodie:'catWoof'},
    victory:{postcoon:'zhapiSnow',leopard:'zood',chili:'chefLaugh',zhuzhuxia:'pigWin',dario:'ban4',lubi:'loopyFine',maodie:'catAccompany'}}[event]?.[family];
  if(preferred&&options.includes(preferred)&&roll()<.45)return preferred;
  return options[Math.floor(roll()*options.length)];
}
const reactions={
  snapMock:[[0,'sob'],[1.5,'rage']],
  snapNoPlay:[[0,'angry'],[1.6,'sad']],
  snapFoundYou:[[0,'smirk'],[2.4,'laugh']],
  coonEgg:[[0,'silly'],[1.8,'laugh']],
  zhapiSnow:[[0,'sly'],[.75,'silly'],[2.95,'laugh']],
};
export function performVoice(face,id,seconds,event){
  if(!face)return;
  const {levels,duration}=clips[id];
  if(seconds>=duration){face.voice(null);return}
  const position=Math.max(0,seconds*20),index=Math.floor(position);
  const level=offset=>parseInt(levels[offset]??'0',16)/15;
  const amount=level(index)*(1-position+index)+level(index+1)*(position-index);
  const grin=/^dragon|Laugh$/.test(id)||id.startsWith('taffy')&&(event==='kill'||id==='taffyA');
  const mood={digHit:'shock',wowChef:'shock',catRoar:'angry',catHiss:'angry',catWoof:'silly',catSlow:'smirk',catCalm:'deadpan',catJoin:'sly',catAccompany:'smirk',zoodFake:'sly',zoodBeg:'smirk',zoodKnow:'deadpan',anonCry:'sob',guguCry:'sad',guguSob:'sad',snapAngry:'angry',snapBully:'sad',snapAntWhere:'sus',snapAntPlace:'sly',snapPriest:'sus',snapFlavor:'smirk',snapBackstab:'rage',snapSquirrel:'angry',snapZhapi:'angry',snapDadName:'angry',snapAssemble:'laugh',snapGetOut:'rage',snapFools:'deadpan',snapNut:'deadpan',snapForceMe:'angry',snapShout:'rage',snapWhatHappened:'shock',snapAntHalfDay:'sus',snapLostNut:'angry',coonToday:'laugh',coonDeserve:'laugh',coonWakeUp:'sly',coonSkill:'shock',coonSaved:'smirk',coonSpicy:'sly',coonUseless:'deadpan',coonTomorrow:'laugh',coonWatch:'sly',coonAlive:'laugh',loopyStop:'angry',pigSilly:'smirk',ban1:'deadpan',ban2:'deadpan'}[id];
  const reaction=reactions[id]?.findLast(([start])=>seconds>=start);
  face.voice(reaction?.[1]??(grin?'laugh':mood??'talk'),.08+amount*1.23);
}
export function voiceLevel(distance){
  return 1/(1+(distance/7)**2);
}
