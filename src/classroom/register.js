import * as THREE from 'three';
import { gradient, star, texture, circle } from './paint.js';

function feather() {
  return texture(256,640,pen=>{
    pen.fillStyle=gradient(pen.createLinearGradient(0,20,0,528),'#fffce3','#ffe3ab','#cec1ff','#8198e2','#584c8e');
    pen.beginPath(); pen.moveTo(128,496);
    pen.bezierCurveTo(8,407,12,242,212,10);
    pen.quadraticCurveTo(227,86,206,172);
    pen.lineTo(170,211); pen.lineTo(209,188);
    pen.quadraticCurveTo(218,258,190,315);
    pen.lineTo(163,345); pen.lineTo(191,328);
    pen.quadraticCurveTo(185,437,128,496);
    pen.fill(); pen.save(); pen.clip();
    pen.fillStyle='#143e542b'; pen.beginPath(); pen.moveTo(128,496);
    pen.quadraticCurveTo(85,291,212,10); pen.lineTo(256,0); pen.lineTo(256,576); pen.fill();
    for (let index=0; index<33; index++) {
      const top=115+index*12;
      pen.strokeStyle=index%3?'#f7ffc142':'#fff5d583'; pen.lineWidth=2.5;
      pen.beginPath(); pen.moveTo(0,top-176); pen.quadraticCurveTo(43,top-48,120,top); pen.lineTo(241,top-160); pen.stroke();
    }
    pen.restore();
    pen.strokeStyle='#ffffcf'; pen.lineWidth=5;
    pen.beginPath(); pen.moveTo(128,514); pen.quadraticCurveTo(94,275,207,31); pen.stroke();
    pen.fillStyle=gradient(pen.createLinearGradient(107,0,149,0),'#945223','#ffe684','#fffbc4','#da8b21','#884922');
    pen.beginPath(); pen.moveTo(128,640); pen.lineTo(108,579); pen.lineTo(118,567); pen.lineTo(118,463);
    pen.lineTo(138,463); pen.lineTo(138,567); pen.lineTo(148,579); pen.closePath(); pen.fill();
    pen.fillRect(104,485,48,14); pen.fillRect(111,508,34,8);
    star(pen,128,459,47,'#ffe58a'); star(pen,128,459,23,'#ffffff');
    star(pen,43,166,18,'#fff7b7'); star(pen,222,305,14,'#fff7b7');
  });
}

function page(pen) {
  pen.fillStyle=gradient(pen.createLinearGradient(0,0,320,0),'#c09870','#f8da9c','#fff2c8','#fff1bf','#ffdf97');
  pen.fillRect(0,0,320,448);
  pen.strokeStyle='#b66a37'; pen.lineWidth=2; pen.strokeRect(14,14,292,420);
  for (const left of [18,302]) for (const top of [18,430]) star(pen,left,top,12,'#8e4528');
  for (const top of [143,219,295,371]) {
    pen.fillStyle='#c78e62'; pen.fillRect(39,top,242,2); star(pen,48,top-24,10,'#85502e');
  }
}

export function createRegister(scene) {
  const pageWidth=.378, pageHeight=.51, pageX=-1.104, pageZ=-1.91;
  const sheet=texture(320,448,page);
  const crest=texture(320,448,pen=>{
    page(pen); circle(pen,160,205,98,'#b66237'); circle(pen,160,205,91,'#ffe6a9');
    star(pen,160,205,86,'#ad5033'); star(pen,160,205,45,'#ffdb87');
    for (const left of [111,209]) for (const top of [162,248]) star(pen,left,top,19,'#af5631');
  });
  for (const side of [-1,1]) {
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(pageWidth,pageHeight).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:side>0?sheet:crest}));
    surface.rotation.z=-side*.077;
    surface.position.set(-1.294+side*.19,1.158,pageZ); scene.add(surface);
  }
  const quill = new THREE.Mesh(new THREE.PlaneGeometry(.274,.68).translate(0,.34,0),new THREE.MeshBasicMaterial({map:feather(),transparent:true,depthWrite:false}));
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({
    map:texture(128,128,pen=>{
      pen.fillStyle=gradient(pen.createRadialGradient(64,64,0,64,64,64),'#ffec78','#ffb52952','#ffbb2200');
      pen.fillRect(0,0,128,128); star(pen,64,64,53,'#fffde3');
    }),blending:THREE.AdditiveBlending,depthWrite:false,
  }));
  scene.add(quill,glint);
  const pen = sheet.image.getContext('2d');
  let names=[], row=-1, start=0, last=1;
  function draw(progress) {
    page(pen);
    pen.fillStyle='#873922'; pen.font='bold 38px KaiTi,serif'; pen.textAlign='center';
    pen.fillText('点 名 册',160,68);
    pen.textAlign='left'; pen.font='bold 46px KaiTi,serif'; pen.fillStyle='#482b32';
    names.forEach((name,index)=>{
      if (!name) return;
      pen.save(); pen.beginPath(); pen.rect(64,0,index===row?progress*202:202,448); pen.clip();
      pen.fillText(name,68,135+index*76,195); pen.restore();
    });
    sheet.needsUpdate=true;
  }
  function sign(next,selected,time) {
    names=next; row=selected; start=time; last=row<0?1:0;
    draw(last);
  }
  function update(time) {
    const elapsed=time-start;
    const travel=row<0?0:THREE.MathUtils.smoothstep(elapsed,0,.32)*(1-THREE.MathUtils.smoothstep(elapsed,1.07,1.51));
    const progress=THREE.MathUtils.smoothstep(elapsed,.32,1.07);
    if (row>=0 && progress!==last) { draw(progress); last=progress; }
    const writing=progress>0 && progress<1 && row>=0;
    const offset=(68+progress*198-160)*pageWidth/320;
    const depth=(116+row*76-224)*pageHeight/448;
    const lift=travel*(1-travel)*.68;
    quill.position.set(
      THREE.MathUtils.lerp(-1.57,pageX+offset,travel),
      THREE.MathUtils.lerp(1.255,1.166-offset*.077,travel)+lift,
      THREE.MathUtils.lerp(-2.228,pageZ+depth,travel)+(writing?.016*Math.sin(elapsed*61):0),
    );
    quill.rotation.z=.32+.052*Math.sin(time*2.5)+travel*.14+(writing?.044*Math.cos(elapsed*32):0);
    glint.position.copy(quill.position); glint.position.z+=.008;
    glint.scale.setScalar(.091+.025*Math.sin(elapsed*21)); glint.visible=travel>.05;
  }
  return {sign,update};
}
