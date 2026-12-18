import * as THREE from 'three';
import { DIFFICULTY } from '../campaign/route.js';
import { STATION_BOSSES } from '../cast.js';
import { destinations } from './trip.js';
import { cloudscape, circleOfLight } from './clouds.js';
import { island } from './islands.js';
import { flyToIsland } from './flight.js';
import { playUiSound } from '../soundBank.js';
import './atlas.css';

const angles = [.28,1.3,.48,-.21,.13,-.19];
const pitch = [.68,.74,.77,.83,.77,.82];
const get = selector=>document.querySelector(selector);
const isMuted = () => get('#sound')?.getAttribute('aria-pressed') === 'true';

const shortBoss = station => (STATION_BOSSES[station - 1]?.name ?? '').split('·')[0];

function twilight(material) {
  if (Array.isArray(material)) return material.map(twilight);
  const preview = material.clone();
  preview.color.multiplyScalar(.53);
  preview.emissive?.set('#515789');
  return preview;
}

export function createAtlas(prepared) {
  const scene = new THREE.Scene();
  const islands = new THREE.Group();
  scene.add(islands);
  const camera = new THREE.OrthographicCamera(0,1,1,0,.1,2400);
  camera.position.z = 1200;
  scene.background = cloudscape();
  const sunlight = new THREE.DirectionalLight('#fff1cb',2.65);
  sunlight.position.set(-.63,1,.58);
  const rim = new THREE.DirectionalLight('#ffced9',1.85);
  rim.position.set(.6,.7,-1.4);
  scene.add(sunlight,rim,new THREE.HemisphereLight('#f5f8ff','#ebbaee',1.68));
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:circleOfLight(),transparent:true,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;
  const grid = get('#map-grid');
  const lines = get('#route-lines');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let selected, hovered, time=0, stamp=0, view, flying=false;
  const entries = destinations().map(map=>{
    const group = new THREE.Group();
    const model = prepared?.get(map.id) ?? island(map.id);
    const parts=[];
    model.traverse(child=>{if (child.isMesh) parts.push({child,material:child.material});});
    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    model.position.sub(center);
    const turn = new THREE.Group();
    turn.add(model);
    group.rotation.x = pitch[map.id-1];
    group.add(turn);
    islands.add(group);
    const button = document.createElement('button');
    button.className = 'isle';
    button.dataset.map = map.id;
    button.dataset.station = map.station;
    button.innerHTML = `<span class="model"><span class="map-lock" aria-hidden="true"></span></span><span class="map-tag"><b><i>${map.station}</i></b>${map.arena}<small></small></span><span class="map-brief"></span>`;
    grid.append(button);
    const span = Math.max(bounds.max.x-bounds.min.x,bounds.max.z-bounds.min.z);
    const item = {map,button,group,turn,model,parts,span,base:0,scale:1,angle:angles[map.id-1],spin:0,ringHeight:-center.y-2.7,baseStatus:''};
    let grab, suppressClick = false;
    button.onpointerenter = ()=>{ if (!button.disabled) hovered=item; };
    button.onpointerleave = ()=>{ if (hovered===item) hovered=null; };
    button.onpointerdown = event=>{
      if (button.disabled || view.automatic || event.button!==0) return;
      suppressClick = false;
      button.setPointerCapture(event.pointerId);
      grab={start:event.clientX,angle:item.spin,dragged:false};
    };
    button.onpointermove = event=>{
      if (!grab) return;
      if (Math.abs(event.clientX-grab.start)>6) grab.dragged = true;
      item.spin=grab.angle+(event.clientX-grab.start)*.012;
    };
    button.onlostpointercapture = ()=>{
      if (grab?.dragged) suppressClick = true;
      grab=null;
    };
    button.onclick = ()=>{
      if (suppressClick) { suppressClick = false; return; }
      if (button.disabled || view.automatic || flying) return;
      if (selected === item) view.onConfirm(item.map.id, item.station);
      else select(item);
    };
    return item;
  });

  function briefText(entry) {
    const station = view.mode==='free'
      ? (entry.button.disabled ? entry.map.station : view.visited.length+1)
      : entry.map.station;
    if (view.automatic && !entry.button.disabled) return '飞往下一站…';
    if (entry.button.disabled) return `${DIFFICULTY[entry.map.station-1]} · 首领 ${shortBoss(entry.map.station)}`;
    if (view.mode==='practice') return `${DIFFICULTY[station-1]} · 预设成长 · 首领 ${shortBoss(station)}`;
    if (view.current && !view.automatic && entry.map.id===view.current.floor) {
      return `${DIFFICULTY[station-1]} · 第 ${view.current.stage}/6 关 · 首领 ${shortBoss(station)}${view.localOnly?'（仅本页）':''}`;
    }
    return `${DIFFICULTY[station-1]} · 连打 ${entry.map.waves.length} 关 · 首领 ${shortBoss(station)}`;
  }

  function select(entry, silent = false) {
    if (!entry || entry.button.disabled) return;
    if (!silent && selected && selected !== entry && typeof playUiSound === 'function') playUiSound('mapFocus', isMuted());
    selected = entry;
    for (const item of entries) {
      item.button.setAttribute('aria-pressed',item===selected);
      const note = item.button.querySelector('small');
      if (note) {
        if (item === selected) {
          note.hidden = false;
          note.textContent = view.automatic ? '飞往下一站' :
            view.current ? '再点继续 ▶' : view.mode==='practice' ? '再点演练 ▶' : '再点出发 ▶';
        } else {
          note.hidden = !item.baseStatus;
          note.textContent = item.baseStatus;
        }
      }
    }
    entry.group.add(ring);
    ring.scale.setScalar(entry.span*1.46);
    ring.position.y = entry.ringHeight;
    selected.station = view.mode==='free' ? view.visited.length+1 : selected.map.station;
    const brief = selected.button.querySelector('.map-brief');
    if (brief) brief.textContent = briefText(selected);
  }

  function drawRoute(boxes) {
    lines.replaceChildren();
    if (view.mode==='free') return;
    const bounds=grid.getBoundingClientRect();
    for (let index=1;index<boxes.length;index++) {
      const previous=boxes[index-1], next=boxes[index];
      const horizontal=Math.abs(previous.top-next.top)<2;
      const direction=previous.left<next.left ? 1 : -1;
      const inset=horizontal ? previous.width*.31*direction : 0;
      const start=previous.left+previous.width/2-bounds.left+inset;
      const end=next.left+next.width/2-bounds.left-inset;
      const top=previous.top+previous.height*(horizontal?.48:.81)-bounds.top;
      const bottom=next.top+next.height*(horizontal?.48:.19)-bounds.top;
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d',`M${start} ${top} Q${(start+end)/2+(horizontal?0:30)} ${(top+bottom)/2-(horizontal?16:0)} ${end} ${bottom}`);
      path.setAttribute('pathLength','100');
      path.classList.toggle('lit',index<=view.completed);
      path.classList.toggle('unlock',view.automatic && index===view.current.station-1);
      lines.append(path);
    }
  }

  function layout() {
    if (!view || flying || get('#atlas').hidden) return;
    camera.right=innerWidth;
    camera.top=innerHeight;
    camera.updateProjectionMatrix();
    const crop=Math.min(1,innerWidth/innerHeight*9/16);
    scene.background.repeat.x=crop;
    scene.background.offset.x=(1-crop)/2;
    const boxes=[];
    for (const item of entries) {
      const box=item.button.querySelector('.model').getBoundingClientRect();
      boxes.push(box);
      item.group.position.x=box.left+box.width/2;
      item.base=innerHeight-box.top-box.height*.49;
      item.size=Math.min(box.width*.74,box.height*(item.map.id===2?1:1.12))/item.span;
    }
    drawRoute(boxes);
  }
  const observer = new ResizeObserver(layout);
  observer.observe(grid);
  window.addEventListener('resize',layout);

  function open(options) {
    view=options;
    const {party,names,mode,current,completed,automatic,onSwitch,onBack,onRestart}=view;
    hovered=null;
    get('#atlas').hidden=false;
    get('#map-top h2').textContent=automatic ? `第 ${current.station} 站开启` :
      mode==='story' ? `冒险进度 ${completed}/6` : mode==='practice' ? '单层演练' : onSwitch ? '自由挑战' : '选择下一站';
    get('#back-class').style.visibility=onBack?'visible':'hidden';
    const modes=get('#journey-modes');
    modes.hidden=!onSwitch || !completed;
    for (const button of modes.children) {
      const target=button.dataset.mode;
      button.hidden=target==='free' && completed<entries.length;
      button.setAttribute('aria-pressed',target===mode);
      button.onclick=()=>onSwitch?.(target);
    }
    get('#new-journey').hidden=!onRestart;
    get('#new-journey').onclick=onRestart;
    grid.inert=automatic;
    const roster=document.createElement('small');
    roster.textContent=names.join(' · ');
    get('#party').replaceChildren(party,roster);
    const maps=destinations({...view,current:current?.floor});
    entries.forEach((item,index)=>{
      const {button,parts,map}=item;
      const {status,state,selectable}=maps[index];
      item.baseStatus=status;
      button.disabled=!selectable;
      button.dataset.state=state;
      button.title=map.theme;
      button.classList.toggle('medal',mode!=='free' && index<completed);
      button.classList.toggle('unveiled',automatic && selectable);
      const veiled = state === 'next' || state === 'locked';
      for (const part of parts) {
        if (veiled) part.preview ??= twilight(part.material);
        part.child.material = veiled ? part.preview : part.material;
      }
      const note=button.querySelector('small');
      note.hidden=!status;
      note.textContent=status;
      const brief=button.querySelector('.map-brief');
      if (brief) brief.textContent=briefText(item);
    });
    select(entries.find(entry=>!entry.button.disabled), true);
    layout();
    if (!automatic) selected.button.focus({preventScroll:true});
  }
  get('#back-class').onclick=()=>view.onBack?.();
  grid.addEventListener?.('pointerdown', event => {
    for (const isle of grid.querySelectorAll?.('.isle:disabled') || []) {
      const r = isle.getBoundingClientRect();
      if (r.width > 0 && event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom) {
        if (typeof playUiSound === 'function' && typeof isMuted === 'function') playUiSound('mapLock', isMuted());
        break;
      }
    }
  });
  function key(event) {
    if (view.automatic || flying) return;
    if (event.key==='Escape') view.onBack?.();
    const available=entries.filter(item=>!item.button.disabled);
    const columns=innerWidth<=innerHeight?2:3;
    const index=entries.indexOf(selected);
    const direction=Math.floor(index/columns)%2 ? -1 : 1;
    const step={ArrowRight:direction,ArrowLeft:-direction,ArrowUp:-1,ArrowDown:1}[event.key];
    if (!step) return;
    event.preventDefault();
    const vertical=event.key==='ArrowUp' || event.key==='ArrowDown';
    const adjacent=entries[index+step*columns+columns-1-2*(index%columns)];
    const next=available[(available.indexOf(selected)+step+available.length)%available.length];
    select(vertical && available.includes(adjacent) ? adjacent : next);
    selected.button.focus({preventScroll:true});
  }

  function draw(renderer,delta) {
    time+=delta;
    if (time-stamp<.055 && !hovered) return;
    const elapsed=time-stamp;
    stamp=time;
    const clock=reduced.matches?0:time;
    ring.rotation.z=clock*.16;
    for (const item of entries) {
      const active=selected===item;
      const target=active?1.07:hovered===item?1.03:item.button.disabled?.91:1;
      item.scale=THREE.MathUtils.damp(item.scale,target,10,elapsed);
      item.group.scale.setScalar(item.size*item.scale);
      item.group.position.y=item.base+Math.sin(clock*1.45+item.map.id*2)*item.size*.72;
      item.turn.rotation.y=item.angle+item.spin+Math.sin(clock*.47+item.map.id)*(active?.19:.055);
    }
    renderer.render(scene,camera);
  }
  async function fly(renderer,arrival) {
    flying = true;
    if (typeof playUiSound === 'function') playUiSound('takeoff', isMuted());
    try {
      await flyToIsland({renderer,scene,islands,entries,selected,ring},arrival);
    } finally {
      flying = false;
    }
  }
  function setStatus(message) {
    const el = selected?.button?.querySelector('.map-brief');
    if (el) el.textContent = message;
  }
  return {open,key,draw,fly,setStatus};
}
