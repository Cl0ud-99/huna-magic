import"./modulepreload-polyfill-P2Xu9kJm.js";import{D as e,O as t,b as n,g as r,h as i,m as a,o,r as s,s as c,t as l,v as u}from"./route-DOneinOu.js";import{o as d}from"./config-Bss3mZaf.js";import{i as f}from"./cast-BRAlX8nG.js";import{n as p}from"./mobWaves-BK_x1LGY.js";var m={...d,...t},h=e=>String(e).replace(/[&<>"']/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`,"'":`&#39;`})[e]),g=(e,t)=>e.map(([e,n])=>`${h(m[e].floorNames[t])} ×${n}`).join(`、`),_={alchemist:`蓝色圆圈随目标移动，最后0.3秒锁定。水弹造成1点伤害，留下3.5秒冰面；每名最多2块，击杀后清除。横移躲落点，近身打断。`,hooker:`钩索预警0.8秒，最后0.3秒锁向。只拉直线上首位英雄，造成1伤；实体障碍可以挡住。横闪，不要一直沿直线后退。`,warden:`方框护符给予附近最多2名近战敌人，每名只抵消一次1点伤害，单击最少仍受1伤。不能叠加、不保护首领。控制来源、离圈或击杀即断开。`},v=e=>e.map(u).reduce((e,t)=>({count:e.count+t.count,hp:e.hp+t.hp}),{count:0,hp:0}),y=a.map(e=>({...e,waves:e.waves.map((t,n)=>p({...t,floor:e.id,stage:n+1},2))})),b=v(y.flatMap(e=>e.waves));document.querySelector(`#guide`).innerHTML=`
<nav><a href="./index.html">返回游戏</a><a href="./studio.html#campaign">游戏资产馆</a><a href="./enemy-guide.html">第一层敌人图鉴</a><a href="./monster-design.html">六图小怪设计稿</a></nav>
<header><span class="seal" aria-hidden="true">✶</span><div><h1>六站战役，三十六关</h1><p>单人或四人小队 · 十二张成长卡 · 六场首领战<br>从浮空炼金露台出发，逐站解锁，自动飞往下一站。</p></div></header>
<section class="rules"><h2>先看这张课间通知</h2><ul>
<li>主线按下方地图顺序推进。六站难度依次为${s.join(`、`)}。单人首领生命从第一站的 52 点起，每站增加 15 点。每多一名队友，首领生命增加 12%，四人队共增加 36%。</li>
<li>每站第六关的首领依次为${f.map(e=>h(e.name)).join(` → `)}。通关地图可以单独演练，使用本站难度和预设成长。</li>
<li>六站毕业后开放自由挑战。每站从剩下的地图中选一张，首领和难度仍按站次递增。</li>
<li>战斗时向上滚动滚轮拉近镜头，向下滚动拉远，按住中键左右拖动可旋转视角。</li>
<li>六站固定编队共 554 只普通怪，四人小队为 1108 只。两种模式各有 12 名精英和 6 名首领。下方人数包含精英与前后排，另有首领战临时护卫。</li>
<li>首领护卫会从侧翼包抄，紫圈预警 1.2 秒。第一站单人场上最多 2 只、小队 3 只。之后单人最多 3 只，小队第二站最多 4 只、后四站最多 5 只。击败首领即可过关。</li>
<li>手控角色法术冷却缩短8%。受击保护时间为手控1秒、队友0.9秒。基础救援耗时1.2秒。</li>
<li>清场回复1心，至少恢复到3心，倒地队员以3心拉起。应急补给再加1心。第5关后及层末满血、清除异常并刷新冷却，保留能量与成长。</li>
<li>新主线每站第 3、6 关选卡，最后一张随毕业自动获得。六种流派共 24 张特技，凑齐两张搭档卡就会激活<a href="#links">联动</a>。第三站起也能选属性卡。前两站其余关卡自动获得少量冷却或移速提升。旧进度保持原发牌规则，可在「设置 → 辅助」关闭实战教学。</li>
<li>战斗时按 B 或点击右上角的「成长」，可暂停并查看本局卡片和通关加成。选卡与结算时也能查看。若 B 已改绑，优先执行自定义操作。</li>
<li>同一地图内每关间隔3秒，期间仍可施法。待入场增援与未落地敌方投罐都算未清场。</li>
<li>友伤减半后向上取整，每名受击者2秒内最多受一次友伤。自伤、敌伤仍按原规则。</li>
<li>看到红色预警时，利用黄线判断出手时间。首领半血后追加招式伤害从 1 心升至 2 心。六站首领连续受控后会短暂站稳，利用地形打出的破绽仍可追击。</li>
<li>失足后，光柱会把你送回附近的地面。组队时，队友靠近光柱就能在你落地倒下后拉起你。</li>
<li>每站随机抽取阵容 A 或 B，读档和重试保持原阵容。两套阵容前五关都能遇齐地图上的 14 种敌人。第三关、第五关各有一只不同的精英。下方以各站阵容 A 为例。</li>
<li>小怪分批入场。紫圈亮起 1.2 秒后，援军就到。场上敌人多时，下一批会晚点来。清场后地阀和星印停止运行。</li>
<li>主线和自由挑战各自自动存档。失败选「重试本关」，刷新后摇铃选「继续」，恢复本关入场时的队伍、成长、血量、能量与统计。演练不覆盖存档。从头开始或通关后，已解锁的地图会保留。</li></ul></section>
<div class="floor-tabs" role="navigation" aria-label="地图目录">${l.map((e,t)=>`<a href="#map-${e.id}">${t+1} · ${h(e.arena)}</a>`).join(``)}</div>
${l.map((e,t)=>`<section id="map-${e.id}" class="floor" style="--ink:${e.color}">
<div class="floor-head"><b class="floor-number">${t+1}</b><div><h2>${h(e.arena)} · ${s[t]}</h2><p>${h(e.theme)}</p></div></div>
<p>${h(e.briefing)}</p><p>${h(e.terrain??``)}</p>
<div class="waves">${c(e.id,t+1,0,!1,1).map(e=>{let n=p(e,2,!0),r=p(e,2,!1),i=e.boss?`首领 ${e.bossHp} HP`:`单人 ${u(n).count} 名 · 小队 ${u(r).count} 名`,a=e.boss?h(e.sub):`单人 · ${h(n.sub)}<br>小队 · ${h(r.sub)}`,o=t===l.length-1&&e.stage===6;return`<article class="wave"><div class="wave-head"><span>关 ${e.stage}</span><h3>${h(e.title.slice(4))}</h3><small>${i}</small></div><p>${a}</p>${e.stage%3==0?`<span class="reward-tag">成长卡 · `+(o?`毕业自动获得`:`全队三选一`)+`</span>`:``}</article>`}).join(``)}</div></section>`).join(``)}
<section id="links"><h2>搭档联动</h2><p>全队共享卡片，每人独立触发和计时。两张搭档卡的获得顺序不限。</p><div class="rewards">${n.map(e=>`<article><h3>${e.name}</h3><small>${r[e.a].name} ＋ ${r[e.b].name}</small><p>${e.desc}</p></article>`).join(``)}</div></section>
<section><h2>本局进修上限</h2><div class="rewards">${Object.values(r).map(e=>`<article><span>${e.icon}</span><h3>${e.name}</h3><p>${e.desc}</p><small>${e.tag?e.tag+` · `:``}最多${o(e.id)}级</small></article>`).join(``)}</div></section>
<details><summary>旧版十八关存档与原有单层演练资料</summary><p>固定阵容共 ${b.count} 名敌人，合计 ${b.hp} HP，固定编队同时入场。</p>
${y.map(t=>`<section id="floor-${t.id}" class="floor" style="--ink:${t.color}"><div class="floor-head"><b class="floor-number">${t.id}</b><div><h2>${h(t.arena)} · ${h(t.name)}</h2><p>${h(t.theme)}　${v(t.waves).count} 名 · ${v(t.waves).hp} HP</p></div></div>${t.terrain?`<p><strong>场地诀窍　</strong>${h(t.terrain)}</p>`:``}<p>${h(t.briefing)}</p>${t.id>1?`<p class="practice">直接演练初始进修：${i[t.id].map(e=>r[e].name).join(`、`)}。失败结算可重新演练当前层。</p>`:``}
<div class="waves">${t.waves.map((n,r)=>{let i=u(n),a=n.boss?n.bossId?e[n.bossId]:{name:`老院长`,cfg:d.boss}:null;return`<article class="wave"><div class="wave-head"><span>${t.id}-${r+1}</span><h3>${h(n.title)}</h3><small>${i.count}名 · ${i.hp}固定总HP</small></div><p>${h(n.sub)}</p><dl><dt>开场</dt><dd>${g(n.list,t.id)}${a?`${n.list.length?`、`:``}<strong>${h(a.name)} ${a.cfg.hp}HP</strong>`:``}</dd>${n.eliteHp?`<dt>头目</dt><dd>每名 ${n.eliteHp}HP</dd>`:``}${n.hpUp?`<dt>加厚</dt><dd>普通阵容每名 +${n.hpUp}HP，首领临时召唤沿用基础血量。</dd>`:``}</dl>
${a?`<p class="boss-note">${n.bossId===`alchemist`?`水电、冰面与实验砝码，半血双剂交替，第二剂会重新锁点，最多5名非护卫召唤物。`:n.bossId===`archmage`?`前半铁砧与激光，半血换成四重星陨与水电，最多6名非护卫召唤物。`:`保留原院长法术、狂怒连招与召唤。`}</p>`:``}
${(r+1)%3==0?`<span class="reward-tag">成长卡 · 全队三选一</span>`:``}</article>`}).join(``)}</div></section>`).join(``)}
<section class="new-enemies"><h2>三种新兵种的应对方法</h2>${Object.entries(t).map(([e,t])=>`<article><div><h3>${h(t.name)}</h3>${Object.values(t.floorNames).map(h).join(`、`)}<br><b>${t.hp}HP · 移速${t.speed} · 近战1伤</b></div><p>${_[e]}</p></article>`).join(``)}</section>
<section><h2>进修单：上限是本局，不是永久成长</h2><div class="rewards">${Object.values(r).filter(e=>e.id!==`charge`&&!e.tag).map(e=>`<article><span>${e.icon}</span><h3>${e.name}</h3><p>${e.desc}</p><small>最多${e.max}级</small></article>`).join(``)}</div></section>
<footer>固定总HP只统计开场阵容，不含首领临时召唤。</footer></details>`;