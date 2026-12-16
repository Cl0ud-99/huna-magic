import { Vector3 } from 'three';
import { ctx, hit } from '../spells/core.js';
import { clipSurface } from './workshop.js';

export const TIP=28, BEAM_END=18, BEAM_HALF=.48, METEOR_RADIUS=2.3;
export const HUB=11, BRIDGE=3.5, DOCK=16, WING=8;
const corner=6, cut=3, diagonal=2*HUB-corner;
const edge=[[TIP,WING-cut],[TIP-cut,WING],[DOCK+cut,WING],[DOCK,WING-cut],[DOCK,BRIDGE],[HUB,BRIDGE],[HUB,HUB-corner]];
const quadrant=[...edge,...edge.slice().reverse().map(([along,across])=>[across,along])];
export const outline=Array.from({length:4},(_,index)=>quadrant.map(([x,z])=>[[x,z],[-z,x],[-x,-z],[z,-x]][index])).flat();
function supported(x,z,margin=0){
  const wide=Math.max(Math.abs(x),Math.abs(z)),thin=Math.min(Math.abs(x),Math.abs(z));
  if(wide>TIP-margin)return false;
  if(thin<=BRIDGE-margin)return true;
  if(wide<=HUB-margin)return wide+thin<=diagonal-margin*Math.SQRT2;
  return wide>=DOCK+margin && thin<=WING-margin && thin<=WING-cut+Math.min(wide-DOCK,TIP-wide)-margin*Math.SQRT2;
}
export const discGround=(x,z)=>supported(x,z)?0:-Infinity;
const wide='max(abs(deckXZ.x),abs(deckXZ.y))',thin='min(abs(deckXZ.x),abs(deckXZ.y))';
export const clipStar=material=>clipSurface(material,`${wide}<=${TIP}. && (
  ${thin}<=${BRIDGE} || (${wide}<=${HUB}. && ${wide}+${thin}<=${diagonal}.) ||
  (${wide}>=${DOCK}. && ${thin}<=${WING}. && ${thin}<=${WING-cut}.+min(${wide}-${DOCK}.,${TIP}.-${wide})))`);

const clamp=(value,min,max)=>Math.max(min,Math.min(value,max));
function insetBlock(along,across,halfLength,halfWidth,bevel,margin){
  const length=halfLength-margin,width=halfWidth-margin;
  const limit=halfLength+halfWidth-bevel-margin*Math.SQRT2;
  let forward=Math.min(Math.abs(along),length),side=Math.min(Math.abs(across),width);
  if(forward+side>limit){
    forward=clamp((Math.abs(along)-Math.abs(across)+limit)/2,limit-width,length);
    side=limit-forward;
  }
  return [Math.sign(along)*forward,Math.sign(across)*side];
}

export function discLanding({x,z},margin=1,origin=null,range=Infinity){
  if(supported(x,z,margin))return {x,z};
  const [centerX,centerZ]=insetBlock(x,z,HUB,HUB,corner,margin);
  const options=[{x:centerX,z:centerZ}];
  for(const horizontal of [true,false]){
    const along=horizontal?x:z, across=horizontal?z:x;
    const point=(forward,side)=>horizontal?{x:forward,z:side}:{x:side,z:forward};
    if(margin<=BRIDGE)options.push(point(clamp(along,margin-TIP,TIP-margin),clamp(across,margin-BRIDGE,BRIDGE-margin)));
    const center=(Math.sign(along)||1)*(DOCK+TIP)/2;
    const [forward,side]=insetBlock(along-center,across,(TIP-DOCK)/2,WING,cut,margin);
    options.push(point(center+forward,side));
  }
  const gap=point=>Math.hypot(x-point.x,z-point.z);
  return options.sort((first,second)=>gap(first)-gap(second)).find(point=>!origin||Math.hypot(point.x-origin.x,point.z-origin.z)<=range+1e-6)??{x:origin.x,z:origin.z};
}

function bridgeGate(start,goal,margin){
  const inner=HUB-margin,outer=DOCK+margin;
  for(const point of [start,goal]){
    const axis=Math.abs(point.x)>Math.abs(point.z)?'x':'z',side=axis==='x'?'z':'x';
    const sign=Math.sign(point[axis]),from=start[axis]*sign,to=goal[axis]*sign;
    if(Math.max(from,to)<=inner || Math.min(from,to)>=outer || from===to)continue;
    const crosses=gate=>Math.abs(start[side]+(goal[side]-start[side])*clamp((gate-from)/(to-from),0,1))>BRIDGE-margin;
    if(!crosses(inner) && !crosses(outer))continue;
    const gate=from>outer?outer:from<inner?inner:to>from?outer:inner;
    return {[axis]:gate*sign,[side]:0};
  }
}

export function steerStar(body,direction,goal,obstacles){
  const {pos,radius}=body,speed=direction.length();
  if(!speed)return;
  if(goal && (goal.x-pos.x)*direction.x+(goal.z-pos.z)*direction.z>0){
    const margin=radius+.45;
    const gate=bridgeGate(discLanding(pos,margin),discLanding(goal,margin),margin);
    if(gate)direction.set(gate.x-pos.x,0,gate.z-pos.z).setLength(speed);
  }
  for(const obstacle of obstacles){
    const x=obstacle.x-pos.x,z=obstacle.z-pos.z,clearance=obstacle.radius+radius+.16;
    const ahead=(x*direction.x+z*direction.z)/speed,side=(x*direction.z-z*direction.x)/speed;
    if(ahead<=0 || ahead>clearance+.9 || Math.abs(side)>=clearance)continue;
    const sign=side<0?-1:1;
    direction.set(-sign*z,0,sign*x).setLength(speed);break;
  }
  guardRim(body,direction);
}

export function starStarts(count,reinforcing=false){
  const first=Math.floor(Math.random()*4),sign=Math.random()<.5?-1:1;
  return Array.from({length:count},(_,index)=>{
    const row=Math.floor(index/4),side=row%2?-sign:sign;
    const wing=reinforcing||row>=2;
    const along=(wing?DOCK+2.5:(HUB+DOCK)/2)+Math.random()-.5+(reinforcing?Math.floor(row/2)*3:0);
    const across=side*(wing?4:1.8);
    return [{x:along,z:across},{x:-across,z:along},{x:-along,z:-across},{x:across,z:-along}][(first+index)%4];
  });
}

function guardRim(body,direction){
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
  ctx.sfx('jump',body.pos);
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
      beam={angle,initial:angle,start:time+2,duration:overload?5:6,hit:new Set(),active:false,sounded:false};
      ctx.sfx('rayWarn',new Vector3(0,.2,0));
    }
    if(!meteor && heroes.length && time>=nextMeteor && [2,4,5].includes(stage) && !(stage===4 && beam)){
      const target=heroes[Math.floor(Math.random()*heroes.length)].body.pos;
      meteor={...discLanding(target,METEOR_RADIUS+.4),impact:time+1.6,progress:0};
      ctx.sfx('meteorWarn',new Vector3(meteor.x,.1,meteor.z));
    }
    if(beam){
      const elapsed=time-beam.start;
      beam.active=elapsed>=0;
      if(beam.active && !beam.sounded){beam.sounded=true;ctx.sfx('ray',new Vector3(0,.2,0));}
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
        ctx.sfx('meteor',point);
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
    const hadBeam=!!beam;
    beam=null;nextBeam=Math.max(nextBeam,time+4);
    return hadBeam;
  }
  return {step,avoid,suppress};
}
