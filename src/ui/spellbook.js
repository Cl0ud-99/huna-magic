import { ELEMENT_LIST, SPELL_BOOK } from '../config.js';
import { RELEASED, studioRole } from '../roles.js';
import { STATION_BOSSES } from '../cast.js';
import { CAMPAIGN_MAPS } from '../campaign/route.js';
import { monsters } from '../campaign/monsters.js';
import { classmates, caught } from '../classroom/interactions.js';
import { clips, voicePool } from '../studio/voices.js';
import { comboKey } from '../spells/core.js';
import { label } from '../keybinds.js';
import { sticker } from './stickers.js';
import { badgeIcon, enemyBadge } from './playerMarker.js';
import { spellIcon } from './spellIcons.js';
import { encountered } from './encounters.js';
import { routeMedia } from '../audioMix.js';
import { playUiSound } from '../soundBank.js';
import { BOOK_CSS } from './bookStyle.js';
import { studentNotes, studentTabs } from './studentNotes.js';

const students = RELEASED.map(look=>studioRole('master',look));
const tabs = [['student','人物','group'],['enemy','敌人','enemy'],['skill','技能','haste']];
const pages = [...CAMPAIGN_MAPS.map(map=>monsters[map.id-1]),STATION_BOSSES];
const tips = ['绕着跑，聚成一团再打。','边走边打，别被堵在角落。','绕过盾牌，从背面打。','等它靠近，侧移绕背。',
  '瞄准后横移，别停在落点。','散开站，躲开地上的预告。','冲过来时往侧面跑。','拉开距离，小心近身爆开。',
  '先打后排，别让它帮同伴。','先打断支援，再清前排。','看准出手，横着躲。','避开标记，绕开控制区。',
  '等它收招，再贴近反击。','别贪招，躲开大圈再出手。'];
const spells = Object.keys(SPELL_BOOK);
const heading = (title,count)=>`<h2>${title}<small>${count}</small></h2>`;
const faceButton = (role,current)=>`<button data-student="${role.look}" title="${role.shortName}" aria-label="${role.shortName}" aria-pressed="${role===current}">${badgeIcon(role.look)}</button>`;
const selection = (data,items,selected,draw)=>items.map((entry,index)=>`<button data-${data}="${index}" aria-pressed="${selected===index}">${draw(entry,index)}</button>`).join('');

