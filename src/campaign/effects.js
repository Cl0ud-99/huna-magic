import { REWARDS } from './content.js';
import { COMBAT } from '../config.js';
import { routeCap } from './route.js';

// 每次从角色底值重算，不能把共享role.perks当局内存储。
export function applyBuild(hero,build=[],route=false){
  const oldMax=hero.maxHp,role=hero.role??{},count={};
  for(const id of build)if(REWARDS[id])count[id]=Math.min(route?routeCap(id):REWARDS[id].max,(count[id]??0)+1);
  hero.perks={...(role.perks??{})};
  hero.maxHp=(role.hp??COMBAT.heroHp)+(count.vitality??0);
  hero.hp=Math.min(hero.maxHp,Math.max(0,hero.hp)+Math.max(0,hero.maxHp-oldMax));
  const controlled=hero.body?.type==='player';
  const controlBonus=controlled ? .92 : 1;
  hero.perks.cdMul=Math.max(.55,(role.perks?.cdMul??1)*controlBonus*.9**(count.haste??0));
  hero.perks.reviveMul=(role.perks?.reviveMul??1)*(1+.25*(count.rescue??0));
  hero.perks.fireBonus=(role.perks?.fireBonus??0)+(count.fire??0);
  hero.speedMul=1+.06*(count.mobility??0);
  hero.campaignPerks={dashCdMul:Math.max(.5,.9**(count.mobility??0)),healBonus:count.supply??0,
    hitProtection:controlled ? 1 : .9,reviveTime:1.2};
}
export function resetBuild(hero){
  hero.maxHp=hero.role?.hp??COMBAT.heroHp;hero.hp=Math.min(hero.hp,hero.maxHp);
  hero.perks={...(hero.role?.perks??{})};hero.speedMul=1;hero.campaignPerks=null;
}
export function settleWave(heroes,full=false){
  for(const hero of heroes){
    const down=hero.state!=='alive';
    if(down){hero.state='alive';hero.hp=Math.min(hero.maxHp,COMBAT.reviveHp);}
    const recovered=Math.max(COMBAT.reviveHp,hero.hp+(down?0:1));
    hero.hp=full?hero.maxHp:Math.min(hero.maxHp,recovered+(hero.campaignPerks?.healBonus??0));
    hero.invuln=Math.max(hero.invuln??0,1.5);hero.friendlyInvuln=0;
    if(full||down){
      for(const k of Object.keys(hero.body.statuses))hero.body.statuses[k]=0;
      hero.body.stun=0;hero.body.vel.set(0,0,0);hero.body.drive.set(0,0,0);
      hero.reviveProgress=0;hero.reviveHeld=false;hero.reviveBy=null;
      hero.overloadT=0;hero.slots.clear();hero.burnT=0;hero.body.userData.burnBy=null;
      hero.downFx?.hide();if(hero.pillar)hero.pillar.group.visible=false;
    }
    if(full){hero.cooldowns={};hero.dashT=0;hero.shield=0;hero.shieldT=0;}
  }
}
