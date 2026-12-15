import { mulberry32 } from '../util.js';
import { texture, gradient, star, circle } from './paint.js';
import { MathUtils } from 'three';

function clouds(pen, random, horizon, size, colors) {
  const paint = gradient(pen.createLinearGradient(0,horizon-size,0,horizon+size),...colors);
  pen.fillStyle = paint;
  pen.beginPath();
  pen.moveTo(-200,1180);
  let left = -180;
  while (left < 2040) {
    const radius = size*(.28+random()*.74);
    const height = horizon+size*(random()*.32-.23)-Math.pow(Math.abs(left-960)/970,5)*size*2;
    pen.arc(left,height,radius,Math.PI,Math.PI*2);
    left += radius*1.13;
  }
  pen.lineTo(2180,1180);
  pen.closePath();
  pen.fill();
}

function tower(pen, left, base, scale) {
  pen.save();
  pen.translate(left,base);
  pen.scale(scale,scale);
  pen.fillStyle = '#7e83af';
  pen.fillRect(-21,-150,42,166);
  pen.fillRect(-27,-150,54,12);
  pen.beginPath();
  pen.moveTo(-39,-148);
  pen.quadraticCurveTo(-12,-177,0,-267);
  pen.quadraticCurveTo(12,-177,39,-148);
  pen.fill();
  pen.fillRect(-1,-282,2,42);
  pen.fillStyle='#fdab87';
  pen.beginPath(); pen.moveTo(0,-282); pen.lineTo(39,-275); pen.lineTo(0,-264); pen.fill();
  for (const offset of [-10,2]) {
    pen.fillStyle='#ffe7a8';
    pen.fillRect(offset,-126,6,14);
    pen.fillRect(offset,-86,6,14);
  }
  pen.restore();
}

export function cloudscape() {
  const random = mulberry32(893);
  return texture(1920,1080,pen=>{
    pen.fillStyle = gradient(pen.createLinearGradient(0,0,0,1010),'#5366a6','#77a8dc','#a7d7fc','#ffedcf','#f6c4ac');
    pen.fillRect(0,0,1920,1080);
    circle(pen,1500,678,762,gradient(pen.createRadialGradient(1500,678,0,1500,678,762),'#fff8cfeb','#ffda9844','#ffdb9e00'));
    for (let index=0;index<390;index++) {
      const left=random()*1920, top=random()*785;
      if (index%9===0) star(pen,left,top,3+random()*7,'#fff2aaae');
      else circle(pen,left,top,.9+random()*1.1,'#fffff59c');
    }
    for (const side of [-1,1]) {
      pen.save(); pen.translate(960,0); pen.scale(side,1);
      pen.strokeStyle = '#ffde9945'; pen.lineWidth=1.4;
      for (const lift of [0,17]) {
        pen.beginPath(); pen.moveTo(160,-35+lift); pen.bezierCurveTo(477,84+lift,698,29+lift,1010,364+lift); pen.stroke();
      }
      star(pen,548,91,12,'#fff4b8');
      pen.restore();
    }
    clouds(pen,random,846,116,['#fff6d9','#ffdbc4','#d1bbcd']);
    pen.globalAlpha=.53;
    for (const side of [-1,1]) {
      pen.save(); pen.translate(side===1?0:1920,side===1?0:60); pen.scale(side,1);
      pen.fillStyle='#7884ab';
      pen.fillRect(0,680,186,196);
      for (const [left,base,scale] of [[48,725,1.42],[105,772,1.08],[150,774,.86],[205,808,.69],[261,822,.57],[302,835,.79]]) tower(pen,left,base,scale);
      pen.restore();
    }
    pen.globalAlpha=1;
    clouds(pen,random,927,143,['#fffbed','#ffe4ca','#cfb6cd']);
    clouds(pen,random,1022,157,['#fff6da','#fcd2bf','#b099c2']);
    clouds(pen,random,1200,189,['#ffdec7','#ceaccb','#8c85b6']);
    pen.fillStyle=gradient(pen.createLinearGradient(0,900,0,1080),'#68528b00','#48356463');
    pen.fillRect(0,900,1920,180);
  });
}

export function flightClouds(passage) {
  const canvas = document.createElement('canvas');
  const pen = canvas.getContext('2d');
  const random = mulberry32(761);
  const mist = document.createElement('canvas');
  mist.width = 400;
  mist.height = 240;
  const brush = mist.getContext('2d');
  for (let index=0;index<22;index++) {
    const left = 86+random()*228;
    const top = 95+random()*44;
    const size = 38+random()*46;
    const tint = index<11 ? '#bdc9f8' : '#fffbeb';
    const fill = brush.createRadialGradient(left,top,0,left,top,size);
    circle(brush,left,top,size,gradient(fill,tint+'de',tint+'a8',tint+'33',tint+'00'));
  }
  const banks = Array.from({length:16},(_,index)=>({
    angle:Math.PI*2*(index+random()*.45)/16,
    size:.45+random()*.38, speed:.82+random()*.8,
  }));
  passage.append(canvas);
  function draw(progress) {
    const width = Math.min(1440,innerWidth);
    const height = Math.round(width*innerHeight/innerWidth);
    if (canvas.width!==width || canvas.height!==height) {
      canvas.width = width;
      canvas.height = height;
    }
    pen.clearRect(0,0,width,height);
    const alpha = MathUtils.smoothstep(progress,.26,.5)-MathUtils.smoothstep(progress,.5,.73);
    if (!alpha) return;
    pen.globalAlpha = alpha*.65;
    for (const {angle,size,speed} of banks) {
      const travel = speed*(progress-.5);
      const radius = .38+travel*1.3;
      const span = Math.min(width,height)*(size+travel);
      const left = width*(.5+Math.cos(angle)*radius);
      const top = height*(.5+Math.sin(angle)*radius);
      pen.drawImage(mist,left-span/2,top-span*.3,span,span*.6);
    }
    const sweep = (progress-.5)*5;
    const span = Math.max(width,height)*(.96+sweep*.22);
    const left = width*.5+span*sweep;
    const top = height*.5-span*sweep*.52;
    pen.globalAlpha = MathUtils.smoothstep(progress,.36,.48)-MathUtils.smoothstep(progress,.52,.64);
    pen.drawImage(mist,left-span*.61,top-span*.23,span,span*.6);
    pen.drawImage(mist,left-span*.31,top-span*.3,span*.83,span*.5);
  }
  return {draw,remove:()=>canvas.remove()};
}

export function circleOfLight() {
  return texture(512,512,pen=>{
    pen.translate(256,256);
    circle(pen,0,0,256,gradient(pen.createRadialGradient(0,0,111,0,0,256),'#fff9baf2','#ffcf5d92','#ffc84900'));
    pen.strokeStyle='#ffeda6'; pen.lineWidth=2.3;
    for (const radius of [185,196,217]) {
      pen.beginPath(); pen.arc(0,0,radius,0,Math.PI*2); pen.stroke();
    }
    for (let index=0;index<72;index++) {
      pen.rotate(Math.PI/36);
      if (index%9===0) star(pen,0,217,21,'#fff8c3');
      else if (index%3===0) star(pen,0,206,9,'#fff6c0');
      else { pen.fillStyle='#ffe595'; pen.fillRect(-1,202,2,7); }
    }
  });
}
