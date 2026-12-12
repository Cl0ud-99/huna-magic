import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {FLOORS,REWARDS,waveSummary,PRACTICE_BUILDS} from '../src/campaign/content.js';
import {ENEMIES} from '../src/config.js';
import {CAMPAIGN_ENEMIES} from '../src/campaign/enemyProfiles.js';
import {BOSS_PROFILES} from '../src/campaign/bossProfiles.js';
// 真正执行手册渲染，避免public图鉴另抄数据后与消费配置分离。
test('战役手册实际渲染十八关、两位新首领和全队进修',()=>{
 const target={innerHTML:''};
 const source=readFileSync(new URL('../src/campaign/guide.js',import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,'');
 vm.runInNewContext(source,{FLOORS,REWARDS,waveSummary,PRACTICE_BUILDS,ENEMIES,CAMPAIGN_ENEMIES,BOSS_PROFILES,document:{querySelector:()=>target}});
 assert.equal((target.innerHTML.match(/class="wave"/g)??[]).length,18);
 assert.ok(target.innerHTML.includes('3-6'));assert.ok(target.innerHTML.includes('炼金监考官 96HP'));
 assert.ok(target.innerHTML.includes('秘法总监 125HP'));assert.ok(target.innerHTML.includes('138固定总HP'));
 assert.ok(target.innerHTML.includes('8秒增援'));assert.ok(!target.innerHTML.includes('undefined'));
});
