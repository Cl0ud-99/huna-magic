import * as THREE from 'three';
import { clay, glowMaterial, mergeStatic, mulberry32 } from '../../util.js';
import { END, DEPTH } from '../workshop.js';
import { group, mesh, block, drum, globe, ring, pipe, wheel, turn, iron, shadow, brass, copper, gold, ivory, ruby, ice, enamel, glass, glow, foam } from './parts.js';

function machine(root,fixed,side,heat,lights){
  const alchemy=side<0;
  const tower=group(fixed,side*(END+4),-4.6,side*5);
  const motion=group(root,tower.position.x,tower.position.y,tower.position.z);
  motion.rotation.y=tower.rotation.y=-side*Math.PI/2;
  drum(tower,iron,0,-1,0,2.55,5.5,1.98);
  drum(tower,alchemy?enamel:ruby,0,2,0,2.15,4.2,2.38);
  for(const height of [-1,.2,1,3.7,4.1])ring(tower,brass,0,height,0,height>2?2.15:2.38,.138);
  for(const sign of [-1,1]){
    const offset=sign*3.08;
    pipe(tower,copper,.33,[sign*1.7,2.5,0],[offset,2.5,0],[offset*1.1,1.7,.35],[offset*1.1,-1.7,.35],[offset*1.25,-2.4,1],[offset*1.25,-2.4,4]);
    for(const height of [1.3,-1.4])drum(tower,brass,offset*1.1,height,.35,.4,.22);
    globe(tower,lights,sign*1.49,4.18,1.49,.23);
  }
  const flywheel=wheel(motion,0,1.72,2.42,1.52);
  const bubbles=[];
  if(alchemy){
    globe(tower,glass,0,5.4,0,2.02);
    globe(tower,ice,0,4.85,0,1.79).scale.y=.63;
    for(let index=0;index<7;index++){
      bubbles.push(globe(motion,index%2?foam:ice,Math.cos(index*2.4),5,Math.sin(index*2.4),.11+index*.012));
    }
    drum(tower,brass,0,7.17,0,.68,.44,.97);
    pipe(tower,copper,.28,[0,7.3,0],[0,8.2,0],[1,8.59,0],[2.8,8.31,0],[3.06,7.42,0],[3.06,2.6,0]);
    for(let index=0;index<5;index++)ring(tower,gold,3.06,4.68+index*.49,0,.57,.13).rotation.z=.17;
  }else{
    globe(tower,copper,0,4,0,2.17).scale.y=.73;
    for(const sign of [-1,1]){
      drum(tower,shadow,sign*.86,5.51,0,.49,1.35,.58);
      drum(tower,copper,sign*.86,6.23,0,.72,.41,.54);
      ring(tower,gold,sign*.86,6.46,0,.69,.076);
      block(tower,gold,sign*.74,4.73,1.87,1.04,.2,.27,.08).rotation.z=sign*.26;
    }
    block(tower,shadow,0,3.57,2.13,2.27,1.04,.29,.14);
    for(let bar=-3;bar<=3;bar++)block(tower,heat,bar*.28,3.57,2.29,.155,.66,.09,.044);
  }
  const puffs=[];
  for(let index=0;index<6;index++)puffs.push(globe(motion,ivory,0,0,0,.42));
  return (time,power,phase)=>{
    flywheel.rotation.z=-phase;
    bubbles.forEach((bubble,index)=>{bubble.position.y=5.32+((phase+index*.56)%1.37);});
    puffs.forEach((puff,index)=>{
      const age=(time*.19+phase*.22+index/6)%1;
      puff.position.set((alchemy?0:index%2?.86:-.86)+age*1.27,(alchemy?8.62:6.48)+age*3.67,age*.5);
      puff.scale.setScalar(Math.sin(Math.PI*age)*(power<2?.4:1.32+age*.6));
    });
  };
}

function skyline(root){
  const city=group(root),random=mulberry32(6621);
  const distant=clay('#736083'),wall=clay('#47536f'),windows=glowMaterial('#f7ba82');
  for(let index=0;index<26;index++){
    const angle=turn*index/26,dist=29+random()*12;
    const tower=group(city,Math.sin(angle)*dist,-16-random()*11,Math.cos(angle)*dist);
    tower.rotation.y=angle;
    const size=1.4+random()*2.2;
    drum(tower,wall,0,-4,0,size,8,size*.7,8);
    drum(tower,distant,0,0,0,size*1.03,.5,size*1.03,8);
    for(let chimney=-1;chimney<=1;chimney++){
      const height=1.6+random()*4;
      drum(tower,distant,chimney*size*.54,height/2,0,.34,height,.51,8);
      drum(tower,wall,chimney*size*.54,height,0,.51,.38,.45,8);
      drum(tower,windows,chimney*size*.54,height-.55,0,.39,.12,.39,8);
    }
    for(let row=0;row<3;row++)block(tower,windows,0,-1.1-row*.72,-size*.91,size*.61,.21,.08);
  }
  mergeStatic(city,{cast:false,receive:false});
  const clouds=group(root),mist=clay('#988eae'),shade=clay('#736d95');
  for(let index=0;index<32;index++){
    const angle=turn*index/32,dist=8+random()*20;
    const cloud=group(clouds,Math.sin(angle)*dist,-16-random()*10,Math.cos(angle)*dist);
    for(let puff=-2;puff<=2;puff++){
      const part=mesh(cloud,new THREE.IcosahedronGeometry(1,1),index%2?mist:shade,puff*1.75,random(),random());
      part.scale.set(2.4,1.15+random(),2.2);
    }
  }
  mergeStatic(clouds,{cast:false,receive:false});
  const ship=group(root);
  globe(ship,ruby,0,0,0,1.28).scale.x=2.31;
  for(const offset of [-1.5,0,1.5])ring(ship,gold,offset,0,0,offset?1.09:1.26,.074).rotation.z=Math.PI/2;
  block(ship,iron,0,-1.62,0,2.29,.54,.89,.23);
  block(ship,glow,0,-1.64,.44,1.34,.21,.06);
  block(ship,ivory,-2.62,.31,0,.57,1.76,.21,.08).rotation.z=.39;
  mergeStatic(ship,{cast:false});
  return time=>{
    clouds.position.x=Math.sin(time*.065)*3.5;
    clouds.position.z=Math.sin(time*.043)*2;
    ship.position.set(31*Math.sin(time*.036),-8+Math.sin(time*.72),-(DEPTH+9)*Math.cos(time*.036));
    ship.rotation.y=-time*.036;
  };
}

export function factory(root){
  const staticParts=group(root),heat=glowMaterial('#fe8116'),lights=glowMaterial('#ffc643');
  const machines=[-1,1].map(side=>machine(root,staticParts,side,heat,lights));
  const sky=skyline(root);
  mergeStatic(staticParts,{cast:false});
  return (time,power,phase)=>{
    heat.color.set(power<3?'#823929':power<5?'#ff7e18':'#ffe172');
    lights.color.set(power>=5&&Math.sin(phase*9)>0?'#ff3320':'#ffda72');
    for(const draw of machines)draw(time,power,phase);
    sky(time);
  };
}
