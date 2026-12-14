import * as THREE from 'three';
import { clay, mergeStatic, mulberry32, canvasTexture, glowMaterial } from '../util.js';
import { TIP, outline, BEAM_HALF, BEAM_END, METEOR_RADIUS } from './starDisc.js';
import { heavens } from './starSky.js';

const turn=Math.PI*2;

function chart(pads){
  const radius=TIP, random=mulberry32(8021);
  return canvasTexture(2048,2048,context=>{
    context.translate(1024,1024);
    context.scale(1024/radius,1024/radius);
    function arc(size,color,width,start=0,end=turn){
      context.beginPath();context.arc(0,0,size,start,end);
      if(width){context.strokeStyle=color;context.lineWidth=width;context.stroke();}
      else {context.fillStyle=color;context.fill();}
    }
    context.fillStyle='#384572';context.fillRect(-radius,-radius,2*radius,2*radius);
    for(const [band,base] of [0,5.1,10.6,15.4,20.6].entries()){
      for(let sector=0;sector<24;sector++){
        arc(base+2.7,['#59679a','#526294','#526396','#53679c'][(sector+band)%4],5.34,turn*sector/24,turn*(sector+1)/24-.005);
      }
    }
    context.fillStyle='#aac1ed';
    for(let star=0;star<460;star++){
      context.beginPath();context.arc(random()*50-25,random()*50-25,.018+random()**3*.045,0,turn);context.fill();
    }
    for(const size of [3.5,5.2,10.6,15.4,BEAM_END]){
      arc(size,'#303e69',.35);arc(size,'#ddbd79',.094);arc(size+.22,'#99c3db',.04);
    }
    context.save();
    for(let index=0;index<96;index++){
      context.fillStyle='#ecd597';context.fillRect(10.72,-.034,index%4?.24:.56,.068);
      if(index%12===0){
        context.beginPath();context.moveTo(3,0);context.lineTo(5.2,.72);context.lineTo(10,0);context.lineTo(5.2,-.72);context.closePath();
        context.fillStyle='#405482';context.fill();context.lineWidth=.07;context.strokeStyle='#dbc17f';context.stroke();
        let start=12,offset=0;
        for(let link=0;link<5;link++){
          context.beginPath();context.moveTo(start,offset);start+=1.5;offset=random()*4-2;
          context.lineTo(start,offset);context.strokeStyle='#aac1ed';context.stroke();
          context.beginPath();context.arc(start,offset,.12,0,turn);context.fillStyle='#ffe6a4';context.fill();
        }
      }
      context.rotate(turn/96);
    }
    context.restore();
    context.save();
    for(const paint of ['#3b7189','#73609c','#506c9f','#865e87']){
      context.fillStyle=paint;context.fillRect(18,-10,13,20);
      for(const side of [-1,1]){
        context.fillStyle='#edcc89';context.fillRect(18,side*5.6,13,.08);
        for(let mark=0;mark<12;mark++)context.fillRect(18+mark,side*5.6,.08,side*(mark%3?.35:.75));
        context.fillStyle='#edd8a6';context.fillRect(18,side*8.1,13,.12);
      }
      context.rotate(turn/4);
    }
    context.restore();
    context.beginPath();
    outline.forEach(([x,z],index)=>index?context.lineTo(x,z):context.moveTo(x,z));context.closePath();
    for(const [width,color] of [[2.3,'#252651'],[.48,'#f1ca74']]){context.strokeStyle=color;context.lineWidth=width;context.stroke();}
    for(const {x,z,radius:size} of pads){
      context.save();context.translate(x,z);arc(size,'#253554');arc(size-.11,'#e4d5a1',.13);arc(size*.61,'#ebcc80',.07);
      for(let ray=0;ray<4;ray++){
        context.beginPath();context.moveTo(0,0);context.lineTo(.42,.42);context.lineTo(size-.36,0);context.lineTo(.42,-.42);
        context.fillStyle='#a7deff';context.fill();context.rotate(turn/4);
      }
      context.restore();
    }
  });
}

