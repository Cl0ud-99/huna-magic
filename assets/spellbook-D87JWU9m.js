const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./bookModel-Cc-0vChl.js","./bookModel-BZU7OUW4.js","./three-C0v-2mLT.js","./wizardModel-q1reyLsy.js","./util-BHQYO8cP.js","./config-Bss3mZaf.js","./toppers-BJ_YJb8S.js","./signatures-DwGBJQDI.js","./voices-Ckb3tl_S.js","./clips-CS4BI-OR.js","./routeEnemies-DCqlQ-PD.js","./cast-BRAlX8nG.js","./core-1mGb74dV.js","./bossTechniques-pEiJBXrc.js","./skills-DE7y4gly.js","./cooldowns-1YDGBddZ.js","./studentProfiles-BsW9Cawl.js","./enemyDetails-Ci1oxomN.js","./settings-CYb0kEmr.js"])))=>i.map(i=>d[i]);
import{n as e,t}from"./playerMarker-DlJFffJe.js";import{i as n}from"./cast-BRAlX8nG.js";import{_ as r,i,r as a,v as o}from"./config-Bss3mZaf.js";import{n as s,o as c}from"./roles-C0LTTYn5.js";import{t as l}from"./stickers-DgMr1D4M.js";import{o as u,r as d}from"./soundBank-C99xTAfF.js";import{i as f,n as p,o as m,s as h}from"./audioMix-DQY67Asw.js";import{a as g,i as ee,o as _,s as v,t as y}from"./settings-CYb0kEmr.js";import{C as b,D as x,E as S,O as C,S as w,_ as T,b as E,c as D,f as te,g as O,h as k,l as A,p as j,u as M}from"./soundtrack-BMFY0-a3.js";import{t as ne}from"./clips-CS4BI-OR.js";import{s as N}from"./voices-Ckb3tl_S.js";import{t as P,u as F}from"./route-JfPW6MY2.js";import{n as I,t as re}from"./interactions-NWO1CvcK.js";import{r as ie}from"./core-1mGb74dV.js";import{a as L,s as R}from"./trip-DQlFn2tY.js";import{t as z}from"./preload-helper-DUTjbZNf.js";var B=`huna.academy.basicCards.v1`,V=[`move`,`fire`,`combo`,`self`,`dash`,`ult`];function ae(e=()=>globalThis.localStorage){let t=new Set,n=!0;try{let r=JSON.parse(e()?.getItem(B)??`null`);Array.isArray(r)&&(t=new Set(r.filter(e=>V.includes(e))),n=!1)}catch{}function r(){try{e()?.setItem(B,JSON.stringify([...t]))}catch{}}function i(e){t.has(e)||(t.add(e),r())}let a,s,c,l,u=0;function d(e,t,r){if(a=null,!(e?.station!==1||e.stage<1||e.stage>4||e.boss)){if(n){n=!1;for(let e of[`combo`,`dash`,`ult`])r.has(e)&&i(e);r.has(`aim`)&&i(`fire`)}a=t,s=e.stage,c=!1,l=0}}function f(e,t){a&&(t.hero??t.caster)===a&&!t.backfire&&((e===`dash`||e===`ult`)&&i(e),e===`cast`&&(t.mode===`bolt`&&t.key===`fire`&&i(`fire`),t.key.includes(`+`)&&i(`combo`),t.mode===`nova`&&[`rock`,`fire`].includes(t.key)&&i(`self`)))}function p(e,n){return!a||t.size===V.length||(u=Math.max(0,u-Math.max(0,e-l)),l=e,a.state!==`alive`)||(!c&&a.moveDir.lengthSq()>.04&&(c=!0,i(`move`)),e<.35||u>1e-6||!a.canAct())?null:s===1&&!t.has(`move`)?`move`:s===1&&c&&!t.has(`fire`)?`fire`:s>=3&&!t.has(`dash`)&&a.dashT<=0&&n.some(e=>!e.dead&&e.warning?.visible&&e.attackTarget===a&&e.mode!==`drumWind`&&e.modeT>.15)?`dash`:s>=2&&!t.has(`combo`)?`combo`:s>=2&&e>=5&&!t.has(`self`)?`self`:!t.has(`ult`)&&a.energy>=o.max&&!a.snapCooldown&&!a.ultLock?`ult`:null}return{begin:d,record:f,next:p,shown(e){i(e),u=8},end(){a=null},replay(){t.clear(),n=c=!1,u=0,r()}}}var H=ae(),U=`'HM Maiyuan', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif`,oe=[[`display`,`画面`],[`access`,`辅助`],[`audio`,`音频`],[`controls`,`操控`]],W={display:[`cameraShake`,`screenFlash`,`damageNumbers`,`graphicsQuality`,`liveMenu`,`showFps`],access:[`colorblind`,`uiScale`,`castHintMode`,`showBanter`,`showControlsHint`,`lessonHints`],controls:[`cameraSensitivity`,`invertCameraDrag`]},se=[[`master`,`总音量`],[`music`,`音乐`],[`effects`,`音效`],[`voice`,`语音`]],G=(e,t,n,r=``)=>`
  <div class="hm-set-row">
    <div class="hm-set-label"><b>${t}</b>${r?`<small>${r}</small>`:``}</div>
    <div class="hm-set-seg" role="group" aria-label="${t}">
      ${n.map(([t,n])=>`<button type="button" data-setting="${e}" data-val="${t}">${n}</button>`).join(``)}
    </div>
  </div>`,ce=`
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
  font: 700 14px/1.4 ${U}; }
.hm-set-card *, .hm-set-card *::before, .hm-set-card *::after { box-sizing: border-box; }
.hm-set-head { display: flex; align-items: center; justify-content: center; position: relative; padding-bottom: 10px; }
.hm-set-head h2 { display: inline-flex; align-items: center; gap: .35em; margin: 0; font: 900 24px/1.15 ${U}; color: #30213f; letter-spacing: 2px; }
.hm-set-head h2 svg.hm-sticker { width: 1.25em; height: 1.25em; }
.hm-set-close { position: absolute; right: -4px; top: -4px; width: 34px; height: 34px; border-radius: 50%; border: 2px solid #30213f;
  background: #ff9689; color: #30213f; font: 900 20px/1 sans-serif; cursor: pointer; box-shadow: 0 2px #30213f;
  display: grid; place-items: center; padding: 0; }
.hm-set-close:hover { background: #ffb2a7; }
.hm-set-tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; padding: 5px; border-radius: 16px;
  background: #f4e1ba; border: 2px solid #30213f; margin-bottom: 12px; }
.hm-set-tabs button { border: 0; border-radius: 11px; padding: 7px 6px; cursor: pointer; font: 900 15px/1.2 ${U};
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
.hm-set-label b { font: 800 15px/1.25 ${U}; color: #30213f; }
.hm-set-label small { font: 600 12px/1.25 ${U}; color: #7a5c73; }
.hm-set-seg { display: inline-flex; flex-wrap: wrap; gap: 5px; justify-content: flex-end; }
.hm-set-seg button, .hm-set-btn { border: 2px solid #30213f; border-radius: 2em; padding: 5px 12px; min-height: 31px;
  cursor: pointer; font: 800 13px/1 ${U}; color: #30213f; background: #fff3d1; box-shadow: 0 2px #30213f; white-space: nowrap; }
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
.hm-set-slider span { font: 800 14px/1 ${U}; }
.hm-set-slider input[type="range"] { width: 100%; min-width: 0; accent-color: #7c4996; cursor: pointer; height: 22px; }
.hm-set-slider output { text-align: right; font: 900 14px/1 ${U}; color: #67418c; font-variant-numeric: tabular-nums; }
.hm-set-range { display: flex; align-items: center; gap: 8px; min-width: 170px; }
.hm-set-range input[type="range"] { width: 120px; accent-color: #7c4996; cursor: pointer; }
.hm-set-range output { min-width: 3em; text-align: right; color: #67418c; font: 900 13px/1 ${U}; font-variant-numeric: tabular-nums; }
.hm-set-kb-wrap { padding: 10px 12px; border-radius: 15px; background: #fffdf2; border: 2px solid #d9bc8c; }
.hm-set-kb-tip { margin: 0 0 8px; font: 600 12px/1.35 ${U}; color: #7a5c73; }
.hm-set-kb-list { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 14px; }
.hm-set-kb-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }
.hm-set-kb-row span { white-space: nowrap; font-size: 13px; }
.hm-set-kb-row button { min-width: 72px; min-height: 30px; padding: 4px 10px; border: 2px solid #30213f; border-radius: 2em;
  cursor: pointer; font: 900 13px/1 ${U}; color: #30213f; background: #ffe9ba; box-shadow: 0 2px #30213f; }
.hm-set-kb-row button:hover { background: #ffd458; }
.hm-set-kb-row button.listening { background: #ffd458; animation: hmSetBlink .5s ease-in-out infinite alternate; }
@keyframes hmSetBlink { to { opacity: .48; } }
.hm-set-msg { min-height: 1.35em; margin: 8px 2px 6px; font: 800 13px/1.3 ${U}; color: #9c3d22; }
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
`;function le(e=globalThis.document){let t=e?.head;if(!t||typeof e.createElement!=`function`)return null;let n=e.getElementById?.(`hm-settings-css`);return n||(n=e.createElement(`style`),n.id=`hm-settings-css`,n.textContent=ce),t.appendChild(n),n}function K(e,t={}){le(e?.ownerDocument??globalThis.document);let n=document.createElement(`div`);n.className=`hm-set`,n.hidden=!0,n.setAttribute(`role`,`dialog`),n.setAttribute(`aria-modal`,`true`),n.setAttribute(`aria-labelledby`,`hm-set-title`),n.innerHTML=`<div class="hm-set-card">
    <div class="hm-set-head">
      <h2 id="hm-set-title">${l(`settings`)}游戏设置</h2>
      <button type="button" class="hm-set-close" data-set-act="done" aria-label="关闭">×</button>
    </div>
    <div class="hm-set-tabs" role="tablist" aria-label="设置分类">
      ${oe.map(([e,t],n)=>`<button type="button" role="tab" data-tab="${e}" aria-selected="${n===0}">${t}</button>`).join(``)}
    </div>
    <div class="hm-set-body">
      <div class="hm-set-panel" role="tabpanel" data-panel="display">
        ${G(`cameraShake`,`镜头抖动`,[[`0`,`关闭`],[`0.5`,`柔和`],[`1`,`标准`]],`爆炸与重击时的震屏幅度`)}
        ${G(`screenFlash`,`受击闪红与屏闪`,[[`true`,`开`],[`false`,`关`]],`低血红边提醒与开战法阵闪光`)}
        ${G(`damageNumbers`,`伤害飘字`,[[`true`,`开`],[`false`,`关`]],`命中目标头顶显示伤害数字`)}
        ${G(`graphicsQuality`,`画面质量`,[[`low`,`流畅`],[`balanced`,`均衡`],[`high`,`精致`]],`实时调节渲染分辨率与实时阴影`)}
        ${G(`liveMenu`,`主菜单动态壁纸`,[[`true`,`开`],[`false`,`关`]],`关闭后静止省电、保留海报构图`)}
        ${G(`showFps`,`显示帧率 FPS`,[[`true`,`开`],[`false`,`关`]],`左下角显示实时帧率（战斗中含渲染统计）`)}
      </div>
      <div class="hm-set-panel" role="tabpanel" data-panel="access" hidden>
        ${G(`colorblind`,`色盲模式`,[[`none`,`关闭`],[`protanopia`,`红色盲`],[`deuteranopia`,`绿色盲`],[`tritanopia`,`蓝色盲`]],`全局色觉滤镜矫正，并切换高辨识元素与敌我斜纹血条`)}
        <div class="hm-set-swatches" aria-live="polite"></div>
        ${G(`uiScale`,`界面字号`,[[`normal`,`标准`],[`large`,`大号`]],`放大界面、血条名牌、波次提示与吐槽文字`)}
        ${G(`castHintMode`,`搓招提示位置`,[[`hero`,`跟人物`],[`cursor`,`跟光标`]],`已装填元素与可合成法术预览位置`)}
        ${G(`showBanter`,`战斗吐槽气泡`,[[`true`,`开`],[`false`,`关`]],`队友互坑与击杀时的对话气泡`)}
        ${G(`lessonHints`,`实战教学`,[[`true`,`开`],[`false`,`关`]],`前两站根据操作显示提示，学会后自动收起`)}
        <div class="hm-set-row">
          <div class="hm-set-label"><b>基础操作卡</b><small>第一站前四关出现，不影响战役存档</small></div>
          <button type="button" class="hm-set-btn" data-set-act="relearn">重新学习</button>
        </div>
        ${G(`showControlsHint`,`开局操作提示`,[[`true`,`开`],[`false`,`关`]],`开战时底部展示键位小抄（H 键仍可呼出）`)}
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
          ${se.map(([e,t])=>`<label class="hm-set-slider"><span>${t}</span><input type="range" min="0" max="100" data-audio="${e}" aria-label="${t}"><output></output></label>`).join(``)}
        </div>
        ${G(`musicAlbum`,`全局战斗原声`,[[`A`,`卡通管弦`],[`B`,`街机电子`],[`C`,`国风游园`]],`全局生效：所有战斗地图、首领战与结算配乐同步切换`)}
        <div class="hm-set-row">
          <div class="hm-set-label"><b>角色语音试听</b><small>按当前总音量与语音比例试听</small></div>
          <button type="button" class="hm-set-btn primary" data-set-act="sample">试听语音</button>
        </div>
      </div>
      <div class="hm-set-panel" role="tabpanel" data-panel="controls" hidden>
        <div class="hm-set-row">
          <div class="hm-set-label"><b>镜头拖动灵敏度</b><small>按住鼠标中键左右拖动旋转视角的速度</small></div>
          <div class="hm-set-range">
            <input type="range" min="50" max="200" step="10" data-setting-range="cameraSensitivity" aria-label="镜头拖动灵敏度">
            <output></output>
          </div>
        </div>
        ${G(`invertCameraDrag`,`反转中键旋转`,[[`false`,`关`],[`true`,`开`]],`向左拖改为视角向左旋转`)}
        <div class="hm-set-kb-wrap">
          <p class="hm-set-kb-tip">点选后按新键，Esc 取消，撞键自动互换。方向键始终可移动。</p>
          <div class="hm-set-kb-list">${O.map(([e,t])=>`<div class="hm-set-kb-row"><span>${t}</span><button type="button" data-kb="${e}"></button></div>`).join(``)}</div>
        </div>
      </div>
    </div>
    <p class="hm-set-msg" role="status" aria-live="polite"></p>
    <div class="hm-set-foot">
      <button type="button" class="hm-set-btn" data-set-act="reset">恢复本页默认</button>
      <button type="button" class="hm-set-btn primary" data-set-act="done">完成</button>
    </div>
  </div>`,e.appendChild(n);let r=[...n.querySelectorAll(`[role="tab"]`)],i=[...n.querySelectorAll(`[data-panel]`)],a=n.querySelector(`.hm-set-msg`),o=n.querySelector(`.hm-set-swatches`),s=[...n.querySelectorAll(`[data-setting]`)],c=[...n.querySelectorAll(`[data-set-mute]`)],d=[...n.querySelectorAll(`[data-audio]`)],b=n.querySelector(`[data-setting-range="cameraSensitivity"]`),D=[...n.querySelectorAll(`[data-kb]`)],te=e=>D.find(t=>t.dataset.kb===e),k=typeof Audio==`function`?new Audio:null;k&&(k.onplaying=()=>t.onVoiceDuck?.(!0),k.onended=k.onpause=k.onerror=()=>t.onVoiceDuck?.(!1));let A=`display`,j=null,M=null,N=e=>{a.textContent=e};function P(e){if(oe.some(([t])=>t===e)){j=null,A=e;for(let t of r)t.setAttribute(`aria-selected`,String(t.dataset.tab===e));for(let t of i)t.hidden=t.dataset.panel!==e;N(``),I()}}function F(e){let t=y(e),n=[[`火`,t.elements.fire],[`水`,t.elements.water],[`雷`,t.elements.lightning],[`石`,t.elements.rock],[`友方`,t.allyBar],[`敌方`,t.enemyBar]];o.innerHTML=`<span>当前色板：</span>${n.map(([e,t])=>`<span class="hm-set-swatch"><i style="background:${t}"></i>${e}</span>`).join(``)}`}function I(){let e=ee();for(let t of s)t.setAttribute(`aria-pressed`,String(String(e[t.dataset.setting])===t.dataset.val));if(b){let t=Math.round(e.cameraSensitivity*100);b.value=String(t),b.nextElementSibling.value=`${t}%`}F(e.colorblind);let n=!!t.getMuted?.();for(let e of c)e.setAttribute(`aria-pressed`,String(e.dataset.setMute===`true`===n));let r=f();for(let e of d)e.value=String(r[e.dataset.audio]),e.nextElementSibling.value=`${e.value}%`;let i=E();for(let e of D){let t=e.dataset.kb,n=j===t;e.textContent=n?`按下新按键…`:w(i[t]),e.classList.toggle(`listening`,n),e.setAttribute(`aria-label`,`${T[t]}：${w(i[t])}${n?`，正在等待新按键`:`，点击后按下新按键`}`)}}function re(e){if(e===`true`)return!0;if(e===`false`)return!1;let t=Number(e);return e!==``&&Number.isFinite(t)?t:e}function ie(){if(j=null,A===`audio`){for(let[e,t]of Object.entries(p))h(e,t);_([`musicAlbum`]),t.getMuted?.()&&t.onToggleMute?.(!1),N(`已恢复默认音量与配乐`)}else A===`controls`?(_(W.controls),x(),N(`已恢复默认操控与按键`)):(_(W[A]),N(A===`display`?`已恢复画面默认设置`:`已恢复辅助默认设置`));I()}function L(e){if(n.hidden)return;if(e.stopPropagation(),!j){if(e.code===`Escape`){e.preventDefault(),z();return}if(document.activeElement?.getAttribute(`role`)===`tab`&&(e.code===`ArrowLeft`||e.code===`ArrowRight`)){e.preventDefault();let t=r.findIndex(e=>e.dataset.tab===A),n=r[(t+(e.code===`ArrowLeft`?-1:1)+r.length)%r.length];P(n.dataset.tab),n.focus()}return}if(e.preventDefault(),e.repeat||!e.code)return;let i=j;if(e.code===`Escape`){j=null,N(`已取消`),I(),te(i)?.focus();return}let a=C(i,e.code);if(!a.ok){u(`conflict`,t.getMuted?.()),N(`「${w(e.code)}」是系统按键，占不了，换一个吧`);return}u(`bind`,t.getMuted?.()),j=null;let o=E();N(a.swapped?`${T[i]}改为 ${w(o[i])}，${T[a.swapped]}换成了 ${w(o[a.swapped])}`:`${T[i]}改为 ${w(o[i])}`),I(),te(i)?.focus()}function R(e){e&&P(e),n.hidden&&(M=document.activeElement,M?.closest?.(`.hm-debug`)&&(M=document.querySelector(`#app canvas`)??M),j=null,N(``),I(),n.hidden=!1,t.onChange?.(!0),window.addEventListener(`keydown`,L,!0),(r.find(e=>e.dataset.tab===A)||r[0])?.focus({preventScroll:!0}))}function z(){n.hidden||(j=null,k?.pause(),n.hidden=!0,window.removeEventListener(`keydown`,L,!0),t.onChange?.(!1),M?.isConnected&&M.focus?.({preventScroll:!0}),M=null)}return n.addEventListener(`click`,e=>{let n=!!t.getMuted?.(),r=e.target.closest(`[data-tab]`);if(r){u(`page`,n),P(r.dataset.tab);return}let i=e.target.closest(`[data-setting]`);if(i){let e=re(i.dataset.val);u(typeof e==`boolean`?e?`switchOn`:`switchOff`:`select`,n),v(i.dataset.setting,e),I();return}let a=e.target.closest(`[data-set-mute]`);if(a){let e=a.dataset.setMute===`true`;!!t.getMuted?.()!==e&&t.onToggleMute?.(e),e||u(`switchOn`,!1),I();return}let o=e.target.closest(`[data-kb]`);if(o){u(`select`,n),j=o.dataset.kb,N(`按下「${T[j]}」的新按键，Esc 取消`),I();return}let s=e.target.closest(`[data-set-act]`);if(!s)return;let c=s.dataset.setAct;c===`done`?(u(`back`,n),z()):c===`relearn`?(H.replay(),v(`lessonHints`,!0),I(),N(`已开启教学，第一站会再次显示操作卡`)):c===`reset`?(u(`select`,n),ie()):c===`sample`&&k&&ne.heartSugar&&(t.getMuted?.()&&t.onToggleMute?.(!1),k.src=ne.heartSugar.url,k.volume=.64,m(k,`heartSugar`),k.play().catch(()=>t.onVoiceDuck?.(!1)),I())}),n.addEventListener(`input`,e=>{let t=e.target;t.dataset.audio?(h(t.dataset.audio,t.valueAsNumber),t.nextElementSibling.value=`${t.value}%`):t.dataset.settingRange&&(v(t.dataset.settingRange,t.valueAsNumber/100),t.nextElementSibling.value=`${t.value}%`)}),n.addEventListener(`change`,e=>{e.target?.dataset?.audio&&u(`slider`,t.getMuted?.())}),n.addEventListener(`pointerdown`,e=>{e.target===n&&(e.preventDefault(),z())}),S(I),g(I),{open:R,close:z,sync:I,get isOpen(){return!n.hidden}}}var ue=`
.hm-fps { position: fixed; left: 8px; bottom: 8px; z-index: 75; pointer-events: none; white-space: pre;
  font: 11px/1.45 ui-monospace, Consolas, monospace; color: #efe8ff; background: rgba(20, 14, 36, .8);
  border: 1px solid rgba(255, 255, 255, .18); border-radius: 6px; padding: 6px 9px; }
.hm-fps[hidden] { display: none; }
@media (max-width: 1280px) { .hm-fps[data-owner="battle"] { bottom: 112px; } }
@media (max-width: 555px) { .hm-fps[data-owner="battle"] { font-size: 10px; line-height: 1.2; bottom: 208px; } }
@media (max-height: 500px) { .hm-fps[data-owner="battle"] { font-size: 10px; line-height: 1.2; bottom: 88px; } }
.hm-fps b { font-size: 15px; }
.hm-fps .ok { color: #8dffa0; } .hm-fps .mid { color: #ffd76a; } .hm-fps .bad { color: #ff7a7a; }
.hm-fps .dim { opacity: .65; }`,de=e=>e>=55?`ok`:e>=40?`mid`:`bad`,q=e=>e>=1e6?`${(e/1e6).toFixed(2)}M`:e>=1e3?`${(e/1e3).toFixed(1)}k`:`${e}`;function J(e=globalThis.document){if(!e?.head||!e?.body)return null;if(!e.getElementById(`hm-fps-css`)){let t=e.createElement(`style`);t.id=`hm-fps-css`,t.textContent=ue,e.head.appendChild(t)}let t=e.getElementById(`hm-fps-hud`);return t||(t=e.createElement(`div`),t.id=`hm-fps-hud`,t.className=`hm-fps`,t.hidden=!0,e.body.appendChild(t)),t}function Y(){let e=[],t=0,n=0;return{reset(){e.length=0,t=0,n=0},step(r,i){if(!t)return t=r,null;let a=r-t;if(t=r,a<=0||a>5e3)return null;for(e.push([r,a]);e.length&&e[0][0]<r-5e3;)e.shift();if(i?.(a),r<n)return null;n=r+250;let o=0,s=0,c=0,l=0;for(let[t,n]of e)c+=n,l=Math.max(l,n),t>r-500&&(o+=n,s++);return{now:s?1e3*s/o:0,avg5:e.length?1e3*e.length/c:0,worst:l}}}}function fe(e){return`<b class="${de(e.now)}">${e.now.toFixed(0)} fps</b>  <span class="dim">5s 平均</span> <span class="${de(e.avg5)}">${e.avg5.toFixed(0)}</span>  <span class="dim">最慢</span> ${e.worst.toFixed(0)}ms`}function pe(e){try{let t=e.getContext(),n=t.getExtension(`WEBGL_debug_renderer_info`),r=String(n?t.getParameter(n.UNMASKED_RENDERER_WEBGL):t.getParameter(t.RENDERER)).replace(/^ANGLE \((.*)\)$/,`$1`).replace(/\s*\(0x[0-9a-f]+\)/gi,``).replace(/Direct3D\S*.*$/,``).replace(/,\s*$/,``);return r.length>46?`${r.slice(0,45)}…`:r}catch{return`?`}}function me(e,t,{initialVisible:n}={}){let r=!!(n??(typeof location<`u`&&new URLSearchParams(location.search).has(`fps`))),i=null,a=null,o=Y(),s=new Map,c=0;function l(){return i??=J(),i&&a===null&&(a=pe(e)),i}function u(e){r=!!e,r?(l(),i&&(i.hidden=!1),o.reset()):(i||=J())&&(i.hidden=!0,o.reset())}r&&(l(),i&&(i.hidden=!1));function d(n){if(!r||(l(),!i))return;i.hidden&&(i.hidden=!1);let u=t(),d=e.info.render,f=e.domElement;i.dataset.owner!==`battle`&&(i.dataset.owner=`battle`,o.reset(),i.innerHTML=[`<b class="dim">-- fps</b>  <span class="dim">采样中</span>`,`draw ${d.calls}  三角面 ${q(d.triangles)}  着色器 ${e.info.programs?.length??`?`}`,`${f.width}×${f.height} @${e.getPixelRatio().toFixed(2)}  ${u.state}  第 ${u.wave} 波  怪 ${u.enemies}`,`<span class="dim">${a}</span>`].join(`
`));let p=o.step(n,e=>{if(u.wave>0&&u.state!==`MENU`){if(u.wave!==c){c=u.wave;let e=s.get(c)??{sum:0,n:0,worst:0};s.delete(c),s.set(c,e),s.size>6&&s.delete(s.keys().next().value)}let t=s.get(u.wave);t.sum+=e,t.n++,t.worst=Math.max(t.worst,e)}});if(!p)return;let m=[fe(p),`draw ${d.calls}  三角面 ${q(d.triangles)}  着色器 ${e.info.programs?.length??`?`}`,`${f.width}×${f.height} @${e.getPixelRatio().toFixed(2)}  ${u.state}  第 ${u.wave} 波  怪 ${u.enemies}`,`<span class="dim">${a}</span>`];for(let[e,t]of s){let n=1e3*t.n/t.sum;m.push(`W${e}  平均 <span class="${de(n)}">${n.toFixed(0)}</span>  最慢 ${t.worst.toFixed(0)}ms`)}i.innerHTML=m.join(`
`)}return{frame:d,setVisible:u,get el(){return i}}}function he(e,{initialVisible:t=!1}={}){let n=!!t,r=0,i=null,a=Y();function o(t){r=0;let s=e?.();if(!n||document.hidden||!s?.active||(i??=J(),!i))return;i.dataset.owner=`shell`,i.hidden&&(i.hidden=!1);let c=a.step(t);if(c){let e=[fe(c)],t=s.renderer?.info?.render,n=s.renderer?.getPixelRatio?.();e.push(t?`${s.label}  <span class="dim">draw ${t.calls}  三角面 ${q(t.triangles)}${n?`  @${n.toFixed(2)}`:``}</span>`:`${s.label}  <span class="dim">界面帧率</span>`),i.innerHTML=e.join(`
`)}r=requestAnimationFrame(o)}function s(){let t=e?.();n&&!document.hidden&&t?.active?(i??=J(),i&&(i.hidden=!1),r||=(a.reset(),requestAnimationFrame(o))):(r&&=(cancelAnimationFrame(r),0),a.reset(),n||(i??=J(),i&&(i.hidden=!0)))}function c(e){n=!!e,s()}return typeof document<`u`&&document.addEventListener(`visibilitychange`,s),s(),{setVisible:c,sync:s,get el(){return i}}}var ge=`huna.encounters.v1`,_e=`huna.fieldNotes.v1`,ve=new WeakMap,ye=new WeakMap,be=new Map,X=new Set,xe=e=>Number.isSafeInteger(e)&&e>0?e:0;try{let e=JSON.parse(localStorage.getItem(_e));for(let[t,n]of Object.entries(e??{}))n&&typeof n==`object`&&be.set(t,{seen:xe(n.seen),defeated:xe(n.defeated),best:xe(n.best)})}catch{}try{let e=JSON.parse(localStorage.getItem(ge));if(Array.isArray(e))for(let t of e)X.add(t)}catch{}var Se=e=>e.look||`${e.floor}.${e.slot}`,Ce=!1;function we(){Ce||(Ce=!0,queueMicrotask(()=>{Ce=!1;try{localStorage.setItem(_e,JSON.stringify(Object.fromEntries(be)))}catch{}}))}function Te(e){return be.get(Se(e))??{seen:0,defeated:0,best:0}}function Ee(e){let t=ve.get(e);t&&(ve.set(e,null),t.defeated++,e.kind===`boss`&&e.env&&ye.set(e.env,t),we())}function De(e){let t=ye.get(e);ye.delete(e);let n=Math.round(e.waveTime*1e3);!t||!xe(n)||t.best&&t.best<=n||(t.best=n,we())}function Oe(e){if(X.has(Se(e)))return!0;if(!e.look)return!1;let t=Math.max(R.read(),L.solo.read(),L.squad.read());return n.slice(0,t).includes(e)}function ke(e,t){let n=X.size;for(let n of e||[]){if(ve.has(n))continue;let e=n.kind===`boss`?t:n.monster;if(!e)continue;let r=Te(e);r.seen++,ve.set(n,r),be.set(Se(e),r),X.add(Se(e)),we()}if(X.size===n)return!1;try{localStorage.setItem(ge,JSON.stringify([...X]))}catch{}return!0}var Ae=new URL(new URL(`hm-maiyuan-BjGRrc-3.woff2`,import.meta.url).href,``+import.meta.url).href,je=`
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
`,Me=[[`info`,`档案`,`book`],[`moves`,`招式`,`haste`],[`counter`,`破招`,`guide`],[`record`,`战绩`,`trophy`]],Ne=(e,t)=>`<div class="student-note-title">${l(t)}${e}</div>`,Pe=e=>`<small class="student-advice">${M(e)}</small>`,Fe=e=>`<p>${M(e)}</p>`,Z=(e,t)=>`<span>${l(e)}${t}</span>`;function Ie(){return`<div class="student-file field-file">
    <div class="student-tabs" role="group" aria-label="敌人资料">
      ${Me.map(([e,t,n])=>`<button data-field="${e}">${l(n)}${t}</button>`).join(``)}
    </div>
    <div class="student-notes" aria-live="polite"></div>
  </div>`}function Le(e,t,n){let r=D(e),i=!!e.look;if(t===`record`){let{seen:t,defeated:n,best:a}=Te(e),o=a?`${(a/1e3).toFixed(2)} 秒`:`待挑战`;return`${Ne(i?`首领挑战簿`:`小队讨伐簿`,`trophy`)}
      <div class="field-counts">遭遇 <b>${t}</b> 次　击败 <b>${n}</b> 次</div>
      ${Fe(i?`最快清场　`+o:r.location)}
      ${Pe(i?`计时从首领登场到本关清场，含演练。`:`按每只入场的怪物计数，含援军和召唤物。`)}`}if(t===`counter`)return Ne(i?`反击时机`:`躲招笔记`,`guide`)+Fe(r.counter)+Pe(i?e.hint:r.location);if(t===`moves`){let e=r.moves[n],t=r.moves.length>1,a=`<b>${e.name}</b>`,o=e.skill?`普通 1 点 · 狂怒 2 点`:i?`主招`:r.damage?`伤害 ${r.damage} 点`:`辅助招式`;return`<div class="field-move">
      ${t?`<button data-cycle="-1" aria-label="上一招">‹</button>`:``}
      ${a}${t?`<small>${n+1} / ${r.moves.length}</small><button data-cycle="1" aria-label="下一招">›</button>`:``}
    </div>${Fe(e.detail)}${Pe([e.wind?`蓄力 ${Number(e.wind.toFixed(2))} 秒`:``,o].filter(Boolean).join(` · `))}`}return`<div class="field-facts">${(i?[Z(`heart`,`单人 ${r.hp}`),Z(`group`,`四人 ${r.teamHp}`)]:[Z(`heart`,r.hp),Z(`mobility`,`${r.speed} 米/秒`),Z(`haste`,r.damage?`出招 ${r.damage} 点`:`辅助`)]).join(``)}</div>
    ${Fe(r.trait)}
    <div class="field-footer"><span class="field-danger" aria-label="危险度 ${r.danger} 星">${l(`star`).repeat(r.danger)}</span>
    ${Pe(r.location)}</div>`}var Q=s.map(e=>c(`master`,e)),Re=[[`student`,`人物`,`group`],[`enemy`,`敌人`,`enemy`],[`skill`,`技能`,`haste`]],$=[...P.map(e=>F[e.id-1]),n],ze,Be=e=>Oe(e),Ve=Object.keys(r),He=(e,t)=>`<h2>${e}<small>${t}</small></h2>`,Ue=(e,n)=>`<button data-student="${e.look}" title="${e.shortName}" aria-label="${e.shortName}" aria-pressed="${e===n}">${t(e.look)}</button>`,We=(e,t,n,r)=>t.map((t,i)=>`<button data-${e}="${i}" aria-pressed="${n===i}">${r(t,i)}</button>`).join(``);function Ge(o,s={}){if(!document.getElementById(`sugar-pages`)){let e=document.createElement(`style`);e.id=`sugar-pages`,e.textContent=je,document.head.append(e)}let c=document.createElement(`div`);c.className=`hm-book sugar-book`,c.setAttribute(`role`,`dialog`),c.setAttribute(`aria-modal`,`true`),c.setAttribute(`aria-label`,`捣蛋手册`),c.hidden=c.inert=!0,c.innerHTML=`<div class="sugar-paper">
    <button data-act="close-book" class="sugar-close" aria-label="关闭手册" title="Esc">×</button>
    <div class="sugar-tabs"><strong>${l(`book`)}捣蛋手册</strong>${Re.map(([e,t,n])=>`<button data-tab="${e}">${l(n)}${t}</button>`).join(``)}</div>
    <div class="sugar-pages"><div class="sugar-left"></div><div class="sugar-right"></div></div>
  </div>`;let f=e=>c.querySelector(e),p=f(`.sugar-left`),h=f(`.sugar-right`),g=f(`[data-act="close-book"]`),ee=new Map,_=new Audio;_.volume=.8,_.onplaying=()=>s.onVoice?.(!0),_.onpause=_.onended=_.onerror=()=>s.onVoice?.(!1);let v=!1,y,x,S,C=Q[0],w=0,T=0,E=`stats`,O=`info`,M=0,F=0,L=d(),R=[`fire`,`water`],B=!0,V=0,ae=0;function H(){let e=f(`[data-preview]`);e&&(e.setAttribute(`aria-pressed`,`false`),e.querySelector(`span`).textContent=`演示`),f(`.sugar-stage`)?.classList.remove(`showing`),f(`.demo-key`)?.remove()}function U(){F++,L.stop(),x?.stopShow(),H()}async function oe(e){let t=f(`[data-preview]`),n=t?.getAttribute(`aria-pressed`)===`true`;if(U(),e&&n)return;_.pause();let r=S===`student`?C:$[w][T],i=S===`student`?{cue:`hero.${r.look}`,wind:0}:D(r).moves[M],a=F,o=s.muted?.();e&&(t.setAttribute(`aria-pressed`,`true`),t.querySelector(`span`).textContent=`停止`);let c=o?null:await L.prepare(i).catch(()=>null);if(a===F&&v){if(e&&x){let e=f(`.sugar-stage`);e.classList.add(`showing`),i.skill&&e.insertAdjacentHTML(`beforeend`,`<span class="demo-key">安全落脚点</span>`);try{x.demonstrate(i,H)}catch(e){H(),console.warn(`图鉴演示不可用`,e)}}s.muted?.()||c?.()}}function W(){U(),x?.clear(),_.pause(),s.onVoice?.(!1)}async function se(t,n=!1){let r=f(`.sugar-preview`);try{let{createBookModel:e}=await z(async()=>{let{createBookModel:e}=await import(`./bookModel-Cc-0vChl.js`);return{createBookModel:e}},__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18]),import.meta.url);if(!v||!r.isConnected)return;x=ze??=e(),x.show(r,t);let i=f(`[data-preview]`);i&&(i.disabled=!1),r.classList.toggle(`silhouette`,n)}catch(n){console.warn(`模型预览不可用`,n),r.innerHTML=e(t)}}function G(e){U(),E=e;for(let t of h.querySelectorAll(`[data-note]`))t.setAttribute(`aria-pressed`,t.dataset.note===e);f(`.student-notes`).innerHTML=te(C,e),f(`[data-preview]`).hidden=e!==`ultimate`}let ce=`<button data-preview disabled aria-pressed="false">`+l(`haste`)+`<span>演示</span></button>`;function le(){let{look:e,name:r,shortName:i,card:a,color:o}=C,c=I(e).map(e=>Q.find(t=>t.look===e)).filter(Boolean),u=n.find(t=>t.student===e),d=r.split(`·`).slice(1).join(`·`),f=N(e).length&&!s.muted?.();p.innerHTML=`${He(`全班点名`,Q.length+` 人`)}<div class="sugar-roll">${Q.map(e=>Ue(e,C)).join(``)}</div>
      <div class="sugar-pals">${c.length?`好朋友 ${c.map(e=>Ue(e)).join(``)}`:`「${re[e]||C.staff+`准备好了！`}」`}</div>`,h.style.setProperty(`--tone`,o),h.innerHTML=`<div class="sugar-title">${t(e)}${i}<small>${[d,a.role].filter(Boolean).join(` · `)}</small></div>
      <div class="sugar-stage"><div class="sugar-preview"></div><button data-react title="${f?`听语音`:`换表情`}">${l(f?`voice`:`star`)}${f?`听听`:`表情`}</button>
        ${u&&Be(u)?`<button data-rival>${l(`enemy`)}首领装</button>`:``}
        ${ce}</div>
      <div class="student-file">
        <div class="student-tabs" role="group" aria-label="人物资料">
          ${j.map(([e,t,n])=>`<button data-note="${e}">${l(n)}${t}</button>`).join(``)}
        </div>
        <div class="student-notes" aria-live="polite"></div>
      </div>`,G(E),se(C)}function K(e){U(),O=e;let t=$[w][T];for(let t of h.querySelectorAll(`[data-field]`))t.setAttribute(`aria-pressed`,t.dataset.field===e);let n=document.activeElement?.dataset?.cycle;f(`.student-notes`).innerHTML=Le(t,O,M),n&&f(`[data-cycle="${n}"]`)?.focus({preventScroll:!0});let r=D(t).moves[M];f(`[data-listen]`).title=`试听`+r.name,f(`[data-preview]`).title=`演示`+r.name}function ue(){let t=$[w],r=t===n,i=t[T],a=Be(i),o=r?`首领特辑`:P[w].name;p.innerHTML=`${He(o,`${t.filter(Oe).length} / ${t.length}`)}
      <div class="sugar-stations">${We(`station`,$,w,(e,t)=>t===6?l(`enemy`):t+1)}</div>
      <div class="sugar-bestiary ${r?`chiefs`:``}">${We(`enemy`,t,T,(t,n)=>{let r=Be(t);return`<span class="${r?``:`unknown`}">${e(t)}</span><small>${r?t.name.split(`·`)[0]:`? ${String(n+1).padStart(2,`0`)}`}</small>`})}</div>`;let c=D(i);M=0;let u=r?`第 ${T+1} 站首领关遇见后点亮`:`${c.location} · 遇见后点亮`;h.style.setProperty(`--tone`,r?`#ffbf51`:`#a393f0`),h.classList.toggle(`chief-page`,r&&a),h.innerHTML=`<div class="sugar-title">${a?e(i):l(`lock`)}
      ${a?i.name:`神秘来客`}${a?`<small>${c.role}</small>`:``}</div>
      <div class="sugar-stage"><div class="sugar-preview ${a?``:`silhouette`}"></div>
        ${a?`${ce}<button data-listen ${s.muted?.()?`disabled`:``}>${l(`voice`)}${s.muted?.()?`静音`:`试听`}</button>
        ${r?`<button data-origin>${l(`hat`)}学生装</button>`:``}`:``}</div>
      ${a?Ie():`<div class="sugar-tip"><b>还没碰面</b><span>${u}</span></div>`}`,a&&K(O),se(i,!a)}function de(){let e=ie(R),t=r[e],n=R.map(e=>a[e].name).join(` ＋ `);p.innerHTML=`${He(`搓招练习`,Ve.length+` 招`)}<div class="sugar-elements">${i.map(e=>`<button draggable="true" data-element="${e.id}" title="点或拖动${e.name}">${k(e.id)}<kbd>${b(e.id)}</kbd></button>`).join(``)}</div>
      <div class="sugar-recipe">${k(R[0])}<span>＋</span>${R[1]?k(R[1]):`<i>?</i>`}<span>→</span>${k(e)}</div>
      <div class="sugar-spells">${We(`spell`,Ve,Ve.indexOf(e),e=>`<span title="${r[e].name}" aria-label="${r[e].name}">${k(e)}</span>`)}</div>`;let o=!R[1]||R[0]===R[1]?`var(--el-${R[0]}, ${t.color})`:`color-mix(in srgb, var(--el-${R[0]}, #ff5a2a) 50%, var(--el-${R[1]}, #29c7ff))`;h.style.setProperty(`--tone`,o),h.innerHTML=`<div class="sugar-title">${k(e)}${t.name}<small>${n}</small></div>
      <div class="sugar-stage demo ${V?`self`:`aim`}" data-magic="${e}"><div class="sugar-caster">${l(`hat`)}</div><div class="sugar-target">${l(`enemy`)}</div><div class="sugar-shot">${k(e)}</div><i></i></div>
      <div class="student-file skill-file">
        <div class="student-tabs" role="group" aria-label="技能属性">
          ${We(`side`,[`左键 · 瞄准`,`右键 · 自己`],V,(e,t)=>l(t?`hat`:`enemy`)+e)}
        </div>
        <div class="student-notes" aria-live="polite">${A(e,V)}</div>
      </div>`}function q(e=S){let t=document.activeElement,n=t?.getAttributeNames().find(e=>e.startsWith(`data-`));W(),S=e,e!==`enemy`&&h.classList.remove(`chief-page`),c.dataset.page=e;for(let e of c.querySelectorAll(`[data-tab]`))e.setAttribute(`aria-pressed`,e.dataset.tab===S);e===`student`&&le(),e===`enemy`&&ue(),e===`skill`&&de(),n&&!t.isConnected&&(f(`[${n}="${t.getAttribute(n)}"]`)||g).focus({preventScroll:!0})}function J(e){i.some(t=>t.id===e)&&(R=B||R.length===2?[e]:[...R,e],B=!1,q())}function Y(e,t=`skill`,n){if(v!==e){if(v=e,c.classList.toggle(`open`,v),c.setAttribute(`aria-hidden`,!v),c.hidden=c.inert=!v,v){n&&t===`student`&&(C=Q.find(e=>e.look===n)??C,E=`stats`),y=document.activeElement,o.append(c);for(let e of o.children)e!==c&&(ee.set(e,e.inert),e.inert=!0);s.onChange?.(!0),B=!0,q(t),g.focus({preventScroll:!0})}else{u(`bookClose`,s.muted?.()),W(),x=null;for(let[e,t]of ee)e.inert=t;ee.clear(),o.id===`school`&&c.remove(),(y?.isConnected&&y!==document.body&&y.getClientRects().length?y:document.querySelector(`#app canvas`))?.focus({preventScroll:!0}),s.onChange?.(!1)}}}return c.addEventListener(`click`,e=>{let t=e.target.closest(`button`);if(t===g||e.target===c)return Y(!1);if(!t)return;let r=t.dataset,i=!!s.muted?.();if(r.tab)return u(`page`,i),q(r.tab);if(r.note)return u(`page`,i),G(r.note);if(r.field)return u(`page`,i),K(r.field);if(r.cycle){let e=D($[w][T]).moves.length;return M=(M+Number(r.cycle)+e)%e,u(`page`,i),K(`moves`)}if(`listen`in r||`preview`in r)return S===`enemy`&&O!==`moves`&&K(`moves`),oe(`preview`in r);if(`origin`in r)return C=Q.find(e=>e.look===$[w][T].student),u(`page`,i),q(`student`);if(r.element)return u(`select`,i),J(r.element);if(`react`in r){U(),x?.react();let e=N(C.look);if(S===`student`&&e.length&&!s.muted?.()){let t=e[ae++%e.length];_.src=ne[t].url,m(_,t,`voice`,_.volume),x?.speak(t,_),_.play().catch(()=>s.onVoice?.(!1))}}else{if(`rival`in r)return w=6,T=n.findIndex(e=>e.student===C.look),u(`page`,i),q(`enemy`);(r.student||r.station||r.enemy||r.spell||r.side)&&u(`page`,i),r.student&&(C=Q.find(e=>e.look===r.student)),r.station&&(w=Number(r.station),T=Math.max(0,$[w].findIndex(Be))),r.enemy&&(T=Number(r.enemy)),r.spell&&(R=Ve[Number(r.spell)].split(`+`),B=!0),r.side&&(V=Number(r.side)),q()}}),c.ondragstart=e=>{let t=e.target.closest(`[data-element]`)?.dataset.element;t&&e.dataTransfer.setData(`text/plain`,t)},c.ondragover=e=>{S===`skill`&&e.preventDefault()},c.ondrop=e=>{S===`skill`&&(e.preventDefault(),J(e.dataTransfer.getData(`text/plain`)))},document.addEventListener(`keydown`,e=>{if(v){if(e.code===`Escape`)e.preventDefault(),e.stopPropagation(),Y(!1);else if(e.code===`Tab`){if(e.preventDefault(),e.stopPropagation(),!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&s.closeOnTab?.()){e.repeat||Y(!1);return}let t=[...c.querySelectorAll(`button:not(:disabled)`)];t[(t.indexOf(document.activeElement)+t.length+(e.shiftKey?-1:1))%t.length].focus()}}},!0),o.id!==`school`&&(o.append(c),q(`skill`)),{toggle:()=>Y(!v),set:Y,get open(){return v}}}export{me as a,le as c,ke as i,H as l,De as n,he as o,Ee as r,K as s,Ge as t};