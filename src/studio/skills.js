import * as THREE from 'three';
import {ULT} from '../config.js';
import {inZone} from '../physics/zones.js';
import {addZone} from '../spells/zoneFx.js';
import {ctx,hit,ctrlScale} from '../spells/core.js';
import {groundTarget,cone} from '../spells/aim.js';
import {warningRing} from '../spells/models.js';
import {runEffect} from '../spells.js';
import {goldenDrop,topper} from './entities/toppers.js';
import {buildDarioDrop,castUltVisual,landingTimes} from './ultModels.js';
import {signatures} from './signatures.js';
import {race} from './snowbell.js';
import {healPickup} from '../studentProfiles.js';

export const isSnap=key=>key==='spring'||key==='armor';
export const snapDamage=actor=>actor.elite||actor.kind==='elite'||actor.kind==='boss'?10:5;
const active=body=>{
  const actor=body.userData.actor;
  return actor && !actor.dead && actor.hp>0 && !body.fallen && !body.offIsland && actor.state!=='falling';
};
const enemies=()=>[...ctx.physics.bodies].filter(body=>active(body)&&body.userData.actor.team==='enemy');
const allies=()=>[...ctx.physics.bodies].filter(body=>active(body)&&body.userData.actor.team==='player'&&body.userData.actor.state==='alive');
const inside=(body,point,radius)=>Math.abs(body.pos.y-point.y)<2.5&&Math.hypot(body.pos.x-point.x,body.pos.z-point.z)<=radius;

function animate(object,duration,advance){
  let elapsed=0;
  ctx.scene.add(object);
  runEffect({done:false,update(dt){
    elapsed+=dt;
    if(advance(Math.min(1,elapsed/duration),elapsed)===true||elapsed>=duration)this.dispose();
  },dispose(){
    if(this.done)return;
    this.done=true;object.removeFromParent();
    const resources=new Set();
    object.traverse(node=>{if(node.isMesh){resources.add(node.geometry);resources.add(node.material)}});
    for(const resource of resources)resource.dispose();
  }});
}

function wave(point,radius,color){
  const mesh=new THREE.Mesh(new THREE.RingGeometry(.91,1,54).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  mesh.position.copy(point);mesh.position.y+=.13;
  animate(mesh,.46,progress=>{mesh.scale.setScalar(radius*(.15+.85*progress));mesh.material.opacity=1-progress});
  ctx.particles.emit('burst',point,{color,count:20,size:.15});
}

export function helicopter(){
  const toy=new THREE.Group();toy.name='purpleChopper';
  function piece(geometry,color,across,height,depth){
    const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.4}));
    mesh.position.set(across,height,depth);mesh.castShadow=true;toy.add(mesh);return mesh;
  }
  const purple='#58278b',yellow='#ffc43c';
  piece(new THREE.SphereGeometry(1,22,14),purple,0,.1,0).scale.set(1.42,.85,.87);
  piece(new THREE.SphereGeometry(1,20,14),'#80dce8',.66,.22,0).scale.set(.86,.68,.79);
  piece(new THREE.CylinderGeometry(.18,.43,2.3,14),yellow,-1.86,.38,0).rotation.z=1.35;
  piece(new THREE.BoxGeometry(.42,1.07,.21),purple,-2.92,.93,0).rotation.z=.21;
  piece(new THREE.CylinderGeometry(.105,.12,.5,12),yellow,0,1,0);
  const rotor=piece(new THREE.BoxGeometry(5.25,.09,.22),yellow,0,1.26,0);rotor.name='rotor';
  const cross=rotor.clone();cross.position.set(0,0,0);cross.rotation.y=Math.PI/2;rotor.add(cross);
  for(const side of [-1,1]){
    piece(new THREE.BoxGeometry(2.38,.1,.15),yellow,0,-.88,side*.62);
    piece(new THREE.BoxGeometry(.14,.58,.13),purple,0,-.63,side*.62);
  }
  return toy;
}