export function observatory({cover,pads}){
  const root=new THREE.Group(),fixed=new THREE.Group(),rotor=new THREE.Group();
  root.name='arena-3';root.add(fixed,rotor);
  const dark=clay('#353666'),metal=clay('#e9ad57'),light=clay('#93eeff',{emissive:'#315cdc',emissiveIntensity:.72});
  function mesh(parent,geometry,material,x,y,z){
    const part=new THREE.Mesh(geometry,material);part.position.set(x,y,z);parent.add(part);return part;
  }
  const contour=new THREE.Shape(outline.map(([x,z])=>new THREE.Vector2(x,-z)));
  const top=new THREE.ShapeGeometry(contour);
  const positions=top.attributes.position;
  for(let index=0;index<positions.count;index++)top.attributes.uv.setXY(index,.5+positions.getX(index)/(2*TIP),.5+positions.getY(index)/(2*TIP));
  top.rotateX(-Math.PI/2);
  mesh(fixed,top,clay('#ffffff',{map:chart(pads)}),0,0,0);
  for(const [height,scale,depth,paint] of [[-.32,1,.31,metal],[-1.5,.999,1.18,dark],[-1.78,1,.28,metal],[-3.6,.975,1.82,dark],[-3.86,.975,.26,metal]]){
    const slab=new THREE.ExtrudeGeometry(contour,{depth,bevelEnabled:false}).rotateX(-Math.PI/2);
    mesh(fixed,slab,paint,0,height,0).scale.set(scale,1,scale);
  }
  const sky=heavens(root,fixed,dark,metal,light);
  for(const {x,z,radius:size} of [...cover,{x:0,z:0,radius:1}]){
    const central=x===0&&z===0;
    const base=new THREE.Group();base.position.set(x,0,z);base.scale.set(size,central?1:1.18,size);fixed.add(base);
    for(const [height,upper,lower,depth,material] of [[.18,.95,1.05,.56,dark],[.52,.88,1,.17,metal],[.8,.51,.86,.48,dark],[1,.5,.5,.12,metal]]){
      mesh(base,new THREE.CylinderGeometry(upper,lower,depth,16),material,0,height,0);
    }
    const target=central?rotor:base;
    mesh(target,new THREE.OctahedronGeometry(central?.8:.59),light,0,1.8,0).scale.y=1.6;
    if(central)mesh(target,new THREE.TorusGeometry(1.58,.082,8,64),metal,0,1.8,0).rotation.x=1.3;
    mesh(target,new THREE.TorusGeometry(central?1.33:.81,.064,6,36),metal,0,1.8,0).rotation.set(.45,.7,0);
    mesh(target,new THREE.TorusGeometry(central?1.16:.8,.046,6,36),metal,0,1.8,0).rotation.set(-.61,-.7,0);
    mesh(target,new THREE.SphereGeometry(.15,10,6),light,central?1.33:.81,1.8,0);
  }
  mergeStatic(fixed);mergeStatic(rotor);
  const markers=pads.map(({x,z,radius:size})=>{
    const group=new THREE.Group();root.add(group);group.position.set(x,.064,z);
    const lane=new THREE.Group();lane.rotation.y=-Math.atan2(z,x);group.add(lane);
    const guide=glowMaterial('#70fff4',{transparent:true,opacity:.82,depthWrite:false});
    for(let mark=4;mark<20;mark+=2)for(const side of [-1,1]){
      mesh(lane,new THREE.BoxGeometry(.84,.025,.12),guide,-mark,0,side*.25).rotation.y=side*.64;
    }
    mergeStatic(lane,{cast:false,receive:false});
    const paint=color=>new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false});
    const disc=mesh(group,new THREE.CircleGeometry(size,48),paint('#4effed'),0,0,0);
    const rim=mesh(group,new THREE.TorusGeometry(size,.074,6,36),paint('#4effed'),0,.02,0);
    const progress=mesh(group,new THREE.TorusGeometry(size,.055,6,36),paint('#fff8b5'),0,.04,0);
    disc.rotation.x=rim.rotation.x=progress.rotation.x=-Math.PI/2;
    return {group,disc,progress,guide};
  });
  const warning=glowMaterial('#ff6c63',{transparent:true,depthWrite:false});
  const ray=new THREE.Group();ray.name='star-beam';root.add(ray);
  mesh(ray,new THREE.BoxGeometry(BEAM_END,.025,BEAM_HALF*2),warning,BEAM_END/2,.145,0);
  const rayCore=mesh(ray,new THREE.BoxGeometry(BEAM_END,.14,.16),glowMaterial('#fff9ae'),BEAM_END/2,.4,0);
  for(const side of [-1,1])mesh(ray,new THREE.BoxGeometry(BEAM_END,.04,.045),glowMaterial('#ffb04e'),BEAM_END/2,.17,side*BEAM_HALF);
  const crash=new THREE.Group();crash.name='star-impact';root.add(crash);
  const danger=glowMaterial('#ef2388',{transparent:true,opacity:.42,depthWrite:false});
  mesh(crash,new THREE.CircleGeometry(METEOR_RADIUS,64),danger,0,.15,0).rotation.x=-Math.PI/2;
  mesh(crash,new THREE.TorusGeometry(METEOR_RADIUS,.08,6,64),glowMaterial('#ff568f'),0,.17,0).rotation.x=Math.PI/2;
  const countdown=mesh(crash,new THREE.TorusGeometry(METEOR_RADIUS,.055,6,64),glowMaterial('#fff0a4'),0,.18,0);
  countdown.rotation.x=Math.PI/2;
  const rock=mesh(crash,new THREE.IcosahedronGeometry(.56,0),clay('#b42d6f',{emissive:'#911344'}),0,0,0);
  mesh(rock,new THREE.IcosahedronGeometry(.48,0),glowMaterial('#ff9b4c'),0,.46,0).scale.y=1.65;
  const ripple=mesh(root,new THREE.TorusGeometry(6,.08,6,72),glowMaterial('#a3ffff',{transparent:true,depthWrite:false}),0,.14,0);
  ripple.rotation.x=Math.PI/2;
  let pulseStart=-1,phase=0,last=0;
  function pulse(time,site){pulseStart=time;ripple.position.set(site.x,.14,site.z);}
  function celebrate(){light.color.set('#ffe495');light.emissive.set('#ffaa36');sky.glow.color.set('#ffdb77');}
  function draw(time,active=[],fraction=0,stage=1,{beam,meteor,rage,overload}={}){
    if(!time){pulseStart=-1;phase=0;}
    phase+=Math.max(0,time-last)*(overload?2.8:rage?1.72:.72);last=time;
    rotor.rotation.y=phase;
    light.color.set(rage?'#ff75a1':'#93eeff');light.emissive.set(rage?'#ff2859':'#315cdc');
    sky.draw(time,phase,rage);
    ray.visible=!!beam;crash.visible=!!meteor;
    if(beam){
      ray.rotation.y=-beam.angle;rayCore.visible=beam.active;
      warning.opacity=beam.active?.87:.34+.17*Math.sin(time*15);
    }
    if(meteor){
      crash.position.set(meteor.x,0,meteor.z);
      rock.position.y=.53+13*(1-meteor.progress**2);
      rock.rotation.y=time*4;countdown.scale.setScalar(Math.max(.01,meteor.progress));
    }
    const elapsed=(time-pulseStart)/.55;
    ripple.visible=elapsed>=0&&elapsed<1;
    if(ripple.visible){ripple.scale.setScalar(.32+.68*elapsed);ripple.material.opacity=1-elapsed;}
    markers.forEach(({group,disc,progress,guide},index)=>{
      group.visible=active.includes(index);
      guide.opacity=.65+.28*Math.sin(time*6);
      disc.material.opacity=.21+.12*Math.sin(time*9)+fraction*.23;
      progress.scale.setScalar(.08+.9*fraction);
    });
  }
  return {root,draw,pulse,celebrate};
}
