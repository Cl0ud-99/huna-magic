import { Vector3 } from 'three';
import { hit } from '../spells/core.js';
import { clipSurface } from './workshop.js';

export const TIP=31, BEAM_END=18, BEAM_HALF=.48, METEOR_RADIUS=2.3;
const waist=10, diagonal=30, cut=3, bevel=TIP+waist-cut;
const quadrant=[[TIP,waist-cut],[TIP-cut,waist],[diagonal-waist,waist],[waist,diagonal-waist],[waist,TIP-cut],[waist-cut,TIP]];
export const outline=Array.from({length:4},(_,index)=>quadrant.map(([x,z])=>[[x,z],[-z,x],[-x,-z],[z,-x]][index])).flat();
function supported(x,z,margin=0){
  const wide=Math.max(Math.abs(x),Math.abs(z)),thin=Math.min(Math.abs(x),Math.abs(z));
  const sum=wide+thin+margin*Math.SQRT2;
  return sum<=diagonal || (wide<=TIP-margin && thin<=waist-margin && sum<=bevel);
}
export const discGround=(x,z)=>supported(x,z)?0:-Infinity;
export const clipStar=material=>clipSurface(material,`dot(abs(deckXZ),vec2(1.))<=${diagonal}. || (max(abs(deckXZ.x),abs(deckXZ.y))<=${TIP}. && min(abs(deckXZ.x),abs(deckXZ.y))<=${waist}. && dot(abs(deckXZ),vec2(1.))<=${bevel}.)`);

export function discLanding({x,z},margin=1,origin=null,range=Infinity){
  if(supported(x,z,margin))return {x,z};
  const limit=(value,max)=>Math.sign(value)*Math.min(Math.abs(value),max);
  const scale=(diagonal-margin*Math.SQRT2)/(Math.abs(x)+Math.abs(z));
  const options=[{x:x*scale,z:z*scale}];
  for(const horizontal of [true,false]){
    const along=limit(horizontal?x:z,TIP-margin);
    const across=limit(horizontal?z:x,Math.min(waist-margin,bevel-margin*Math.SQRT2-Math.abs(along)));
    options.push(horizontal?{x:along,z:across}:{x:across,z:along});
  }
  const gap=point=>Math.hypot(x-point.x,z-point.z);
  return options.sort((first,second)=>gap(first)-gap(second)).find(point=>!origin||Math.hypot(point.x-origin.x,point.z-origin.z)<=range+1e-6)??{x:origin.x,z:origin.z};
}

export function guardRim(body,direction){
  const speed=direction.length();
  if(!speed)return;
  const {x,z}=body.pos;
  const ahead={x:x+direction.x*1.35/speed,z:z+direction.z*1.35/speed};
  if(supported(ahead.x,ahead.z,body.radius+.28))return;
  const safe=discLanding(ahead,body.radius+.28);
  direction.set(safe.x-x,0,safe.z-z);
  if(direction.length()<.35)direction.set(-x,0,-z);
  direction.setLength(speed);
}

export function jumpStarBeam(hero){
  const body=hero.body;
  if(!body.grounded || body.stun>0 || !hero.canAct())return;
  body.vel.y=7.6;
  body.grounded=false;
}

function beamDistance({x,z},angle){
  const along=x*Math.cos(angle)+z*Math.sin(angle);
  return along>=0 && along<=BEAM_END ? z*Math.cos(angle)-x*Math.sin(angle) : Infinity;
}

export function starHazards(stage,particles){
  let beam=null,meteor=null,nextBeam=4,nextMeteor=3,round=0;
  function step(time,heroes,enemies,rage,overload){
    if(!beam && time>=nextBeam && (stage===3 || stage===4 || stage===5 || (stage===6 && rage)) && !(stage===4 && meteor)){
      const angle=round++*2.4;
      beam={angle,initial:angle,start:time+2,duration:overload?5:6,hit:new Set(),active:false};
    }
    if(!meteor && heroes.length && time>=nextMeteor && [2,4,5].includes(stage) && !(stage===4 && beam)){
      const target=heroes[Math.floor(Math.random()*heroes.length)].body.pos;
      meteor={...discLanding(target,METEOR_RADIUS+.4),impact:time+1.6,progress:0};
    }
    if(beam){
      const elapsed=time-beam.start;
      beam.active=elapsed>=0;
      beam.angle=beam.initial+Math.max(0,elapsed)*Math.PI*2/beam.duration;
      if(elapsed>=beam.duration){
        beam=null;
        nextBeam=time+(overload?2:stage===4?5:3.5);
      }else if(beam.active){
        for(const actor of [...heroes,...enemies]){
          const body=actor.body;
          if(beam.hit.has(actor)||body.pos.y>.55||Math.abs(beamDistance(body.pos,beam.angle))>BEAM_HALF)continue;
          beam.hit.add(actor);
          hit(body,{spell:'starBeam',dmg:1,impulse:new Vector3(-Math.sin(beam.angle)*2,1,Math.cos(beam.angle)*2),stun:.1});
        }
      }
    }
    if(meteor){
      meteor.progress=1-(meteor.impact-time)/1.6;
      if(time>=meteor.impact){
        const point=new Vector3(meteor.x,.1,meteor.z);
        particles.emit('burst',point,{color:'#ff97bf',count:22,size:.17});
        particles.emit('ring',point,{color:'#ff7a68'});
        for(const actor of [...heroes,...enemies]){
          const {x,z,y}=actor.body.pos;
          if(y>2.5 || Math.hypot(x-point.x,z-point.z)>METEOR_RADIUS)continue;
          const impulse=new Vector3(x-point.x,0,z-point.z).setLength(3).setY(6);
          hit(actor.body,{spell:'starFall',dmg:heroes.includes(actor)?1:2,impulse,stun:.2});
        }
        meteor=null;nextMeteor=time+(stage===5?4:6);
      }
    }
    return {beam,meteor,rage,overload};
  }
  function avoid(ally){
    const {pos}=ally.body;
    if(beam?.active && !beam.hit.has(ally)){
      const gap=beamDistance(pos,beam.angle);
      if(gap>0 && gap<BEAM_HALF+Math.hypot(pos.x,pos.z)*.18)jumpStarBeam(ally);
    }
    if(!meteor || Math.hypot(pos.x-meteor.x,pos.z-meteor.z)>METEOR_RADIUS+.5)return false;
    const escape=ally.moveDir.set(pos.x-meteor.x,0,pos.z-meteor.z);
    if(escape.lengthSq()<.01)escape.set(1,0,0);
    if(!supported(pos.x,pos.z,3))escape.set(-pos.x,0,-pos.z);
    escape.normalize();return true;
  }
  function suppress(time){
    beam=null;nextBeam=Math.max(nextBeam,time+4);
  }
  return {step,avoid,suppress};
}
