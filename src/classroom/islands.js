import * as THREE from 'three';
import { ball, band, block, drum, painted } from '../entities/clayParts.js';
import { miniature } from '../world/routes/models.js';
import { outlines } from '../world/routes/terrain.js';

const cream = '#fff1c1', gold = '#f6aa35', indigo = '#38396c', mint = '#57ffff';
const sides = [-1,1];

function terrace(parts) {
  parts.push([drum(19,11,5,8),'#86555e',0,-6],[drum(12,6,4,8),'#553e60',0,-10],
    [band(20,.34,8),gold,0,-2],[band(10,.25,32),'#ffffbc',0,.67],
    [drum(3.25,1.46,1.4,20),cream,0,3.1],[drum(2.93,3,.39,20),'#43d7f4',0,3.87],
    [drum(.34,.68,3.7),mint,0,5],[ball(.93),mint,0,7.25]);
  for (let index=0;index<16;index++) {
    const angle = index*Math.PI/8, east = Math.sin(angle), south = Math.cos(angle);
    const radius = index%2 ? 18.8 : 19.9;
    parts.push([drum(.63,.72,2.2,8),cream,radius*east,1.3,radius*south],
      [ball(.79),gold,radius*east,2.5,radius*south]);
    if (index%4===2) {
      parts.push([drum(1.1,1.4,3.5),'#916241',16*east,1.6,16*south],
        [ball(3.32,3.35,3.32),'#4caa62',16*east,5,16*south],
        [ball(2.11),'#9ed742',15*east+1,6.6,15*south]);
    } else if (index%2) {
      parts.push([ball(1.98,1.12,2.05),'#62b54a',15*east,1.03,15*south],
        [ball(.6),'#ffb16f',15*east,2.04,15*south]);
    }
  }
  for (const side of sides) {
    parts.push([block(5,.26,12),'#ffde9b',0,.56,side*11.5],[block(12,.24,5),'#ffde9b',side*11.5,.55]);
  }
}

function workshop(parts) {
  for (const side of sides) {
    const bank = side*14.65;
    parts.push([block(18.9,4,35.5),'#663b54',bank,-3.95],[block(19.5,.61,36.2),gold,bank,-2.22],
      [block(17.8,.4,34),'#bd7650',bank,.12],[band(5.4,.35,24),cream,bank,.42],
      [band(3.2,.5,16),gold,side*14,3.95],[drum(.55,1.65,3.35,8),mint,side*14,6.52]);
    for (let index=-3;index<=3;index++) {
      parts.push([block(1.12,.28,6.4),'#ffe6a3',index*1.42,.12,side*8],
        [block(.22,.14,33.82),'#9b563d',bank+index*2.3,.34]);
    }
    for (const end of sides) {
      const south = 12*end;
      parts.push([block(10,.86,.55),gold,0,.57,side*8+end*3.25],
        [block(18.5,.95,.65),gold,bank,.37,17.6*end],
        [drum(2.25,2.25,.8,12),cream,side*20,7.25,south],
        [drum(1.48,1.48,.86,12),indigo,side*20,7.33,south],
        [band(2.39,.4,12),gold,side*20,1,south],
        [drum(3.44,3.54,3,12),'#238483',side*11.4,1.84,south],
        [band(3.32,.37,12),gold,side*11.4,3.38,south],
        [ball(2.8,1.3,2.8),'#fd7036',side*11.4,3.31,south]);
    }
    parts.push([ball(1.5),cream,side*20,9.45,side*12],[ball(1.96),'#ffe2ca',side*20,11.87,side*11]);
  }
}