function drop(key,point,impact){
  const poop=key==='nailong',heli=key==='laoda';
  const radius=poop?4.2:4;
  const warning=warningRing(radius),model=poop?goldenDrop(3):heli?helicopter():buildDarioDrop(key);
  const group=new THREE.Group();group.name='guest-drop-'+key;group.add(model,warning);group.position.copy(point);
  warning.position.y=.08;model.visible=false;
  const size=poop?radius:heli?1.15:11;
  const rotor=model.getObjectByName('rotor');
  const field=model.userData?.field;
  let landed=false;
  ctx.sfx('warn',point);
  animate(group,1.85,(_,elapsed)=>{
    const fall=THREE.MathUtils.clamp((elapsed-.55)/.72,0,1);
    model.visible=fall>0;
    warning.userData.mat.opacity=.76+.22*Math.sin(elapsed*25);
    model.scale.setScalar(size);
    model.position.y=11*(1-fall*fall)+(heli?1.18:poop ? .09 : 2.12);
    if(heli){
      model.position.x=-5*(1-fall);
      model.rotation.set(.23*(1-fall),elapsed*5*(1.55-.55*fall),-.42*Math.sin(fall*Math.PI),'YXZ');
      rotor.rotation.y=elapsed*29;
    }
    if(field)field.rotation.y=elapsed*2.6;
    if(fall<1)return;
    if(!landed){
      landed=true;warning.visible=false;impact(radius);ctx.shake(.7);ctx.sfx('anvil',point);
      ctx.particles.emit('land',point,{radius,strength:17});
    }
    const shrink=Math.min(1,(elapsed-1.27)/.58);
    model.scale.y*=1-.94*Math.sin(Math.min(1,shrink*2)*Math.PI/2);
    model.scale.multiplyScalar(1-shrink**3);
    model.position.y*=model.scale.y/size;
  });
}

function heal(body,amount){
  const hero=body.userData.actor,before=hero.hp;
  healPickup(hero,amount);
  if(hero.hp>before){ctx.say(body,`+${hero.hp-before} ♥`,'#7dff8a');ctx.sfx('heal',body.pos,{gap:200});}
}

export function strawberry(point){
  const fruit=new THREE.Mesh(new THREE.SphereGeometry(.24,12,8),new THREE.MeshStandardMaterial({color:'#ff2854',emissive:'#510813'}));
  fruit.name='cream-strawberry';
  const leaves=new THREE.Mesh(new THREE.ConeGeometry(.21,.15,5),new THREE.MeshStandardMaterial({color:'#98e24c'}));
  leaves.position.y=.2;
  fruit.add(leaves);
  fruit.position.copy(point);
  animate(fruit,8,(progress,elapsed)=>{
    fruit.position.y=point.y+.43+.08*Math.sin(elapsed*5);
    fruit.scale.setScalar(Math.min(1,(1-progress)*8));
    const friend=allies().find(body=>body.userData.actor.hp<body.userData.actor.maxHp&&inside(body,point,.9));
    if(!friend)return;
    heal(friend,1);
    ctx.particles.emit('burst',fruit.position,{color:'#ff99cb',count:9,size:.1});
    ctx.sfx('pickup',fruit.position);
    return true;
  });
}

