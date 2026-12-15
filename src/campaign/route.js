import { FLOORS, REWARDS } from './content.js';
import { EXTRA_MAPS } from './extraMaps.js';
import { formation, monsters } from './monsters.js';

export const MAPS = [...FLOORS, ...EXTRA_MAPS];
export const DIFFICULTY = ['简单','普通','进阶','困难','专家','大师'];
export const ROUTE_TOTAL = MAPS.length * 6;
export const validMap = id => MAPS.some(map => map.id === id);
export const routeCap = id => REWARDS[id].max * 2;

const lessons=['入场','拆阵','精英','配合','混战'];
const openings=['靠近元素石充能','分守两岸，靠近绿圈施法','抢星印回能','把敌人推向红菇','顺风穿过金铃','靠近亮笔施法'];

export function stationWaves(id, station, monsterTeam=0) {
  const map = MAPS.find(entry => entry.id === id);
  const rank = station - 1;
  return map.waves.map((entry,index) => {
    const stage = index + 1;
    const roster=formation(id,station,stage,monsterTeam);
    const wave = {
      ...entry, floor:id, floorName:map.name, arena:map.arena, stage, station,
      difficulty:DIFFICULTY[rank], title:`${station}-${stage} ${entry.title}`,
      ...roster, monsterTeam, hpUp:Math.floor(rank/2),
      eliteHp:stage===3?16+rank*5:undefined, bossHp:entry.boss?52+rank*15:undefined,
    };
    if (!entry.boss) {
      const lineup=wave.list.map(([,count,slot])=>`${monsters[id-1][slot].name} ×${count}`);
      wave.title=`${station}-${stage} ${stage===1?entry.title:stage===3?monsters[id-1][12+monsterTeam].name:map.arena+' · '+lessons[index]}`;
      wave.sub=(stage===1?openings[id-1]+' · ':'')+lineup.join('、')+(wave.reinforcements.length?` · ${wave.reinforcements.length} 批援军`:'');
    }
    return wave;
  });
}
