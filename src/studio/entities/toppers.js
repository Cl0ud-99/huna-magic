import * as THREE from 'three';
import {signatures} from '../signatures.js';

export function goldenDrop(detail=1){
  const model=new THREE.Group();model.name='goldenDrop';
  const yellow=new THREE.MeshStandardMaterial({color:'#ffcd33',roughness:.58});
  const dark=new THREE.MeshStandardMaterial({color:'#1b1610'});
  const green=new THREE.MeshStandardMaterial({color:'#629637'});
  const shine=new THREE.MeshBasicMaterial({color:0xffffff});
  const sphere=new THREE.SphereGeometry(1,12*detail,9*detail);
  function shape(material,across,height,depth,width,high,thick){
    const mesh=new THREE.Mesh(sphere,material);
    mesh.position.set(across,height,depth);mesh.scale.set(width,high,thick);mesh.castShadow=true;model.add(mesh);
    return mesh;
  }
  const profile=[[.30,1,.317],[.76,.878,.304],[1.18,.68,.278],[1.526,.465,.243]];
  for(const [index,[height,width,high]] of profile.entries()){
    shape(yellow,0,height,0,width,high,width*.96).rotation.z=.03+index*.06;
  }
  shape(yellow,.024,1.709,.005,.35,.295,.36);
  const curve=new THREE.CatmullRomCurve3([[.025,1.79,0],[.012,1.93,0],[-.014,2.024,0],[.072,2.15,-.01]].map(point=>new THREE.Vector3(...point)));
  const tip=new THREE.TubeGeometry(curve,12*detail,1,12*detail);
  const vertices=tip.attributes.position,point=new THREE.Vector3();
  for(let index=0;index<vertices.count;index++){
    const along=Math.floor(index/(12*detail+1))/(12*detail);
    const center=curve.getPointAt(along);
    point.fromBufferAttribute(vertices,index).sub(center).multiplyScalar(.239*(1-along)**.92).add(center);
    vertices.setXYZ(index,point.x,point.y,point.z);
  }
  tip.computeVertexNormals();model.add(new THREE.Mesh(tip,yellow));
  for(const side of [-1,1]){
    shape(green,side*.163,1.733,.316,.076,.079,.059);
    shape(dark,side*.168,1.735,.361,.042,.046,.027);
    shape(shine,side*.168-.012,1.754,.385,.011,.011,.008);
  }
  const smile=new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.122,1.594,.407),new THREE.Vector3(0,1.519,.481),new THREE.Vector3(.122,1.594,.407));
  model.add(new THREE.Mesh(new THREE.TubeGeometry(smile,18,.011,6),new THREE.MeshBasicMaterial({color:'#76450f'})));
  return model;
}

