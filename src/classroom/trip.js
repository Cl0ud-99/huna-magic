import { CampaignRun } from '../campaign/run.js';
import { CAMPAIGN_MAPS, CAMPAIGN_ORDER } from '../campaign/route.js';
import { campaignProgress, createCheckpoints, createProgress } from '../campaign/checkpoint.js';
import { DEFAULT_LOOKS, ROLE_ORDER, ROLES, setLineup } from '../roles.js';

export const partyScope = (teamOrSolo) => (
  typeof teamOrSolo === 'boolean' ? (teamOrSolo ? 'solo' : 'squad')
    : Array.isArray(teamOrSolo) && teamOrSolo.length === 1 ? 'solo' : 'squad'
);
export const tripProgress = {
  solo: createProgress(undefined,'solo'),
  squad: createProgress(undefined,'squad'),
};
export const tripSaves = {
  solo: {story:createCheckpoints(undefined,'story.solo'), free:createCheckpoints(undefined,'free.solo')},
  squad: {story:createCheckpoints(undefined,'story.squad'), free:createCheckpoints(undefined,'free.squad')},
};

export function destinations({mode='story',completed=0,current,visited=[]}={}) {
  return CAMPAIGN_MAPS.map((map,index)=>{
    const station=index+1;
    const passed=station<=completed;
    const free=mode==='free' && completed===CAMPAIGN_MAPS.length;
    const active=map.id===(current ?? CAMPAIGN_ORDER[0]);
    const selectable=free ? (current ? active : !visited.includes(map.id)) :
      mode==='practice' ? passed : mode==='story' && active && index<=completed;
    const state=free ? visited.includes(map.id)?'passed':'open' :
      mode==='story' && selectable ? 'current' : passed ? 'passed' :
      index===completed ? 'open' : index===completed+1 ? 'next' : 'locked';
    const status={current:'本次挑战',passed:'已通过',open:'',next:'下一站',locked:'未解锁'}[state];
    return {...map,station,state,status,selectable};
  });
}

export class ClassTrip extends CampaignRun {
  constructor(firstMap=CAMPAIGN_ORDER[0],mode='story',completed=campaignProgress.read()) {
    const station=CAMPAIGN_ORDER.indexOf(firstMap)+1;
    if (!station || !(mode==='story' && station===1 || mode==='practice' && station<=completed ||
        mode==='free' && completed===CAMPAIGN_ORDER.length)) throw new RangeError('该地图尚未开放');
    super({firstMap,linear:mode!=='free',practice:mode==='practice'});
  }
}

export function partyRoles(team, boost) {
  const solo = team.length===1;
  const looks = solo ? [...new Set([...team,...DEFAULT_LOOKS])].slice(0,ROLE_ORDER.length) : team;
  if (!setLineup(looks)) throw new RangeError('阵容中有重复或未开放的角色');
  if (!solo) return ROLE_ORDER.map(id=>ROLES[id]);
  return [boost ? {...ROLES.master,hp:ROLES.master.hp+1} : ROLES.master];
}
