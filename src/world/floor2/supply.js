import { Vector3 } from 'three';
import { glowMaterial } from '../../util.js';
import { ctx } from '../../spells/core.js';
import { healPickup } from '../../studentProfiles.js';
import { block, drum, group, ring, turn, iron, brass, enamel } from './parts.js';

const mint=glowMaterial('#65ffbb');
const nearby=(hero,station)=>hero.state==='alive' && hero.hp>0 && !hero.body.offIsland && !hero.body.fallen &&
  Math.hypot(hero.body.pos.x-station.x,hero.body.pos.z-station.z)<=3;

function makeBoiler(root,side){
  const x=side*13, z=0, base=group(root,x,0,z);
  drum(base,enamel,0,.024,0,1.06,.048);
  ring(base,brass,0,.05,0,1.04,.055);
  ring(base,mint,0,.043,0,3,.028,64);
  const cross=group(base,0,.53,0);
  for(const angle of [0,Math.PI/2])block(cross,mint,0,0,0,1.3,.16,.39,.06).rotation.y=angle;
  const ticks=Array.from({length:10},(_,index)=>{
    const angle=index*turn/10;
    const part=block(base,iron,1.34*Math.sin(angle),.055,1.34*Math.cos(angle),.67,.08,.22,.03);
    part.rotation.y=angle;return part;
  });
  return {x,z,charge:0,last:-Infinity,notified:false,draw(time){
    cross.position.y=.44+.11*Math.sin(time*3);
    ticks.forEach((part,index)=>{part.material=index<Math.floor(this.charge*10)?mint:iron;});
  }};
}

export function twinSupply(root){
  const stations=[-1,1].map(side=>makeBoiler(root,side));
  let unsubscribe,flashUntil=0;
  function stop(){
    unsubscribe?.();unsubscribe=null;flashUntil=0;
    for(const station of stations){station.charge=0;station.last=-Infinity;station.notified=false;station.draw(0);}
  }
  function start(){
    stop();
    unsubscribe=ctx.events.on('cast',({caster,backfire})=>{
      if(backfire || caster?.team!=='player')return;
      for(const station of stations){
        if(!nearby(caster,station)||ctx.physics.time-station.last<.5)continue;
        station.last=ctx.physics.time;
        station.charge=Math.min(1,station.charge+.2);
      }
    });
  }
  function step(time,dt,heroes){
    for(const station of stations){
      const count=heroes.filter(hero=>nearby(hero,station)).length;
      station.charge=Math.min(1,station.charge+dt*(1+count)/15);
    }
    if(stations.every(station=>station.charge>=1-1e-8)){
      flashUntil=time+1.6;
      ctx.sfx('both',new Vector3(0,.5,0));
      let healed=false;
      for(const station of stations){
        station.charge=0;station.notified=false;
        ctx.particles.emit('burst',new Vector3(station.x,.38,station.z),{color:'#68ffb9',count:18});
      }
      for(const hero of heroes){
        if(hero.state!=='alive'||hero.hp<=0)continue;
        const before=hero.hp;
        if(hero.maxHp)healPickup(hero,1);
        if(hero.hp>before)healed=true;
        hero.body.statuses.burn=0;hero.body.userData.burnBy=null;
        for(const key of Object.keys(hero.cooldowns??{}))hero.cooldowns[key]=Math.max(ctx.physics.time,hero.cooldowns[key]-2);
        ctx.particles.emit('ring',hero.body.pos,{color:'#68ffb9'});
        ctx.say(hero.body,'补给！回血 · 灭火 · 减冷却','#68ffb9');
      }
      if(healed)ctx.sfx('heal',new Vector3(0,.5,0),{gap:200});
    }else{
      for(const station of stations){
        if(station.charge>=1-1e-8&&!station.notified){
          station.notified=true;
          ctx.sfx('furnace',new Vector3(station.x,.4,station.z));
        }
      }
    }
    stations.forEach(station=>station.draw(time));
    return time<flashUntil?'双炉补给 · 回血灭火，冷却 −2 秒':`补给炉 · 上 ${Math.floor(stations[0].charge*100)}%　下 ${Math.floor(stations[1].charge*100)}%`;
  }
  return {start,stop,step};
}
