import {MathUtils,Vector3} from 'three';

function offsets([across,lift,depth,roll,yaw=0,pitch=0]){
  return {hand:new Vector3(across,lift,depth),wrist:new Vector3(pitch,yaw,roll)};
}
function holds(relax,show,ready){
  return {relax:offsets(relax),show:offsets(show),ready:offsets(ready)};
}

const poses={
  taffy:        holds([-.06,-.14,-.04,-.42,.53], [.02,.11,.07,.16,-.15], [-.24,.02,.21,.32,-.22,-.15]),
  taffy_cat:    holds([-.06,-.14,-.04,-.53,.32], [.03,.16,.06,.13,-.16], [.06,.04,.12,-.29,-.26,.42]),
  spring:       holds([-.05,-.15,-.04,-.45,.24], [.02,.18,.06,.3,.19], [-.17,.035,.19,.24,-.36,-.21]),
  armor:        holds([-.025,-.12,-.04,-.39,.31], [.01,.15,.07,.22,.07], [-.15,.04,.2,.28,-.19,-.23]),
  dario:        holds([-.05,-.21,-.03,-.29,.45], [.04,.13,.09,.02,-.16], [-.11,-.06,.24,.15,-.31,.18]),
  dario_xmas:   holds([-.04,-.17,-.04,-.25,.31], [.03,.17,.09,-.04,-.24], [-.14,-.105,.21,.23,.19,.17]),
  gugugaga:     holds([-.015,-.13,-.01,-.44,.2], [.06,.14,.09,.31,-.22], [-.12,.04,.24,.56,-.53,.14]),
  maodie:       holds([-.095,-.15,-.03,-.42,.26], [.04,.19,.05,.13,-.19], [-.14,.09,.23,.27,-.3,.22]),
  maodie_maid:  holds([-.04,-.16,-.01,-.55,.41], [.03,.16,.08,.11,-.18], [-.07,-.03,.2,-.14,-.28,.57]),
  anon:         holds([-.05,-.08,-.03,-.1,.39], [.04,.22,.06,-.19,-.12], [-.14,.075,.22,.2,-.24,.14]),
  anon_school:  holds([.035,-.08,.015,.34,.07], [.02,.065,.065,-.21,-.04], [-.08,-.01,.14,.13,.32,.13]),
  doubao:       holds([-.04,-.07,-.025,-.31,.39], [.035,.14,.06,.11,-.16], [-.075,-.06,.225,.16,-.19,-.18]),
  nailong:      holds([-.09,-.16,-.04,-.36,.29], [.025,.18,.05,.18,-.16], [-.21,.035,.19,.34,-.26,.25]),
  nailong_baby: holds([-.025,-.1,-.01,-.39,.36], [.06,.15,.08,.3,-.2], [-.11,.01,.21,.45,-.18,.21]),
  xuewang:      holds([-.02,-.14,-.01,-.51,.32], [.065,.14,.065,.06,-.23], [-.14,-.045,.21,.33,-.32,.31]),
  xuewang_ball: holds([-.01,-.08,.01,-.12,.36], [.055,.16,.08,-.04,-.19], [-.14,-.02,.24,.09,-.32,.25]),
  lubi:         holds([-.03,-.105,.01,-.46,.51], [.03,.155,.06,.19,-.16], [-.135,.025,.225,.28,-.28,-.15]),
  zhuzhuxia:    holds([-.03,-.13,-.01,-.59,.35], [.04,.14,.065,.16,-.13], [-.04,.015,.17,-.25,-.29,.56]),
  laoda:        holds([-.11,-.21,-.06,-.16,.42], [.045,.21,.015,.07,-.23], [-.205,-.045,.17,.075,-.21,.04]),
  fizz:         holds([-.11,-.16,-.06,-.47,.32], [.025,.21,.03,.14,-.17], [-.235,.18,.135,.39,-.31,-.27]),
  postcoon:     holds([.045,-.025,.02,.33,-.16], [.06,.083,.05,-.16,-.21], [-.085,.042,.11,.095,.44,.075]),
  melon:        holds([-.085,-.095,-.03,-.1,.37], [.06,.17,.05,-.055,-.18], [-.12,.025,.19,.04,-.28,.06]),
  berry:        holds([-.04,-.12,-.02,-.42,.35], [.07,.15,.06,.23,-.18], [-.065,.035,.175,-.18,-.39,.51]),
  chili:        holds([-.04,-.135,-.02,-.26,.37], [.07,.14,.075,.19,-.18,.18], [-.125,.025,.185,.08,-.6,.16]),
  leopard:      holds([-.055,-.16,-.035,-.32,.39], [.065,.11,.055,.12,-.15], [-.04,.02,.145,-.07,-.37,.41]),
  digger:       holds([-.055,-.13,-.04,-.17,.41], [.045,.165,.05,.075,-.16], [-.14,.01,.18,.01,-.46,.14])
};

const modes=['relax','show','ready'];
const actionPose={run:'ready',cast:'ready',jump:'show',hit:'relax',victory:'show',down:'relax'};

export function bindHold(rig,key,tempo){
  const {state}=rig;
  state.hold='auto';
  const weights=new Vector3(),target=new Vector3();
  const hand=new Vector3(),wrist=new Vector3();
  const result={hand,wrist,relax:0,show:0,ready:0};
  return function sample(progress,{hold,blendHold},strength){
    if(hold==='auto'||modes.includes(hold)){
      if(hold!==state.hold){
        state.holdFrom=blendHold?weights.toArray():null;
        state.holdStart=state.time;
        state.hold=hold;
      }else if(!blendHold)state.holdFrom=null;
    }
    target.setScalar(0);
    const mode=state.hold==='auto'?actionPose[state.action]:state.hold;
    if(mode)target.setComponent(modes.indexOf(mode),1);
    else{
      const cycle=(progress!=null?progress*3:state.actionTime*tempo)%3;
      const index=Math.floor(cycle),mix=MathUtils.smootherstep(cycle-index,.49,1);
      target.setComponent(index,1-mix).setComponent((index+1)%3,mix);
    }
    if(state.holdFrom){
      const blend=MathUtils.smootherstep(state.time-state.holdStart,0,.36);
      weights.fromArray(state.holdFrom).lerp(target,blend);
      if(blend===1)state.holdFrom=null;
    }else weights.copy(target);
    hand.setScalar(0);wrist.setScalar(0);
    for(let index=0;index<modes.length;index++){
      const name=modes[index],pose=poses[key][name];
      const amount=weights.getComponent(index)*strength;
      hand.addScaledVector(pose.hand,amount);
      wrist.addScaledVector(pose.wrist,amount);
      result[name]=amount;
    }
    const {relax,show,ready}=result;
    const arc=4*(relax*show+show*ready+ready*relax);
    hand.z+=.049*arc;
    wrist.z-=.066*arc;
    rig.spine.rotation.x+=.12*ready-.044*show;
    rig.spine.rotation.y+=.098*relax-.16*ready;
    rig.spine.rotation.z+=.056*show-.043*relax-.036*ready;
    if(rig.meta.hasSeparateHead){
      rig.head.rotation.y+=.14*ready-.075*relax;
      rig.head.rotation.z-=.093*show-.038*relax;
      rig.head.rotation.x-=.072*ready;
    }
    return result;
  };
}
