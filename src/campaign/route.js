import { FLOORS, REWARDS } from './content.js';
import { EXTRA_MAPS } from './extraMaps.js';
import { formation, monsters } from './monsters.js';
import { MAP_BOSSES, STATION_BOSSES } from '../cast.js';

export const MAPS = [...FLOORS, ...EXTRA_MAPS];
export const CAMPAIGN_ORDER = [1,4,6,2,5,3];
export const CAMPAIGN_MAPS = CAMPAIGN_ORDER.map(id=>MAPS.find(map=>map.id===id));
export const DIFFICULTY = ['简单','普通','进阶','困难','专家','大师'];
export const ROUTE_TOTAL = MAPS.length * 6;
export const validMap = id => MAPS.some(map => map.id === id);
export const routeCap = id => REWARDS[id].max * 2;

const lessons=['入场','拆阵','精英','配合','混战'];
const openings=['靠近元素石充能','分守两岸，靠近绿圈施法','抢星印回能','把敌人推向红菇','顺风穿过金铃','靠近亮笔施法'];

function bossEncounter(id, boss) {
  const home = MAPS.find(map=>map.id===boss.home);
  const {bossId,bossConfig,sub} = home.waves.find(entry=>entry.boss);
  return {
    boss:true, mapBoss:boss, bossId, bossConfig,
    sub:id===boss.home ? sub : boss.hint,
  };
}

export function stationWaves(id, station, monsterTeam=0, practice=false) {
  const map = MAPS.find(entry => entry.id === id);
  const rank = station - 1;
  const boss = practice ? MAP_BOSSES[id] : STATION_BOSSES[rank];
  return map.waves.map((entry,index) => {
    const stage = index + 1;
    const roster=formation(id,station,stage,monsterTeam);
    const wave = {
      ...(entry.boss ? bossEncounter(id,boss) : entry), floor:id, floorName:map.name, arena:map.arena, stage, station,
      difficulty:DIFFICULTY[rank],
      ...roster, monsterTeam, hpUp:Math.floor(rank/2),
      eliteHp:stage===3 ? 16+rank*5 : stage===5 ? 12+rank*3 : undefined,
      bossHp:entry.boss ? 52+rank*15 : undefined,
    };
    if (entry.boss) {
      wave.title=`${station}-${stage} ${boss.name}`;
    } else {
      const lineup=wave.list.map(([,count,slot])=>`${monsters[id-1][slot].name} ×${count}`);
      const elite = wave.list.find(([kind])=>kind==='elite');
      const title = elite ? monsters[id-1][elite[2]].name : stage===1 ? entry.title : map.arena+' · '+lessons[index];
      wave.title=`${station}-${stage} ${title}`;
      wave.sub=(stage===1?openings[id-1]+' · ':'')+lineup.join('、')+(wave.reinforcements.length?` · ${wave.reinforcements.length} 批援军`:'');
    }
    return wave;
  });
}
