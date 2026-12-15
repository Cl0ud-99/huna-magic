import * as THREE from 'three';

export function texture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function gradient(fill, ...colors) {
  colors.forEach((color,index)=>fill.addColorStop(index/(colors.length-1),color));
  return fill;
}

export function star(pen, x, y, radius, color) {
  pen.save();
  pen.translate(x,y);
  pen.fillStyle = color;
  pen.beginPath(); pen.moveTo(0,-radius);
  for (let point=0; point<4; point++) {
    pen.quadraticCurveTo(radius*.12,-radius*.12,radius,0);
    pen.rotate(Math.PI/2);
  }
  pen.fill(); pen.restore();
}

export function circle(pen, x, y, radius, color) {
  pen.beginPath(); pen.arc(x,y,radius,0,Math.PI*2);
  pen.fillStyle = color; pen.fill();
}

export function windows() {
  return texture(480,800,pen=>{
    pen.beginPath(); pen.arc(240,241,237,Math.PI,Math.PI*2); pen.lineTo(477,800); pen.lineTo(3,800); pen.closePath();
    pen.fillStyle = gradient(pen.createLinearGradient(0,0,0,620),'#6bafda','#a4dcf2','#ffefc4');
    pen.fill(); pen.clip();
    for (let index=0; index<26; index++) {
      const left = index*117%530;
      const top = 380+Math.sin(index*4)*142+index*8;
      const radius = 16+index%5*13;
      pen.fillStyle = gradient(pen.createLinearGradient(0,top-radius,0,top+radius),'#fffde7','#fffae995','#fffffa00');
      pen.beginPath(); pen.ellipse(left,top,radius*1.6,radius,0,0,7); pen.fill();
    }
    for (const [left,top,width] of [[31,360,54],[84,450,34],[354,462,49],[402,346,68],[468,395,51]]) {
      pen.fillStyle='#85afc79c'; pen.fillRect(left,top,width,480);
      pen.beginPath(); pen.moveTo(left-6,top); pen.lineTo(left+width/2,top-width*1.9); pen.lineTo(left+width+6,top); pen.fill();
      pen.fillRect(left+width/2,top-width*1.9-16,2,25);
      for (let index=1; index<=3; index++) {
        pen.fillStyle='#fffce2'; pen.fillRect(left+width*index/4-2,top+13,5,14);
      }
    }
    for (const [color, width] of [['#60433e',17],['#ae7850',10],['#ffdf8a',3]]) {
      pen.strokeStyle=color; pen.lineWidth=width;
      pen.beginPath(); pen.arc(240,241,226,Math.PI,Math.PI*2); pen.lineTo(466,800); pen.lineTo(14,800); pen.closePath(); pen.stroke();
      pen.beginPath(); pen.arc(240,241,195,Math.PI,Math.PI*2); pen.lineTo(435,800); pen.moveTo(45,241); pen.lineTo(45,800); pen.stroke();
      pen.beginPath(); pen.moveTo(240,48); pen.lineTo(240,800); pen.moveTo(14,241); pen.lineTo(466,241); pen.stroke();
      pen.beginPath(); pen.arc(45,241,195,-Math.PI/3,0); pen.arc(435,241,195,Math.PI,4*Math.PI/3); pen.stroke();
    }
    star(pen,240,241,51,'#c18442');
    star(pen,240,241,31,'#fff9c9');
  });
}

