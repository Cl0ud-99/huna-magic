import {MathUtils} from 'three';
import {styles} from './performance.js';

const periods={rofl:2.45,dizzy:2.8,plead:2.4,scream:2.15,love:2.18,silly:1.86,sob:2.64,knockout:3.16,
  melt:3,sus:2.28,eyeroll:2.32,clown:2.64,woozy:2.94,explode:2.31,rage:2.45,sly:2.33,
  awkward:2.5,rattle:1.92,drool:2.74,stone:3.05};
export function expressionTiming(key,mode){
  const style=styles[key];
  if(!style||!periods[mode])return {duration:periods[mode]??2.6,delay:0};
  return {duration:periods[mode]/style.tempo,delay:style.delay};
}
const wave=cycles=>Math.sin(Math.PI*2*cycles);
const pulse=(phase,center,radius)=>MathUtils.smoothstep(1-Math.abs(phase-center)/radius,0,1);
const span=(phase,start,peak,hold,end)=>MathUtils.smoothstep(phase,start,peak)*(1-MathUtils.smoothstep(phase,hold,end));
const limits={spring:.61,armor:.65,doubao:.79,nailong:1.02,nailong_baby:.53,lubi:.44,xuewang:.65,xuewang_ball:.59,zhuzhuxia:.64};

