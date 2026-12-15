import { Group, Mesh, MeshStandardMaterial, Shape, ExtrudeGeometry, Vector2, SphereGeometry } from 'three';
import { ball, block, band, drum, painted, pipe } from '../../entities/clayParts.js';
import { star } from '../../entities/enemyDetails.js';
import { paintSurface } from './surfaces.js';
import { flowers, mill, sails, windLane } from './windmill.js';
import { binding, inkpot } from './library.js';
import { outlines, mushrooms, pens, lanes } from './terrain.js';
import { decks } from '../workshop.js';
import { outline as observatory } from '../starDisc.js';

const gold='#ffc453',cream='#fff1c4',ink='#45345e',mint='#54dfcc',red='#e4523b';
const sides=[-1,1];
const stripes={
  4:[[-.22,.44,gold],[-.89,.18,cream],[-1.72,.61,ink],[-2.42,.23,gold]],
  5:[[-.29,.55,'#539041'],[-.71,.39,'#3e743a'],[-2.16,.35,'#5b4139']],
  6:[[-.13,.24,gold],[-.56,.08,'#d1a364'],[-1.25,.08,'#d1a364'],[-1.87,.18,gold],[-2.27,.66,'#622248'],[-2.54,.1,gold]],
};
function batch(root,name,parts,x=0,y=0,z=0){
  const mesh=new Mesh(painted(parts),new MeshStandardMaterial({vertexColors:true,roughness:.75}));
  mesh.castShadow=['bumper','paddle','windmill','meadow','quill'].includes(name);
  mesh.name=name;mesh.position.set(x,y,z);mesh.receiveShadow=true;root.add(mesh);return mesh;
}
function deck(root,points,color,edge,floor,preview){
  const shape=new Shape(points.map(([east,south])=>new Vector2(east,-south)));
  const slab=new ExtrudeGeometry(shape,{depth:2.6,bevelEnabled:false}).rotateX(-Math.PI/2);
  const materials=[color,edge].map(tint=>new MeshStandardMaterial({color:tint,roughness:.85}));
  if(floor)paintSurface(materials[0],floor,preview);
  const mesh=new Mesh(slab,materials);
  mesh.name='deck';mesh.position.y=-2.6;mesh.receiveShadow=true;root.add(mesh);
  const trim=[];
  points.forEach(([east,south],index)=>{
    const [endX,endZ]=points[(index+1)%points.length];
    const length=Math.hypot(endX-east,endZ-south),angle=-Math.atan2(endZ-south,endX-east);
    for(const [height,depth,tint] of stripes[floor]??[[-.24,.58,gold],[-1.95,.18,cream]]){
      trim.push([block(length+.16,depth,.32).rotateY(angle),tint,(endX+east)/2,height,(endZ+south)/2]);
    }
    if(floor===5){
      for(let step=0;step<length;step+=1.15){
        const fraction=step/length,drop=.63+Math.cos(step*2)*.32;
        trim.push([drum(.54,.12,drop,6).rotateY(angle),step%2<1?'#568d38':'#438239',
          east+(endX-east)*fraction,-.09-drop/2,south+(endZ-south)*fraction]);
      }
    }
  });
  batch(root,'gilt-edges',trim);
}
function bumper(){
  const spring=Array.from({length:37},(_,index)=>[.95*Math.sin(index*.44),.24+index*.027,.95*Math.cos(index*.44)]);
  const parts=[[drum(1.62,1.8,.27,24),ink,0,.14],[band(1.62,.1,24),gold,0,.24],
    [drum(.71,.82,1.13),ink,0,.76],[pipe(.105,spring),gold],
    [drum(1.78,1.54,.34,24),'#961833',0,1.18],[band(1.73,.12,24),cream,0,1.32],
    [new SphereGeometry(1,24,12).scale(1.87,1.23,1.87),'#d31d32',0,1.58],
    [ball(.53,.14,.53),cream,0,2.76]];
  for(let index=0;index<7;index++){
    const angle=index*Math.PI*2/7;
    parts.push([ball(.32,.105,.36).rotateX(.57).rotateY(angle),cream,1.19*Math.sin(angle),2.52,1.19*Math.cos(angle)]);
  }
  return parts;
}
function table(root,preview){
  deck(root,outlines[4],'#ec995d','#a34345',4,preview);
  const rails=[[block(50,.88,.69),red,0,.4,-20],[block(50,.1,.32),gold,0,.87,-20],
    [block(17.7,.12,1.89),ink,0,.08,-18.55],[block(17.1,.05,1.58),'#722342',0,.15,-18.55]];
  for(const side of sides){
    const angle=-side*Math.atan(.34375);
    for(let index=0;index<16;index++){
      const south=-18.75+index*2.5,east=side*(18.125-.34375*south);
      rails.push([drum(.42,.53,.38,12),ink,east,.9,south],[band(.38,.08),gold,east,1.08,south],
        [ball(.34,.31,.34),index%2?cream:mint,east,1.16,south]);
    }
    rails.push([block(.75,.88,42.3).rotateY(angle),red,side*18.125,.4,0],
      [block(.29,.12,42.3).rotateY(angle),gold,side*18.125,.87,0],
      [block(8.55,.86,.66),red,side*7,.4,19.9],[block(8.55,.09,.3),gold,side*7,.86,19.9]);
    for(const [east,south] of [[25,-20],[11.25,20],[2.7,20]]){
      rails.push([drum(.62,.67,1.27,12),ink,side*east,.56,south],[band(.59,.11),gold,side*east,1.17,south],
        [ball(.49,.26,.49),red,side*east,1.27,south],[star(.35,.05).rotateX(-Math.PI/2),cream,side*east,1.55,south]);
    }
    for(let index=0;index<6;index++){
      const east=side*(10.4+index*2.48);
      rails.push([block(2.42,.18,1.35).rotateX(.2),index%2?cream:red,east,.86,-19.92],
        [ball(1.2,.35,.5),index%2?cream:red,east,.68,-19.27]);
    }
  }
  const lights=Array.from({length:6},(_,index)=>{
    const east=index*3-7.5;
    rails.push([drum(.88,.94,.28,20),ink,east,.26,-18.6],[band(.78,.082,20),gold,east,.42,-18.6]);
    return batch(root,'score',[[ball(.67,.28,.67),'#264559'],[star(.48,.035).rotateX(-Math.PI/2),'#83abc2',0,.29]],east,.42,-18.6);
  });
  batch(root,'rail',rails);
  const gate=batch(root,'gate',[[block(5.6,.8,.65),mint],[block(5.6,.09,.21),cream,0,.43]],0,.4,19.9);
  const caps=mushrooms.map(([east,south])=>batch(root,'bumper',bumper(),east,0,south));
  const paddles=sides.map(side=>batch(root,'paddle',[
    [block(6,.62,1.5),ink,-side*3,.38],[drum(.75,.75,.62,20),ink,-side*6,.38],
    [block(6,.38,1.22),mint,-side*3,.67],[drum(.61,.61,.38,20),mint,-side*6,.67],
    [block(3.65,.06,.2),cream,-side*3.1,.88],[star(.46,.06).rotateX(-Math.PI/2),cream,-side*5.71,.89],
    [drum(1,1.12,.96,16),ink,0,.48],[band(.84,.13,20),gold,0,.99],[drum(.62,.62,.19,6),red,0,1.03],
    [block(.72,.06,.12).rotateY(.72),ink,0,1.13],
  ],side*10,0,14));
  return {caps,gate,paddles,lights};
}
function valley(root,preview){
  deck(root,outlines[5],'#9ccc66','#806143',5,preview);
  const garden=flowers(root,preview),rotors=[];
  for(const [east,south] of [[-24,-3],[0,-19],[24,-3]]){
    garden.push(...mill(east,south));
    rotors.push(batch(root,'windmill',sails(),east,4.6,south+2.08));
  }
  batch(root,'meadow',garden);
  const winds=lanes.map(lane=>{
    const mesh=batch(root,'tailwind',windLane(),lane.x,0,lane.z);
    mesh.rotation.y=Math.atan2(lane.dx,lane.dz);return mesh;
  });
  return {rotors,winds};
}
function book(root,preview){
  deck(root,outlines[6],'#ffdfac','#ffe1aa',6,preview);
  batch(root,'binding',binding());
  const quills=pens.map(([east,south])=>batch(root,'quill',inkpot(Math.sign(east)),east,0,south));
  return {quills};
}

