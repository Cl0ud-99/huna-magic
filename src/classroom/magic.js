import * as THREE from 'three';
import { circle, gradient, star, texture } from './paint.js';

function seal() {
  return texture(384,384,pen=>{
    pen.translate(192,192);
    circle(pen,0,0,192,gradient(pen.createRadialGradient(0,0,0,0,0,192),'#ffc8503d','#ffea5570','#ffa52545','#ffd55e00'));
    pen.shadowColor='#ffb830'; pen.shadowBlur=10;
    pen.strokeStyle='#fff39f';
    for (const [radius,weight] of [[106,4],[146,7],[161,2]]) {
      pen.lineWidth=weight; pen.beginPath(); pen.arc(0,0,radius,0,Math.PI*2); pen.stroke();
    }
    pen.lineWidth=4;
    for (let index=0; index<24; index++) {
      if (index%6===0) {
        pen.beginPath(); pen.moveTo(0,142); pen.lineTo(-113,-68); pen.lineTo(113,-68); pen.closePath(); pen.stroke();
        star(pen,0,150,38,'#fffcdc');
      } else star(pen,0,124,12,'#fff6bb');
      pen.rotate(Math.PI/12);
    }
    star(pen,0,0,82,'#fffbea');
  });
}

export function createMagic(scene,students) {
  const glyph = seal();
  const geometry = new THREE.PlaneGeometry(1,1);
  const rings = Array.from({length:4},()=>{
    const mesh = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:glyph,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
    mesh.rotation.order='YXZ'; mesh.visible=false; scene.add(mesh); return mesh;
  });
  const sprite = texture(96,96,pen=>{
    circle(pen,48,48,48,gradient(pen.createRadialGradient(48,48,0,48,48,48),'#ffffe6','#ffb94052','#ffcc6300'));
    star(pen,48,48,39,'#fffac1');
  });
  const sparks=new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(32*3),3).setUsage(THREE.DynamicDrawUsage);
  const colors = new THREE.BufferAttribute(new Float32Array(32*4),4).setUsage(THREE.DynamicDrawUsage);
  sparks.setAttribute('position',positions); sparks.setAttribute('color',colors);
  const stars=new THREE.Points(sparks,new THREE.PointsMaterial({map:sprite,size:.34,transparent:true,depthWrite:false,vertexColors:true,blending:THREE.AdditiveBlending}));
  stars.frustumCulled=false; scene.add(stars);
  const left=students.get('nailong_baby').x, right=students.get('laoda').x;
  const flightX=(arc,reverse)=>THREE.MathUtils.lerp(left,right,reverse?1-arc:arc);
  const flightY=arc=>3.69+Math.sin(arc*Math.PI)*.94;
  function update(time,team,plane,arc,reverse) {
    let count=0;
    if (plane.visible) {
      plane.position.set(flightX(arc,reverse),flightY(arc),-7.65);
      plane.rotation.set(.38*Math.sin(arc*9)+.28,reverse?Math.PI:0,.5-arc,'YXZ');
      for (let index=0; index<12; index++) {
        const lag=.038+index*.017;
        if (lag>arc) break;
        positions.setXYZ(count,flightX(arc-lag,reverse),flightY(arc-lag)+Math.sin(index*5+time*6)*lag*.74,-7.64);
        colors.setXYZW(count++,1,1,.88,(1-index/12)*(.76+.24*Math.sin(index+time*8)));
      }
    }
    for (const [index,ring] of rings.entries()) {
      const student=students.get(team[index]);
      ring.visible=!!student;
      if (!student) continue;
      const {x,z,floor,stand,level,angle}=student;
      const base=floor+[.929,.932,.983][level];
      const center=x*(1+.53/z);
      ring.position.set(center,base,z+.53);
      ring.rotation.set(-1.45+level*.15,angle,time*.45+index);
      ring.scale.setScalar((1.02+level*.045)*stand);
      ring.material.opacity=stand*(.69+.095*Math.sin(time*4));
      for (let spark=0; spark<4; spark++) {
        const phase=(time*.7+spark*.25+index*.32)%1;
        positions.setXYZ(count,center+(spark%2?1:-1)*(.36+.083*Math.cos(phase*6+spark)),base+phase*.35,z+.55);
        colors.setXYZW(count++,1,1,.8,Math.sin(phase*Math.PI)*stand*.78);
      }
    }
    sparks.setDrawRange(0,count);
    stars.visible=count>0;
    if (count) { positions.needsUpdate=true; colors.needsUpdate=true; }
  }
  return {update};
}
