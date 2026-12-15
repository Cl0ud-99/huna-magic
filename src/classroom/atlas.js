import * as THREE from 'three';
import { DIFFICULTY } from '../campaign/route.js';
import { destinations } from './trip.js';
import { cloudscape, circleOfLight } from './clouds.js';
import { island } from './islands.js';
import { flyToIsland } from './flight.js';
import './atlas.css';

const angles = [.28,1.3,.48,-.21,.13,-.19];
const pitch = [.68,.74,.77,.83,.77,.82];
const get = selector=>document.querySelector(selector);

export function createAtlas() {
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
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let selected, hovered, time=0, stamp=0, proceed, cancel, visited, flying=false;
  const entries = destinations().map((map,index)=>{
    const group = new THREE.Group();
    const model = island(map.id);
    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    model.position.sub(center);
    const turn = new THREE.Group();
    turn.add(model);
    group.rotation.x = pitch[index];
    group.add(turn);
    islands.add(group);
    const button = document.createElement('button');
    button.className = 'isle';
    button.dataset.map = map.id;
    button.innerHTML = `<span class="model"></span><span class="map-tag"><b><i>${map.id}</i></b>${map.arena}<small></small></span>`;
    grid.append(button);
    const span = Math.max(bounds.max.x-bounds.min.x,bounds.max.z-bounds.min.z);
    const item = {map,button,group,turn,model,span,base:0,scale:1,angle:angles[index],spin:0,ringHeight:-center.y-2.7};
    let grab;
    button.onpointerenter = ()=>{ if (!button.disabled) hovered=item; };
    button.onpointerleave = ()=>{ if (hovered===item) hovered=null; };
    button.onpointerdown = event=>{
      if (button.disabled || event.button!==0) return;
      button.setPointerCapture(event.pointerId);
      grab={start:event.clientX,angle:item.spin};
    };
    button.onpointermove = event=>{
      if (grab) item.spin=grab.angle+(event.clientX-grab.start)*.012;
    };
    button.onlostpointercapture = ()=>{ grab=null; };
    button.onclick = ()=>select(item);
    return item;
  });

  function select(entry) {
    if (!entry || entry.button.disabled) return;
    selected = entry;
    for (const item of entries) item.button.setAttribute('aria-pressed',item===selected);
    entry.group.add(ring);
    ring.scale.setScalar(entry.span*1.46);
    ring.position.y = entry.ringHeight;
    const {map} = selected;
    get('#destination b').textContent = `第 ${visited.length+1} 站 · ${DIFFICULTY[visited.length]}　连打 ${map.waves.length} 关`;
    get('#destination span').textContent = map.theme;
  }

  function layout() {
    if (flying || get('#atlas').hidden) return;
    camera.right=innerWidth;
    camera.top=innerHeight;
    camera.updateProjectionMatrix();
    const crop=Math.min(1,innerWidth/innerHeight*9/16);
    scene.background.repeat.x=crop;
    scene.background.offset.x=(1-crop)/2;
    for (const item of entries) {
      const box=item.button.querySelector('.model').getBoundingClientRect();
      item.group.position.x=box.left+box.width/2;
      item.base=innerHeight-box.top-box.height*.49;
      item.size=Math.min(box.width*.74,box.height*(item.map.id===2?1:1.12))/item.span;
    }
  }
  const observer = new ResizeObserver(layout);
  observer.observe(grid);
  window.addEventListener('resize',layout);

  function open({party,names,route=[],onConfirm,onBack}) {
    visited=route;
    proceed=onConfirm;
    cancel=onBack;
    hovered=null;
    get('#atlas').hidden=false;
    get('#map-top h2').textContent=route.length?'选择下一站':'选择地图';
    get('#back-class').style.visibility=cancel?'visible':'hidden';
    const roster=document.createElement('small');
    roster.textContent=names.join(' · ');
    get('#party').replaceChildren(party,roster);
    const maps=destinations(visited);
    entries.forEach(({button},index)=>{
      const {status}=maps[index];
      button.disabled=!!status;
      const note=button.querySelector('small');
      note.hidden=!status;
      note.textContent=status;
    });
    select(entries.find(entry=>!entry.button.disabled));
    layout();
    selected.button.focus({preventScroll:true});
  }
  get('#back-class').onclick=()=>cancel?.();
  get('#depart').onclick=()=>proceed(selected.map.id);
  function key(event) {
    if (event.key==='Escape') cancel?.();
    const available=entries.filter(item=>!item.button.disabled);
    const columns=innerWidth<=innerHeight?2:3;
    const skip=available.length<=columns ? 1 : columns;
    const step={ArrowRight:1,ArrowLeft:-1,ArrowUp:-skip,ArrowDown:skip}[event.key];
    if (!step) return;
    event.preventDefault();
    select(available[(available.indexOf(selected)+step+available.length*2)%available.length]);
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
    try {
      await flyToIsland({renderer,scene,islands,entries,selected,ring},arrival);
    } finally {
      flying = false;
    }
  }
  return {open,key,draw,fly};
}
