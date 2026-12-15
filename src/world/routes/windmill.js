import { Color, DoubleSide, InstancedMesh, MeshStandardMaterial, Object3D } from 'three';
import { ball, block, band, drum, hoop } from '../../entities/clayParts.js';
import { mulberry32 } from '../../util.js';
import { flowerHead, flowerStem, grassClump, meadowColor, windy } from '../foliage.js';
import { terrain, lanes } from './terrain.js';

const wood='#803c27',honey='#c27a3e',plaster='#fff0c9',red='#cd3725',gold='#ffbf35',iron='#244658';
const sides=[-1,1];

export function mill(east,south){
  const parts=[
    [drum(1.94,2.12,.5,20),wood,0,.25],[drum(1.3,1.91,4.13,20),plaster,0,2.5],
    [drum(1.87,1.72,.3,20),wood,0,4.42],[drum(1.32,2.04,.7,20),'#a42224',0,4.87],
    [drum(.22,1.58,1.39,20),red,0,5.8],[ball(.29),gold,0,6.56],
    [band(1.87,.11,20),honey,0,.61],[band(1.48,.13,20),honey,0,3.34],
    [block(1.12,1.44,.32),wood,0,.86,1.77],[drum(.56,.56,.32,20).rotateX(Math.PI/2),wood,0,1.55,1.77],
    [block(.88,1.27,.08),honey,0,.88,1.94],[ball(.08),gold,.26,1,2.02],
    [drum(.36,.36,.88,12).rotateX(Math.PI/2),iron,0,4.6,1.78],
  ];
  for(const height of [.5,1.35])parts.push([block(.92,.1,.06),wood,0,height,2]);
  for(let index=0;index<10;index++){
    const angle=index*Math.PI/5;
    const facing=(shape,height,radius,tint)=>parts.push([shape.rotateY(angle),tint,radius*Math.sin(angle),height,radius*Math.cos(angle)]);
    facing(block(.13,1.16,.13),3.87,1.44,wood);
    facing(block(.63,.72,.14),2.72,1.59,wood);
    facing(block(.47,.56,.12),2.72,1.67,'#78d8d3');
    facing(block(.075,.57,.04),2.72,1.74,wood);
    facing(block(.59,.08,.04),2.72,1.74,wood);
    facing(block(.84,.13,.33),2.32,1.65,honey);
    facing(block(.11,1.98,.1).rotateX(-.75),5.82,.93,'#ed6538');
  }
  return parts.map(([shape,tint,offset,height,depth=0])=>[shape,tint,east+offset,height,south+depth]);
}

export function sails(){
  const parts=[[ball(.59,.59,.39),wood],[hoop(.47,.083,20),gold,0,0,.29],[ball(.33),gold,0,0,.35]];
  for(let index=0;index<4;index++){
    const angle=index*Math.PI/2;
    const slat=(width,length,offset,depth,tint,shift=0)=>{
      const shape=block(width,length,.105).translate(shift,offset,depth).rotateZ(angle);
      parts.push([shape,tint]);
    };
    slat(.22,3.98,2,0,wood);
    slat(.93,2.7,2.54,-.04,plaster,.3);
    slat(.93,.49,3.54,.04,red,.3);
    slat(.11,2.8,2.54,.076,honey,.76);
    for(let rung=0;rung<6;rung++)slat(1.07,.074,1.2+rung*.54,.13,wood,.29);
  }
  return parts;
}

function plantBed(root,geometry,sites,color){
  const material=windy(new MeshStandardMaterial({side:DoubleSide,vertexColors:true,roughness:.9}),.16);
  const bed=new InstancedMesh(geometry.clone(),material,sites.length);
  const pose=new Object3D();
  sites.forEach(({east,south,scale,angle,tint},index)=>{
    pose.position.set(east,0,south);pose.rotation.y=angle;pose.scale.setScalar(scale);pose.updateMatrix();
    bed.setMatrixAt(index,pose.matrix);bed.setColorAt(index,color??tint);
  });
  material.addEventListener('dispose',()=>bed.dispose());
  bed.receiveShadow=true;root.add(bed);
}

