import { buildRigged, animateWizardRig as animateBase, resetWizardRig as resetBase } from './wizardModel-v3.js';
import { bindGesture } from './gesture.js';
import { bindGround } from './ground.js';
import {bindFace} from './expressions.js';
import {expressionTiming} from './expressionMotion.js';
import { sculpt } from './sculpt.js';
import { cat, plush } from './newLooks.js';
import { penguin, director, titan } from './guests.js';
import { taffy } from './taffy.js';
import {castLooks} from './castLooks.js';
export { RIG_ACTIONS, buildAimRing } from './wizardModel-v3.js';
import {doubao,dragon,snow,lubi,pig,player} from './classicLooks.js';
const builders=new Map([['doubao',doubao],['nailong',dragon],['nailong_baby',dragon],['xuewang',snow],['xuewang_ball',snow],['lubi',lubi],['zhuzhuxia',pig],['laoda',player],['maodie',cat],['maodie_maid',cat],['anon',plush],['anon_school',plush]]);
builders.set('gugugaga',penguin).set('dario',director).set('spring',titan).set('armor',titan);
builders.set('dario_xmas',director);
builders.set('taffy',taffy).set('taffy_cat',taffy);
for(const [key,builder] of Object.entries(castLooks))builders.set(key,builder);
export function buildWizard(options={}) {
 const key=({loopy:'lubi',ggbond:'zhuzhuxia',kobe:'laoda'})[options.look]??options.look;
 const builder=builders.get(key);
 const model=buildRigged({...options,look:key},builder?(yaw,mats,createRig)=>sculpt(yaw,mats,createRig,key,options,builder):undefined);
 if(builder){
  bindGesture(model,key);model.rig.gesture.pose(0);
  bindFace(model,key);
  if(options.ground!==false)bindGround(model);
 }
 return model;
}
export function animateWizardRig(model,dt=0,options={}){
 if(model?.face?.mode==='stone'&&(options.action??model.rig.state.action)==='idle'){
  const state=model.rig.state;
  const {duration,delay}=expressionTiming(model.face.look,'stone');
  const time=state.time+Math.max(0,dt)*(options.speed??1)-state.expressionStart;
  const phase=options.progress??Math.max(0,(time/duration)%1-delay)/(1-delay);
  const held=phase<.25?phase:phase<.769?.25:.25+(phase-.769)*.75/.231;
  options={...options,progress:held,faceProgress:phase,blink:false};
 }
 if(model?.face&&options.progress==null&&options.lookX==null&&(options.action??model.rig.state.action)==='idle'){
  const phase=model.rig.state.time%5.6;
  const glance=Math.max(0,Math.min(1,(phase-1.15)*9,(2.25-phase)*5));
  options={...options,lookX:glance*(model.face.mode==='smirk'?-.53:.28)};
 }
 animateBase(model,dt,options);
 if(model?.setLaugh&&model.rig.state.laugh>0)model.setLaugh(model.rig.state.laugh-dt*(options.speed??1));
 if(model?.face?.selected==='talk'){
  const time=model.rig.state.time;
  model.face.speak(options.mouthOpen??(.15+Math.abs(Math.sin(time*12.7))*(.86+.31*Math.sin(time*7.6))));
 }
 if(model?.face&&Number.isFinite(options.energy))model.rig.state.energy=Math.max(.35,Math.min(1.6,options.energy));
 const motion=model?.face?.animate(options.faceProgress??options.progress);
 model?.rig?.gesture?.pose(options.progress,motion,options);
 model?.rig?.perform?.(motion);
 model?.rig?.bendNeck?.();
 model?.rig?.ground?.();
}
export function resetWizardRig(model){
 resetBase(model);
 model?.setExpression?.('neutral');
 model?.rig?.gesture?.reset();
 model?.rig?.bendNeck?.();
}
