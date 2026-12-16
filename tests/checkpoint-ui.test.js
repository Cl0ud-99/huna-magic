import assert from 'node:assert/strict';
import test from 'node:test';
import { createScreens } from '../src/ui/screens.js';
import { createGameStats } from '../src/stats.js';
import { CampaignRun } from '../src/campaign/run.js';

// 仅替换 DOM 端口，按钮随真实 markup / appendChild 注册，点击经 screens 交给主流程。
class Element extends EventTarget {
  dataset = {};
  children = [];
  nodes = new Map();
  style = {};
  classList = {contains:()=>false, toggle(){}};
  contains() { return false; }
  setAttribute(name, value) { this[name]=value; }
  getAttribute(name) { return this[name]; }
  appendChild(el) { this.children.push(el); }
  querySelectorAll() { return []; }
  set innerHTML(html) {
    this.nodes.clear(); this.children=[];
    for (const [,act] of html.matchAll(/<button[^>]*data-act="([^"]+)"/g)) {
      const el = new Element(); el.dataset.act=act; this.appendChild(el);
    }
  }
  querySelector(selector) {
    const act=selector.match(/data-act="([^"]+)"/)?.[1];
    if (act) return this.children.find(el=>el.dataset.act===act);
    if (!this.nodes.has(selector)) this.nodes.set(selector,new Element());
    return this.nodes.get(selector);
  }
  click() { this.dispatchEvent(new Event('click')); }
}
function setup(t) {
  const previous=globalThis.document;
  globalThis.document={createElement:()=>new Element(),head:new Element()};
  t.after(()=>{if(previous) globalThis.document=previous; else delete globalThis.document;});
  const calls=[], root=new Element();
  let point=null;
  const screens=createScreens(root,{
    getCheckpoint:()=>point, onResume:()=>calls.push('resume'), onRetry:()=>calls.push('retry'),
    onRestart:opts=>calls.push(opts??'restart'), onStart(){}, onBook(){},
  });
  const layer=root.children[0];
  const card=layer.querySelector('.hm-awards').querySelector('.hm-award-card');
  return {screens, calls, card, layer, setPoint(value){point=value;}};
}

test('回菜单按有效档显示继续关卡和原角色，失效后隐藏', t=>{
  const {screens,calls,layer,setPoint}=setup(t);
  const button=layer.querySelector('[data-act="resume"]');
  assert.ok(button?.hidden);
  const run=new CampaignRun(); run.clearWave(1); run.advance();
  screens.state('PLAYING'); setPoint({run,playerRole:'ayan'}); screens.state('MENU');
  assert.equal(button.hidden,false);
  assert.match(button.textContent,/1-2/); assert.match(button.textContent,/耄耋/);
  setPoint({run,playerRole:'ayan',looks:['taffy','maodie','xuewang_ball','anon_school']});
  screens.state('PLAYING'); screens.state('MENU');
  assert.match(button.textContent,/雪王/);
  button.click(); assert.deepEqual(calls,['resume']);
  screens.state('PLAYING'); setPoint({run,playerRole:'ayan',localOnly:true}); screens.state('MENU');
  assert.match(button.textContent,/仅本页/);
  screens.state('PLAYING'); setPoint(null); screens.state('MENU');
  assert.equal(button.hidden,true);
});

test('仅完整战役失败提供本关重试，完整重开与演练仍各走原入口', t=>{
  const {screens,calls,card}=setup(t);
  const stats=Object.assign(createGameStats(),{mode:'campaign',floor:2,localWave:3,practice:false});
  screens.showAwards('DEFEAT',stats);
  const retry=()=>card.querySelector('[data-act="retry"]');
  assert.ok(retry()); retry().click();
  card.querySelector('[data-act="restart"]').click();
  card.querySelector('[data-act="retry-floor"]').click();
  assert.deepEqual(calls,['retry','restart',{floor:2,practice:true}]);
  screens.showAwards('VICTORY',stats); assert.ok(!retry());
  stats.practice=true; screens.showAwards('DEFEAT',stats); assert.ok(!retry());
  for(const mode of ['exam','trial']) {
    stats.mode=mode; stats.practice=false; screens.showAwards('DEFEAT',stats); assert.ok(!retry());
  }
});

test('学院失败可重试与回教室，演练和通关不显示重试',task=>{
  const {screens,calls,card}=setup(task);
  const stats=Object.assign(createGameStats(),{mode:'campaign',tripTotal:36,station:2,floor:4,localWave:1,practice:false});
  screens.showAwards('DEFEAT',stats);
  card.querySelector('[data-act="retry"]').click();
  card.querySelector('[data-act="restart"]').click();
  assert.deepEqual(calls,['retry','restart']);
  assert.equal(card.querySelector('[data-act="retry-floor"]'),undefined);
  screens.showAwards('VICTORY',stats);
  assert.equal(card.querySelector('[data-act="retry"]'),undefined);
  screens.showAwards('DEFEAT',{...stats,practice:true,tripTotal:6});
  assert.equal(card.querySelector('[data-act="retry"]'),undefined);
});
