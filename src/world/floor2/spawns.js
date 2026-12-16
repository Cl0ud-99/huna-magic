import { ROLE_ORDER } from '../../roles.js';
import { BANK, END, DEPTH } from '../workshop.js';

const slots=[-1,1].flatMap(side=>[-1,1].map(lane=>({x:side*(BANK+3),z:lane*1.7})));

function shuffle(values,random){
  const result=values.slice();
  for(let index=result.length-1;index>0;index--){
    const other=Math.floor(random()*(index+1));
    [result[index],result[other]]=[result[other],result[index]];
  }
  return result;
}

export function heroStarts(random=Math.random){
  return Object.fromEntries(shuffle(ROLE_ORDER,random).map((role,index)=>[role,slots[index]]));
}

function gridAxis(start,end,spacing){
  const intervals=Math.max(1,Math.round((end-start)/spacing));
  return Array.from({length:intervals+1},(_,index)=>start+(end-start)*index/intervals);
}
const rows=gridAxis(-DEPTH+2,DEPTH-2,3.5);
const candidates=gridAxis(BANK+2.5,END-1.5,3.2).flatMap(x=>rows.map(z=>({x,z})));
const distance=(first,second)=>Math.hypot(first.x-second.x,first.z-second.z);

export function enemyStarts(count,physics,reinforcing=false,random=Math.random){
  const firstSide=random()<.5?-1:1;
  const occupied=(physics?.bodies??[]).filter(body=>!body.fallen&&!body.offIsland&&(reinforcing||body.type==='player'||body.type==='apprentice')).map(body=>body.pos);
  const positions=[];
  const banks=[firstSide,-firstSide].map(side=>shuffle(candidates,random)
    .map(({x,z})=>({x:x*side,z}))
    .filter(point=>slots.every(slot=>distance(point,slot)>=6) &&
      physics.circles.every(circle=>distance(point,circle)>circle.radius+1.1)));
  for(let index=0;index<count;index++){
    const bank=banks[index%2];
    const clearance=point=>occupied.reduce((gap,other)=>Math.min(gap,distance(point,other)),Infinity);
    let choice=bank.findIndex(point=>clearance(point)>=4.5);
    if(choice<0)choice=bank.reduce((best,point,slot)=>clearance(point)>clearance(bank[best])?slot:best,0);
    const [point]=bank.splice(choice,1);
    positions.push(point);
    occupied.push(point);
  }
  return positions;
}
