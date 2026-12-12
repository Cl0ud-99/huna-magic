// 与渲染无关的局内战役：清场、领奖、推进分别只有一个入口。
import { CAMPAIGN_WAVES, REWARDS, REWARD_ORDER, PRACTICE_BUILDS } from './content.js';
export class CampaignRun {
  constructor({floor=1,practice=false}={}){
    if(!Number.isInteger(floor)||floor<1||floor>3)throw new RangeError('演练层必须为1～3');
    this.practice=!!practice;this.startFloor=this.practice?floor:1;
    this.waves=CAMPAIGN_WAVES.filter(w=>!this.practice||w.floor===floor);
    this.index=0;this.cleared=false;this.finished=false;this.pendingReward=null;
    this.build=[...PRACTICE_BUILDS[this.startFloor]];
  }
  get current(){return this.waves[this.index];}
  clearWave(index){
    if(this.finished||this.cleared||index!==this.index+1)return null;
    this.cleared=true;
    if(this.index===this.waves.length-1){this.finished=true;return {type:'victory'};}
    const def=this.current;
    if(def.stage===3||def.stage===6){
      const preferred=REWARD_ORDER[(def.floor-1)*2+(def.stage===6?1:0)]??REWARD_ORDER[0];
      const count=id=>this.build.filter(x=>x===id).length;
      this.pendingReward=[...new Set([...preferred,...Object.keys(REWARDS)])].filter(id=>count(id)<REWARDS[id].max).slice(0,3);
      return {type:'reward',options:this.pendingReward.map(id=>({...REWARDS[id],level:count(id)+1})),floorEnd:def.stage===6};
    }
    return {type:'break'};
  }
  choose(id){
    if(!this.pendingReward?.includes(id))return false;
    this.build.push(id);this.pendingReward=null;return true;
  }
  advance(){
    if(this.finished||!this.cleared||this.pendingReward)return false;
    this.index++;this.cleared=false;return true;
  }
  snapshot(){return {floor:this.current.floor,localWave:this.current.stage,wave:this.index+1,total:this.waves.length,practice:this.practice,build:[...this.build],finished:this.finished,pendingReward:this.pendingReward?[...this.pendingReward]:null};}
}
