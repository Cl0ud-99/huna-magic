import assert from 'node:assert/strict';
import test from 'node:test';
import {createCampaignPanel} from '../src/ui/campaignPanel.js';

// 只替浏览器DOM端口，运行真实面板的选择/关闭逻辑；不替换被测回调。
function setup(t){
 const oldDoc=globalThis.document,oldWin=globalThis.window;
 class Element extends EventTarget{
  constructor(tag){super();this.tagName=tag;this.children=[];this.dataset={};this.hidden=false;this.isConnected=true;}
  appendChild(e){this.children.push(e);return e;}append(...els){this.children.push(...els);}
  replaceChildren(...els){this.children=els;}setAttribute(k,v){this[k]=v;}
  focus(){document.activeElement=this;}querySelectorAll(){return this.children.flatMap(e=>[e,...e.querySelectorAll()]).filter(e=>e.tagName==='button');}
  click(){this.dispatchEvent(new Event('click'));}
 }
 const win=new EventTarget();const doc={createElement:tag=>new Element(tag),activeElement:null,querySelector:()=>null};
 globalThis.document=doc;globalThis.window=win;
 t.after(()=>{globalThis.document=oldDoc;globalThis.window=oldWin;});
 let now=0;t.mock.method(performance,'now',()=>now);
 const root=new Element('root'),changes=[];const panel=createCampaignPanel(root,{onChange:v=>changes.push(v)});
 return {panel,root,changes,advance(ms){now+=ms;},key(code,repeat=false){const e=new Event('keydown',{cancelable:true});e.code=code;e.repeat=repeat;win.dispatchEvent(e);return e;},keyUp(code){const e=new Event('keyup',{cancelable:true});e.code=code;win.dispatchEvent(e);return e;}};
}
test('进修时显示已学等级，方便判断是否叠加',t=>{
 const a=setup(t);
 a.panel.showReward([],()=>{},{build:['haste','haste','fire']});
 const card=a.root.children[0].children[0];
 assert.match(card.children.map(el=>el.textContent).join(''),/快速默念×2、元素笔记/);
 a.panel.close();
});
test('奖励界面必须明确选一项，重复点击不重复领取，关闭不代选',t=>{
 const a=setup(t),picked=[];
 a.panel.showReward([{id:'vitality',name:'厚实课本',desc:'生命+1',icon:'♥',level:1}],id=>picked.push(id));
 assert.equal(a.panel.isOpen,true);assert.deepEqual(picked,[]);
 const buttons=a.root.children.flatMap(e=>e.querySelectorAll());
 const reward=buttons.find(b=>b.dataset.reward==='vitality');assert.ok(reward);
 a.advance(500);reward.click();reward.click();assert.deepEqual(picked,['vitality']);assert.equal(a.panel.isOpen,false);
 a.panel.showReward([{id:'haste',name:'快速默念',desc:'冷却',level:1}],id=>picked.push(id));
 a.panel.close();assert.deepEqual(picked,['vitality']);
});
test('清场瞬间的连点在450ms内不能误领，之后明确点击可选',t=>{
 const a=setup(t),picked=[];
 a.panel.showReward([{id:'haste',name:'快速默念',desc:'冷却'}],id=>picked.push(id));
 const reward=a.root.querySelectorAll()[0];reward.click();a.advance(449);reward.click();
 assert.deepEqual(picked,[]);assert.equal(a.panel.isOpen,true);
 a.advance(1);reward.click();assert.deepEqual(picked,['haste']);
});
test('面板阻止清场前按住的空格或Enter自动重复激活卡片',t=>{
 const a=setup(t);a.panel.showReward([{id:'haste',name:'快速默念'}],()=>{});a.advance(500);
 assert.equal(a.key('Space',true).defaultPrevented,true);
 assert.equal(a.key('Enter',true).defaultPrevented,true);
 assert.equal(a.keyUp('Space').defaultPrevented,true);
 assert.equal(a.keyUp('Enter').defaultPrevented,true);
 assert.equal(a.key('Space',false).defaultPrevented,false);
});
