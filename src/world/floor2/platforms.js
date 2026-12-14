import * as THREE from 'three';
import { clay, glowMaterial, mulberry32 } from '../../util.js';
import { BANK, DEPTH, END, HALF, LANE, decks } from '../workshop.js';
import { block, drum, group, mesh, pipe, ring, wheel, turn, iron, shadow, copper, brass, gold, enamel, ivory, ruby } from './parts.js';

const panels=[['#71aaa5','#78b0a9','#80b5ac'],['#99aba4','#a1b2a9','#a0afa1']].map(colors=>colors.map(color=>clay(color)));
const plates=['#bd8159','#c98d62','#c48860'].map(color=>clay(color));

function bank(fixed,side,random){
  const width=(END-BANK)/5,depth=DEPTH/5;
  const paint=panels[side<0?0:1];
  for(let column=0;column<5;column++)for(let row=0;row<10;row++){
    const x=side*(BANK+width*(column+.5)),z=-DEPTH+depth*(row+.5);
    block(fixed,paint[Math.floor(random()*3)],x,-.14,z,width-.018,.28,depth-.018,.079);
    for(const sign of [-1,1]){
      drum(fixed,iron,x+sign*(width/2-.23),.002,z+sign*(depth/2-.22),.065,.014,.07,6);
      if(random()<.26)block(fixed,paint[1],x+.6*sign,.002,z+.53,.55,.005,.036).rotation.y=.65;
    }
  }
  for(const edge of [-DEPTH+.16,DEPTH-.16]){
    block(fixed,iron,side*(END+BANK)/2,-.08,edge,END-BANK,.19,.35,.055);
    block(fixed,brass,side*(END+BANK)/2,.012,edge,END-BANK,.018,.16);
    for(let index=0;index<5;index++)block(fixed,copper,side*(BANK+width*(index+.5)),-2,edge,1,3.9,.58,.15);
  }
  for(const [start,end] of [[-DEPTH,-LANE-HALF],[-LANE+HALF,LANE-HALF],[LANE+HALF,DEPTH]]){
    const x=side*(BANK+.24),z=(start+end)/2;
    block(fixed,iron,x,-.11,z,.53,.27,end-start,.06);
    block(fixed,gold,x+side*.2,.033,z,.07,.018,end-start);
    for(let offset=start+.34;offset<end-.12;offset+=.62){
      block(fixed,brass,x-side*.04,.033,offset,.32,.022,.28).rotation.y=.5;
    }
  }
  for(const sign of [-1,1]){
    const x=side*15,z=sign*LANE;
    block(fixed,iron,x,.005,z,12,.01,.18);
    block(fixed,brass,x,.013,z,12,.01,.08);
    for(const offset of [0,3,6]){
      drum(fixed,iron,x+side*offset,.01,z,.34,.018,.34,8);
      drum(fixed,brass,x+side*offset,.02,z,.23,.018,.23,8);
    }
    for(const offset of [-2,2]){
      const hatch=group(fixed,side*19,0,z+offset);
      block(hatch,iron,0,.008,0,1.26,.018,1.66);
      for(let slot=-3;slot<=3;slot++)block(hatch,enamel,0,.026,slot*.2,1.04,.03,.115);
    }
  }
}

function bridge(fixed,z){
  for(let index=0;index<10;index++){
    block(fixed,plates[index%3],index-BANK+.5,-.11,z,.985,.22,HALF*2,.065);
  }
  for(const side of [-1,1]){
    const edge=z+side*(HALF-.24);
    block(fixed,iron,0,-.2,edge,10,.48,.46,.07);
    block(fixed,brass,0,.04,edge,10,.055,.25,.024);
    drum(fixed,copper,0,-.66,edge,.21,10).rotation.z=Math.PI/2;
    for(let index=-4.5;index<=4.5;index++){
      drum(fixed,iron,index,.078,edge,.084,.055,.098,6);
      block(fixed,brass,index,-.52,edge,.15,.92,.53).rotation.z=index%2===.5?.45:-.45;
    }
    for(const sign of [-1,1]){
      const x=sign*(BANK-.05);
      block(fixed,iron,x,-.18,edge,1.46,.59,.92,.13);
      block(fixed,brass,x,.105,edge,1.14,.09,.65,.04);
      for(const offset of [-.32,.32])drum(fixed,copper,x+offset,.17,edge,.13,.09,.155,6);
      for(let mark=0;mark<3;mark++)block(fixed,ivory,sign*(3.36+mark*.41),.014,z+side*.58,.14,.02,1.4).rotation.y=-sign*side*.52;
    }
  }
}

