const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./bookModel-aSj-crbL.js","./bookModel-CvZPpgOs.js","./three-C0v-2mLT.js","./wizardModel-C6SBq2mc.js","./util-BHQYO8cP.js","./config-Bss3mZaf.js","./toppers-BJ_YJb8S.js","./signatures-DwGBJQDI.js","./voices-Ckb3tl_S.js","./clips-CS4BI-OR.js","./routeEnemies-B9hjJWb5.js","./cast-BRAlX8nG.js","./core-1mGb74dV.js","./bossTechniques-pEiJBXrc.js","./skills-DE7y4gly.js","./cooldowns-1YDGBddZ.js","./studentProfiles-BsW9Cawl.js","./enemyDetails-Ci1oxomN.js","./settings-BVScI4TS.js"])))=>i.map(i=>d[i]);
import{a as e,i as t,o as n,s as r,t as i}from"./settings-BVScI4TS.js";import{_ as a,i as o,r as s,v as c}from"./config-Bss3mZaf.js";import{n as l,t as u}from"./playerMarker-DlJFffJe.js";import{i as d}from"./cast-BRAlX8nG.js";import{n as f,o as p}from"./roles-C0LTTYn5.js";import{t as m}from"./stickers-DgMr1D4M.js";import{o as h,r as ee}from"./soundBank-C99xTAfF.js";import{i as g,n as _,o as te,s as v}from"./audioMix-DQY67Asw.js";import{t as y}from"./preload-helper-DUTjbZNf.js";import{a as b,c as ne,d as x,f as S,n as C,p as w,s as T,t as E}from"./keybinds-r_8bsX4y.js";import{t as re}from"./clips-CS4BI-OR.js";import{s as ie}from"./voices-Ckb3tl_S.js";import{t as ae,u as D}from"./route-DOneinOu.js";import{n as O,t as k}from"./interactions-NWO1CvcK.js";import{r as A}from"./core-1mGb74dV.js";import{c as j,f as oe,h as M,l as N,p as se,u as P}from"./soundtrack-ukV1ZAn9.js";import{a as F,s as I}from"./trip-BAVZqRIX.js";var L=`huna.academy.basicCards.v1`,R=[`move`,`fire`,`combo`,`self`,`dash`,`ult`];function ce(e=()=>globalThis.localStorage){let t=new Set,n=!0;try{let r=JSON.parse(e()?.getItem(L)??`null`);Array.isArray(r)&&(t=new Set(r.filter(e=>R.includes(e))),n=!1)}catch{}function r(){try{e()?.setItem(L,JSON.stringify([...t]))}catch{}}function i(e){t.has(e)||(t.add(e),r())}let a,o,s,l=0;function u(e,t,r){if(a=null,!(e?.station!==1||e.stage<1||e.stage>4||e.boss)){if(n){n=!1;for(let e of[`combo`,`dash`,`ult`])r.has(e)&&i(e)}a=t,o=e.stage,s=0}}function d(e,t){a&&(t.hero??t.caster)===a&&!t.backfire&&((e===`dash`||e===`ult`)&&i(e),e===`cast`&&(t.mode===`bolt`&&t.key===`fire`&&i(`fire`),t.key.includes(`+`)&&i(`combo`),t.mode===`nova`&&[`rock`,`fire`].includes(t.key)&&i(`self`)))}function f(e,n){if(!a||t.size===R.length||(l=Math.max(0,l-Math.max(0,e-s)),s=e,a.state!==`alive`)||e<.35||!a.canAct())return null;if(o===1){if(!t.has(`move`))return`move`;if(!t.has(`fire`))return`fire`}return l>1e-6?null:o>=3&&!t.has(`dash`)&&a.dashT<=0&&n.some(e=>!e.dead&&e.warning?.visible&&e.attackTarget===a&&e.mode!==`drumWind`&&e.modeT>.15)?`dash`:o>=2&&!t.has(`combo`)?`combo`:o>=2&&e>=5&&!t.has(`self`)?`self`:!t.has(`ult`)&&a.energy>=c.max&&!a.snapCooldown&&!a.ultLock?`ult`:null}return{begin:u,record:d,next:f,shown(e){return i(e),l=8,e===`move`&&o===1&&!t.has(`fire`)?`fire`:null},end(){a=null},replay(){t.clear(),n=!1,l=0,r()}}}var z=ce(),B=`'HM Maiyuan', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif`,le=[[`display`,`画面`],[`access`,`辅助`],[`audio`,`音频`],[`controls`,`操控`]],V={display:[`cameraShake`,`screenFlash`,`damageNumbers`,`graphicsQuality`,`liveMenu`,`showFps`],access:[`colorblind`,`uiScale`,`castHintMode`,`showBanter`,`showControlsHint`,`lessonHints`],controls:[`cameraSensitivity`,`invertCameraDrag`,`cursorStyle`,`cursorTrail`,`cursorSize`]},ue=[[`master`,`总音量`],[`music`,`音乐`],[`effects`,`音效`],[`voice`,`语音`]],H=(e,t,n,r=``)=>`
  <div class="hm-set-row">
    <div class="hm-set-label"><b>${t}</b>${r?`<small>${r}</small>`:``}</div>
    <div class="hm-set-seg" role="group" aria-label="${t}">
      ${n.map(([t,n])=>`<button type="button" data-setting="${e}" data-val="${t}">${n}</button>`).join(``)}
    </div>
  </div>`,de=`
:root[data-colorblind="protanopia"] :is(#app canvas, #school canvas, #foyer .scenery) { filter: url(#hm-cvd-protanopia); }
:root[data-colorblind="deuteranopia"] :is(#app canvas, #school canvas, #foyer .scenery) { filter: url(#hm-cvd-deuteranopia); }
:root[data-colorblind="tritanopia"] :is(#app canvas, #school canvas, #foyer .scenery) { filter: url(#hm-cvd-tritanopia); }
:root[data-colorblind] .hm-ui [data-seat="1"] { --seat: var(--cb-seat-1); }
:root[data-colorblind] .hm-ui [data-seat="2"] { --seat: var(--cb-seat-2); }
:root[data-colorblind] .hm-ui [data-seat="3"] { --seat: var(--cb-seat-3); }
:root[data-colorblind] .hm-ui [data-seat="4"] { --seat: var(--cb-seat-4); }
:root[data-colorblind] .hm-ui .hm-hpbar.ally .hm-hpbar-track i { background: var(--cb-ally); }
:root[data-colorblind] .hm-ui .hm-hpbar.foe .hm-hpbar-track i { background: repeating-linear-gradient(-45deg, rgba(255,255,255,.32) 0 4px, transparent 4px 8px), var(--cb-enemy); }
:root[data-colorblind] .hm-ui .hm-bossbar i { background: repeating-linear-gradient(-45deg, rgba(255,255,255,.26) 0 6px, transparent 6px 12px), var(--cb-enemy); }
:root[data-colorblind] .hm-ui .hm-pips i.on::before { background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--cb-ally) 45%, #fff), var(--cb-ally) 60%, color-mix(in srgb, var(--cb-ally) 72%, #000)); }
:root[data-colorblind] .hm-ui .hm-campaign-status.warning, :root[data-colorblind] .hm-ui .hm-bossbar b { color: var(--cb-enemy); }
:root[data-no-flash="true"] .hm-vignette, :root[data-no-flash="true"] .hm-warp { display: none !important; }
:root[data-ui-scale="large"] #school { font-size: clamp(16px, 1.38vw, 24px); }
:root[data-ui-scale="large"] #school #foyer .school-tools { font-size: clamp(13px, 1.16em, 24px); flex-wrap: wrap; max-width: calc(100vw - 24px); }
:root[data-ui-scale="large"] #classroom #hint { font-size: 1.06em; }
:root[data-ui-scale="large"] .hm-set-card { font-size: 16px; }
:root[data-ui-scale="large"] .hm-set-label b { font-size: 17px; }
:root[data-ui-scale="large"] .hm-set-label small,
:root[data-ui-scale="large"] .hm-set-kb-tip,
:root[data-ui-scale="large"] .hm-set-swatches { font-size: 13.5px; }
:root[data-ui-scale="large"] .hm-set-seg button,
:root[data-ui-scale="large"] .hm-set-btn,
:root[data-ui-scale="large"] .hm-set-tabs button,
:root[data-ui-scale="large"] .hm-set-kb-row span,
:root[data-ui-scale="large"] .hm-set-kb-row button { font-size: 15px; }
:root[data-ui-scale="large"] .hm-ui .hm-hero-tag b { font-size: clamp(12px,2vw,18px); }
:root[data-ui-scale="large"] .hm-ui .hm-wave-status b { font-size: clamp(15px,2.2vw,21px); }
:root[data-ui-scale="large"] .hm-ui .hm-wave-status small { font-size: clamp(12px,1.5vw,14px); }
:root[data-ui-scale="large"] .hm-ui .hm-dock-name { font-size: clamp(16px,2vw,19px); }
:root[data-ui-scale="large"] .hm-ui .hm-dock-hpnum { font-size: clamp(14px,1.6vw,16px); }
@media(max-width:760px){
  :root[data-ui-scale="large"] .hm-ui .hm-wave-status .hm-stages { display:none; }
}
:root[data-ui-scale="large"] .hm-ui .hm-float { font-size: 21px; }
:root[data-ui-scale="large"] .hm-ui .hm-float.big { font-size: 30px; }
:root[data-ui-scale="large"] .hm-ui .hm-banter [data-seat] { font-size: 18px; }
:root[data-ui-scale="large"] .hm-ui .hm-keys { font-size: 14px; }
:root[data-ui-scale="large"] .hm-ui .hm-cast-hint { scale: 1.14; }
:root[data-ui-scale="large"] .hm-ui .hm-pause-card { font-size: 17px; }

.hm-set { position: fixed; inset: 0; z-index: 80; display: grid; place-items: center;
  background: rgba(24, 14, 42, .62); backdrop-filter: blur(5px); font-synthesis: none; pointer-events: auto; }
.hm-set[hidden] { display: none; }
.hm-set-card { position: relative; display: flex; flex-direction: column; width: min(580px, calc(100vw - 24px)); max-height: calc(100dvh - 24px);
  box-sizing: border-box; border: 3px solid #30213f; border-radius: 26px; padding: 18px 20px 16px; color: #30213f;
  background: radial-gradient(#f3d8a7 1.4px, transparent 1.8px) 0 0/18px 18px, #fff9de;
  box-shadow: inset 0 -6px #f1c891, 0 6px #30213f, 0 18px 46px rgba(24, 12, 42, .48);
  font: 700 14px/1.4 ${B}; }
.hm-set-card *, .hm-set-card *::before, .hm-set-card *::after { box-sizing: border-box; }
.hm-set-head { display: flex; align-items: center; justify-content: center; position: relative; padding-bottom: 10px; }
.hm-set-head h2 { display: inline-flex; align-items: center; gap: .35em; margin: 0; font: 900 24px/1.15 ${B}; color: #30213f; letter-spacing: 2px; }
.hm-set-head h2 svg.hm-sticker { width: 1.25em; height: 1.25em; }
.hm-set-close { position: absolute; right: -4px; top: -4px; width: 34px; height: 34px; border-radius: 50%; border: 2px solid #30213f;
  background: #ff9689; color: #30213f; font: 900 20px/1 sans-serif; cursor: pointer; box-shadow: 0 2px #30213f;
  display: grid; place-items: center; padding: 0; }
.hm-set-close:hover { background: #ffb2a7; }
.hm-set-tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; padding: 5px; border-radius: 16px;
  background: #f4e1ba; border: 2px solid #30213f; margin-bottom: 12px; }
.hm-set-tabs button { border: 0; border-radius: 11px; padding: 7px 6px; cursor: pointer; font: 900 15px/1.2 ${B};
  color: #5e4466; background: transparent; transition: background .12s, transform .1s; }
.hm-set-tabs button:hover { background: #fff4cf; color: #30213f; }
.hm-set-tabs button[aria-selected="true"] { background: linear-gradient(#ffe894, #ffc44d); color: #30213f;
  box-shadow: 0 0 0 2px #30213f, 0 2px 0 2px #30213f; }
.hm-set-body { flex: 1; min-height: 0; overflow-y: auto; padding: 2px 4px 6px; scrollbar-width: thin; }
.hm-set-panel { display: grid; gap: 10px; }
.hm-set-panel[hidden] { display: none; }
.hm-set-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 12px;
  border-radius: 15px; background: #fffdf2; border: 2px solid #d9bc8c; }
.hm-set-label { display: grid; gap: 1px; min-width: 0; }
.hm-set-label b { font: 800 15px/1.25 ${B}; color: #30213f; }
.hm-set-label small { font: 600 12px/1.25 ${B}; color: #7a5c73; }
.hm-set-seg { display: inline-flex; flex-wrap: wrap; gap: 5px; justify-content: flex-end; }
.hm-set-seg button, .hm-set-btn { border: 2px solid #30213f; border-radius: 2em; padding: 5px 12px; min-height: 31px;
  cursor: pointer; font: 800 13px/1 ${B}; color: #30213f; background: #fff3d1; box-shadow: 0 2px #30213f; white-space: nowrap; }
.hm-set-seg button:hover, .hm-set-btn:hover { background: #ffe9aa; }
.hm-set-seg button[aria-pressed="true"], .hm-set-btn.primary, .hm-set-btn[aria-pressed="true"] {
  background: linear-gradient(#ffe894, #ffc64c); box-shadow: 0 2px #30213f, inset 0 1px #fffbe0; }
.hm-set-swatches { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 8px 12px;
  border-radius: 13px; background: #f8e8c8; border: 1.5px dashed #b98952; font-size: 12px; color: #5b435e; }
.hm-set-swatch { display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 2em;
  background: #fffdf4; border: 1.5px solid #30213f; font-weight: 800; }
.hm-set-swatch i { width: 12px; height: 12px; border-radius: 50%; border: 1.5px solid #30213f; display: inline-block; }
.hm-set-audio { display: grid; gap: 10px; padding: 12px 14px; border-radius: 15px; background: #fffdf2; border: 2px solid #d9bc8c; }
.hm-set-slider { display: grid; grid-template-columns: 3.6em 1fr 3.4em; align-items: center; gap: 10px; }
.hm-set-slider span { font: 800 14px/1 ${B}; }
.hm-set-slider input[type="range"] { width: 100%; min-width: 0; accent-color: #7c4996; cursor: pointer; height: 22px; }
.hm-set-slider output { text-align: right; font: 900 14px/1 ${B}; color: #67418c; font-variant-numeric: tabular-nums; }
.hm-set-range { display: flex; align-items: center; gap: 8px; min-width: 170px; }
.hm-set-range input[type="range"] { width: 120px; accent-color: #7c4996; cursor: pointer; }
.hm-set-range output { min-width: 3em; text-align: right; color: #67418c; font: 900 13px/1 ${B}; font-variant-numeric: tabular-nums; }
.hm-set-kb-wrap { padding: 10px 12px; border-radius: 15px; background: #fffdf2; border: 2px solid #d9bc8c; }
.hm-set-kb-tip { margin: 0 0 8px; font: 600 12px/1.35 ${B}; color: #7a5c73; }
.hm-set-kb-list { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 14px; }
.hm-set-kb-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }
.hm-set-kb-row span { white-space: nowrap; font-size: 13px; }
.hm-set-kb-row button { min-width: 72px; min-height: 30px; padding: 4px 10px; border: 2px solid #30213f; border-radius: 2em;
  cursor: pointer; font: 900 13px/1 ${B}; color: #30213f; background: #ffe9ba; box-shadow: 0 2px #30213f; }
.hm-set-kb-row button:hover { background: #ffd458; }
.hm-set-kb-row button.listening { background: #ffd458; animation: hmSetBlink .5s ease-in-out infinite alternate; }
@keyframes hmSetBlink { to { opacity: .48; } }
.hm-set-msg { min-height: 1.35em; margin: 8px 2px 6px; font: 800 13px/1.3 ${B}; color: #9c3d22; }
.hm-set-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; border-top: 1.5px dashed #c89658; padding-top: 10px; }
.hm-set-card button:focus-visible, .hm-set-card input:focus-visible { outline: 3px solid #f09d2c; outline-offset: 2px; }
@media (max-width: 520px) {
  .hm-set-card { padding: 14px 13px 13px; border-radius: 20px; }
  .hm-set-row { flex-direction: column; align-items: stretch; gap: 8px; }
  .hm-set-seg { justify-content: flex-start; }
  .hm-set-range { width: 100%; justify-content: space-between; }
  .hm-set-range input[type="range"] { flex: 1; }
  .hm-set-kb-list { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) { .hm-set-kb-row button.listening { animation: none; } }
`;function fe(e=globalThis.document){let t=e?.head;if(!t||typeof e.createElement!=`function`)return null;let n=e.getElementById?.(`hm-settings-css`);return n||(n=e.createElement(`style`),n.id=`hm-settings-css`,n.textContent=de),t.appendChild(n),n}function U(a,o={}){fe(a?.ownerDocument??globalThis.document);let s=document.createElement(`div`);s.className=`hm-set`,s.hidden=!0,s.setAttribute(`role`,`dialog`),s.setAttribute(`aria-modal`,`true`),s.setAttribute(`aria-labelledby`,`hm-set-title`),s.innerHTML=`<div class="hm-set-card">
    <div class="hm-set-head">
      <h2 id="hm-set-title">${m(`settings`)}游戏设置</h2>
      <button type="button" class="hm-set-close" data-set-act="done" aria-label="关闭">×</button>
    </div>
    <div class="hm-set-tabs" role="tablist" aria-label="设置分类">
      ${le.map(([e,t],n)=>`<button type="button" role="tab" data-tab="${e}" aria-selected="${n===0}">${t}</button>`).join(``)}
    </div>
    <div class="hm-set-body">
      <div class="hm-set-panel" role="tabpanel" data-panel="display">
        ${H(`cameraShake`,`镜头抖动`,[[`0`,`关闭`],[`0.5`,`柔和`],[`1`,`标准`]],`爆炸与重击时的震屏幅度`)}
        ${H(`screenFlash`,`受击闪红与屏闪`,[[`true`,`开`],[`false`,`关`]],`低血红边提醒与开战法阵闪光`)}
        ${H(`damageNumbers`,`伤害飘字`,[[`true`,`开`],[`false`,`关`]],`命中目标头顶显示伤害数字`)}
        ${H(`graphicsQuality`,`画面质量`,[[`low`,`流畅`],[`balanced`,`均衡`],[`high`,`精致`]],`实时调节渲染分辨率与实时阴影`)}
        ${H(`liveMenu`,`主菜单动态壁纸`,[[`true`,`开`],[`false`,`关`]],`关闭后静止省电、保留海报构图`)}
        ${H(`showFps`,`显示帧率 FPS`,[[`true`,`开`],[`false`,`关`]],`左下角显示实时帧率（战斗中含渲染统计）`)}
      </div>
      <div class="hm-set-panel" role="tabpanel" data-panel="access" hidden>
        ${H(`colorblind`,`色盲模式`,[[`none`,`关闭`],[`protanopia`,`红色盲`],[`deuteranopia`,`绿色盲`],[`tritanopia`,`蓝色盲`]],`全局色觉滤镜矫正，并切换高辨识元素与敌我斜纹血条`)}
        <div class="hm-set-swatches" aria-live="polite"></div>
        ${H(`uiScale`,`界面字号`,[[`normal`,`标准`],[`large`,`大号`]],`放大界面、血条名牌、波次提示与吐槽文字`)}
        ${H(`castHintMode`,`搓招提示位置`,[[`hero`,`跟人物`],[`cursor`,`跟光标`]],`已装填元素与可合成法术预览位置`)}
        ${H(`showBanter`,`战斗吐槽气泡`,[[`true`,`开`],[`false`,`关`]],`队友互坑与击杀时的对话气泡`)}
        ${H(`lessonHints`,`实战教学`,[[`true`,`开`],[`false`,`关`]],`前两站根据操作显示提示，学会后自动收起`)}
        <div class="hm-set-row">
          <div class="hm-set-label"><b>基础操作卡</b><small>第一站前四关出现，不影响战役存档</small></div>
          <button type="button" class="hm-set-btn" data-set-act="relearn">重新学习</button>
        </div>
        ${H(`showControlsHint`,`开局操作提示`,[[`true`,`开`],[`false`,`关`]],`开战时底部展示键位小抄（H 键仍可呼出）`)}
      </div>
      <div class="hm-set-panel" role="tabpanel" data-panel="audio" hidden>
        <div class="hm-set-row">
          <div class="hm-set-label"><b>全局声音</b><small>与右上角静音喇叭保持同步</small></div>
          <div class="hm-set-seg">
            <button type="button" data-set-mute="false">开启声音</button>
            <button type="button" data-set-mute="true">已静音</button>
          </div>
        </div>
        <div class="hm-set-audio">
          ${ue.map(([e,t])=>`<label class="hm-set-slider"><span>${t}</span><input type="range" min="0" max="100" data-audio="${e}" aria-label="${t}"><output></output></label>`).join(``)}
        </div>
        ${H(`musicAlbum`,`全局战斗原声`,[[`A`,`卡通管弦`],[`B`,`街机电子`],[`C`,`国风游园`]],`全局生效：所有战斗地图、首领战与结算配乐同步切换`)}
        <div class="hm-set-row">
          <div class="hm-set-label"><b>角色语音试听</b><small>按当前总音量与语音比例试听</small></div>
          <button type="button" class="hm-set-btn primary" data-set-act="sample">试听语音</button>
        </div>
      </div>
      <div class="hm-set-panel" role="tabpanel" data-panel="controls" hidden>
        ${H(`cursorStyle`,`鼠标指针`,[[`wand`,`星糖魔法棒`],[`cream`,`奶油糖箭头`],[`system`,`系统`]],`战斗时切换为元素准星`)}
        <div class="hm-set-row">
          <div class="hm-set-label"><b>指针大小</b><small>同时调整自定义指针和战斗准星</small></div>
          <div class="hm-set-range">
            <input type="range" min="24" max="64" step="2" data-setting-range="cursorSize" aria-label="指针大小">
            <output></output>
          </div>
        </div>
        ${H(`cursorTrail`,`星光拖尾`,[[`true`,`开`],[`false`,`关`]],`只在菜单、教室和弹窗中显示`)}
        <div class="hm-set-row">
          <div class="hm-set-label"><b>镜头拖动灵敏度</b><small>按住鼠标中键左右拖动旋转视角的速度</small></div>
          <div class="hm-set-range">
            <input type="range" min="50" max="200" step="10" data-setting-range="cameraSensitivity" aria-label="镜头拖动灵敏度">
            <output></output>
          </div>
        </div>
        ${H(`invertCameraDrag`,`反转中键旋转`,[[`false`,`关`],[`true`,`开`]],`向左拖改为视角向左旋转`)}
        <div class="hm-set-kb-wrap">
          <p class="hm-set-kb-tip">点选后按新键，Esc 取消，撞键自动互换。方向键始终可移动。</p>
          <div class="hm-set-kb-list">${E.map(([e,t])=>`<div class="hm-set-kb-row"><span>${t}</span><button type="button" data-kb="${e}"></button></div>`).join(``)}</div>
        </div>
      </div>
    </div>
    <p class="hm-set-msg" role="status" aria-live="polite"></p>
    <div class="hm-set-foot">
      <button type="button" class="hm-set-btn" data-set-act="reset">恢复本页默认</button>
      <button type="button" class="hm-set-btn primary" data-set-act="done">完成</button>
    </div>
  </div>`,a.appendChild(s);let c=[...s.querySelectorAll(`[role="tab"]`)],l=[...s.querySelectorAll(`[data-panel]`)],u=s.querySelector(`.hm-set-msg`),d=s.querySelector(`.hm-set-swatches`),f=[...s.querySelectorAll(`[data-setting]`)],p=[...s.querySelectorAll(`[data-set-mute]`)],ee=[...s.querySelectorAll(`[data-audio]`)],y=s.querySelector(`[data-setting-range="cameraSensitivity"]`),ne=s.querySelector(`[data-setting-range="cursorSize"]`),ie=[...s.querySelectorAll(`[data-kb]`)],ae=e=>ie.find(t=>t.dataset.kb===e),D=typeof Audio==`function`?new Audio:null;D&&(D.onplaying=()=>o.onVoiceDuck?.(!0),D.onended=D.onpause=D.onerror=()=>o.onVoiceDuck?.(!1));let O=`display`,k=null,A=null,j=e=>{u.textContent=e};function oe(e){if(le.some(([t])=>t===e)){k=null,O=e;for(let t of c)t.setAttribute(`aria-selected`,String(t.dataset.tab===e));for(let t of l)t.hidden=t.dataset.panel!==e;j(``),N()}}function M(e){let t=i(e),n=[[`火`,t.elements.fire],[`水`,t.elements.water],[`雷`,t.elements.lightning],[`石`,t.elements.rock],[`友方`,t.allyBar],[`敌方`,t.enemyBar]];d.innerHTML=`<span>当前色板：</span>${n.map(([e,t])=>`<span class="hm-set-swatch"><i style="background:${t}"></i>${e}</span>`).join(``)}`}function N(){let e=t();for(let t of f)t.setAttribute(`aria-pressed`,String(String(e[t.dataset.setting])===t.dataset.val));if(y){let t=Math.round(e.cameraSensitivity*100);y.value=String(t),y.nextElementSibling.value=`${t}%`}M(e.colorblind),ne.value=String(e.cursorSize),ne.nextElementSibling.value=`${e.cursorSize} px`;let n=!!o.getMuted?.();for(let e of p)e.setAttribute(`aria-pressed`,String(e.dataset.setMute===`true`===n));let r=g();for(let e of ee)e.value=String(r[e.dataset.audio]),e.nextElementSibling.value=`${e.value}%`;let i=b();for(let e of ie){let t=e.dataset.kb,n=k===t;e.textContent=n?`按下新按键…`:T(i[t]),e.classList.toggle(`listening`,n),e.setAttribute(`aria-label`,`${C[t]}：${T(i[t])}${n?`，正在等待新按键`:`，点击后按下新按键`}`)}}function se(e){if(e===`true`)return!0;if(e===`false`)return!1;let t=Number(e);return e!==``&&Number.isFinite(t)?t:e}function P(){if(k=null,O===`audio`){for(let[e,t]of Object.entries(_))v(e,t);n([`musicAlbum`]),o.getMuted?.()&&o.onToggleMute?.(!1),j(`已恢复默认音量与配乐`)}else O===`controls`?(n(V.controls),S(),j(`已恢复默认操控与按键`)):(n(V[O]),j(O===`display`?`已恢复画面默认设置`:`已恢复辅助默认设置`));N()}function F(e){if(s.hidden)return;if(e.stopPropagation(),!k){if(e.code===`Escape`){e.preventDefault(),L();return}if(document.activeElement?.getAttribute(`role`)===`tab`&&(e.code===`ArrowLeft`||e.code===`ArrowRight`)){e.preventDefault();let t=c.findIndex(e=>e.dataset.tab===O),n=c[(t+(e.code===`ArrowLeft`?-1:1)+c.length)%c.length];oe(n.dataset.tab),n.focus()}return}if(e.preventDefault(),e.repeat||!e.code)return;let t=k;if(e.code===`Escape`){k=null,j(`已取消`),N(),ae(t)?.focus();return}let n=w(t,e.code);if(!n.ok){h(`conflict`,o.getMuted?.()),j(`「${T(e.code)}」是系统按键，占不了，换一个吧`);return}h(`bind`,o.getMuted?.()),k=null;let r=b();j(n.swapped?`${C[t]}改为 ${T(r[t])}，${C[n.swapped]}换成了 ${T(r[n.swapped])}`:`${C[t]}改为 ${T(r[t])}`),N(),ae(t)?.focus()}function I(e){e&&oe(e),s.hidden&&(A=document.activeElement,A?.closest?.(`.hm-debug`)&&(A=document.querySelector(`#app canvas`)??A),k=null,j(``),N(),s.hidden=!1,o.onChange?.(!0),window.addEventListener(`keydown`,F,!0),(c.find(e=>e.dataset.tab===O)||c[0])?.focus({preventScroll:!0}))}function L(){s.hidden||(k=null,D?.pause(),s.hidden=!0,window.removeEventListener(`keydown`,F,!0),o.onChange?.(!1),A?.isConnected&&A.focus?.({preventScroll:!0}),A=null)}return s.addEventListener(`click`,e=>{let t=!!o.getMuted?.(),n=e.target.closest(`[data-tab]`);if(n){h(`page`,t),oe(n.dataset.tab);return}let i=e.target.closest(`[data-setting]`);if(i){let e=se(i.dataset.val);h(typeof e==`boolean`?e?`switchOn`:`switchOff`:`select`,t),r(i.dataset.setting,e),N();return}let a=e.target.closest(`[data-set-mute]`);if(a){let e=a.dataset.setMute===`true`;!!o.getMuted?.()!==e&&o.onToggleMute?.(e),e||h(`switchOn`,!1),N();return}let s=e.target.closest(`[data-kb]`);if(s){h(`select`,t),k=s.dataset.kb,j(`按下「${C[k]}」的新按键，Esc 取消`),N();return}let c=e.target.closest(`[data-set-act]`);if(!c)return;let l=c.dataset.setAct;l===`done`?(h(`back`,t),L()):l===`relearn`?(z.replay(),r(`lessonHints`,!0),N(),j(`已开启教学，第一站会再次显示操作卡`)):l===`reset`?(h(`select`,t),P()):l===`sample`&&D&&re.heartSugar&&(o.getMuted?.()&&o.onToggleMute?.(!1),D.src=re.heartSugar.url,D.volume=.64,te(D,`heartSugar`),D.play().catch(()=>o.onVoiceDuck?.(!1)),N())}),s.addEventListener(`input`,e=>{let t=e.target;t.dataset.audio?(v(t.dataset.audio,t.valueAsNumber),t.nextElementSibling.value=`${t.value}%`):t===ne?r(`cursorSize`,t.valueAsNumber):t.dataset.settingRange&&(r(t.dataset.settingRange,t.valueAsNumber/100),t.nextElementSibling.value=`${t.value}%`)}),s.addEventListener(`change`,e=>{e.target?.dataset?.audio&&h(`slider`,o.getMuted?.())}),s.addEventListener(`pointerdown`,e=>{e.target===s&&(e.preventDefault(),L())}),x(N),e(N),{open:I,close:L,sync:N,get isOpen(){return!s.hidden}}}var pe=`
.hm-fps { position: fixed; left: 8px; bottom: 8px; z-index: 75; pointer-events: none; white-space: pre;
  font: 11px/1.45 ui-monospace, Consolas, monospace; color: #efe8ff; background: rgba(20, 14, 36, .8);
  border: 1px solid rgba(255, 255, 255, .18); border-radius: 6px; padding: 6px 9px; }
.hm-fps[hidden] { display: none; }
@media (max-width: 1280px) { .hm-fps[data-owner="battle"] { bottom: 112px; } }
@media (max-width: 555px) { .hm-fps[data-owner="battle"] { font-size: 10px; line-height: 1.2; bottom: 208px; } }
@media (max-height: 500px) { .hm-fps[data-owner="battle"] { font-size: 10px; line-height: 1.2; bottom: 88px; } }
.hm-fps b { font-size: 15px; }
.hm-fps .ok { color: #8dffa0; } .hm-fps .mid { color: #ffd76a; } .hm-fps .bad { color: #ff7a7a; }
.hm-fps .dim { opacity: .65; }`,me=e=>e>=55?`ok`:e>=40?`mid`:`bad`,W=e=>e>=1e6?`${(e/1e6).toFixed(2)}M`:e>=1e3?`${(e/1e3).toFixed(1)}k`:`${e}`;function G(e=globalThis.document){if(!e?.head||!e?.body)return null;if(!e.getElementById(`hm-fps-css`)){let t=e.createElement(`style`);t.id=`hm-fps-css`,t.textContent=pe,e.head.appendChild(t)}let t=e.getElementById(`hm-fps-hud`);return t||(t=e.createElement(`div`),t.id=`hm-fps-hud`,t.className=`hm-fps`,t.hidden=!0,e.body.appendChild(t)),t}function K(){let e=[],t=0,n=0;return{reset(){e.length=0,t=0,n=0},step(r,i){if(!t)return t=r,null;let a=r-t;if(t=r,a<=0||a>5e3)return null;for(e.push([r,a]);e.length&&e[0][0]<r-5e3;)e.shift();if(i?.(a),r<n)return null;n=r+250;let o=0,s=0,c=0,l=0;for(let[t,n]of e)c+=n,l=Math.max(l,n),t>r-500&&(o+=n,s++);return{now:s?1e3*s/o:0,avg5:e.length?1e3*e.length/c:0,worst:l}}}}function he(e){return`<b class="${me(e.now)}">${e.now.toFixed(0)} fps</b>  <span class="dim">5s 平均</span> <span class="${me(e.avg5)}">${e.avg5.toFixed(0)}</span>  <span class="dim">最慢</span> ${e.worst.toFixed(0)}ms`}function ge(e){try{let t=e.getContext(),n=t.getExtension(`WEBGL_debug_renderer_info`),r=String(n?t.getParameter(n.UNMASKED_RENDERER_WEBGL):t.getParameter(t.RENDERER)).replace(/^ANGLE \((.*)\)$/,`$1`).replace(/\s*\(0x[0-9a-f]+\)/gi,``).replace(/Direct3D\S*.*$/,``).replace(/,\s*$/,``);return r.length>46?`${r.slice(0,45)}…`:r}catch{return`?`}}function _e(e,t,{initialVisible:n}={}){let r=!!(n??(typeof location<`u`&&new URLSearchParams(location.search).has(`fps`))),i=null,a=null,o=K(),s=new Map,c=0;function l(){return i??=G(),i&&a===null&&(a=ge(e)),i}function u(e){r=!!e,r?(l(),i&&(i.hidden=!1),o.reset()):(i||=G())&&(i.hidden=!0,o.reset())}r&&(l(),i&&(i.hidden=!1));function d(n){if(!r||(l(),!i))return;i.hidden&&(i.hidden=!1);let u=t(),d=e.info.render,f=e.domElement;i.dataset.owner!==`battle`&&(i.dataset.owner=`battle`,o.reset(),i.innerHTML=[`<b class="dim">-- fps</b>  <span class="dim">采样中</span>`,`draw ${d.calls}  三角面 ${W(d.triangles)}  着色器 ${e.info.programs?.length??`?`}`,`${f.width}×${f.height} @${e.getPixelRatio().toFixed(2)}  ${u.state}  第 ${u.wave} 波  怪 ${u.enemies}`,`<span class="dim">${a}</span>`].join(`
`));let p=o.step(n,e=>{if(u.wave>0&&u.state!==`MENU`){if(u.wave!==c){c=u.wave;let e=s.get(c)??{sum:0,n:0,worst:0};s.delete(c),s.set(c,e),s.size>6&&s.delete(s.keys().next().value)}let t=s.get(u.wave);t.sum+=e,t.n++,t.worst=Math.max(t.worst,e)}});if(!p)return;let m=[he(p),`draw ${d.calls}  三角面 ${W(d.triangles)}  着色器 ${e.info.programs?.length??`?`}`,`${f.width}×${f.height} @${e.getPixelRatio().toFixed(2)}  ${u.state}  第 ${u.wave} 波  怪 ${u.enemies}`,`<span class="dim">${a}</span>`];for(let[e,t]of s){let n=1e3*t.n/t.sum;m.push(`W${e}  平均 <span class="${me(n)}">${n.toFixed(0)}</span>  最慢 ${t.worst.toFixed(0)}ms`)}i.innerHTML=m.join(`
`)}return{frame:d,setVisible:u,get el(){return i}}}function ve(e,{initialVisible:t=!1}={}){let n=!!t,r=0,i=null,a,o,s=K();function c(t){r=0;let l=e?.();if(!n||document.hidden||!l?.active||(i??=G(),!i))return;i.dataset.owner=`shell`,i.hidden&&(i.hidden=!1);let u=l.renderer?.info?.render?.frame;if(l.label!==a)s.reset(),a=l.label,i.textContent=`${l.label}  采样中`;else if(u!=null&&u===o){r=requestAnimationFrame(c);return}o=u;let d=s.step(t);if(d){let e=[he(d)],t=l.renderer?.info?.render,n=l.renderer?.getPixelRatio?.();e.push(t?`${l.label}  <span class="dim">draw ${t.calls}  三角面 ${W(t.triangles)}${n?`  @${n.toFixed(2)}`:``}</span>`:`${l.label}  <span class="dim">界面帧率</span>`),i.innerHTML=e.join(`
`)}r=requestAnimationFrame(c)}function l(){let t=e?.();n&&!document.hidden&&t?.active?(i??=G(),i&&(i.hidden=!1),r||=(s.reset(),a=void 0,requestAnimationFrame(c))):(r&&=(cancelAnimationFrame(r),0),s.reset(),n||(i??=G(),i&&(i.hidden=!0)))}function u(e){n=!!e,l()}return typeof document<`u`&&document.addEventListener(`visibilitychange`,l),l(),{setVisible:u,sync:l,get el(){return i}}}var ye=`huna.encounters.v1`,be=`huna.fieldNotes.v1`,q=new WeakMap,xe=new WeakMap,J=new Map,Y=new Set,X=e=>Number.isSafeInteger(e)&&e>0?e:0;try{let e=JSON.parse(localStorage.getItem(be));for(let[t,n]of Object.entries(e??{}))n&&typeof n==`object`&&J.set(t,{seen:X(n.seen),defeated:X(n.defeated),best:X(n.best)})}catch{}try{let e=JSON.parse(localStorage.getItem(ye));if(Array.isArray(e))for(let t of e)Y.add(t)}catch{}var Se=e=>e.look||`${e.floor}.${e.slot}`,Ce=!1;function we(){Ce||(Ce=!0,queueMicrotask(()=>{Ce=!1;try{localStorage.setItem(be,JSON.stringify(Object.fromEntries(J)))}catch{}}))}function Te(e){return J.get(Se(e))??{seen:0,defeated:0,best:0}}function Ee(e){let t=q.get(e);t&&(q.set(e,null),t.defeated++,e.kind===`boss`&&e.env&&xe.set(e.env,t),we())}function De(e){let t=xe.get(e);xe.delete(e);let n=Math.round(e.waveTime*1e3);!t||!X(n)||t.best&&t.best<=n||(t.best=n,we())}function Oe(e){if(Y.has(Se(e)))return!0;if(!e.look)return!1;let t=Math.max(I.read(),F.solo.read(),F.squad.read());return d.slice(0,t).includes(e)}function ke(e,t){let n=Y.size;for(let n of e||[]){if(q.has(n))continue;let e=n.kind===`boss`?t:n.monster;if(!e)continue;let r=Te(e);r.seen++,q.set(n,r),J.set(Se(e),r),Y.add(Se(e)),we()}if(Y.size===n)return!1;try{localStorage.setItem(ye,JSON.stringify([...Y]))}catch{}return!0}var Ae=new URL(new URL(`hm-maiyuan-BjGRrc-3.woff2`,import.meta.url).href,``+import.meta.url).href,je=`
@font-face { font-family:'HM Hand';src:url(${Ae}) format('woff2');font-display:swap }
@font-face { font-family:'HM Book';src:url(${Ae}) format('woff2');font-display:swap }
@keyframes turn-page{from{opacity:.2;transform:perspective(1200px) rotateY(-14deg) scale(.96)}to{opacity:1;transform:none}}
@keyframes cast-across{0%{translate:-32% 10%;scale:.12}24%{translate:-24% -5%;scale:.8}54%,72%{translate:26% 0;scale:1.06}84%,100%{translate:26% 0;scale:.58;opacity:0}}
@keyframes cast-self{0%,100%{scale:.1;opacity:0}28%,69%{opacity:1;scale:1}84%{scale:1.5;opacity:0}}
@keyframes hit-bump{0%,53%,100%{transform:none}65%{transform:rotate(26deg) translate(8%,-32%)}}
@keyframes hmAvatarSway{0%,100%{transform:rotate(-3.2deg) translateY(0)}50%{transform:rotate(3.2deg) translateY(-1.5px)}}
.hm-book.sugar-book{position:fixed;inset:0;z-index:95;display:grid;place-items:center;pointer-events:auto;background:#20133194;backdrop-filter:blur(5px);padding:0;--jam:#30213f;--page:#fff9de;--tab:#ffce59;color:var(--jam);font:700 clamp(12px,min(1.68vw,2.67vh),22px)/1.26 'HM Book','Microsoft YaHei',sans-serif;letter-spacing:0;text-shadow:none}
.hm-book.sugar-book{font-synthesis:none}
.hm-book.sugar-book[hidden]{display:none}
.sugar-book[data-page=enemy]{--tab:#ff9d9e}.sugar-book[data-page=skill]{--tab:#91e6d5}
.sugar-book *{box-sizing:border-box}
.hm-book.sugar-book button{border:none;margin:0;padding:0;cursor:pointer;font:inherit;color:inherit;display:inline-flex;align-items:center;justify-content:center;gap:.32em;background:none;transition:scale .14s,rotate .14s;touch-action:manipulation;outline-offset:3px}
.sugar-book button:hover{scale:1.06;rotate:-3deg}.sugar-book button:active{scale:.92}
.sugar-book button:focus-visible{outline:3px solid #6c55bb}
.sugar-paper{width:min(91vw,146vh,1180px);position:relative;margin-top:2.6em;animation:turn-page .24s ease-out}
.sugar-paper .sugar-tabs{display:flex;align-items:end;position:absolute;bottom:99%;width:100%;padding:0 4%;gap:.65em}
.sugar-paper .sugar-tabs strong{display:flex;align-items:center;gap:.34em;margin-right:auto;margin-bottom:.6em;font:900 1.62em/1 'HM Hand',sans-serif;color:#fff9de;letter-spacing:.06em;text-shadow:0 .12em var(--jam);-webkit-text-stroke:.13em var(--jam);paint-order:stroke fill}
.hm-book.sugar-book .sugar-tabs button{border:3px solid var(--jam);border-radius:1em 1em 0 0;background:#ffe1a2;min-width:6.2em;height:3.2em;padding:.35em .7em .62em;box-shadow:inset 0 .18em #ffffff80;transform-origin:bottom}
.sugar-book .sugar-tabs button[data-tab=enemy]{background:#ffada0}.sugar-book .sugar-tabs button[data-tab=skill]{background:#afefdf}
.sugar-book .sugar-tabs button[aria-pressed=true]{height:3.85em;background:var(--tab);rotate:2deg}
.hm-book.sugar-book .sugar-close{position:absolute;top:-.36em;right:-.4em;z-index:3;width:1.74em;height:1.74em;border-radius:50%;border:3px solid var(--jam);font:900 1.44em/1 sans-serif;background:#ff908b;box-shadow:0 .12em var(--jam),inset 0 .14em #ffc4b1}
.sugar-pages{height:min(75vh,35em);display:grid;grid-template-columns:1fr 1fr;position:relative;border:.43em solid #ee8766;border-radius:1.75em;background:#ee8766;box-shadow:0 0 0 3px var(--jam),0 .52em 0 .12em var(--jam),0 1.25em 3em #1e173967;isolation:isolate}
.sugar-left,.sugar-right{display:flex;flex-flow:column;align-items:center;justify-content:space-evenly;min-width:0;min-height:0;gap:.38em;padding:1.25em 1.7em;border:2px solid var(--jam);border-radius:1.3em 1.1em .85em 1.3em;background:linear-gradient(90deg,transparent 90%,#b8835352),radial-gradient(#f4d9aa 1.3px,transparent 1.55px) 0 0 / 17px 17px,var(--page);box-shadow:inset 0 -.24em #f4d0a2,0 .14em #5c3650}
.sugar-right{border-radius:1.1em 1.3em 1.3em .85em;background:linear-gradient(90deg,#ba854250,transparent 11%),repeating-linear-gradient(0deg,transparent 0 1.59em,#ecdbbc 1.6em calc(1.6em + 1px)),#fffbec}
.sugar-pages:after{content:'';position:absolute;inset:7% auto 7% 50%;width:2.3em;translate:-50%;background:radial-gradient(ellipse 54% 6%,#fffbf2 13%,#ffbc49 52%,var(--jam) 61% 86%,transparent 90%) center top / 100% 20%;filter:drop-shadow(0 .13em 0 #63425666);pointer-events:none}
.sugar-paper h2,.sugar-title{display:flex;justify-content:center;gap:.45em;align-items:center;margin:0;letter-spacing:.04em;font:900 1.48em/1.14 'HM Hand',sans-serif}
.sugar-paper h2 small,.sugar-title small{font:700 .49em/1.3 'HM Book',sans-serif;border-radius:1em;background:var(--tab);padding:.28em .75em;white-space:nowrap}
.sugar-book .sugar-title{font-size:1.4em;position:relative;z-index:1;rotate:-2deg}
.sugar-title:before{content:'';position:absolute;bottom:0;left:-.45em;right:-.45em;height:.56em;background:var(--tone);opacity:.47;z-index:-1;rotate:1.5deg}
.sugar-book .sugar-title svg,.sugar-book .sugar-title .hm-badge{width:1.75em;height:1.75em;object-fit:contain}
.sugar-roll,.sugar-bestiary,.sugar-spells{display:grid;grid-template-columns:repeat(4,1fr);gap:.5em;width:100%;min-height:0;justify-items:center;align-items:center}
.sugar-roll{width:min(100%,21em);grid-template-rows:repeat(4,minmax(0,1fr));height:77%;gap:.52em .64em}
.sugar-roll button{width:100%;height:100%;min-height:0;rotate:-5deg}
.sugar-roll button:nth-child(3n){rotate:7deg}.sugar-roll button:nth-child(4n+2){rotate:3deg}
:is(#school,.hm-ui) .sugar-book .sugar-roll svg.hm-badge{width:95%;height:95%;max-width:4.45em;max-height:4.45em;object-fit:contain;filter:drop-shadow(0 .14em #30213f) drop-shadow(0 0 2px white)}
:is(#school,.hm-ui) .sugar-book .sugar-roll img.hm-badge{width:100%;height:100%;max-width:4.7em;max-height:4.7em}
:is(#school,.hm-ui) .sugar-book :is(.sugar-roll,.sugar-bestiary) .hm-avatar-head{filter:drop-shadow(0 3px 5px rgba(48,33,63,.24))}
.sugar-book .sugar-roll button[aria-pressed=true] svg.hm-badge{filter:drop-shadow(0 0 1px #fff) drop-shadow(2px 2px #ffa319) drop-shadow(-2px -2px #ffbc24) drop-shadow(0 4px #b46342);scale:1.12}
:is(#school,.hm-ui) .sugar-book :is(.sugar-roll,.sugar-bestiary) button[aria-pressed=true] .hm-avatar-head{filter:drop-shadow(0 0 2px #fff) drop-shadow(0 0 7px #ffae20) drop-shadow(0 4px 5px rgba(180,99,66,.44));scale:1.14}
.sugar-pals,.sugar-stations,.sugar-recipe,.sugar-elements{display:flex;gap:.55em;align-items:center;justify-content:center}
.sugar-pals{font-size:.85em;min-height:2.42em;color:#78516a}
.sugar-pals button .hm-badge{width:2.45em;height:2.45em;object-fit:contain}
.sugar-book .hm-avatar-head{transform-origin:50% 66%;animation:hmAvatarSway var(--sway-t,2.9s) ease-in-out var(--sway-d,0s) infinite}
.sugar-stage{width:100%;position:relative;flex:1;min-height:0;isolation:isolate;background:radial-gradient(ellipse closest-side,color-mix(in srgb,var(--tone) 53%,#fff) 0 88%,transparent 89%);border-radius:1em}
.sugar-stage:before,.sugar-stage:after{content:'✦';position:absolute;top:18%;left:8%;color:#ffcc43;font:bold 2.6em/1 sans-serif;rotate:14deg;z-index:-1;-webkit-text-stroke:1.5px #382444}
.sugar-stage:after{top:62%;left:82%;rotate:-12deg;font-size:1.65em;color:var(--tone)}
.sugar-preview{position:absolute;inset:0;display:grid;place-items:center}
.sugar-preview:before{content:'';position:absolute;bottom:4%;height:11%;width:54%;background:#67465f32;border-radius:50%;filter:blur(3px)}
.hm-ui .sugar-preview canvas.sugar-figure,#school .sugar-preview canvas.sugar-figure{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none;filter:drop-shadow(0 3px 0 white) drop-shadow(0 -2px 0 white) drop-shadow(0 3px 3px #52356235)}
.hm-ui .sugar-preview canvas:active,#school .sugar-preview canvas:active{cursor:grabbing}
.sugar-preview.silhouette,.sugar-bestiary .unknown{filter:brightness(0) saturate(0) opacity(.72)}
.sugar-book .sugar-stage button,.sugar-book .sugar-stations button{padding:.4em .74em;border:2px solid var(--jam);border-radius:2em;background:var(--page);box-shadow:0 .16em var(--jam),inset 0 -.18em #cf814438;white-space:nowrap;font-size:.88em}
.sugar-book .sugar-stage button{position:absolute;bottom:3%;right:0;rotate:4deg;background:var(--tab)}
.sugar-stage button[data-rival]{right:auto;left:0;rotate:-4deg}
.sugar-book .sugar-stage button[data-preview]{bottom:auto;top:4%;rotate:-4deg;background:#93e8cf}
.sugar-book .sugar-stage button[data-preview][aria-pressed=true]{background:#ffac96}
.sugar-book .sugar-stage button[data-origin]{right:auto;left:0;rotate:-4deg;background:#ffdb76}
.sugar-book .sugar-stage button:disabled{opacity:.54;cursor:default}
.sugar-book .sugar-stage.showing{background:radial-gradient(ellipse closest-side,#fff5bc 0 68%,transparent 100%)}
.sugar-stage.showing .sugar-preview:before,.sugar-stage.showing:before,.sugar-stage.showing:after{display:none}
.sugar-book .sugar-stage.showing button:not([data-preview]){visibility:hidden}
.sugar-book .sugar-stage.showing canvas.sugar-figure{cursor:default;filter:drop-shadow(0 .18em .14em #5634512b)}
.sugar-tip{flex:none;text-align:center;width:100%;min-height:4.3em;display:flex;flex-flow:column;align-items:center;justify-content:center;gap:.42em}
.sugar-tip b{font-size:1.12em;color:#853f56}
.sugar-tip span{font-size:max(12px,.84em);line-height:1.4;color:#66435a}
.sugar-tip kbd,.sugar-elements kbd,.student-notes kbd{padding:.05em .38em;background:#fff2ba;font:700 .83em/1.26 system-ui;border:2px solid var(--jam);border-radius:.42em;box-shadow:0 1px 0 var(--jam)}
.student-file{width:100%;flex:none;position:relative;--paper:#fffdf0}
.student-tabs{display:flex;justify-content:center;align-items:end;gap:.46em}
.hm-book.sugar-book .student-tabs button{background:#ffb7ac;flex:1;max-width:7em;border:2px solid var(--jam);border-bottom:none;border-radius:.84em .84em 0 0;padding:.32em .15em .42em;font-size:.93em;box-shadow:inset 0 .2em #fff7, inset 0 -.28em #72304a22}
.hm-book.sugar-book .student-tabs [data-note=talent]{background:#ffda70}
.hm-book.sugar-book .student-tabs [data-note=ultimate]{background:#9fe6da}
.hm-book.sugar-book .student-tabs [aria-pressed=true]{position:relative;z-index:1;box-shadow:inset 0 .22em #fffa;translate:0 2px;padding-top:.51em}
.sugar-book .student-tabs svg,.student-note-title svg{width:1.42em;height:1.42em;flex:none}
.student-notes{display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:.18em;height:7.5em;border:2px solid var(--jam);border-radius:.88em;padding:.32em .62em;background:var(--paper);box-shadow:0 .15em #563451,inset 0 -.22em #f5dbad;color:#573550;text-align:center}
.student-facts,.student-note-title,.student-ratings div,.student-ratings span,.sugar-book .student-hearts{display:flex;align-items:center;justify-content:center}
.student-facts{justify-content:space-evenly;width:100%;font-size:.85em;gap:.32em;white-space:nowrap}
.student-facts em,.student-note-title small{font-size:.9em;font-style:normal;background:color-mix(in srgb,var(--tone) 25%,white);border-radius:1em;padding:.18em .6em}
.student-note-title small{font-size:.7em}
.sugar-book .student-hearts svg{width:1.28em;height:1.28em;margin-left:-.12em}
.student-ratings{display:grid;grid-template-columns:1fr 1fr;gap:.4em .66em;width:100%;padding-top:.46em;border-top:2px dashed #e8d1b0;font-size:.87em}
.student-ratings div{gap:.45em;white-space:nowrap}
.student-ratings i,.student-ratings svg.hm-sticker{display:block;height:1.24em;width:1.24em}
.student-ratings i:not(.filled) path{fill:#ecdfca;stroke:#beaaa0}
.student-note-title{font-size:1.08em;gap:.5em;color:#8f375a}
.student-notes p,.student-advice,.sugar-tip span{max-width:100%;text-wrap:balance;line-break:strict}
.student-notes :is(p,small) span{white-space:nowrap}
.student-notes p{font-size:max(11px,.84em);line-height:1.36;margin:0}
.student-advice{display:block;font-size:max(10px,.74em);color:#835530}
.sugar-book[data-page=enemy] .sugar-title{font-size:1.22em;letter-spacing:.01em;gap:.32em;text-wrap:balance;text-align:center}
.sugar-book .chief-page .sugar-title small{background:#ffda65}
.sugar-book .chief-page .sugar-title:after{content:'♛';position:absolute;left:-.32em;top:-.45em;font:bold .84em/1 Georgia;color:#ffba1f;rotate:-21deg;-webkit-text-stroke:2px #522d4c;paint-order:stroke fill}
.sugar-book .chief-page .student-notes{background:radial-gradient(ellipse at 84% 0%,#fff2ba,transparent 60%),#fffbdf;box-shadow:0 .15em #603653,inset 0 0 0 .16em #ffd578}
.hm-book.sugar-book .field-file .student-tabs{gap:.3em}
.hm-book.sugar-book .field-file .student-tabs button{font-size:.86em;gap:.17em;max-width:6.5em}
.hm-book.sugar-book .field-file button[data-field=moves]{background:#ffdc7b}
.hm-book.sugar-book .field-file button[data-field=counter]{background:#a7e9d1}
.hm-book.sugar-book .field-file button[data-field=record]{background:#d9c2ff}
.hm-book.sugar-book .chief-page .field-file button[data-field][aria-pressed=true]{background:#ffd666}
.field-move,.field-facts,.field-facts span,.field-footer,.field-danger{display:flex;align-items:center;justify-content:center}
.field-move{gap:.65em;font-size:1.02em;color:#8c3252}
.field-move small{color:#80536d;font-size:.77em;white-space:nowrap}
.hm-book.sugar-book .field-move button{border:2px solid var(--jam);border-radius:50%;background:#ffdc7b;box-shadow:0 2px var(--jam);font:900 1.17em/1 system-ui;color:var(--jam);width:1.55em;height:1.55em;padding-bottom:.17em}
.field-facts{gap:.8em;font-size:.87em;color:#48304d;white-space:nowrap}
.field-facts span{gap:.16em}
.field-facts svg.hm-sticker{height:1.38em;width:1.38em}
.field-footer{gap:.6em;max-width:100%}
.field-danger svg.hm-sticker{height:1.08em;width:1.08em;margin-left:-.09em}
.field-counts{font-size:.96em}
.field-counts b{color:#9e3958;font-size:1.24em}
.field-file .student-notes{overflow:auto;overscroll-behavior:contain;justify-content:safe center;gap:.36em}
.field-file .student-notes>*{flex:none}
.sugar-book .sugar-stage .demo-key{position:absolute;left:0;bottom:4%;padding:.24em .6em;border-radius:1em;background:#fffcdf;font-size:.71em;color:#683a51;pointer-events:none}
.sugar-book .sugar-stage .demo-key:before{content:'';display:inline-block;width:.75em;height:.75em;border-radius:50%;background:#65e7bb;border:2px solid #177f67;vertical-align:-.14em;margin-right:.34em}
.sugar-book .sugar-stage button[hidden]{display:none}
.sugar-book .sugar-stations button{width:2.24em;height:2.24em;padding:0}
.sugar-book .sugar-stations [aria-pressed=true]{background:var(--tab)}
.sugar-bestiary{height:72%;grid-template-rows:repeat(4,minmax(0,1fr));gap:.2em}
.sugar-bestiary.chiefs{grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));gap:.45em .3em}
.sugar-book .sugar-bestiary button{display:flex;flex-direction:column;width:100%;height:100%;border-radius:.85em;gap:0;min-height:0}
.sugar-spells button[aria-pressed=true]{background:#ffe08b;box-shadow:0 0 0 2px var(--jam)}
.sugar-bestiary span{height:min(77%,calc(100% - 1em));max-width:90%;aspect-ratio:1;display:grid;place-items:center;position:relative}
.sugar-book .chiefs button{container-type:size;min-width:0;gap:.35em}
.sugar-bestiary.chiefs span{width:min(90%,76cqh,100cqh - 1.7em);height:auto;flex:none}
.sugar-bestiary.chiefs .hm-badge{position:absolute;inset:0}
.sugar-bestiary.chiefs small{font-size:max(11px,.82em)}
.sugar-bestiary button:nth-child(3n) span{rotate:6deg}
.sugar-bestiary button:nth-child(3n+1) span{rotate:-4deg}
:is(#school,.hm-ui) .sugar-bestiary span .hm-badge{width:100%;height:100%;object-fit:contain}
.sugar-enemy-head{display:block;background-size:700% 200%;background-repeat:no-repeat;pointer-events:none}
.sugar-preview>.hm-badge{width:auto;height:72%;aspect-ratio:1}
.sugar-bestiary small{font-size:.74em;line-height:1.25;white-space:nowrap;position:relative;padding:0 .35em;border-radius:1em}
.sugar-bestiary button[aria-pressed=true] small{background:#ffe08b;box-shadow:0 1px 0 1px var(--jam)}
.sugar-elements{gap:1em;min-height:0;width:100%;height:25%}
.sugar-book .sugar-elements button{height:100%;width:20%;min-height:0;flex-direction:column;cursor:grab}
.sugar-book svg.hm-spell-icon{fill:initial;stroke:none;stroke-width:1}
.sugar-book .sugar-elements svg.hm-spell-icon{height:66%;width:100%;pointer-events:none}
.sugar-elements kbd{font-size:.75em}
.sugar-recipe{border:2px dashed #c49757;padding:.68em;border-radius:2em;width:100%;background:#fff1c4;min-height:0;height:24%}
.sugar-book .sugar-recipe svg.hm-spell-icon,.sugar-recipe i{width:22%;height:100%}
.sugar-recipe i{display:grid;place-items:center;border:2px dashed #bc8450;border-radius:45%;font-size:1.2em;color:#bc8450}
.sugar-spells{grid-template-columns:repeat(7,1fr);gap:.29em}
.sugar-book .sugar-spells button{width:100%;aspect-ratio:1;border-radius:50%}
.sugar-book .sugar-spells span,.sugar-book .sugar-spells svg.hm-spell-icon{display:block;width:100%;height:100%}
.hm-book.sugar-book .skill-file .student-tabs button{max-width:10em;white-space:nowrap}
.hm-book.sugar-book .skill-file [data-side="1"]{background:var(--tab)}
.skill-file .student-notes{height:9em}
.skill-file .student-notes p{color:#8f375a}
.skill-file .student-facts em{background:#cff6eb}
.sugar-stage.demo{background:linear-gradient(transparent 68%,#8bb173 68% 70%,#c8e396 70% 78%,transparent 78%)}
.demo .sugar-caster,.demo .sugar-target{position:absolute;left:5%;width:26%;bottom:30%}
.demo .sugar-target{left:69%}
:is(#school,.hm-ui) .demo svg.hm-sticker{display:block;width:100%;height:auto}
.demo .sugar-shot{position:absolute;inset:0;display:grid;place-items:center;animation:cast-across 2.3s ease-in-out infinite}
.sugar-book .sugar-shot svg.hm-spell-icon{width:34%;height:auto;filter:drop-shadow(0 0 10px var(--tone))}
.demo.aim .sugar-target{animation:hit-bump 2.3s infinite}
.demo.self .sugar-shot{left:-64%;animation:cast-self 2.3s infinite}
.demo.self .sugar-shot svg.hm-spell-icon{width:24%}
.demo i{position:absolute;left:76%;top:48%;width:14%;aspect-ratio:1;border-radius:50%;box-shadow:0 0 0 .22em var(--tone),0 0 2em var(--tone);animation:cast-self 2.3s .71s infinite}
.demo.self i{left:2%;width:32%;top:34%;animation-delay:.2s}
@media(max-aspect-ratio:1/1){
  .hm-book.sugar-book{font-size:clamp(12px,min(3.42vw,1.85vh),18px)}
  .sugar-paper{width:min(91vw,62vh);margin-top:3em}
  .sugar-paper .sugar-tabs strong{font-size:1.2em}.sugar-tabs strong svg{display:none}
  .sugar-paper .sugar-tabs{padding:0 2%;gap:.36em}
  .hm-book.sugar-book .sugar-tabs button{min-width:0;padding:.22em .54em .42em}
  .sugar-pages{height:82dvh;grid-template-columns:1fr;grid-template-rows:47% 53%;overflow:auto}
  .sugar-pages:after{display:none}
  .sugar-left,.sugar-right{padding:.66em 1.02em;gap:.34em;border-radius:1.08em}
  .sugar-roll{grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(3,minmax(0,1fr));gap:.42em;width:100%}
  .sugar-pals{min-height:1.6em}
  .sugar-bestiary:not(.chiefs){grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(3,minmax(0,1fr))}
  .sugar-title,.sugar-paper h2{font-size:1.24em}
  .sugar-spells{width:min(100%,35vh)}
  .sugar-elements{width:80%}.sugar-recipe{padding:.34em}
  .sugar-tip{min-height:3.3em}.sugar-tip span{font-size:clamp(11px,1.6vh,14px)}
  .sugar-stage.demo{width:min(100%,31vh)}
}
@media(max-height:530px) and (orientation:landscape){
  .hm-book.sugar-book{font-size:clamp(10px,2.9vh,13px)}
  .sugar-pages{height:77vh}.sugar-paper{width:min(90vw,155vh)}
  .sugar-left,.sugar-right{padding:.54em 1.22em}
  .sugar-tip span{font-size:11px}.sugar-tip{gap:.1em}
  .student-notes{height:8.9em;padding:.25em .4em;gap:.08em}
  .student-note-title{font-size:1em}
  .student-notes p{line-height:1.24}
  .student-facts{font-size:.96em}
  .student-ratings{font-size:.97em}
}
@media(max-aspect-ratio:1/1){
  .sugar-book[data-page=student] .sugar-pages{grid-template-rows:42% 58%}
  .sugar-book[data-page=enemy] .sugar-pages{grid-template-rows:44% 56%}
  .student-notes{height:8.4em}
}
@media(max-width:370px),(max-height:370px){
  .sugar-book[data-page=enemy] .sugar-title{font-size:1.08em}
  .hm-book.sugar-book .field-file .student-tabs button{font-size:.91em}
  .field-file .student-tabs svg{display:none}
  .field-facts{gap:.38em}
  .sugar-book .sugar-stage button{padding:.32em .55em}
  .field-file .student-advice{line-height:1.22}
}
@media(prefers-reduced-motion:reduce){.sugar-book *{transition:none!important;animation:none!important}.sugar-shot{translate:16% -3%}.demo.self .sugar-shot{translate:0}}
`,Me=[[`info`,`档案`,`book`],[`moves`,`招式`,`haste`],[`counter`,`破招`,`guide`],[`record`,`战绩`,`trophy`]],Ne=(e,t)=>`<div class="student-note-title">${m(t)}${e}</div>`,Pe=e=>`<small class="student-advice">${P(e)}</small>`,Fe=e=>`<p>${P(e)}</p>`,Z=(e,t)=>`<span>${m(e)}${t}</span>`;function Ie(){return`<div class="student-file field-file">
    <div class="student-tabs" role="group" aria-label="敌人资料">
      ${Me.map(([e,t,n])=>`<button data-field="${e}">${m(n)}${t}</button>`).join(``)}
    </div>
    <div class="student-notes" aria-live="polite"></div>
  </div>`}function Le(e,t,n){let r=j(e),i=!!e.look;if(t===`record`){let{seen:t,defeated:n,best:a}=Te(e),o=a?`${(a/1e3).toFixed(2)} 秒`:`待挑战`;return`${Ne(i?`首领挑战簿`:`小队讨伐簿`,`trophy`)}
      <div class="field-counts">遭遇 <b>${t}</b> 次　击败 <b>${n}</b> 次</div>
      ${Fe(i?`最快清场　`+o:r.location)}
      ${Pe(i?`计时从首领登场到本关清场，含演练。`:`按每只入场的怪物计数，含援军和召唤物。`)}`}if(t===`counter`)return Ne(i?`反击时机`:`躲招笔记`,`guide`)+Fe(r.counter)+Pe(i?e.hint:r.location);if(t===`moves`){let e=r.moves[n],t=r.moves.length>1,a=`<b>${e.name}</b>`,o=e.skill?`普通 1 点 · 狂怒 2 点`:i?`主招`:r.damage?`伤害 ${r.damage} 点`:`辅助招式`;return`<div class="field-move">
      ${t?`<button data-cycle="-1" aria-label="上一招">‹</button>`:``}
      ${a}${t?`<small>${n+1} / ${r.moves.length}</small><button data-cycle="1" aria-label="下一招">›</button>`:``}
    </div>${Fe(e.detail)}${Pe([e.wind?`蓄力 ${Number(e.wind.toFixed(2))} 秒`:``,o].filter(Boolean).join(` · `))}`}return`<div class="field-facts">${(i?[Z(`heart`,`单人 ${r.hp}`),Z(`group`,`四人 ${r.teamHp}`)]:[Z(`heart`,r.hp),Z(`mobility`,`${r.speed} 米/秒`),Z(`haste`,r.damage?`出招 ${r.damage} 点`:`辅助`)]).join(``)}</div>
    ${Fe(r.trait)}
    <div class="field-footer"><span class="field-danger" aria-label="危险度 ${r.danger} 星">${m(`star`).repeat(r.danger)}</span>
    ${Pe(r.location)}</div>`}var Q=f.map(e=>p(`master`,e)),Re=[[`student`,`人物`,`group`],[`enemy`,`敌人`,`enemy`],[`skill`,`技能`,`haste`]],$=[...ae.map(e=>D[e.id-1]),d],ze,Be=e=>Oe(e),Ve=Object.keys(a),He=(e,t)=>`<h2>${e}<small>${t}</small></h2>`,Ue=(e,t)=>`<button data-student="${e.look}" title="${e.shortName}" aria-label="${e.shortName}" aria-pressed="${e===t}">${u(e.look)}</button>`,We=(e,t,n,r)=>t.map((t,i)=>`<button data-${e}="${i}" aria-pressed="${n===i}">${r(t,i)}</button>`).join(``);function Ge(e,t={}){if(!document.getElementById(`sugar-pages`)){let e=document.createElement(`style`);e.id=`sugar-pages`,e.textContent=je,document.head.append(e)}let n=document.createElement(`div`);n.className=`hm-book sugar-book`,n.setAttribute(`role`,`dialog`),n.setAttribute(`aria-modal`,`true`),n.setAttribute(`aria-label`,`捣蛋手册`),n.hidden=n.inert=!0,n.innerHTML=`<div class="sugar-paper">
    <button data-act="close-book" class="sugar-close" aria-label="关闭手册" title="Esc">×</button>
    <div class="sugar-tabs"><strong>${m(`book`)}捣蛋手册</strong>${Re.map(([e,t,n])=>`<button data-tab="${e}">${m(n)}${t}</button>`).join(``)}</div>
    <div class="sugar-pages"><div class="sugar-left"></div><div class="sugar-right"></div></div>
  </div>`;let r=e=>n.querySelector(e),i=r(`.sugar-left`),c=r(`.sugar-right`),f=r(`[data-act="close-book"]`),p=new Map,g=new Audio;g.volume=.8,g.onplaying=()=>t.onVoice?.(!0),g.onpause=g.onended=g.onerror=()=>t.onVoice?.(!1);let _=!1,v,b,x,S=Q[0],C=0,w=0,T=`stats`,E=`info`,D=0,P=0,F=ee(),I=[`fire`,`water`],L=!0,R=0,ce=0;function z(){let e=r(`[data-preview]`);e&&(e.setAttribute(`aria-pressed`,`false`),e.querySelector(`span`).textContent=`演示`),r(`.sugar-stage`)?.classList.remove(`showing`),r(`.demo-key`)?.remove()}function B(){P++,F.stop(),b?.stopShow(),z()}async function le(e){let n=r(`[data-preview]`),i=n?.getAttribute(`aria-pressed`)===`true`;if(B(),e&&i)return;g.pause();let a=x===`student`?S:$[C][w],o=x===`student`?{cue:`hero.${a.look}`,wind:0}:j(a).moves[D],s=P,c=t.muted?.();e&&(n.setAttribute(`aria-pressed`,`true`),n.querySelector(`span`).textContent=`停止`);let l=c?null:await F.prepare(o).catch(()=>null);if(s===P&&_){if(e&&b){let e=r(`.sugar-stage`);e.classList.add(`showing`),o.skill&&e.insertAdjacentHTML(`beforeend`,`<span class="demo-key">安全落脚点</span>`);try{b.demonstrate(o,z)}catch(e){z(),console.warn(`图鉴演示不可用`,e)}}t.muted?.()||l?.()}}function V(){B(),b?.clear(),g.pause(),t.onVoice?.(!1)}async function ue(e,t=!1){let n=r(`.sugar-preview`);try{let{createBookModel:i}=await y(async()=>{let{createBookModel:e}=await import(`./bookModel-aSj-crbL.js`);return{createBookModel:e}},__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18]),import.meta.url);if(!_||!n.isConnected)return;b=ze??=i(),b.show(n,e);let a=r(`[data-preview]`);a&&(a.disabled=!1),n.classList.toggle(`silhouette`,t)}catch(t){console.warn(`模型预览不可用`,t),n.innerHTML=l(e)}}function H(e){B(),T=e;for(let t of c.querySelectorAll(`[data-note]`))t.setAttribute(`aria-pressed`,t.dataset.note===e);r(`.student-notes`).innerHTML=oe(S,e),r(`[data-preview]`).hidden=e!==`ultimate`}let de=`<button data-preview disabled aria-pressed="false">`+m(`haste`)+`<span>演示</span></button>`;function fe(){let{look:e,name:n,shortName:r,card:a,color:o}=S,s=O(e).map(e=>Q.find(t=>t.look===e)).filter(Boolean),l=d.find(t=>t.student===e),f=n.split(`·`).slice(1).join(`·`),p=ie(e).length&&!t.muted?.();i.innerHTML=`${He(`全班点名`,Q.length+` 人`)}<div class="sugar-roll">${Q.map(e=>Ue(e,S)).join(``)}</div>
      <div class="sugar-pals">${s.length?`好朋友 ${s.map(e=>Ue(e)).join(``)}`:`「${k[e]||S.staff+`准备好了！`}」`}</div>`,c.style.setProperty(`--tone`,o),c.innerHTML=`<div class="sugar-title">${u(e)}${r}<small>${[f,a.role].filter(Boolean).join(` · `)}</small></div>
      <div class="sugar-stage"><div class="sugar-preview"></div><button data-react title="${p?`听语音`:`换表情`}">${m(p?`voice`:`star`)}${p?`听听`:`表情`}</button>
        ${l&&Be(l)?`<button data-rival>${m(`enemy`)}首领装</button>`:``}
        ${de}</div>
      <div class="student-file">
        <div class="student-tabs" role="group" aria-label="人物资料">
          ${se.map(([e,t,n])=>`<button data-note="${e}">${m(n)}${t}</button>`).join(``)}
        </div>
        <div class="student-notes" aria-live="polite"></div>
      </div>`,H(T),ue(S)}function U(e){B(),E=e;let t=$[C][w];for(let t of c.querySelectorAll(`[data-field]`))t.setAttribute(`aria-pressed`,t.dataset.field===e);let n=document.activeElement?.dataset?.cycle;r(`.student-notes`).innerHTML=Le(t,E,D),n&&r(`[data-cycle="${n}"]`)?.focus({preventScroll:!0});let i=j(t).moves[D];r(`[data-listen]`).title=`试听`+i.name,r(`[data-preview]`).title=`演示`+i.name}function pe(){let e=$[C],n=e===d,r=e[w],a=Be(r),o=n?`首领特辑`:ae[C].name;i.innerHTML=`${He(o,`${e.filter(Oe).length} / ${e.length}`)}
      <div class="sugar-stations">${We(`station`,$,C,(e,t)=>t===6?m(`enemy`):t+1)}</div>
      <div class="sugar-bestiary ${n?`chiefs`:``}">${We(`enemy`,e,w,(e,t)=>{let n=Be(e);return`<span class="${n?``:`unknown`}">${l(e)}</span><small>${n?e.name.split(`·`)[0]:`? ${String(t+1).padStart(2,`0`)}`}</small>`})}</div>`;let s=j(r);D=0;let u=n?`第 ${w+1} 站首领关遇见后点亮`:`${s.location} · 遇见后点亮`;c.style.setProperty(`--tone`,n?`#ffbf51`:`#a393f0`),c.classList.toggle(`chief-page`,n&&a),c.innerHTML=`<div class="sugar-title">${a?l(r):m(`lock`)}
      ${a?r.name:`神秘来客`}${a?`<small>${s.role}</small>`:``}</div>
      <div class="sugar-stage"><div class="sugar-preview ${a?``:`silhouette`}"></div>
        ${a?`${de}<button data-listen ${t.muted?.()?`disabled`:``}>${m(`voice`)}${t.muted?.()?`静音`:`试听`}</button>
        ${n?`<button data-origin>${m(`hat`)}学生装</button>`:``}`:``}</div>
      ${a?Ie():`<div class="sugar-tip"><b>还没碰面</b><span>${u}</span></div>`}`,a&&U(E),ue(r,!a)}function me(){let e=A(I),t=a[e],n=I.map(e=>s[e].name).join(` ＋ `);i.innerHTML=`${He(`搓招练习`,Ve.length+` 招`)}<div class="sugar-elements">${o.map(e=>`<button draggable="true" data-element="${e.id}" title="点或拖动${e.name}">${M(e.id)}<kbd>${ne(e.id)}</kbd></button>`).join(``)}</div>
      <div class="sugar-recipe">${M(I[0])}<span>＋</span>${I[1]?M(I[1]):`<i>?</i>`}<span>→</span>${M(e)}</div>
      <div class="sugar-spells">${We(`spell`,Ve,Ve.indexOf(e),e=>`<span title="${a[e].name}" aria-label="${a[e].name}">${M(e)}</span>`)}</div>`;let r=!I[1]||I[0]===I[1]?`var(--el-${I[0]}, ${t.color})`:`color-mix(in srgb, var(--el-${I[0]}, #ff5a2a) 50%, var(--el-${I[1]}, #29c7ff))`;c.style.setProperty(`--tone`,r),c.innerHTML=`<div class="sugar-title">${M(e)}${t.name}<small>${n}</small></div>
      <div class="sugar-stage demo ${R?`self`:`aim`}" data-magic="${e}"><div class="sugar-caster">${m(`hat`)}</div><div class="sugar-target">${m(`enemy`)}</div><div class="sugar-shot">${M(e)}</div><i></i></div>
      <div class="student-file skill-file">
        <div class="student-tabs" role="group" aria-label="技能属性">
          ${We(`side`,[`左键 · 瞄准`,`右键 · 自己`],R,(e,t)=>m(t?`hat`:`enemy`)+e)}
        </div>
        <div class="student-notes" aria-live="polite">${N(e,R)}</div>
      </div>`}function W(e=x){let t=document.activeElement,i=t?.getAttributeNames().find(e=>e.startsWith(`data-`));V(),x=e,e!==`enemy`&&c.classList.remove(`chief-page`),n.dataset.page=e;for(let e of n.querySelectorAll(`[data-tab]`))e.setAttribute(`aria-pressed`,e.dataset.tab===x);e===`student`&&fe(),e===`enemy`&&pe(),e===`skill`&&me(),i&&!t.isConnected&&(r(`[${i}="${t.getAttribute(i)}"]`)||f).focus({preventScroll:!0})}function G(e){o.some(t=>t.id===e)&&(I=L||I.length===2?[e]:[...I,e],L=!1,W())}function K(r,i=`skill`,a){if(_!==r){if(_=r,n.classList.toggle(`open`,_),n.setAttribute(`aria-hidden`,!_),n.hidden=n.inert=!_,_){a&&i===`student`&&(S=Q.find(e=>e.look===a)??S,T=`stats`),v=document.activeElement,e.append(n);for(let t of e.children)t!==n&&(p.set(t,t.inert),t.inert=!0);t.onChange?.(!0),L=!0,W(i),f.focus({preventScroll:!0})}else{h(`bookClose`,t.muted?.()),V(),b=null;for(let[e,t]of p)e.inert=t;p.clear(),e.id===`school`&&n.remove(),(v?.isConnected&&v!==document.body&&v.getClientRects().length?v:document.querySelector(`#app canvas`))?.focus({preventScroll:!0}),t.onChange?.(!1)}}}return n.addEventListener(`click`,e=>{let r=e.target.closest(`button`);if(r===f||e.target===n)return K(!1);if(!r)return;let i=r.dataset,a=!!t.muted?.();if(i.tab)return h(`page`,a),W(i.tab);if(i.note)return h(`page`,a),H(i.note);if(i.field)return h(`page`,a),U(i.field);if(i.cycle){let e=j($[C][w]).moves.length;return D=(D+Number(i.cycle)+e)%e,h(`page`,a),U(`moves`)}if(`listen`in i||`preview`in i)return x===`enemy`&&E!==`moves`&&U(`moves`),le(`preview`in i);if(`origin`in i)return S=Q.find(e=>e.look===$[C][w].student),h(`page`,a),W(`student`);if(i.element)return h(`select`,a),G(i.element);if(`react`in i){B(),b?.react();let e=ie(S.look);if(x===`student`&&e.length&&!t.muted?.()){let n=e[ce++%e.length];g.src=re[n].url,te(g,n,`voice`,g.volume),b?.speak(n,g),g.play().catch(()=>t.onVoice?.(!1))}}else{if(`rival`in i)return C=6,w=d.findIndex(e=>e.student===S.look),h(`page`,a),W(`enemy`);(i.student||i.station||i.enemy||i.spell||i.side)&&h(`page`,a),i.student&&(S=Q.find(e=>e.look===i.student)),i.station&&(C=Number(i.station),w=Math.max(0,$[C].findIndex(Be))),i.enemy&&(w=Number(i.enemy)),i.spell&&(I=Ve[Number(i.spell)].split(`+`),L=!0),i.side&&(R=Number(i.side)),W()}}),n.ondragstart=e=>{let t=e.target.closest(`[data-element]`)?.dataset.element;t&&e.dataTransfer.setData(`text/plain`,t)},n.ondragover=e=>{x===`skill`&&e.preventDefault()},n.ondrop=e=>{x===`skill`&&(e.preventDefault(),G(e.dataTransfer.getData(`text/plain`)))},document.addEventListener(`keydown`,e=>{if(_){if(e.code===`Escape`)e.preventDefault(),e.stopPropagation(),K(!1);else if(e.code===`Tab`){if(e.preventDefault(),e.stopPropagation(),!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&t.closeOnTab?.()){e.repeat||K(!1);return}let r=[...n.querySelectorAll(`button:not(:disabled)`)];r[(r.indexOf(document.activeElement)+r.length+(e.shiftKey?-1:1))%r.length].focus()}}},!0),e.id!==`school`&&(e.append(n),W(`skill`)),{toggle:()=>K(!_),set:K,get open(){return _}}}export{_e as a,fe as c,ke as i,z as l,De as n,ve as o,Ee as r,U as s,Ge as t};