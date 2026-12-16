import './fontPreview.css';
import { badgeIcon, playerMarker } from './playerMarker.js';
import { bindMarkerDrop } from './liquidBubble.js';
import { sticker } from './stickers.js';
import roundLicense from '../assets/hm-book-OFL.txt?raw';
import doodleLicense from '../assets/hm-doodle-OFL.txt?raw';
import sprintLicense from '../assets/hm-sprint-OFL.txt?raw';
import handLicense from '../assets/hm-hand-OFL.txt?raw';

const choices = [
  ['寒蝉全圆体','Round','https://github.com/Warren2060/ChillRound',roundLicense],
  ['站酷快乐体','Doodle','https://github.com/googlefonts/zcool-kuaile',doodleLicense],
  ['得意黑','Sprint','https://github.com/atelier-anchor/smiley-sans',sprintLicense],
];
const phrases = [
  ['anon_school','angry','我们是一队的！'],
  ['nailong','plead','我能躲你后面吗？'],
  ['doubao','deadpan','你比我宽两倍。'],
  ['taffy','laugh','人齐啦，摇铃！'],
];

function sample([name],index) {
  return `<button type="button" class="fit-card" data-face="${index+1}" aria-label="${name}">
    <span class="fit-label"><i>${index+1}</i>${name}</span>
    <strong>捣蛋手册</strong>
    <span class="fit-buttons"><span>${sticker('hat')}单人上课</span><span>${sticker('music')}音乐盒</span></span>
    <span class="fit-bubble"></span>
    <span class="fit-fight">
      <span class="fit-user">${badgeIcon('anon_school')}<span>爱音<small> 你</small><span>${sticker('heart').repeat(4)}</span></span></span>
      <span class="fit-level">1-1 浮空炼金露台<small>剩 4 只 · 简单</small></span>
    </span>
    <span class="fit-choose">${sticker('star')}<span></span></span>
  </button>`;
}

export async function previewFonts(initial) {
  const chooser = document.createElement('dialog');
  chooser.id = 'font-fit';
  chooser.setAttribute('aria-labelledby','fit-heading');
  chooser.innerHTML = `<div class="fit-sheet">
    <header><button type="button" class="fit-info" title="字体来源与许可" aria-label="字体来源与许可">i</button>
    <h1 id="fit-heading">${sticker('hat')}字体试衣间${sticker('star')}</h1>
    <button type="button" class="fit-next" aria-label="进入主菜单">×</button></header>
    <div class="fit-comparison">${choices.map(sample).join('')}</div>
    <footer><button type="button" class="fit-line">${sticker('voice')}换句台词</button>
    <button type="button" class="fit-go">进游戏试试<b>›</b></button></footer>
  </div>`;
  const bar = document.createElement('div');
  bar.id = 'font-bar';
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label','切换字体');
  bar.innerHTML = `<button class="fit-fold" type="button" title="收起或展开 (F2)" aria-label="收起或展开字体切换器">字</button>
    ${choices.map(([name],index)=>`<button type="button" data-face="${index+1}" title="${name}" aria-label="${name}">${index+1}<span>${name}</span></button>`).join('')}
    <button type="button" class="fit-back">同框</button>`;
  document.body.append(bar,chooser);
  const cards = [...chooser.querySelectorAll('.fit-card')];
  const controls = [...cards,...bar.querySelectorAll('[data-face]')];
  const page = document.documentElement;
  let line = 0;
  let selected = initial==='demo' ? '2' : initial;
  function select(number) {
    page.dataset.tryFont = selected = number;
    for (const control of controls) control.setAttribute('aria-pressed',String(control.dataset.face===number));
    for (const card of cards) card.querySelector('.fit-choose span').textContent = card.dataset.face===number ? '选好了' : '选这款';
  }
  function speak() {
    const [look,mood,message] = phrases[line];
    for (const card of cards) {
      const anchor = card.querySelector('.fit-bubble');
      anchor.innerHTML = playerMarker(look,mood).replaceAll(`hm-syrup-${look}`,`fit-syrup-${card.dataset.face}`);
      const graphic = anchor.querySelector('svg');
      const drop = bindMarkerDrop(anchor,message,false);
      drop.setSide('right');
      const length = Math.ceil(graphic.querySelector('.hm-drop-shell').getBBox().width)+14;
      graphic.setAttribute('viewBox',`-5 -8 ${length} 62`);
      graphic.setAttribute('width',length);
      graphic.setAttribute('height','62');
    }
  }
  function open() {
    chooser.showModal();
    speak();
    cards[Number(selected)-1].focus({preventScroll:true});
  }
  function fold() {
    bar.classList.toggle('folded');
    bar.querySelector('.fit-fold').setAttribute('aria-expanded',String(!bar.classList.contains('folded')));
  }
  for (const control of controls) control.onclick = ()=>select(control.dataset.face);
  bar.querySelector('.fit-fold').onclick = fold;
  bar.querySelector('.fit-back').onclick = open;
  bar.addEventListener('mousedown',event=>event.preventDefault());
  chooser.querySelector('.fit-next').onclick = chooser.querySelector('.fit-go').onclick = ()=>chooser.close();
  chooser.querySelector('.fit-line').onclick = ()=>{
    line = (line+1)%phrases.length;
    speak();
  };
  chooser.querySelector('.fit-info').onclick = ()=>{
    const licenses = document.createElement('dialog');
    licenses.id = 'fit-licenses';
    licenses.innerHTML = '<form method="dialog"><button>返回</button>字体来源与许可</form>';
    const sources = [...choices,['站酷庆科黄油体','Hand','https://github.com/googlefonts/zcool-qingke-huangyou',handLicense]];
    for (const [name,font,url,license] of sources) {
      const entry = document.createElement('details');
      entry.innerHTML = `<summary>${name} · HM ${font}</summary><a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a><pre></pre>`;
      entry.querySelector('pre').textContent = license;
      licenses.append(entry);
    }
    licenses.onclose = ()=>licenses.remove();
    document.body.append(licenses);
    licenses.showModal();
  };
  try {
    await Promise.all(choices.map(([,font])=>document.fonts.load(`24px "Fit ${font}"`,'全糖学院')));
  } catch {
    chooser.remove();
    bar.textContent = '字体加载失败，请刷新';
    return;
  }
  select(selected);
  if (initial==='demo') open();
  window.addEventListener('keydown',event=>{
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing || event.target.closest?.('input,textarea,[contenteditable]')) return;
    if (document.querySelector('#fit-licenses[open],.hm-kb:not([hidden])')) return;
    if (chooser.open && !['1','2','3'].includes(event.key)) {
      event.stopImmediatePropagation();
      return;
    }
    if (event.key!=='F2' && !['1','2','3'].includes(event.key)) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    if (event.repeat) return;
    if (event.key==='F2') fold();
    else select(event.key);
  },true);
}
