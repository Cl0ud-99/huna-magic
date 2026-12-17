import {MathUtils} from 'three';

const smooth=MathUtils.smoothstep;
const circle=Math.PI*2;

export function poseWeapon(key,joints,{phase,cast,raise,thrust,kick,run,idle,cheer,show,ready}){
  const {weapon}=joints;
  const release=smooth(cast,.36,.73)*(1-smooth(cast,.73,.98));
  const spin=smooth(cast,.29,.91)*circle;
  switch(key){
    case 'snowbell':
      joints.chime.rotation.z=.21*idle+.51*run+.74*raise-.9*thrust;
      break;
    case 'fizz':
      for(let index=0;index<5;index++){
        const volume=Math.sin(phase*3+index*1.3)**2;
        joints['level'+index].scale.y=.28+volume*(.57+.84*thrust);
      }
      weapon.scale.setScalar(1+.24*thrust);
      break;
    case 'postcoon':{
      const bubbles=smooth(cast,.4,.71);
      joints.froth.scale.y=1+.036*idle+.068*Math.abs(run)+.13*cheer+.44*raise-.22*thrust+.15*ready;
      joints.fizzTrail.scale.setScalar(.85*bubbles*(1-smooth(cast,.77,.97)));
      joints.fizzTrail.position.x-=.127*bubbles;
      joints.fizzTrail.position.y+=.196*bubbles*bubbles;
      break;
    }
    case 'melon':
      joints.watermelon.position.y+=.19*release+.028*Math.abs(run);
      joints.watermelon.rotation.z=.17*idle-spin;
      joints.needle.rotation.z=-.59+.14*idle+.22*run+release*(.73+1.25*Math.sin(phase*4));
      break;
    case 'berry':
      joints.shortcake.position.y+=.21*release;
      joints.shortcake.rotation.z=.29*raise-.32*thrust;
      joints.shortcake.scale.y=1-.21*raise+.13*thrust;
      break;
    case 'chili':
      joints.tofu.position.y+=.29*release+.041*Math.abs(run);
      joints.tofu.position.z+=.093*thrust;
      joints.tofu.rotation.set(spin,.35*thrust,.13*run);
      break;
    case 'taffy':
      joints.cog.rotation.z=.39*idle+3*spin+.43*run+.84*show+1.32*ready;
      weapon.scale.setScalar(1+.16*thrust);
      break;
    case 'taffy_cat':
      joints.mochi.scale.x=1+.36*cheer+.16*idle+1.7*raise-.52*thrust;
      weapon.rotation.z=-.39*release*Math.sin(phase*5);
      break;
    case 'spring':
      joints.cuffCoil.scale.y=1-.36*raise+.19*kick;
      break;
    case 'armor':
      joints.wristCuff.scale.x=joints.wristCuff.scale.z=1+.11*raise+.05*thrust;
      break;
    case 'dario':
    case 'dario_xmas':{
      const closed=smooth(cast,.46,.55)*(1-smooth(cast,.83,.98));
      joints.shackle.position.y=.026*raise-.093*closed-.042*ready+.018*show;
      joints.lockField.scale.setScalar(closed);
      joints.lockField.position.y-=.124*closed;
      joints.lockField.rotation.y=spin;
      if(joints.ribbon)joints.ribbon.rotation.z=.38*closed*Math.sin(phase*4);
      if(joints.eggBadge)joints.eggBadge.scale.setScalar(1+.42*closed);
      break;
    }
    case 'gugugaga':{
      const beat=smooth(cast,.15,.95)*4;
      const pulse=Math.sin(Math.PI*(beat%1));
      joints.fishCall.scale.setScalar(pulse);
      joints.fishCall.position.x+=.13*pulse;
      weapon.scale.y=1+.23*pulse;
      break;
    }
    case 'laoda':
      joints.basketball.rotation.y=idle+2*spin+show*Math.sin(2*phase)*1.7;
      joints.basketball.position.y+=.27*release+.074*cheer+.026*Math.abs(run);
      break;
    case 'doubao':
      for(let index=0;index<3;index++){
        const dot=joints['dot'+index];
        dot.position.y+=.024*Math.max(0,Math.sin(phase*2-index*1.36));
      }
      joints.reply.scale.setScalar(release);
      joints.reply.position.y+=.14*release;
      break;
    case 'maodie':
      for(let index=0;index<4;index++){
        const toe=joints['toe'+index];
        toe.rotation.z=(1.5-index)*(.14+.22*thrust);
        toe.position.y+=.049*thrust-.015*raise;
      }
      weapon.scale.setScalar(1+.18*thrust);
      break;
    case 'maodie_maid':
      joints.feathers.rotation.z=.22*idle+.42*run+.56*release*Math.sin(phase*4);
      joints.feathers.scale.x=1+.31*thrust;
      break;
    case 'anon':{
      const length=.25+.052*idle+.224*release+.109*show-.066*ready;
      joints.spool.position.y=-length;
      joints.spool.rotation.z=2*spin+.38*idle;
      joints.thread.scale.y=(length-.037)/.21;
      weapon.rotation.x=-.37*thrust;
      break;
    }
    case 'anon_school':{
      const strum=Math.sin(5*circle*smooth(cast,.134,.95));
      weapon.position.y-=.084*strum+.029*show*Math.sin(phase*3);
      joints.chord.scale.setScalar(Math.abs(strum));
      joints.chord.position.y+=.098*release;
      break;
    }
    case 'nailong':
      joints.goldenDrop.scale.y*=1-.42*raise+.54*release+.12*idle;
      joints.goldenDrop.position.y+=.106*kick;
      break;
    case 'nailong_baby':
      joints.capsules.rotation.z=.23*idle-spin;
      joints.capsules.position.y+=.137*release;
      joints.capsules.scale.setScalar(1+.52*release);
      break;
    case 'xuewang':
      joints.softServe.rotation.y=spin;
      joints.softServe.scale.y=1+.25*cheer+.43*Math.sin(2*spin)**2+.08*idle;
      break;
    case 'xuewang_ball':
      joints.ice.position.y+=.233*release+.05*Math.abs(run);
      joints.ice.rotation.y=spin;
      joints.ice.scale.setScalar(1+.28*release);
      break;
    case 'lubi':{
      const alarm=smooth(cast,.28,.53)*(1-smooth(cast,.88,1));
      joints.minute.rotation.z=.55*(1-alarm);
      const ring=.27*alarm*Math.sin(phase*9);
      joints.leftBell.rotation.z+=ring;
      joints.rightBell.rotation.z-=ring;
      break;
    }
    case 'zhuzhuxia':
      joints.candy.rotation.z=.25*idle+.61*run+2*spin;
      joints.candy.scale.setScalar(1+.21*thrust);
      break;
  }
}
