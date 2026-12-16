// 与渲染无关的局内战役：清场、领奖、推进分别只有一个入口。
import { CAMPAIGN_WAVES, REWARDS, REWARD_ORDER, PRACTICE_BUILDS } from './content.js';
import { CAMPAIGN_ORDER, ROUTE_TOTAL, routeCap, stationWaves, validMap } from './route.js';

const practiceCards = ['vitality','mobility','haste','fire','vitality','haste','rescue','supply','mobility','fire'];

export class CampaignRun {
  constructor({floor=1,practice=false,linear=false,firstMap=linear?CAMPAIGN_ORDER[0]:undefined,monsterSeed}={}){
    if(!Number.isInteger(floor)||floor<1||floor>3)throw new RangeError('演练层必须为1～3');
    if(firstMap!==undefined&&!validMap(firstMap))throw new RangeError('未知地图');
    if(linear&&!practice&&firstMap!==CAMPAIGN_ORDER[0])throw new RangeError('主线从第一站开始');
    this.linear=linear;
    this.route=firstMap?[firstMap]:null;
    this.practice=!!practice;this.startFloor=firstMap??(this.practice?floor:1);
    if(this.route)this.monsterSeed=monsterSeed??Math.floor(Math.random()*64);
    const station=linear?CAMPAIGN_ORDER.indexOf(firstMap)+1:1;
    this.waves=this.route?stationWaves(firstMap,station,this.monsterSeed&1,this.practice&&!linear):CAMPAIGN_WAVES.filter(w=>!this.practice||w.floor===floor);
    this.total=this.route&&!this.practice?ROUTE_TOTAL:this.waves.length;
    this.index=0;this.cleared=false;this.finished=false;this.pendingReward=null;
    this.build=this.route?practiceCards.slice(0,2*(station-1)):[...PRACTICE_BUILDS[this.startFloor]];
  }
  // 仅恢复完整战役入场点。逐次走原有三选一和推进规则，不信任存档里的索引或属性。
  static fromSnapshot(data) {
    if (!data || data.practice !== false || data.finished !== false || data.pendingReward !== null ||
        data.total !== (data.route ? ROUTE_TOTAL : CAMPAIGN_WAVES.length) || !Number.isInteger(data.wave) ||
        data.wave < 1 || data.wave > data.total || !Array.isArray(data.build)) return null;
    if (data.route !== undefined && (!Array.isArray(data.route) || data.route.length !== Math.ceil(data.wave / 6) ||
        !data.route.every(validMap) || new Set(data.route).size !== data.route.length)) return null;
    if (data.linear !== undefined && (data.linear !== true || !data.route ||
        !data.route.every((id,index)=>id===CAMPAIGN_ORDER[index]))) return null;
    if(data.monsterSeed!==undefined&&(!Number.isInteger(data.monsterSeed)||data.monsterSeed<0||data.monsterSeed>63))return null;
    const run = new CampaignRun({linear:data.linear,firstMap:data.route?.[0],monsterSeed:data.monsterSeed??0});
    for (let wave = 1; wave < data.wave; wave++) {
      const event = run.clearWave(wave);
      if (event.type === 'reward' && !run.choose(data.build[run.build.length])) return null;
      if (!run.advance(run.awaitingMap ? data.route[wave/6] : undefined)) return null;
    }
    if (run.build.length !== data.build.length || run.current.floor !== data.floor ||
        run.current.stage !== data.localWave) return null;
    return run;
  }
  get current(){return this.waves[this.index];}
  clearWave(index){
    if(this.finished||this.cleared||index!==this.index+1)return null;
    this.cleared=true;
    const def=this.current;
    if(def.stage===3||def.stage===6){
      const preferred=REWARD_ORDER[(((def.station??def.floor)-1)*2+(def.stage===6?1:0))%REWARD_ORDER.length];
      const count=id=>this.build.filter(x=>x===id).length;
      const cap=id=>this.route?routeCap(id):REWARDS[id].max;
      this.pendingReward=[...new Set([...preferred,...Object.keys(REWARDS)])].filter(id=>count(id)<cap(id)).slice(0,3);
      return {type:'reward',options:this.pendingReward.map(id=>({...REWARDS[id],max:cap(id),level:count(id)+1})),floorEnd:def.stage===6,final:this.index===this.total-1};
    }
    return {type:'break'};
  }
  choose(id){
    if(!this.pendingReward?.includes(id))return false;
    this.build.push(id);this.pendingReward=null;
    this.finished=this.index===this.total-1;
    return true;
  }
  get awaitingMap(){return !!this.route&&this.cleared&&!this.pendingReward&&!this.finished&&this.current.stage===6;}
  advance(nextMap){
    if(this.finished||!this.cleared||this.pendingReward)return false;
    if(this.awaitingMap){
      if(this.linear){
        const required=CAMPAIGN_ORDER[this.route.length];
        if(nextMap!==undefined&&nextMap!==required)return false;
        nextMap=required;
      }
      if(!validMap(nextMap)||this.route.includes(nextMap))return false;
      this.route.push(nextMap);
      this.waves.push(...stationWaves(nextMap,this.route.length,(this.monsterSeed>>(this.route.length-1))&1));
    }else if(nextMap!==undefined)return false;
    this.index++;this.cleared=false;return true;
  }
  snapshot(){return {floor:this.current.floor,localWave:this.current.stage,wave:this.index+1,total:this.total,practice:this.practice,build:[...this.build],finished:this.finished,pendingReward:this.pendingReward?[...this.pendingReward]:null,...(this.linear?{linear:true}:{}),...(this.route?{route:[...this.route],monsterSeed:this.monsterSeed}:{})};}
}