export function topper(key,stamp=false){
  const group=new THREE.Group();
  group.name=signatures[key][1];
  const colors=new Map();
  const cream='#fff9dd',ink='#362133',pink='#ff689a',gold='#ffc23f',blue='#406be1',red='#ec2841';
  function part(geometry,color,across=0,height=0,depth=0){
    if(!colors.has(color))colors.set(color,new THREE.MeshStandardMaterial({color,roughness:.52}));
    const mesh=new THREE.Mesh(geometry,colors.get(color));
    mesh.position.set(across,height,depth);group.add(mesh);return mesh;
  }
  const orb=(color,across,height,depth,width,high=width,thick=width)=>part(new THREE.SphereGeometry(1,12,9),color,across,height,depth).scale.set(width,high,thick);
  const box=(color,across,height,depth,width,high,thick)=>part(new THREE.BoxGeometry(width,high,thick),color,across,height,depth);
  const ring=(color,radius,tube,height=0,depth=0)=>part(new THREE.TorusGeometry(radius,tube,6,28),color,0,height,depth);
  const cylinder=(color,top,bottom,length,height)=>part(new THREE.CylinderGeometry(top,bottom,length,16),color,0,height);
  if(key==='spring'||key==='armor'){
    const metal='#c68322',edge='#924915';
    const cuff=new THREE.Group();cuff.name='wristCuff';group.add(cuff);
    cuff.add(cylinder(metal,.114,.137,.144,-.068),cylinder(gold,.144,.144,.025,-.14),cylinder(edge,.132,.134,.012,-.108));
    orb(metal,0,0,0,.118,.115,.114);
    orb(gold,0,.133,0,.151,.161,.102);
    orb(edge,0,.137,.093,.073,.078,.017);
    orb('#fff845',0,.137,.104,.055,.06,.026);
    const hinge=(name,across,height,depth)=>{
      const joint=new THREE.Group();joint.name=name;
      joint.position.set(across,height,depth);group.add(joint);return joint;
    };
    for(const [index,gem] of ['#f33331','#36dc83','#1ab3ff','#aa40ff'].entries()){
      const across=(1.5-index)*.071,length=[.108,.145,.121,.087][index];
      const finger=hinge(index===1?'snapFinger':'finger'+index,across,.225,.004);
      finger.rotation.z=-across*1.1;
      finger.add(part(new THREE.CapsuleGeometry(.034,length,5,12),metal,0,length/2),
        cylinder(gold,.036,.036,.018,length*.55));
      orb(gold,across,.222,.045,.044,.047,.041);
      orb(gem,across,.222,.081,.029,.031,.021);
    }
    const thumb=hinge('snapThumb',.115,.105,-.047);
    thumb.add(part(new THREE.CapsuleGeometry(.046,.112,5,12),metal,0,.056),cylinder(gold,.048,.048,.017,.064));
    thumb.rotation.z=-.74;
    orb(metal,.124,.104,.033,.048,.053,.048);orb('#ff8128',.124,.104,.077,.028);
  }else if(key==='taffy'){
    ring(gold,.112,.035);orb('#69d4df',0,0,0,.071);
    for(let tooth=0;tooth<10;tooth++){
      const angle=Math.PI*tooth/5;
      box(gold,.149*Math.sin(angle),.149*Math.cos(angle),0,.046,.055,.046).rotation.z=-angle;
    }
  }else if(key==='taffy_cat'){
    cylinder('#b17543',.044,.042,.168,-.093);
    const mallet=cylinder('#da9957',.102,.102,.411,.012);mallet.rotation.z=Math.PI/2;
    for(const side of [-1,1]){
      const cap=cylinder('#ffca82',.102,.102,.021,.012);cap.rotation.z=Math.PI/2;cap.position.x=side*.199;
    }
  }else if(key.startsWith('dario')&&!stamp){
    const egg=new THREE.SphereGeometry(1,32,24);
    const vertices=egg.attributes.position;
    for(let index=0;index<vertices.count;index++){
      const height=vertices.getY(index),radius=.135*(1-.16*height);
      vertices.setXYZ(index,vertices.getX(index)*radius,height*.171,vertices.getZ(index)*radius);
    }
    egg.computeVertexNormals();
    part(egg,'#fff1ce',0,.016).name='singleEgg';
    cylinder(gold,.075,.032,.054,-.157);
    const curve=new THREE.CatmullRomCurve3([[0,.142,0],[-.003,.234,0],[.023,.348,0],[.078,.444,0]].map(point=>new THREE.Vector3(...point)));
    part(new THREE.TubeGeometry(curve,28,.049,20), '#b5572c').name='sausage';
    orb('#b5572c',.078,.444,0,.049);
    for(const side of [-1,1]){
      ring(red,.058,.009,-.006,side*.135);
      for(const tilt of [-1,1])box(red,0,-.006,side*.14,.016,.087,.012).rotation.z=tilt*Math.PI/4;
    }
  }else if(key==='dario'){
    box(red,0,-.067,0,.314,.099,.194);box(ink,0,-.122,0,.29,.019,.17);
    cylinder(red,.085,.041,.126,.04);orb(red,0,.135,0,.099,.067,.084);
    box(cream,0,-.067,.099,.171,.023,.01);
  }else if(key==='gugugaga'){
    orb('#56c5ef',0,0,0,.149,.103,.073);
    for(const side of [-1,1])part(new THREE.ConeGeometry(.069,.136,8),blue,-.155,side*.037).rotation.z=side*1.07+Math.PI*1.5;
    orb(cream,.078,.024,.056,.032);orb(ink,.084,.027,.083,.015);
  }else if(key==='laoda'){
    orb('#f57a1c',0,.056,0,.123);
    for(const angle of [0,1.05,2.1])ring(ink,.123,.005,.056).rotation.y=angle;
    ring(ink,.123,.005,.056).rotation.x=Math.PI/2;
    ring(red,.154,.016,-.047).rotation.x=Math.PI/2;
    for(let index=0;index<10;index++){
      const angle=index*Math.PI/5;
      const cord=part(new THREE.CylinderGeometry(.006,.006,.15,5),cream,.115*Math.sin(angle),-.11,.115*Math.cos(angle));
      cord.rotation.set(.5,angle,.31,'YXZ');
    }
    ring(cream,.082,.007,-.174).rotation.x=Math.PI/2;
  }else if(key==='doubao'){
    box(blue,0,.012,0,.193,.203,.106);
    for(const sign of [-1,1])orb(blue,sign*.087,.012,0,.083,.102,.054);
    part(new THREE.ConeGeometry(.058,.103,3),blue,-.084,-.094).rotation.z=2.64;
    for(const index of [-1,0,1])orb(cream,index*.078,.014,.055,.019);
  }else if(key==='maodie'){
    orb('#ffb451',0,-.024,0,.133,.112,.069);orb(pink,0,-.033,.057,.077,.057,.025);
    for(const index of [-1,0,1]){orb('#ffad4d',index*.103,.104-.03*Math.abs(index),0,.052,.068,.049);orb(pink,index*.103,.104-.03*Math.abs(index),.041,.029,.041,.012)}
  }else if(key==='maodie_maid'){
    for(let index=-2;index<=2;index++){
      const feather=part(new THREE.SphereGeometry(1,12,8),index%2?cream:'#bd95db',index*.049,.037);
      feather.scale.set(.052,.149,.047);feather.rotation.z=-index*.19;
    }
    for(const sign of [-1,1])orb(ink,sign*.054,-.093,.049,.062,.043,.028);
    orb(pink,0,-.093,.073,.033);
  }else if(key==='anon'){
    cylinder(pink,.107,.107,.2,0);
    for(const sign of [-1,1])cylinder(gold,.134,.134,.03,sign*.105);
    for(let index=-2;index<=2;index++)ring('#ffb4d6',.108,.009,index*.035).rotation.x=1.51;
    box(cream,.091,.065,.104,.012,.298,.012).rotation.z=-.31;
  }else if(key==='anon_school'){
    for(const sign of [-1,1])orb('#ee5c91',sign*.052,-.07,0,.082,.113,.05);
    orb(cream,0,-.052,.044,.061,.083,.01);
    box(ink,0,.073,.027,.046,.236,.032);box(pink,0,.205,.02,.075,.083,.046).rotation.z=-.18;
    for(const index of [-1,0,1])box(gold,index*.014,.036,.057,.004,.3,.005);
  }else if(key==='nailong'){
    const drop=goldenDrop();drop.scale.setScalar(.182);drop.position.y=-.145;group.add(drop);
  }else if(key==='nailong_baby'){
    orb(gold,0,.009,0,.122,.162,.115);
    for(const [index,color] of [pink,'#34cdbe',blue].entries())ring(color,.115,.017,(index-1)*.055).rotation.x=1.48;
  }else if(key==='xuewang'){
    cylinder('#df812b',.114,.032,.21,-.075);
    for(let index=0;index<4;index++)orb(cream,index===3?.015:0,.047+index*.048,0,.126-index*.026,.055,.123-index*.026);
  }else if(key==='xuewang_ball'){
    cylinder('#f4ae30',.124,.086,.218,-.003);cylinder(cream,.14,.14,.033,.106);
    box(red,.045,.175,0,.031,.14,.032).rotation.z=-.28;
    orb(cream,0,-.012,.103,.066,.067,.014);orb('#ffe334',0,-.012,.118,.054,.055,.009);
  }else if(key==='lubi'){
    orb(cream,0,0,0,.137,.137,.043);ring(pink,.137,.022);
    for(const sign of [-1,1])orb(pink,sign*.097,.125,0,.075,.05,.064);
    box(ink,0,.044,.047,.014,.1,.012);box(ink,0,-.033,.048,.015,.075,.012);orb(red,0,0,.058,.018);
  }else if(key==='zhuzhuxia'){
    orb(red,0,0,0,.151,.151,.055);
    const path=Array.from({length:52},(_,index)=>{
      const angle=index*.31,radius=.008+index*.00258;
      return new THREE.Vector3(Math.cos(angle)*radius,Math.sin(angle)*radius,.056*Math.sqrt(1-(radius/.151)**2));
    });
    part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),58,.014,6),gold);
  }
  return group;
}
