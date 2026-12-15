import { CampaignRun } from '../campaign/run.js';
import { MAPS } from '../campaign/route.js';
import { DEFAULT_LOOKS, ROLE_ORDER, ROLES, setLineup } from '../roles.js';

export function destinations(visited = []) {
  return MAPS.map(map=>({
    ...map, status:visited.includes(map.id) ? '已通过' : '',
  }));
}

export class ClassTrip extends CampaignRun {
  constructor(firstMap) {
    if (firstMap===undefined) throw new RangeError('请选择首站地图');
    super({firstMap});
  }
}

export function partyRoles(team, boost) {
  const solo = team.length===1;
  const looks = solo ? [...new Set([...team,...DEFAULT_LOOKS])].slice(0,ROLE_ORDER.length) : team;
  if (!setLineup(looks)) throw new RangeError('阵容中有重复或未开放的角色');
  if (!solo) return ROLE_ORDER.map(id=>ROLES[id]);
  return [boost ? {...ROLES.master,hp:ROLES.master.hp+1} : ROLES.master];
}
