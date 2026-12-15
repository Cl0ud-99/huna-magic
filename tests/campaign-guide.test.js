import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {FLOORS,REWARDS,waveSummary,PRACTICE_BUILDS} from '../src/campaign/content.js';
import {ENEMIES} from '../src/config.js';
import {CAMPAIGN_ENEMIES} from '../src/campaign/enemyProfiles.js';
import {BOSS_PROFILES} from '../src/campaign/bossProfiles.js';
import {MAPS, DIFFICULTY, stationWaves, routeCap} from '../src/campaign/route.js';
// 真正执行手册渲染，避免public图鉴另抄数据后与消费配置分离。
test('战役手册展示六张地图和十二次成长，保留旧存档的十八关资料',()=>{
 const target={innerHTML:''};
 const source=readFileSync(new URL('../src/campaign/guide.js',import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,'');
 vm.runInNewContext(source,{MAPS,DIFFICULTY,stationWaves,routeCap,FLOORS,REWARDS,waveSummary,PRACTICE_BUILDS,ENEMIES,CAMPAIGN_ENEMIES,BOSS_PROFILES,document:{querySelector:()=>target}});
 const [current,legacy]=target.innerHTML.split('<details>');
 assert.equal((current.match(/class="wave"/g)??[]).length,36);
 assert.equal((current.match(/class="reward-tag"/g)??[]).length,12);
 for(const map of MAPS)assert.ok(current.includes(map.arena));
 assert.equal((legacy.match(/class="wave"/g)??[]).length,18);
 assert.equal((legacy.match(/class="reward-tag"/g)??[]).length,6);
 assert.ok(target.innerHTML.includes('3-6'));assert.ok(target.innerHTML.includes('炼金监考官 84HP'));
 assert.ok(target.innerHTML.includes('秘法总监 110HP'));assert.ok(target.innerHTML.includes('121固定总HP'));
 for(const term of ['双桥工坊','冷却管','深沟','星轨观测台','重试本关','星印','蒸汽','215 名敌人','964 HP','至少恢复到3心']) assert.ok(target.innerHTML.includes(term),term);
 assert.ok(target.innerHTML.includes('8秒增援'));assert.ok(!target.innerHTML.includes('undefined'));
 const units={...ENEMIES,...CAMPAIGN_ENEMIES};
 const rows=[...target.innerHTML.matchAll(/<dt>(?:开场|\d+秒增援)<\/dt><dd>(.*?)<\/dd>/g)];
 const expected=FLOORS.flatMap(floor=>floor.waves.flatMap(wave=>[wave,...(wave.reinforcements??[])].map(group=>
  group.list.map(([kind,count])=>`${units[kind].floorNames[floor.id]} ×${count}`).join('、'))));
 assert.deepEqual(rows.map(([,row])=>row.replace(/、?<strong>.*<\/strong>/,'')),expected);
});
