import * as THREE from 'three';
import { clay, mergeStatic, glowMaterial } from '../util.js';
import { HUB, BRIDGE, DOCK, TIP, WING, outline, BEAM_HALF, BEAM_END, METEOR_RADIUS } from './starDisc.js';
import { heavens } from './starSky.js';
import { starFloor } from './starFloor.js';

const turn=Math.PI*2;

export function observatory({cover,pads}){
  const root=new THREE.Group(),fixed=new THREE.Group(),rotor=new THREE.Group();
  root.name='arena-3';root.add(fixed,rotor);
  const dark=clay('#23254e'),metal=clay('#e9ad57',{roughness:.42,metalness:.38}),light=clay('#93eeff',{emissive:'#315cdc',emissiveIntensity:.72});
  function mesh(parent,geometry,material,x,y,z){
    const part=new THREE.Mesh(geometry,material);part.position.set(x,y,z);parent.add(part);return part;
  }
  const contour=new THREE.Shape(outline.map(([x,z])=>new THREE.Vector2(x,-z)));
  root.add(starFloor(pads,cover));
  for(const [height,scale,depth,paint] of [[-.32,1,.2,metal],[-1.5,.999,1.18,dark],[-1.78,1,.28,metal],[-3.6,.975,1.82,dark],[-3.86,.975,.26,metal]]){
    const slab=new THREE.ExtrudeGeometry(contour,{depth,bevelEnabled:false}).rotateX(-Math.PI/2);
    mesh(fixed,slab,paint,0,height,0).scale.set(scale,1,scale);
  }
  mesh(fixed,new THREE.ShapeGeometry(contour).rotateX(-Math.PI/2),dark,0,-.074,0);
  const sky=heavens(root,fixed,dark,metal,light);
  for(let wing=0;wing<4;wing++){
    const frame=new THREE.Group();frame.rotation.y=wing*turn/4;fixed.add(frame);
    for(const side of [-1,1]){
      for(const joint of [HUB,DOCK]){
        mesh(frame,new THREE.BoxGeometry(.72,2.95,.66),metal,joint,-1.68,BRIDGE*side);
        mesh(frame,new THREE.OctahedronGeometry(.38),light,joint,-1.08,(BRIDGE+.33)*side).scale.y=1.65;
      }
      mesh(frame,new THREE.BoxGeometry(DOCK-HUB,.12,.12),light,(HUB+DOCK)/2,-.86,BRIDGE*side);
      for(let column=-2;column<=2;column++){
        const along=(DOCK+TIP)/2+column*1.22;
        mesh(frame,new THREE.BoxGeometry(.96,1.04,.15),dark,along,-2.66,WING*side);
        mesh(frame,new THREE.BoxGeometry(.48,.57,.16),metal,along,-2.66,WING*side);
      }
    }
  }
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
    for(let mark=size+1;mark<Math.hypot(x,z)-3;mark+=2)for(const side of [-1,1]){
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