export function createSpellbook(root,options={}) {
  if (!document.getElementById('sugar-pages')) {
    const style = document.createElement('style');
    style.id = 'sugar-pages';
    style.textContent = BOOK_CSS;
    document.head.append(style);
  }
  const el = document.createElement('div');
  el.className = 'hm-book sugar-book';
  el.setAttribute('role','dialog');
  el.setAttribute('aria-modal','true');
  el.setAttribute('aria-label','捣蛋手册');
  el.hidden = el.inert = true;
  el.innerHTML = `<div class="sugar-paper">
    <button data-act="close-book" class="sugar-close" aria-label="关闭手册" title="Esc">×</button>
    <div class="sugar-tabs"><strong>${sticker('book')}捣蛋手册</strong>${tabs.map(([key,name,icon])=>`<button data-tab="${key}">${sticker(icon)}${name}</button>`).join('')}</div>
    <div class="sugar-pages"><div class="sugar-left"></div><div class="sugar-right"></div></div>
  </div>`;
  const find = selector=>el.querySelector(selector);
  const left = find('.sugar-left'), right = find('.sugar-right');
  const close = find('[data-act="close-book"]');
  const siblings = new Map();
  const audio = new Audio();
  audio.volume = .8;
  audio.onplaying = ()=>options.onVoice?.(true);
  audio.onpause = audio.onended = audio.onerror = ()=>options.onVoice?.(false);
  let open = false, opener, viewer, page, student = students[0], map = 0, enemy = 0;
  let note = 'stats';
  let combo = ['fire','water'], fresh = true, side = 0, voice = 0;

  function stop() {
    viewer?.clear();
    audio.pause();
    options.onVoice?.(false);
  }
  async function display(entry,locked=false) {
    const target = find('.sugar-preview');
    try {
      const {createBookModel} = await import('./bookModel.js');
      if (!open || !target.isConnected) return;
      viewer ??= createBookModel();
      viewer.show(target,entry);
      target.classList.toggle('silhouette',locked);
    } catch (error) {
      console.warn('模型预览不可用',error);
      target.innerHTML = enemyBadge(entry);
    }
  }
  function showNote(tab) {
    note=tab;
    for (const button of right.querySelectorAll('[data-note]')) button.setAttribute('aria-pressed',button.dataset.note===tab);
    find('.student-notes').innerHTML=studentNotes(student,tab);
  }
  function studentPage() {
    const {look,name,shortName,card,color} = student;
    const friends = classmates(look).map(id=>students.find(role=>role.look===id)).filter(Boolean);
    const rival = STATION_BOSSES.find(boss=>boss.student===look);
    const costume = name.split('·').slice(1).join('·');
    const canSpeak = voicePool(look).length && !options.muted?.();
    left.innerHTML = `${heading('全班点名',students.length+' 人')}<div class="sugar-roll">${students.map(role=>faceButton(role,student)).join('')}</div>
      <div class="sugar-pals">${friends.length ? `好朋友 ${friends.map(role=>faceButton(role)).join('')}` : `「${caught[look] || student.menuLines[0]}」`}</div>`;
    right.style.setProperty('--tone',color);
    right.innerHTML = `<div class="sugar-title">${badgeIcon(look)}${shortName}<small>${[costume,card.role].filter(Boolean).join(' · ')}</small></div>
      <div class="sugar-stage"><div class="sugar-preview"></div><button data-react title="${canSpeak ? '听语音' : '换表情'}">${sticker(canSpeak ? 'voice' : 'star')}${canSpeak ? '听听' : '表情'}</button>
        ${rival && encountered(rival) ? `<button data-rival>${sticker('enemy')}首领装</button>` : ''}</div>
      <div class="student-file">
        <div class="student-tabs" role="group" aria-label="人物资料">
          ${studentTabs.map(([id,title,icon])=>`<button data-note="${id}">${sticker(icon)}${title}</button>`).join('')}
        </div>
        <div class="student-notes" aria-live="polite"></div>
      </div>`;
    showNote(note);
    display(student);
  }
  function enemyPage() {
    const list = pages[map];
    const boss = list===STATION_BOSSES;
    const entry = list[enemy];
    const seen = encountered(entry);
    const title = boss ? '首领特辑' : CAMPAIGN_MAPS[map].name;
    left.innerHTML = `${heading(title,`${list.filter(encountered).length} / ${list.length}`)}
      <div class="sugar-stations">${selection('station',pages,map,(_,index)=>index===6 ? sticker('enemy') : index+1)}</div>
      <div class="sugar-bestiary ${boss ? 'chiefs' : ''}">${selection('enemy',list,enemy,(unit,index)=>{
        const known = encountered(unit);
        return `<span class="${known ? '' : 'unknown'}">${enemyBadge(unit)}</span><small>${known ? unit.name.split('·')[0] : `? ${String(index+1).padStart(2,'0')}`}</small>`;
      })}</div>`;
    const discovery = boss ? `第 ${enemy+1} 站首领关遇见后点亮` :
      `${title} · ${entry.slot>=12 ? '第 3 或第 5 关' : '前五关'}遇见后点亮`;
    right.style.setProperty('--tone',boss ? '#ff8b77' : '#a393f0');
    right.innerHTML = `<div class="sugar-title">${seen ? enemyBadge(entry) : sticker('enemy')}${seen ? entry.name : '神秘来客'}</div>
      <div class="sugar-stage"><div class="sugar-preview ${seen ? '' : 'silhouette'}"></div>${seen ? '<button data-react>动一下</button>' : ''}</div>
      <div class="sugar-tip"><b>${seen ? '躲招笔记' : '还没碰面'}</b><span>${seen ? entry.hint || tips[entry.slot] : discovery}</span></div>`;
    display(entry,!seen);
  }
  function skillPage() {
    const key = comboKey(combo), spell = SPELL_BOOK[key];
    const effects = spell.desc.split('｜');
    left.innerHTML = `${heading('搓招练习',spells.length+' 招')}<div class="sugar-elements">${ELEMENT_LIST.map(element=>
      `<button draggable="true" data-element="${element.id}" title="点或拖动${element.name}">${spellIcon(element.id)}<kbd>${label(element.id)}</kbd></button>`).join('')}</div>
      <div class="sugar-recipe">${spellIcon(combo[0])}<span>＋</span>${combo[1] ? spellIcon(combo[1]) : '<i>?</i>'}<span>→</span>${spellIcon(key)}</div>
      <div class="sugar-spells">${selection('spell',spells,spells.indexOf(key),id=>`<span title="${SPELL_BOOK[id].name}" aria-label="${SPELL_BOOK[id].name}">${spellIcon(id)}</span>`)}</div>`;
    const tone = !combo[1] || combo[0] === combo[1]
      ? `var(--el-${combo[0]}, ${spell.color})`
      : `color-mix(in srgb, var(--el-${combo[0]}, #ff5a2a) 50%, var(--el-${combo[1]}, #29c7ff))`;
    right.style.setProperty('--tone', tone);
    right.innerHTML = `<div class="sugar-title">${spellIcon(key)}${spell.name}</div>
      <div class="sugar-stage demo ${side ? 'self' : 'aim'}" data-magic="${key}"><div class="sugar-caster">${sticker('hat')}</div><div class="sugar-target">${sticker('enemy')}</div><div class="sugar-shot">${spellIcon(key)}</div><i></i></div>
      <div class="sugar-tip"><div class="sugar-cast">${selection('side',['左键 · 瞄准','右键 · 自己'],side,name=>name)}</div><span>${(effects[side] || effects[0]).replace(/^[左右][：:]/,'')}</span></div>`;
  }
  function draw(tab=page) {
    const focused = document.activeElement;
    const key = focused?.getAttributeNames().find(name=>name.startsWith('data-'));
    stop();
    page = tab;
    el.dataset.page = tab;
    for (const button of el.querySelectorAll('[data-tab]')) button.setAttribute('aria-pressed',button.dataset.tab===page);
    if (tab==='student') studentPage();
    if (tab==='enemy') enemyPage();
    if (tab==='skill') skillPage();
    if (key && !focused.isConnected) (find(`[${key}="${focused.getAttribute(key)}"]`) || close).focus({preventScroll:true});
  }
  function fill(element) {
    if (!ELEMENT_LIST.some(item=>item.id===element)) return;
    combo = fresh || combo.length===2 ? [element] : [...combo,element];
    fresh = false;
    draw();
  }
  function set(value,tab='skill',look) {
    if (open===value) return;
    open = value;
    el.classList.toggle('open',open);
    el.setAttribute('aria-hidden',!open);
    el.hidden = el.inert = !open;
    if (open) {
      if (look && tab==='student') {
        student=students.find(role=>role.look===look) ?? student;
        note='stats';
      }
      opener = document.activeElement;
      root.append(el);
      for (const child of root.children) {
        if (child===el) continue;
        siblings.set(child,child.inert);
        child.inert = true;
      }
      options.onChange?.(true);
      fresh = true;
      draw(tab);
      close.focus({preventScroll:true});
    } else {
      playUiSound('bookClose', options.muted?.());
      stop();
      viewer?.dispose();
      viewer = null;
      for (const [child,inert] of siblings) child.inert = inert;
      siblings.clear();
      if (root.id==='school') el.remove();
      const target = opener?.isConnected && opener!==document.body && opener.getClientRects().length ? opener : document.querySelector('#app canvas');
      target?.focus({preventScroll:true});
      options.onChange?.(false);
    }
  }
  el.addEventListener('click',event=>{
    const button = event.target.closest('button');
    if (button===close || event.target===el) return set(false);
    if (!button) return;
    const data = button.dataset;
    const isMuted = !!options.muted?.();
    if (data.tab) { playUiSound('page', isMuted); return draw(data.tab); }
    if (data.note) { playUiSound('page', isMuted); return showNote(data.note); }
    if (data.element) { playUiSound('select', isMuted); return fill(data.element); }
    if ('react' in data) {
      viewer?.react();
      const pool = voicePool(student.look);
      if (page==='student' && pool.length && !options.muted?.()) {
        const clip = pool[voice++%pool.length];
        audio.src = clips[clip].url;
        routeMedia(audio,clip,'voice',audio.volume);
        viewer?.speak(clip,audio);
        audio.play().catch(()=>options.onVoice?.(false));
      }
      return;
    }
    if ('rival' in data) {
      map = 6;
      enemy = STATION_BOSSES.findIndex(boss=>boss.student===student.look);
      playUiSound('page', isMuted);
      return draw('enemy');
    }
    if (data.student || data.station || data.enemy || data.spell || data.side) playUiSound('page', isMuted);
    if (data.student) student = students.find(role=>role.look===data.student);
    if (data.station) { map = Number(data.station); enemy = Math.max(0,pages[map].findIndex(encountered)); }
    if (data.enemy) enemy = Number(data.enemy);
    if (data.spell) { combo = spells[Number(data.spell)].split('+'); fresh = true; }
    if (data.side) side = Number(data.side);
    draw();
  });
  el.ondragstart = event=>{
    const id = event.target.closest('[data-element]')?.dataset.element;
    if (id) event.dataTransfer.setData('text/plain',id);
  };
  el.ondragover = event=>{ if (page==='skill') event.preventDefault(); };
  el.ondrop = event=>{
    if (page!=='skill') return;
    event.preventDefault();
    fill(event.dataTransfer.getData('text/plain'));
  };
  document.addEventListener('keydown',event=>{
    if (!open) return;
    if (event.code==='Escape') {
      event.preventDefault();
      event.stopPropagation();
      set(false);
    } else if (event.code==='Tab') {
      event.preventDefault();
      event.stopPropagation();
      const buttons = [...el.querySelectorAll('button:not(:disabled)')];
      const index = buttons.indexOf(document.activeElement);
      buttons[(index+buttons.length+(event.shiftKey ? -1 : 1))%buttons.length].focus();
    }
  },true);
  if (root.id!=='school') {
    root.append(el);
    draw('skill');
  }
  return {toggle:()=>set(!open),set,get open(){return open;}};
}