export function guestUltimate(key){
  const rawKey=key;
  if(key==='dario_xmas')key='dario';
  if(!Object.hasOwn(signatures,key))return null;
  return {ready:()=>!isSnap(key)||enemies().length>0,noTarget:'场上没有敌人',cast(hero){
    const caster=hero.body,origin=caster.pos.clone(),direction=hero.aimDir.clone().setY(0).normalize(),color=signatures[key][4];
    if (!direction.lengthSq()) direction.set(0,0,1);
    const strike=(body,params)=>hit(body,{by:caster,spell:'guest-'+key,...params});
    const push=(body,center,force)=>body.pos.clone().sub(center).setY(0).normalize().multiplyScalar(force).setY(force>0?3:.1).multiplyScalar(body.mass??1);
    const pulse=(center,radius,damage,force,status={},tint=color)=>{
      wave(center,radius,tint);
      let hits=0;
      for(const body of enemies())if(inside(body,center,radius)){
        const enemy=body.userData.actor, before=enemy.hp;
        strike(body,{dmg:damage,impulse:push(body,center,force),...status});
        if(enemy.hp<before)hits++;
      }
      return hits;
    };
    function beats(count,interval,beat,delay=0){
      let index=0,elapsed=-delay;
      runEffect({
        done:false,
        update(dt){
          elapsed+=dt;
          while(index<count && elapsed+1e-8>=index*interval)beat(index++);
          this.done=index===count;
        },
        dispose(){this.done=true},
      });
    }
    if(isSnap(key)){
      castUltVisual(rawKey,{origin,direction,color});
      beats(2,.32,index=>{
        if(!index){wave(origin,2,'#ffd14d');return}
        ctx.shake(.57);ctx.sfx('zap',origin);wave(origin,19,'#f0cdff');
        for(const body of enemies()){
          ctx.particles.emit('burst',body.pos,{color:'#f6c455',count:16,size:.18});
          strike(body,{dmg:snapDamage(body.userData.actor),heavy:true});
        }
      });return;
    }
    const target=groundTarget(hero,12);
    if(['nailong','laoda','dario'].includes(key)){
      drop(rawKey,target,radius=>{
        wave(target,radius,color);
        if(key==='nailong'){
          for(const body of [...enemies(),...allies()]){
            if(body===caster||!inside(body,target,radius))continue;
            body.statuses.squashed=Math.max(body.statuses.squashed??0,2*ctrlScale(body));
            body.vel.set(0,0,0);
            if(body.userData.actor.team==='enemy')strike(body,{dmg:3,squash:true,heavy:true});
            else ctx.say(body,'我也成饼了！','#ffe164');
          }
        }else if(key==='dario'){
          for(const body of enemies())if(inside(body,target,radius)){
            body.statuses.shock=Math.max(body.statuses.shock??0,2.5*ctrlScale(body));
            body.vel.set(0,0,0);body.drive?.set(0,0,0);
            ctx.say(body,'已封号','#ff4158',{big:true});
          }
        }else{
          pulse(target,radius,3,4,{fire:true});
          const fire=new THREE.Mesh(new THREE.RingGeometry(.04,radius,56).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ff5a13',transparent:true,depthWrite:false}));
          fire.position.copy(target);fire.position.y+=.07;fire.name='crash-fire';
          let next=0;
          animate(fire,3,(progress,elapsed)=>{
            fire.material.opacity=(.32+.09*Math.sin(elapsed*18))*(1-progress**5);
            if(elapsed<next)return;
            next+=.22;
            for(const body of enemies())if(inside(body,target,radius)&&body.statuses.burn<=0)strike(body,{fire:true});
            for(let index=0;index<9;index++){
              const angle=index*2.4+elapsed*4;
              ctx.particles.emit('spark',target.clone().add(new THREE.Vector3(Math.cos(angle)*3.5,.13,Math.sin(angle)*3.5)),{count:2});
            }
          });
        }
      });return;
    }
    switch(key){
      case 'taffy':
        castUltVisual(key,{origin,target,direction,color});
        beats(3,.3,index=>{
          const hits=pulse(target,3.9,1,index===2?12:-6);
          if(index===2 && hits>=2 && hero.talentState && hero.state==='alive'){
            hero.dashT=0;
            hero.talentState.haste=2;
            ctx.say(caster,hero.role.trait,color);
          }
        });
        break;
      case 'taffy_cat':castUltVisual(key,{origin,target,direction,color});beats(3,.42,()=>{
        wave(target,3.4,color);ctx.sfx('bonk',target);
        for(const body of enemies())if(inside(body,target,3.4)){
          body.statuses.squashed=Math.max(body.statuses.squashed,.63*ctrlScale(body));
          strike(body,{dmg:1,heavy:true,squash:true});
        }
      });break;
      case 'doubao':case 'anon':case 'maodie_maid':{
        const center=key==='maodie_maid'?origin:target,count=key==='anon'?3:2;
        castUltVisual(key,{origin,target:center,direction,color});
        beats(count,.46,index=>pulse(center,4.5,index===count-1?3:0,index===count-1?10:-8));break;
      }
      case 'maodie':{
        castUltVisual(key,{origin,target,direction,color});
        ctx.say(caster,'哈——！',color);wave(origin.clone().addScaledVector(direction,3.5),3.5,color);
        for(const {body} of cone(origin,direction,7,.94,caster))if(body.userData.actor?.team==='enemy')strike(body,{dmg:3,impulse:push(body,origin,17)});
        break;
      }
      case 'anon_school':beats(5,.16,index=>{castUltVisual(key,{origin,target,direction,color,beatIndex:index});pulse(origin.clone().addScaledVector(direction,2+index*2),2.1,2,2,{shock:true});});break;
      case 'nailong_baby':beats(3,.29,index=>{
        castUltVisual(key,{origin,target,direction,color,beatIndex:index});
        const point=origin.clone().addScaledVector(direction,2+index*3);
        beats(1,0,()=>pulse(point,3,2,index?3:7,{water:index===1,shock:index===2},
          ['#ff6741','#33b6ee','#ffdf22'][index]),landingTimes.nailong_baby);
      });break;
      case 'xuewang':beats(2,.55,index=>{
        const crowd=allies();
        castUltVisual(key,{origin,target,direction,color,beatIndex:index,allies:crowd});
        for(const body of crowd){heal(body,1);body.statuses.burn=0;body.userData.burnBy=null;wave(body.pos,1.2,color)}
        pulse(caster.pos,5,1,8,{water:true});
      });break;
      case 'xuewang_ball':
        beats(3,.36,index=>{
          castUltVisual(key,{origin,target,direction,color,beatIndex:index});
          beats(1,0,()=>pulse(target,4,1,4,{water:true}),landingTimes.xuewang_ball);
        });
        break;
      case 'lubi':castUltVisual(key,{origin,target,direction,color});heal(caster,Math.min(2,enemies().filter(body=>inside(body,origin,6)).length));pulse(origin,6,2,14);break;
      case 'zhuzhuxia':{
        const crowd=allies();
        castUltVisual(key,{origin,target,direction,color,allies:crowd});
        const counts=new Map();
        for(const friend of crowd){
          wave(friend.pos,3.5,color);
          for(const body of enemies())if(inside(body,friend.pos,3.5))counts.set(body,Math.min(2,(counts.get(body)??0)+1));
        }
        for(const [body,count] of counts)strike(body,{dmg:count*2,impulse:push(body,origin,7)});
        break;
      }
      case 'fizz':beats(3,.22,index=>{castUltVisual(key,{origin,target,direction,color,beatIndex:index});pulse(origin.clone().addScaledVector(direction,2+index*2),2,1,index===2?9:4,index===2?{stun:2}:{});});break;
      case 'postcoon':{
        const marked=enemies().sort((a,b)=>a.pos.distanceTo(origin)-b.pos.distanceTo(origin)).slice(0,3);
        castUltVisual(key,{origin,target,direction,color,marked});
        for(const body of marked){wave(body.pos,1,color);ctx.say(body,'签收！',color)}
        beats(2,2,index=>{
          if(!index)return;
          const remaining=enemies();
          const signed=marked.filter(body=>remaining.includes(body));
          if(!signed.length)return;
          for(const body of signed){wave(body.pos,1.4,color);strike(body,{dmg:3,heavy:true})}
          for(const friend of allies()){
            const partner=friend.userData.actor;
            if(!isSnap(partner.role?.look)||partner.energy>=ULT.max)continue;
            const amount=Math.min(5,ULT.max-partner.energy);
            partner.energy+=amount;
            ctx.say(friend,`响指 +${amount}`,color);
          }
        });
        break;
      }
      case 'melon':castUltVisual(key,{origin,target,direction,color});beats(4,.18,index=>pulse(origin.clone().addScaledVector(direction,1.5+index*1.8),index===3?3:1.6,2,index===3?10:5));break;
      case 'berry':beats(3,.3,index=>{
        const point=target.clone().add(new THREE.Vector3(Math.cos(index*2.1)*1.6,0,Math.sin(index*2.1)*1.6));
        const ground=ctx.physics.groundAt(point.x,point.z);
        if(Number.isFinite(ground))point.y=ground;
        else point.copy(target);
        castUltVisual(key,{origin,target,point,direction,color,beatIndex:index});
        beats(1,0,()=>{
          pulse(point,2,2,4);
          strawberry(point);
        },landingTimes.berry);
      });break;
      case 'chili':{
        const zone=addZone('chili',target.x,target.z,caster,{radius:4,life:4});
        if(zone){
          castUltVisual(key,{origin,target,direction,color,zone});
          beats(4,1,()=>{
            if(zone.dead)return;
            wave(target,zone.radius,color);
            for(const body of enemies())if(inZone(ctx.physics,zone,body))strike(body,{dmg:1});
          });
        }
        break;
      }
      case 'leopard':{
        castUltVisual(key,{origin,target,direction,color});
        wave(origin.clone().addScaledVector(direction,3.5),3.5,color);ctx.sfx('zap',origin);
        for(const {body} of cone(origin,direction,7,.94,caster))if(body.userData.actor?.team==='enemy'){
          if(body.onIce){ctx.particles.emit('burst',body.pos,{color:'#b8efff',count:16,size:.22});ctx.sfx('shatter',body.pos,{gap:180});}
          strike(body,{dmg:body.onIce?5:3,stun:1,impulse:push(body,origin,9)});
        }
        break;
      }
      case 'snowbell': {
        const forward = direction;
        const finish = origin.clone().addScaledVector(forward,race.length);
        const crossed = new Set();
        let elapsed = 0, previous = 0;
        castUltVisual(key,{origin,direction:forward});
        runEffect({
          done:false,
          update(dt) {
            elapsed += dt;
            const distance = race.length*Math.min(1,elapsed/race.duration);
            for (const body of enemies()) {
              if (crossed.has(body) || Math.abs(body.pos.y-origin.y) >= 2.5) continue;
              const east = body.pos.x-origin.x, north = body.pos.z-origin.z;
              const along = east*forward.x + north*forward.z;
              const across = east*forward.z - north*forward.x;
              if (along < previous || along > distance || Math.abs(across) > race.halfWidth) continue;
              crossed.add(body);
              strike(body,{dmg:2});
            }
            previous = distance;
            if (elapsed < race.duration) return;
            this.done = true;
            ctx.shake(.48);
            pulse(finish,race.radius,3,11,{heavy:true,stun:.75},'#91f9ff');
          },
          dispose() { this.done = true; },
        });
        break;
      }
      case 'gugugaga':beats(4,.27,index=>{castUltVisual(key,{origin,target,direction,color,beatIndex:index,radius:5+index});ctx.say(caster,index<2?'咕！':'嘎！',color);pulse(caster.pos,5+index,1,index===3?14:2)});break;
    }
  }};
}