function observatory(parts) {
  parts.push([drum(9,4,6,16),indigo,0,-5],[band(9.5,.21,40),cream,0,.25],
    [ball(1.65),mint,0,1.5],[band(3.1,.24,24).rotateZ(.9),gold,0,2.86]);
  for (let index=0;index<4;index++) {
    const angle = index*Math.PI/2, east = Math.cos(angle), south = Math.sin(angle);
    parts.push([drum(5.7,2,5,8),indigo,east*22,-4.8,south*22],
      [band(5.1,.32,22),gold,east*22,.32,south*22]);
    for (const side of sides) {
      parts.push([block(8.7,.32,.42).rotateY(-angle),gold,13*east+side*south*3,.27,13*south+side*east*3]);
    }
    for (let tick=0;tick<4;tick++) {
      const spin = angle+tick*Math.PI/8;
      parts.push([ball(.45),cream,6.96*Math.sin(spin),.44,6.96*Math.cos(spin)]);
    }
    const left = 25*east-5*south, back = 25*south+5*east;
    parts.push([drum(.95,1.33,3.2,8),gold,left,1.63,back],[drum(1.56,1.43,.64,8),cream,left,3.11,back],
      [drum(0,1.46,3.86,5),mint,left,5.37,back]);
  }
}

function rim(parts,outline,depth,tint) {
  outline.forEach(([east,south],index)=>{
    const [right,back]=outline[(index+1)%outline.length];
    const length=Math.hypot(right-east,back-south);
    const angle=-Math.atan2(back-south,right-east);
    for (const [height,width,thickness,color] of [[-2.3-depth/2,.71,depth,tint],[-2.3-depth,.9,.47,gold]]) {
      parts.push([block(length+.52,thickness,width).rotateY(angle),color,(east+right)/2,height,(south+back)/2]);
    }
  });
}

function pinball(parts,model) {
  rim(parts,outlines[4],2.5,'#a13848');
  for (const child of model.children) {
    if (child.name==='bumper') child.scale.setScalar(1.44);
    if (child.name==='rail') child.scale.y=2.2;
    if (child.name==='paddle') child.scale.set(1.12,1.8,1.4);
  }
  parts.push([block(20,4.9,1.48),'#ac3d51',0,2.4,-20],[block(18,3.9,1.65),indigo,0,2.6,-20],
    [block(21,1,2.42),gold,0,5,-20]);
  for (const side of sides) {
    parts.push([drum(1.36,1.6,5.2),'#b52b48',side*23,2.6,-19],
      [ball(1.64),gold,side*23,5.7,-19],[ball(1.35),cream,side*10,5.2,-20]);
  }
  for (let index=-2;index<=2;index++) parts.push([ball(1.18),index%2?mint:gold,index*3.35,2.6,-18.86]);
}

function windmills(parts,model) {
  rim(parts,outlines[5],3.7,'#956039');
  for (const child of model.children) {
    if (child.name!=='windmill') continue;
    child.position.y=7.4;
    child.position.z+=1.12;
    child.rotation.z=.6;
    child.scale.setScalar(1.83);
    const {x:east,z:south}=child.position;
    parts.push([drum(2.24,2.76,7.54),cream,east,3.79,south-3],
      [drum(.12,3.28,3.48),'#dd4e42',east,9.1,south-3],
      [block(1.42,2.6,.33),indigo,east,1.33,south-.33]);
  }
  for (const side of sides) {
    for (const [east,south] of [[14,12],[23,15],[10,-19],[17,-14]]) {
      parts.push([drum(.25,2.34,5,7),'#278060',side*east,2.52,south],
        [drum(.05,1.95,4.52,7),'#7fb947',side*east,4.63,south]);
    }
  }
}

function library(parts,model) {
  rim(parts,outlines[6],1.7,'#92405d');
  for (const child of model.children) {
    if (child.name==='quill') child.scale.setScalar(1.83);
  }
  for (const side of sides) {
    for (const end of sides) {
      parts.push([block(1.64,.77,5.8),gold,side*21.57,.24,end*15.5],
        [block(5.65,.77,1.46).rotateY(-side*.266),gold,side*19.73,.24,end*18.16-.61],
        [ball(1.02,.58,1.02),indigo,side*21.56,.81,end*17.71]);
    }
  }
  parts.push([block(2.12,.24,23),'#d64960',1.52,.2,10.35],
    [block(2.42,.39,1.42),gold,1.52,.17,21.52]);
}

const enrich = {1:terrace,2:workshop,3:observatory,4:pinball,5:windmills,6:library};

export function island(id) {
  const model = miniature(id);
  if (enrich[id]) {
    const parts = [];
    enrich[id](parts,model);
    model.add(new THREE.Mesh(painted(parts),new THREE.MeshStandardMaterial({vertexColors:true})));
  }
  return model;
}