export function flowers(root,preview){
  const random=mulberry32(5191),field=terrain(5),blooms=[],tufts=[],garden=[];
  const clear=(east,south)=>field.ground(east,south)===0&&!lanes.some(lane=>{
    const deltaX=east-lane.x,deltaZ=south-lane.z;
    return Math.abs(deltaX*lane.dz-deltaZ*lane.dx)<2.43&&Math.abs(deltaX*lane.dx+deltaZ*lane.dz)<6.6;
  });
  for(let patch=0;patch<180;patch++){
    const centerX=random()*53-26.5,centerZ=random()*39-21.6;
    const border=Math.abs(centerX)>22.4||centerZ<-17||centerZ>15.5||field.ground(centerX*.83,centerZ+2)!==0;
    if(!clear(centerX,centerZ))continue;
    const tint=new Color(['#fffaf1','#ffcd38','#fff3de','#ff897d','#cbb8ff'][patch%5]);
    for(let index=0;index<(border?26:9);index++){
      const east=centerX+random()*2.7-1.35,south=centerZ+random()*2.7-1.35;
      if(!clear(east,south))continue;
      const angle=random()*Math.PI*2;
      if(index%4===0)blooms.push({east,south,angle,scale:(border?2.9:1.57)*(.65+random()*.68),tint});
      else tufts.push({east,south,angle,scale:.57+random()*(border?1.35:.47),tint:meadowColor(new Color(),east,south).multiplyScalar(.72)});
    }
  }
  if(!preview)plantBed(root,grassClump(),tufts);
  plantBed(root,flowerStem(),blooms,new Color('#47833a'));plantBed(root,flowerHead(),blooms);
  for(const side of sides){
    for(const [east,south] of [[25.3,14],[25,4],[12.4,9],[13,-20],[17.7,-16],[4.45,-20.6],[6,-4.53]]){
      for(let index=0;index<7;index++){
        const size=.45+random()*.57;
        garden.push([ball(size,size*.87,size),['#307e4c','#66aa3f','#87bb46'][index%3],side*(east+random()*1.8-.9),.18,south+random()*2.4-1.2]);
      }
    }
    for(const [east,south] of [[26.8,6.4],[11.2,14.1],[26.8,.7]]){
      for(let post=0;post<3;post++){
        const depth=south+post*1.56;
        garden.push([block(.26,1.1,.28),honey,east*side,.54,depth],[drum(.12,.24,.18,4),plaster,east*side,1.14,depth]);
      }
      for(const height of [.4,.87])garden.push([block(.19,.18,3.36),plaster,(east-.09)*side,height,south+1.56]);
    }
  }
  return garden;
}

export function windLane(){
  const parts=[[block(4,.05,11),'#197f89',0,.03],[block(3.48,.035,10.9),'#28adaa',0,.061],
    [drum(.57,.87,.53,20),gold,0,.64,5.5],[ball(.59,.7,.59),gold,0,1.01,5.5],
    [band(.84,.1,20),'#c07123',0,.39,5.5],[band(.59,.057,20),plaster,0,.99,5.5],
    [ball(.23),iron,0,.22,5.5],[hoop(.23,.084),honey,0,1.79,5.5],
    [drum(.22,.39,.38),iron,1.96,.19,-5],[drum(.065,.09,2.31),wood,1.96,1.18,-5],
    [ball(.16),gold,1.96,2.35,-5],[block(.11,.82,1.42),red,1.96,1.79,-4.29],
    [block(.13,.86,.24),plaster,1.96,1.79,-4.65]];
  for(const side of sides){
    parts.push([block(.1,.05,11),plaster,side*1.97,.07]);
    for(let index=0;index<11;index++)parts.push([block(.12,.042,.46),gold,side*1.8,.081,index-5]);
    for(const south of [-3,0,3]){
      parts.push([block(.5,.04,1.92).rotateY(-side*.83),'#146e7b',side*.63,.106,south-.22],
        [block(.44,.04,1.93).rotateY(-side*.83),plaster,side*.63,.15,south]);
    }
  }
  return parts;
}