export function mural() {
  return texture(1536,576,pen=>{
    pen.fillStyle = gradient(pen.createLinearGradient(0,0,0,576),'#45558b','#597cb1','#789ace','#625e99');
    pen.fillRect(0,0,1536,576);
    for (let index=0; index<180; index++) {
      pen.fillStyle = index%3 ? '#91ded803' : '#14213704';
      pen.beginPath(); pen.ellipse(index*349%1536,index*193%576,155,8,Math.sin(index)*.25,0,7); pen.fill();
    }
    pen.translate(768,168);
    pen.lineWidth=2;
    for (const [wide,high,tilt,color] of [[740,102,.12,'#a5dedb72'],[775,107,-.13,'#ffd98f9c'],[365,123,-.13,'#94ddd762'],[120,120,0,'#ffe3a3a8'],[130,130,0,'#efbf6a50']]) {
      pen.strokeStyle=color; pen.beginPath(); pen.ellipse(0,0,wide,high,tilt,0,7); pen.stroke();
    }
    pen.save();
    for (let tick=0; tick<72; tick++) {
      pen.rotate(Math.PI/36);
      pen.fillStyle=tick%3?'#efc7778c':'#ffe492cc';
      pen.fillRect(-1,124,2,tick%3 ? 6 : 22);
      if (tick%9===0) star(pen,0,145,13,'#ffdda2');
    }
    pen.restore();
    for (let index=0; index<84; index++) {
      const left=(index*389)%1490-745, top=(index*169)%440-120;
      circle(pen,left,top,index%4*.43+.7,'#c4f9e5ad');
      if (index%7===0) star(pen,left,top,8,'#fff7c1');
    }
    for (const side of [-1,1]) {
      pen.save(); pen.scale(side,1);
      pen.strokeStyle='#ffebb178'; pen.lineWidth=1.6;
      pen.beginPath(); pen.moveTo(186,35); pen.lineTo(261,-14); pen.lineTo(339,8); pen.lineTo(426,-47); pen.lineTo(478,-38); pen.stroke();
      for (const [left,top,size] of [[186,35,18],[261,-14,7],[339,8,12],[426,-47,20],[478,-38,8],[536,108,14],[244,178,10]]) {
        pen.shadowColor='#ffd77e'; pen.shadowBlur=15; star(pen,left,top,size,'#fff3ba');
      }
      pen.restore();
    }
    pen.fillStyle='#ffe4a7';
    pen.beginPath(); pen.arc(-500,58,31,-1.42,2.3); pen.arc(-513,52,30.2,1.83,-.95,true); pen.fill();
    circle(pen,493,40,21,'#90d4cb');
    pen.strokeStyle='#ffe3ab'; pen.lineWidth=4;
    pen.beginPath(); pen.ellipse(493,40,42,8,-.48,0,Math.PI*2); pen.stroke();
  });
}

export function dial() {
  return texture(384,384,pen=>{
    pen.translate(192,192);
    for (const [radius,color] of [[191,'#643734'],[183,'#d19347'],[175,'#ffecaa'],[167,'#87553d'],[156,'#183842'],[149,'#fbe8b5']]) {
      circle(pen,0,0,radius,color);
    }
    circle(pen,0,0,106,gradient(pen.createRadialGradient(0,0,0,0,0,106),'#f1b655','#fae2a1','#f3c97c'));
    for (let tick=0; tick<60; tick++) {
      pen.rotate(Math.PI/30);
      pen.fillStyle='#723733';
      if (tick%5) pen.fillRect(-1,-146,2,9);
      else star(pen,0,-127,15,'#713930');
      if (tick%15===0) star(pen,0,-174,17,'#fffbcd');
    }
    star(pen,0,0,111,'#fff0b1');
    pen.fillStyle='#361c2c'; pen.rotate(-1.04); pen.fillRect(-10,-91,20,106);
    pen.rotate(2); pen.fillRect(-6,-128,12,144);
    circle(pen,0,0,20,'#824130'); circle(pen,0,0,11,'#ffeca8');
  });
}

export function wood() {
  return texture(1024,512,pen=>{
    pen.fillStyle=gradient(pen.createLinearGradient(0,0,0,512),'#623337','#bd7750','#a05a40','#8c4837','#562e32');
    pen.fillRect(0,0,1024,512);
    for (let index=0; index<440; index++) {
      const left = index*353%1536-512, top = index*241%512;
      const wave = Math.sin(index*8)*15;
      pen.fillStyle = index%3 ? '#551c1917' : '#ffd28428';
      pen.beginPath(); pen.moveTo(left,top);
      pen.bezierCurveTo(left+150,top+wave,left+250,top-wave,left+576,top);
      pen.quadraticCurveTo(left+240,top+index%5,left,top); pen.fill();
    }
    for (const [top,height,tint] of [[0,35,'#3417258c'],[35,6,'#ffd49b77'],[46,7,'#421e29bd'],[441,11,'#442131a6'],[452,6,'#ef9f6282']]) {
      pen.fillStyle=tint; pen.fillRect(0,top,1024,height);
    }
    const shade=gradient(pen.createLinearGradient(0,0,54,0),'#260d207a','#58243018','#6c333100');
    for (let side=0; side<2; side++) {
      pen.fillStyle=shade; pen.fillRect(0,0,54,512);
      pen.fillStyle='#ffca7961'; pen.fillRect(6,0,4,512);
      pen.translate(1024,0); pen.scale(-1,1);
    }
  });
}
