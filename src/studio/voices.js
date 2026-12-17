import {clips} from './clips.js';
import selection from './voice-selection.json' with {type:'json'};
export {clips};
export const chances={start:.75,ult:.8,kill:.3,hurt:.35,low:.65,friendly:.5,revive:.8,victory:.9};
const antReply={look:'postcoon',clip:'snapAntPlace'};
const antRetort={look:'spring',clip:'snapSquirrel'};
const lines=new Map(selection.entries.map(line=>[line.clipId,line]));
const pools={};
for(const {family,clipId} of selection.entries)(pools[family]??=[]).push(clipId);
const variants={dario_xmas:'dario',maodie_maid:'maodie',nailong_baby:'nailong',anon_school:'anon',taffy_cat:'taffy',armor:'spring',xuewang_ball:'xuewang'};
export const voiceFamily=key=>variants[key]??key;
export const voicePool=key=>pools[voiceFamily(key)]??[];
export function voiceReply(key,clip){
  const family=voiceFamily(key);
  if(family==='spring'&&(clip==='snapAntWhere'||clip==='snapAntHalfDay'))return antReply;
  if(family==='postcoon'&&clip==='snapAntPlace')return antRetort;
  return null;
}
export function voiceChoices(pool,previous,event='classroom'){
  const choices=pool.filter(id=>lines.get(id)?.scenes.includes(event));
  return choices.length>1?choices.filter(id=>id!==previous):choices;
}
export function chooseClip(key,event,previous,roll=Math.random){
  const options=voiceChoices(voicePool(key),previous,event);
  const family=voiceFamily(key);
  const preferred={ult:{postcoon:'coonSpicy',melon:'ripeMelon',berry:'heartSugar',chili:'mapo',leopard:'cheeseCat',laoda:'manUlt',spring:'snapNow',gugugaga:'guguCall',zhuzhuxia:'pigUlt',dario:'ban0',lubi:'loopyStop',digger:'digUlt',snowbell:'snowSprint'},
    kill:{zhuzhuxia:'pigSilly',dario:'ban3',lubi:'loopyBye',spring:'snapBattleLaugh',leopard:'zoodBeg',maodie:'catWoof'},
    victory:{postcoon:'coonSaved',leopard:'zood',chili:'chefLaugh',dario:'ban4',lubi:'loopyFine',maodie:'catAccompany'}}[event]?.[family];
  if(preferred&&options.includes(preferred)&&roll()<.45)return preferred;
  return options[Math.floor(roll()*options.length)];
}
const reactions={
  snapMock:[[0,'sob'],[1.5,'rage']],
  snapNoPlay:[[0,'angry'],[1.6,'sad']],
  coonEgg:[[0,'silly'],[1.8,'laugh']],
};
export function performVoice(face,id,seconds,event){
  if(!face)return;
  const {levels,duration}=clips[id];
  if(seconds>=duration){face.voice(null);return}
  const position=Math.max(0,seconds*20),index=Math.floor(position);
  const level=offset=>parseInt(levels[offset]??'0',16)/15;
  const amount=level(index)*(1-position+index)+level(index+1)*(position-index);
  const mood=lines.get(id)?.mood;
  const reaction=reactions[id]?.findLast(([start])=>seconds>=start);
  face.voice(reaction?.[1]??mood??'talk',.08+amount*1.23);
}
export function voiceLevel(distance){
  return 1/(1+(distance/7)**2);
}