function wall(root,fixed,side){
  const wall=group(fixed,side*BANK,-2.65,0),moving=group(root,side*BANK,-2.65,0);
  wall.rotation.y=moving.rotation.y=-side*Math.PI/2;
  for(const sign of [-1,1]){
    block(wall,iron,sign*3.77,-.15,.08,1.22,5.1,.4,.16);
    drum(wall,copper,sign*3.7,-.1,.49,.36,5.1);
    for(const height of [-2,-.7,1.36,2])drum(wall,brass,sign*3.7,height,.49,.43,.19);
    pipe(wall,brass,.118,[sign*4.31,-2,.38],[sign*4.31,1.45,.38],[sign*4,1.85,.38],[sign*2.6,1.85,.38],[sign*2.36,1.6,.38],[sign*2.36,.3,.38]);
    for(let link=0;link<9;link++){
      const chain=ring(wall,iron,sign*2.85,-1.14-link*.46,.5,.2,.056,10);
      chain.rotation.set(0,link%2?.98:0,0);chain.scale.y=1.52;
    }
  }
  for(const height of [2.25,-2.18,-2.68]) drum(wall,copper,0,height,.21,.19,9).rotation.z=Math.PI/2;
  drum(wall,shadow,-.5,0,.14,2.18,.25,2.18,32).rotation.x=Math.PI/2;
  ring(wall,copper,-.5,0,.32,2.06,.13,36).rotation.x=0;
  ring(wall,enamel,-.5,0,.33,1.54,.07).rotation.x=0;
  const first=wheel(moving,-.5,0,.59,1.8),second=wheel(moving,1.94,-.67,.64,.82,gold);
  const piston=drum(moving,brass,1.94,1.07,.5,.22,1.48);
  return phase=>{
    first.rotation.z=phase;second.rotation.z=-phase*2.2+.1;
    piston.position.y=1.07+.33*Math.cos(phase*4);
  };
}

function vent(root,fixed,{x,z,radius}){
  const grate=group(fixed,x,0,z);
  drum(grate,iron,0,.015,0,radius,.036,radius,48);
  ring(grate,brass,0,.049,0,radius-.11,.09,48);
  ring(grate,copper,0,.058,0,radius-.4,.092,48);
  const core=glowMaterial('#253045');
  drum(grate,core,0,.051,0,radius-.43,.016,radius-.43,48);
  for(let slot=-5;slot<=5;slot++){
    const length=2*Math.sqrt((radius-.44)**2-(slot*.39)**2);
    block(grate,iron,slot*.39,.095,0,.21,.11,length,.049);
    block(grate,copper,slot*.39,.151,0,.12,.01,length-.085);
  }
  for(let index=0;index<16;index++){
    const angle=turn*index/16;
    drum(grate,gold,(radius-.254)*Math.cos(angle),.085,(radius-.254)*Math.sin(angle),.075,.08,.091,6);
  }
  const meter=group(grate,0,.15,0);
  drum(meter,brass,0,.02,0,.67,.14,.74,24);
  drum(meter,ivory,0,.099,0,.55,.025,.55,24);
  for(let index=-4;index<=4;index++){
    const angle=index*.51;
    block(meter,index>2?ruby:iron,-Math.cos(angle)*.42,.122,Math.sin(angle)*.42,.115,.022,.037).rotation.y=angle;
  }
  const needle=group(root,x,.287,z);
  block(needle,ruby,-.17,0,0,.55,.04,.087);drum(needle,iron,0,.04,0,.105,.08);
  const signal=group(root,x,.36,z);
  const mat=glowMaterial('#ff3820',{transparent:true,opacity:.23,depthWrite:false});
  mesh(signal,new THREE.CircleGeometry(radius,48).rotateX(-Math.PI/2),mat,0,0,0);
  ring(signal,glowMaterial('#ff301e'),0,.015,0,radius-.067,.07,48);
  const dial=ring(signal,glowMaterial('#fffab3'),0,.03,0,radius-.16,.05,48);
  return (time,active,pressure,power)=>{
    signal.visible=active;
    mat.opacity=.24+.14*pressure+.06*Math.sin(11*time);
    dial.scale.setScalar(.12+.88*pressure);
    needle.rotation.y=active?-1.75+3.78*pressure+.08*Math.sin(50*time):-1.75+power*.15+.09*Math.cos(time*4);
    core.color.set(active?'#ff511c':'#21263a');
  };
}

export function platforms(root,fixed,pads){
  const random=mulberry32(7211);
  for(const {x,z,w,d,bridge:span} of decks){
    const height=span?.67:5.46;
    block(fixed,shadow,x,-height/2-.14,z,w,height,d,.1);
    block(fixed,copper,x,-height+.07,z,w+.05,.28,d+.05,.09);
    if(span)bridge(fixed,z);else bank(fixed,Math.sign(x),random);
  }
  const walls=[-1,1].map(side=>wall(root,fixed,side));
  const vents=pads.map(pad=>vent(root,fixed,pad));
  return (time,active,pressure,power,phase)=>{
    for(const move of walls)move(phase);
    vents.forEach((draw,index)=>draw(time,active.includes(index),pressure,power));
  };
}
