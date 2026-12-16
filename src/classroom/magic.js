import * as THREE from 'three';
import { circle, gradient, star, texture } from './paint.js';

function deskToys() {
  const plane = new THREE.Group(), note = new THREE.Group(), sweet = new THREE.Group();
  const mesh = (shape,color) => new THREE.Mesh(shape,new THREE.MeshPhongMaterial({color,flatShading:true}));
  const paper = mesh(new THREE.IcosahedronGeometry(.118,1),'#fff4de');
  note.add(mesh(new THREE.BoxGeometry(.4,.265,.02),'#fff1bc'));
  const flap = mesh(new THREE.ConeGeometry(.23,.13,4),'#e8ad62');
  flap.scale.z = .08;
  flap.rotation.z = Math.PI;
  flap.position.set(0,.063,.015);
  note.add(flap);
  const stamp = mesh(new THREE.CylinderGeometry(.041,.041,.02,12),'#db3b49');
  stamp.rotation.x = Math.PI/2;
  stamp.position.z = .032;
  note.add(stamp);
  sweet.add(mesh(new THREE.SphereGeometry(.126,16,12),'#ff5677'));
  sweet.add(mesh(new THREE.CylinderGeometry(.128,.128,.065,16),'#fff1b7'));
  for (const side of [-1,1]) {
    const wrap = mesh(new THREE.ConeGeometry(.109,.16,6),'#ffb53a');
    wrap.rotation.z = side*Math.PI/2;
    wrap.position.x = .173*side;
    sweet.add(wrap);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute([
      .43,0,0, -.3,.06,.33*side, -.21,0,.04*side,
      .43,0,0, -.21,0,.04*side, -.22,-.15,0,
    ],3));
    geometry.addGroup(0,3,0);
    geometry.addGroup(3,3,1);
    plane.add(new THREE.Mesh(geometry,[side===1?'#fffbe0':'#bce0ff','#6b97c3'].map(color=>new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}))));
  }
  return {plane,note,paper,sweet};
}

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
  const toys = deskToys();
  for (const toy of Object.values(toys)) toy.visible=false;
  scene.add(...Object.values(toys));
  let flying;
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
  function update(time,team,pass,beat,sender,receiver) {
    let count=0;
    const arc = pass==='plane' ? beat/2.25 : (beat-.22)/1.64;
    if (flying) flying.visible=false;
    flying = sender && receiver && arc>=0 && arc<=1 && toys[pass];
    if (flying) {
      flying.visible=true;
      const desk = actor=>actor.x*(1+.58/actor.z);
      const lift = pass==='note' ? .73 : pass==='paper' ? 1.7 : 1.25;
      const flightX=progress=>THREE.MathUtils.lerp(desk(sender),desk(receiver),progress);
      const flightY=progress=>THREE.MathUtils.lerp(sender.floor,receiver.floor,progress)+1.08+Math.sin(progress*Math.PI)*lift;
      const flightZ=progress=>THREE.MathUtils.lerp(sender.z,receiver.z,progress)+.58;
      flying.position.set(flightX(arc),flightY(arc),flightZ(arc));
      const heading=Math.atan2(sender.z-receiver.z,receiver.x-sender.x);
      if (pass==='plane') flying.rotation.set(.38*Math.sin(arc*9)+.28,heading,.5-arc,'YXZ');
      else flying.rotation.set(.4*Math.sin(arc*8),Math.atan2(-flying.position.x,-flying.position.z),pass==='note' ? .5-arc : arc*9,'YXZ');
      for (let index=0; index<12; index++) {
        const lag=.038+index*.017;
        if (lag>arc) break;
        positions.setXYZ(count,flightX(arc-lag),flightY(arc-lag)+Math.sin(index*5+time*6)*lag*.74,flightZ(arc-lag));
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
