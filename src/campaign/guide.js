import { FLOORS, REWARDS, waveSummary, PRACTICE_BUILDS } from './content.js';
import { CAMPAIGN_MAPS, DIFFICULTY, stationWaves, routeCap } from './route.js';
import { ENEMIES } from '../config.js';
import { CAMPAIGN_ENEMIES } from './enemyProfiles.js';
import { BOSS_PROFILES } from './bossProfiles.js';
import { STATION_BOSSES } from '../cast.js';
const cfg={...ENEMIES,...CAMPAIGN_ENEMIES};
const escape=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const roster=(list,floor)=>list.map(([kind,count])=>`${escape(cfg[kind].floorNames[floor])} ×${count}`).join('、');
const mechanisms={
 alchemist:'蓝色圆圈随目标移动，最后0.3秒锁定。水弹造成1点伤害，留下3.5秒冰面；每名最多2块，击杀后清除。横移躲落点，近身打断。',
 hooker:'钩索预警0.8秒，最后0.3秒锁向。只拉直线上首位英雄，造成1伤；实体障碍可以挡住。横闪，不要一直沿直线后退。',
 warden:'方框护符给予附近最多2名近战敌人，每名只抵消一次1点伤害，单击最少仍受1伤。不能叠加、不保护首领。控制来源、离圈或击杀即断开。',
};
const totals=waves=>waves.map(waveSummary).reduce((total,w)=>({count:total.count+w.count,hp:total.hp+w.hp}),{count:0,hp:0});
const overall=totals(FLOORS.flatMap(f=>f.waves));
document.querySelector('#guide').innerHTML=`
<nav><a href="./index.html">返回游戏</a><a href="./enemy-guide.html">第一层敌人图鉴</a><a href="./monster-design.html">六图小怪设计稿</a></nav>
<header><span class="seal" aria-hidden="true">✶</span><div><h1>六站战役，三十六关</h1><p>单人或四人小队 · 十二张成长卡 · 六场首领战<br>从浮空炼金露台出发，逐站解锁，自动飞往下一站。</p></div></header>
<section class="rules"><h2>先看这张课间通知</h2><ul>
<li>主线按下方地图顺序推进。六站难度依次为${DIFFICULTY.join('、')}。单人首领生命从第一站的 52 点起，每站增加 15 点。每多一名队友，首领生命增加 12%，四人队共增加 36%。</li>
<li>每站第六关的首领依次为${STATION_BOSSES.map(boss=>escape(boss.name)).join(' → ')}。通关地图可以单独演练，使用本站难度和预设成长。</li>
<li>六站毕业后开放自由挑战。每站从剩下的地图中选一张，首领和难度仍按站次递增。</li>
<li>手控角色法术冷却缩短8%。受击保护时间为手控1秒、队友0.9秒。基础救援耗时1.2秒。</li>
<li>清场回复1心，至少恢复到3心，倒地队员以3心拉起。应急补给再加1心。第5关后及层末满血、清除异常并刷新冷却，保留能量与成长。</li>
<li>每层第 3、6 关各选一张全队成长卡，三选一期间暂停。最后一张选完后查看本局结算。</li>
<li>同一地图内每关间隔3秒，期间仍可施法。待入场增援与未落地敌方投罐都算未清场。</li>
<li>友伤减半后向上取整，每名受击者2秒内最多受一次友伤。自伤、敌伤仍按原规则。</li>
<li>看到红色预警时，利用黄线判断出手时间。首领半血后追加招式伤害从 1 心升至 2 心。前三站首领连续受控后会短暂站稳，利用地形打出的破绽仍可追击。</li>
<li>每站随机抽取阵容 A 或 B，读档和重试保持原阵容。两套阵容前五关都能遇齐地图上的 14 种敌人。第三关、第五关各有一只不同的精英。下方以各站阵容 A 为例。</li>
<li>场上只剩两名或更少敌人才会增援，紫圈提前 1.2 秒标明落点。清场后地阀和星印停止运行。</li>
<li>主线和自由挑战各自自动存档。失败选「重试本关」，刷新后摇铃选「继续」，恢复本关入场时的队伍、成长、血量、能量与统计。演练不覆盖存档。从头开始或通关后，已解锁的地图会保留。</li></ul></section>
<div class="floor-tabs" role="navigation" aria-label="地图目录">${CAMPAIGN_MAPS.map((map,index)=>`<a href="#map-${map.id}">${index+1} · ${escape(map.arena)}</a>`).join('')}</div>
${CAMPAIGN_MAPS.map((map,index)=>`<section id="map-${map.id}" class="floor" style="--ink:${map.color}">
<div class="floor-head"><b class="floor-number">${index+1}</b><div><h2>${escape(map.arena)} · ${DIFFICULTY[index]}</h2><p>${escape(map.theme)}</p></div></div>
<p>${escape(map.briefing)}</p><p>${escape(map.terrain??'')}</p>
<div class="waves">${stationWaves(map.id,index+1).map(wave=>`<article class="wave"><div class="wave-head"><span>关 ${wave.stage}</span><h3>${escape(wave.title.slice(4))}</h3><small>${wave.boss?`首领 ${wave.bossHp} HP`:`${waveSummary(wave).count} 名敌人`}</small></div><p>${escape(wave.sub)}</p>${wave.stage%3===0?'<span class="reward-tag">成长卡 · 全队三选一</span>':''}</article>`).join('')}</div></section>`).join('')}
<section><h2>本局进修上限</h2><div class="rewards">${Object.values(REWARDS).map(reward=>`<article><span>${reward.icon}</span><h3>${reward.name}</h3><p>${reward.desc}</p><small>最多${routeCap(reward.id)}级</small></article>`).join('')}</div></section>
<details><summary>旧版十八关存档与原有单层演练资料</summary><p>固定阵容共 ${overall.count} 名敌人，合计 ${overall.hp} HP，含定时增援。</p>
${FLOORS.map(f=>`<section id="floor-${f.id}" class="floor" style="--ink:${f.color}"><div class="floor-head"><b class="floor-number">${f.id}</b><div><h2>${escape(f.arena)} · ${escape(f.name)}</h2><p>${escape(f.theme)}　${totals(f.waves).count} 名 · ${totals(f.waves).hp} HP</p></div></div>${f.terrain?`<p><strong>场地诀窍　</strong>${escape(f.terrain)}</p>`:''}<p>${escape(f.briefing)}</p>${f.id>1?`<p class="practice">直接演练初始进修：${PRACTICE_BUILDS[f.id].map(id=>REWARDS[id].name).join('、')}。失败结算可重新演练当前层。</p>`:''}
<div class="waves">${f.waves.map((w,i)=>{const s=waveSummary(w),boss=w.boss?(w.bossId?BOSS_PROFILES[w.bossId]:{name:'老院长',cfg:ENEMIES.boss}):null;return `<article class="wave"><div class="wave-head"><span>${f.id}-${i+1}</span><h3>${escape(w.title)}</h3><small>${s.count}名 · ${s.hp}固定总HP</small></div><p>${escape(w.sub)}</p><dl><dt>开场</dt><dd>${roster(w.list,f.id)}${boss?`${w.list.length?'、':''}<strong>${escape(boss.name)} ${boss.cfg.hp}HP</strong>`:''}</dd>${(w.reinforcements??[]).map(r=>`<dt>${r.at}秒增援</dt><dd>${roster(r.list,f.id)}</dd>`).join('')}${w.eliteHp?`<dt>头目</dt><dd>每名 ${w.eliteHp}HP</dd>`:''}${w.hpUp?`<dt>加厚</dt><dd>普通阵容每名 +${w.hpUp}HP，包含固定增援，不加厚首领临时召唤。</dd>`:''}</dl>
${boss?`<p class="boss-note">${w.bossId==='alchemist'?'水电、冰面与实验砝码，半血双剂交替，第二剂会重新锁点，最多5名非护卫召唤物。':w.bossId==='archmage'?'前半铁砧与激光，半血换成四重星陨与水电，最多6名非护卫召唤物。':'保留原院长法术、狂怒连招与召唤。'}</p>`:''}
${(i+1)%3===0?'<span class="reward-tag">成长卡 · 全队三选一</span>':''}</article>`;}).join('')}</div></section>`).join('')}
<section class="new-enemies"><h2>三种新兵种的应对方法</h2>${Object.entries(CAMPAIGN_ENEMIES).map(([kind,c])=>`<article><div><h3>${escape(c.name)}</h3>${Object.values(c.floorNames).map(escape).join('、')}<br><b>${c.hp}HP · 移速${c.speed} · 近战1伤</b></div><p>${mechanisms[kind]}</p></article>`).join('')}</section>
<section><h2>进修单：上限是本局，不是永久成长</h2><div class="rewards">${Object.values(REWARDS).map(r=>`<article><span>${r.icon}</span><h3>${r.name}</h3><p>${r.desc}</p><small>最多${r.max}级</small></article>`).join('')}</div></section>
<footer>固定总HP含开场阵容与定时增援，不含首领临时召唤。</footer></details>`;