export function buildRouteMap(floor,preview=false){
  const root=new Group();root.name=`map-${floor}`;
  return {root,...({4:table,5:valley,6:book}[floor](root,preview))};
}
export function miniature(floor){
  if(floor>=4){
    const model=buildRouteMap(floor,true);
    model.paddles?.forEach((paddle,index)=>{paddle.rotation.y=index ? .4 : -.4;});
    return model.root;
  }
  const root=new Group(),parts=[];
  if(floor===1){
    parts.push([drum(21,19,4,8),'#a78572',0,-2],[drum(21,21,.6,8),'#dbccb3'],[drum(17,17,.42,6),'#8ac759',0,.42],
      [drum(5,5,.7,20),'#54cfdc',0,.85],[band(5,.46,20),cream,0,1.2],[drum(1.1,2.1,4),cream,0,2],[ball(1.5),gold,0,4.5]);
    [red,mint,'#8976bf',gold].forEach((tint,index)=>{
      const angle=index*Math.PI/2;
      parts.push([drum(.5,2.1,4.5,5),tint,12*Math.sin(angle),2.6,12*Math.cos(angle)]);
    });
  }else if(floor===2){
    for(const deck of decks)parts.push([block(deck.w,2.4,deck.d),deck.bridge?gold:'#a67450',deck.x,-1.2,deck.z]);
    for(const side of sides){
      parts.push([drum(3,3,5),'#24877c',side*14,2.5],[ball(3,2,3),gold,side*14,5]);
      for(const end of sides)parts.push([drum(1.6,2,7),'#bf6945',side*20,3.5,12*end],[band(1.8,.42),gold,side*20,6,12*end]);
    }
    root.rotation.y=-Math.PI/2;
  }else{
    deck(root,observatory,'#51469b',ink);
    parts.push([band(8,.52,32),gold,0,.28],[star(6,.22).rotateX(-Math.PI/2),cream,0,.35]);
    for(const side of sides)for(const [east,south] of [[22*side,0],[0,22*side]]){
      parts.push([band(4,.5),mint,east,.3,south],[star(3,.4).rotateX(-Math.PI/2),gold,east,.65,south]);
    }
  }
  batch(root,'landmarks',parts);return root;
}