export function expressionMotion(rig,key,family,mode,seconds,progress){
  const {duration,delay}=expressionTiming(key,mode);
  const phase=progress??Math.max(0,(seconds/duration)%1-delay)/(1-delay);
  const comic=Object.hasOwn(periods,mode),style=styles[key];
  const energy=comic?rig.state.energy:1;
  const sway=wave(phase),bounce=wave(phase*2),breath=wave(phase*3);
  let roll=0,nod=0,turn=0,lift=0,shrug=0,opening=1,squeeze=1;
  let accent=span(phase,.03,.22,.68,.96),stretch=0,laugh=0,drift=0;
  switch(mode){
    case 'rofl':{
      const hold=pulse(phase,.097,.097),burst=span(phase,.12,.22,.66,.84),catchBreath=pulse(phase,.835,.155);
      const chuckle=wave(phase*7)*burst;
      accent=burst;stretch=-.088*hold+.065*chuckle-.053*catchBreath;
      laugh=span(phase,.01,.115,.6,.83)*Math.min(1,energy);
      roll=.09+.29*burst+.073*wave(phase*4)*burst-.16*catchBreath;
      nod=.12*hold-.23*burst+.105*chuckle+.18*catchBreath;
      turn=.16*bounce-.075*burst;
      lift=-.74*hold+burst-.5*chuckle-.7*catchBreath;
      shrug=.8*hold+burst*(.44+.54*wave(phase*7-.14));
      opening=.58-.35*hold+.4*burst+.2*wave(phase*7+.1)*burst-.27*catchBreath;
      squeeze=.9+.13*chuckle+.16*burst-.3*hold;break;
    }
    case 'dizzy':
      roll=.31*sway+.06*breath;nod=.17*wave(phase+.25);turn=-.295*wave(phase+.2);
      lift=.72*bounce;shrug=.4*wave(phase*2-.18);opening=.84+.32*bounce;squeeze=.92+.12*sway;break;
    case 'plead':{
      const ask=pulse(phase,.34,.112)+pulse(phase,.56,.105);
      roll=-.17+.115*sway;nod=-.16+.25*ask;turn=-.11*bounce;
      lift=.45-.94*ask;shrug=.5+.48*ask;opening=.73+.55*ask+.09*breath;
      squeeze=1-.89*pulse(phase,.805,.045);break;
    }
    case 'scream':{
      const recoil=span(phase,.08,.16,.54,.85),startle=pulse(phase,.177,.089),shiver=wave(phase*9)*recoil;
      accent=recoil;stretch=.134*startle-.063*recoil;
      nod=.08-.29*recoil-.075*startle;roll=.055*shiver-.12*recoil;turn=.075*shiver;
      lift=1.22*startle-.57*recoil;shrug=recoil*(.84+.17*shiver);
      opening=.31+.69*recoil+.11*shiver;squeeze=.71+.27*recoil+.14*startle;break;
    }
    case 'love':{
      const beat=pulse(phase,.17,.11)+.86*pulse(phase,.36,.12)+.66*pulse(phase,.74,.16);
      accent=beat;stretch=.078*beat;
      roll=.17*sway;nod=.07-.18*beat;turn=.115*wave(phase+.1);
      lift=.93*beat;shrug=.67*beat;opening=.56+.59*beat;squeeze=.9+.15*beat;break;
    }
    case 'silly':{
      const snap=span(phase,.08,.18,.33,.42)-span(phase,.5,.58,.78,.94);
      roll=-.32*snap+.085*breath;nod=.12*wave(phase*5);turn=.27*wave(phase*2-.17);
      lift=.72*breath;shrug=.67*wave(phase*3-.18);opening=.85+.31*breath;squeeze=.92+.18*bounce;break;
    }
    case 'sob':{
      const gasp=pulse(phase,.15,.13)+pulse(phase,.34,.105),wail=span(phase,.4,.51,.75,.97);
      accent=wail;stretch=.07*wail-.08*gasp;
      nod=.13+.121*gasp-.31*wail+.055*wave(phase*9)*wail;roll=.09*bounce;turn=.122*sway;
      lift=-.63*gasp+.85*wail;shrug=.87*gasp+wail*(.46+.37*wave(phase*9-.16));
      opening=.63-.43*gasp+.39*wail+.092*wave(phase*9)*wail;squeeze=.97-.41*gasp;break;
    }
    case 'knockout':{
      const drop=span(phase,.18,.295,.75,.96),rebound=pulse(phase,.355,.062)+.46*pulse(phase,.61,.042);
      accent=drop;stretch=-.103*drop+.078*rebound;
      roll=-.43*drop+.12*rebound;nod=-.17*pulse(phase,.15,.127)+.21*drop-.09*rebound;
      turn=.18*drop;lift=-.82*drop;shrug=-.65*drop+.39*rebound;opening=.46+.69*drop-.26*rebound;squeeze=1-.34*rebound-.28*pulse(phase,.167,.079);break;
    }
    case 'melt':{
      const slump=span(phase,.06,.64,.76,.94),pop=pulse(phase,.94,.06);
      accent=slump;stretch=-.26*slump+.09*pop;roll=.36*slump-.1*pop;
      nod=.26*slump;turn=.16*slump;lift=-.93*slump;shrug=-.85*slump;
      opening=.72+.38*slump+.14*bounce;squeeze=1-.44*slump;drift=-.19*slump;break;
    }
    case 'sus':{
      const peer=span(phase,.08,.24,.74,.91),again=pulse(phase,.53,.09);
      accent=peer;roll=-.34*peer+.1*again;turn=.24*peer;nod=.18*peer-.15*again;
      lift=.84*peer;shrug=.36*again;stretch=.058*peer;opening=.48+.53*peer+.33*again;squeeze=1-.17*peer;break;
    }
    case 'eyeroll':{
      const dismiss=span(phase,.12,.35,.66,.9);
      accent=dismiss;roll=.21*sway;nod=-.29*dismiss+.07*bounce;turn=.32*sway;
      lift=.59*dismiss;shrug=.74*dismiss;opening=.44+.68*dismiss;squeeze=1-.34*pulse(phase,.78,.12);break;
    }
    case 'clown':{
      const honk=pulse(phase,.36,.091)+pulse(phase,.54,.095),deflate=span(phase,.56,.68,.81,.98);
      accent=span(phase,.25,.34,.78,.96);stretch=.1*honk-.09*deflate;
      nod=-.24*honk+.24*deflate;turn=-.17*sway;roll=-.16*deflate;lift=.81*honk;
      shrug=.79*honk;opening=.85+.36*honk-.59*deflate;squeeze=1-.63*honk;break;
    }
    case 'woozy':
      roll=.38*sway+.09*breath;nod=.14*bounce+.08;turn=.24*wave(phase+.18);
      lift=.79*bounce;shrug=.44*breath;stretch=.063*bounce;opening=.81+.32*breath;squeeze=.91+.16*bounce;break;
    case 'explode':{
      const shock=pulse(phase,.32,.095),rumble=wave(phase*8)*accent;
      accent=span(phase,.246,.322,.59,.925);stretch=.171*shock-.085*pulse(phase,.21,.1);
      nod=-.29*accent-.093*shock;roll=.082*rumble;turn=-.135*accent;lift=1.2*shock;
      shrug=.8*accent;opening=.36+.73*accent+.13*rumble;squeeze=.81+.24*accent+.18*shock;break;
    }
    case 'rage':{
      const steam=pulse(phase,.52,.105)+.82*pulse(phase,.716,.114);
      accent=span(phase,0,.46,.72,.98);stretch=-.09*accent+.099*steam;
      nod=.22*accent-.28*steam;turn=wave(phase*8)*.088*accent;roll=-.16*accent;
      lift=-.81*accent+.88*steam;shrug=.94*accent;opening=.55+.56*steam+.13*breath;squeeze=1-.35*accent;break;
    }
    case 'sly':{
      const wink=pulse(phase,.586,.076);roll=-.26*accent;nod=-.13*accent+.19*wink;
      turn=.29*accent;lift=.77*wink;shrug=.64*wink;opening=.48+.6*accent+.29*wink;squeeze=.94-.18*accent;break;
    }
    case 'awkward':
      turn=.23*bounce;roll=-.13*accent;nod=.11*breath;shrug=.58*accent;lift=-.63*accent;
      opening=.61+.37*accent+.09*wave(phase*8);squeeze=1-.79*pulse(phase,.65,.043);break;
    case 'rattle':{
      const shake=wave(phase*8)*accent;
      roll=.24*shake;turn=.33*shake;nod=-.16*accent+.116*breath;
      lift=.77*shake;shrug=.67*accent;stretch=.065*shake;opening=.62+.45*accent+.22*shake;squeeze=.95+.16*shake;break;
    }
    case 'drool':{
      const gulp=pulse(phase,.79,.095);
      roll=.21*accent;nod=.18*accent-.39*gulp;turn=-.19*sway;lift=.92*gulp;
      stretch=.083*gulp;shrug=.58*gulp;opening=.59+.51*accent-.68*gulp;squeeze=1-.85*gulp;break;
    }
    case 'stone':{
      const snap=pulse(phase,.19,.06);
      accent=span(phase,.105,.25,.769,.973);stretch=.061*snap-.049*accent;
      nod=-.2*snap+.16*accent;roll=.19*accent;turn=-.23*accent;
      lift=.67*snap;shrug=.54*accent;opening=.69+.59*snap-.39*accent;squeeze=1-.51*accent;break;
    }
    case 'talk':nod=.046*wave(phase*5);turn=.094*sway;shrug=.22*bounce;break;
    case 'laugh':nod=-.1+.113*wave(phase*6);roll=.09*bounce;opening=.84+.235*wave(phase*6+.13);shrug=.63*wave(phase*6-.09);break;
    case 'smirk':roll=-.11+.064*sway;turn=.108+.147*bounce;opening=.86+.29*sway;break;
    case 'shock':nod=-.13+.071*breath;lift=.57*bounce;opening=.87+.21*breath;break;
    case 'angry':turn=.137*breath;nod=.133+.062*bounce;shrug=.56*bounce;opening=.93+.38*breath;break;
    case 'sad':nod=.091+.061*bounce;roll=.11*sway;lift=-.54+.52*bounce;opening=.84+.23*breath;break;
    case 'deadpan':roll=.069;turn=.168*sway;nod=.086*bounce;opening=.83+.254*sway;break;
  }
  if(comic){
    roll*=style.lean;turn*=Math.sign(style.lean);
    if(['dizzy','plead','silly','eyeroll','sly','awkward'].includes(mode))stretch=.058*lift-.018*shrug;
    if(mode==='rofl'&&key==='lubi')opening*=.59+.54*MathUtils.smoothstep(phase,0,.51)*(1-MathUtils.smoothstep(phase,.8,1));
    if(mode==='rofl'&&key.startsWith('dario'))opening*=1-.68*pulse(phase,.105,.1);
    opening=MathUtils.clamp(.84+(opening-.84)*(.6+.4*energy),.12,1.39);
    squeeze=MathUtils.clamp(1+(squeeze-1)*(.7+.3*energy),.09,1.23);
  }
  const weight=energy*(rig.state.action==='idle'?1:rig.state.action==='down'?.23:.48);
  const neck=(limits[family]??1)*Math.min(weight,1.31);
  rig.head.rotation.x+=nod*neck;rig.head.rotation.y+=turn*neck;rig.head.rotation.z+=roll*neck;
  if(family!=='xuewang_ball'&&family!=='zhuzhuxia')rig.head.position.y+=lift*neck*(family==='nailong'?.043:.018);
  rig.spine.rotation.z+=weight*(roll*.127+shrug*.032);
  rig.spine.rotation.x+=weight*(nod*.22-shrug*.037);
  rig.armL.position.y+=weight*shrug*.031;rig.armR.position.y+=weight*shrug*.027;
  return {opening,squeeze,phase,accent,energy,stretch,drift,laugh,comic,weight,freeze:mode==='stone'};
}
