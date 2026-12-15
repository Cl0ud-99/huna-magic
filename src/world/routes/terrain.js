import { clipSurface } from '../workshop.js';

export const mushrooms = [[-9,-10],[9,-10],[-16,0],[16,0],[-10,9],[10,9]];
export const pens = [[-14,-10],[-9,10],[9,-10],[14,10]];
export const lanes = [[-19,1,-.04,-1],[0,-12,1,0],[19,1,.04,1]].map(([x,z,dx,dz])=>({x,z,dx,dz}));
export const outlines = {
  4: [[-25,-20],[25,-20],[11.25,20],[-11.25,20]],
  5: [[-27,17.65625],[-27,-6],[-15,-22],[15,-22],[27,-6],[27,17.65625],[11,17.65625],[11,2],[6,-3],[-6,-3],[-11,2],[-11,17.65625]],
  6: [[-22,-17],[-11,-20],[0,-17],[11,-20],[22,-17],[22,17],[11,14],[0,17],[-11,14],[-22,17]].map(([east,south])=>[east,south+Math.sign(south)*13/11]),
};
const clamp=(value,low,high)=>Math.max(low,Math.min(high,value));
const distance=(first,second)=>Math.hypot(first.x-second.x,first.z-second.z);
const starts={4:[0,-15],5:[-19,13],6:[0,9]};
const limits={
  4: (east,margin)=>[-20+margin,Math.min(20-margin,(18.125-east-margin*1.06)/.34375)],
  5: (east,margin)=>[Math.max(-22+margin,(east-15)*4/3-22+margin*5/3),east>=11+margin?17.65625-margin:Math.max(-3-margin,east-9-margin*Math.SQRT2)],
  6: (east,margin)=>[-20-13/11+Math.abs(east-11)*3/11+margin*1.04,14+13/11+Math.abs(east-11)*3/11-margin*1.04],
};
const tests={
  4:'abs(deckXZ.y)<=20. && abs(deckXZ.x)+.34375*deckXZ.y<=18.125',
  5:'abs(deckXZ.x)<=27. && deckXZ.y<=17.65625 && deckXZ.y>=max(-22.,(abs(deckXZ.x)-15.)*4./3.-22.) && (abs(deckXZ.x)>=11. || deckXZ.y<=max(-3.,abs(deckXZ.x)-9.))',
  6:'abs(deckXZ.x)<=22. && abs(deckXZ.y+3.-abs(abs(deckXZ.x)-11.)*3./11.)<=200./11.',
};

export function terrain(floor){
  const [centerX,centerZ]=starts[floor];
  const heroes=[[-2,-1],[2,-1],[-2,1],[2,1]].map(([east,south])=>({x:centerX+east,z:centerZ+south}));
  const width={4:25,5:27,6:22}[floor];
  function ground(x,z){
    const [low,high]=limits[floor](Math.abs(x),0);
    return Math.abs(x)<=width && z>=low && z<=high ? 0 : -Infinity;
  }
  function landing(point,margin=1,origin=null,range=Infinity){
    const edge=floor===4?width-1.41*margin:width-margin;
    const project=east=>{
      const [low,high]=limits[floor](Math.abs(east),margin);
      return {x:east,z:clamp(point.z,low,high)};
    };
    const choices=[project(clamp(point.x,-edge,edge))];
    if(floor===5)choices.push(project(11+margin),project(-11-margin));
    if(floor===4)choices.push(project(clamp(point.x,-11,11)));
    return choices.sort((first,second)=>distance(first,point)-distance(second,point))
      .find(candidate=>!origin||distance(candidate,origin)<=range+.0001)??{x:origin.x,z:origin.z};
  }
  function walk(body,dir,goal,obstacles){
    const speed=dir.length(), pos=body.pos, margin=body.radius+.5;
    if(!speed)return;
    if(floor===5 && goal && (goal.x-pos.x)*dir.x+(goal.z-pos.z)*dir.z>0){
      const side=Math.sign(pos.x);
      if(pos.z>-6 && goal.x*side<12)dir.set(side*16-pos.x,0,-10-pos.z).setLength(speed);
      else if(goal.z>-6 && pos.x*Math.sign(goal.x)<13)dir.set(Math.sign(goal.x)*16-pos.x,0,-10-pos.z).setLength(speed);
    }
    for(const wall of obstacles){
      const east=wall.x-pos.x,south=wall.z-pos.z;
      const ahead=(east*dir.x+south*dir.z)/speed,side=(east*dir.z-south*dir.x)/speed;
      if(ahead<=0||ahead>wall.radius+margin+.8||Math.abs(side)>wall.radius+margin)continue;
      const sign=side<0?-1:1;
      dir.set(-sign*south,0,sign*east).setLength(speed);break;
    }
    const safe=landing({x:pos.x+dir.x*1.5/speed,z:pos.z+dir.z*1.5/speed},margin);
    dir.set(safe.x-pos.x,0,safe.z-pos.z).setLength(speed);
  }
  const candidates=[];
  for(let east=-24;east<=24;east+=4)for(let south=-16;south<=16;south+=4){
    const point={x:east,z:south};
    if(distance(landing(point,2),point)>.001||heroes.some(start=>distance(point,start)<7))continue;
    if(floor===4 && (south>=13||mushrooms.some(([x,z])=>distance(point,{x,z})<3)))continue;
    candidates.push(point);
  }
  function positions(count,physics){
    const occupied=physics.bodies.filter(body=>!body.fallen).map(body=>body.pos);
    const available=candidates.filter(point=>physics.circles.every(circle=>distance(point,circle)>circle.radius+1.2));
    return Array.from({length:count},()=>{
      let best=-Infinity,chosen;
      for(const point of available){
        const score=occupied.reduce((gap,other)=>Math.min(gap,distance(point,other)),11)+Math.random()*3;
        if(score>best){best=score;chosen=point;}
      }
      occupied.push(chosen);return {...chosen};
    });
  }
  return {ground,landing,positions,heroes,walk,clip:material=>clipSurface(material,tests[floor])};
}
