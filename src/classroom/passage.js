import './passage.css';
import { repeat, star } from './menu/ornaments.js';

const veil = document.createElement('div');
veil.id = 'passage';
veil.hidden = true;
veil.setAttribute('role','status');
veil.innerHTML = `
  <div class="leaf"></div><div class="leaf"></div>
  <div class="seal">
    <svg aria-hidden="true" viewBox="-100 -100 200 200" fill="none" stroke="currentColor">
      <circle r="74" fill="var(--night)" stroke-width="2"/>
      <circle r="69" stroke-dasharray="1 5" stroke-width="3"/>
      <circle r="58" fill="var(--sky)"/>
      <g class="orbit">
        ${repeat(8,index=>`<g transform="rotate(${45*index})"><path d="M-9 -74 0 -89 9 -74 0 -65Z" fill="var(--night)"/>${star(0,-76,5)}</g>`)}
      </g>
      <path d="M0-52 11-11 52 0 11 11 0 52-11 11-52 0-11-11Z" fill="#ffcc6e"/>
      <path d="M0-52V0H-52L-11-11ZM0 52V0H52L11 11Z" fill="#fff7c2"/>
      <path d="M0-13 10 0 0 13-10 0Z" fill="var(--sky)" stroke-width="3"/>
      ${repeat(4,index=>`<g transform="rotate(${90*index})">${star(24,24,7)}</g>`)}
    </svg>
    <strong></strong><span></span>
  </div>`;
document.body.append(veil);

const seal = veil.querySelector('.seal');
const leaves = [...veil.querySelectorAll('.leaf')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const wait = duration=>new Promise(resolve=>setTimeout(resolve,duration));
const nextFrame = ()=>new Promise(resolve=>requestAnimationFrame(resolve));

function blockKeys(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}

async function sweep(opening,axis) {
  const duration = opening ? 270 : 190;
  const easing = opening ? 'cubic-bezier(.2,.72,.24,1)' : 'cubic-bezier(.55,.04,.28,1)';
  const frames = (away,center)=>opening ? [center,away] : [away,center];
  const animations = leaves.map((leaf,index)=>leaf.animate(frames(
    {transform:`translate${axis}(${index ? 102 : -102}%)`}, {transform:'none'},
  ),{duration,easing,fill:'both'}));
  animations.push(seal.animate(frames(
    {opacity:0,transform:`scale(${opening?1.16:.65})`}, {opacity:1,transform:'none'},
  ),{duration:opening?135:165,delay:opening?0:65,easing:'ease-out',fill:'both'}));
  await Promise.allSettled(animations.map(animation=>animation.finished));
}

export function bounceHud(root) {
  const wave = root.querySelector('.hm-wave');
  const status = root.querySelector('.hm-wave-status');
  const controls = root.querySelector('.hm-debug');
  const keys = root.querySelector('.hm-keys');
  const cards = [...root.querySelectorAll('.hm-hearts [data-hero]:not([hidden])')];
  const stacked = getComputedStyle(status).position !== 'absolute';
  const leftControls = controls.getBoundingClientRect().left < innerWidth / 2;
  const timing = { composite:'add', fill:'backwards' };
  const panels = [
    [wave,'top',0],
    ...cards.map((card,index)=>[card,'left',40+index*55]),
    [controls,leftControls?'left':'right',95],
    [status,stacked?'left':'top',stacked?40+cards.length*55:155],
    [keys,'bottom',175],
  ].map(([element,edge,delay])=>({element,edge,delay,rect:element.getBoundingClientRect()}));

  wave.querySelector('b').getAnimations().find(animation=>animation.animationName==='hmStamp')?.cancel();
  for (const {element,edge,delay,rect} of panels) {
    if (!rect.width) continue;
    const start = { left:-rect.right-44, right:innerWidth-rect.left+44,
      top:-rect.bottom-44, bottom:innerHeight-rect.top+44 }[edge];
    const horizontal = edge==='left' || edge==='right';
    const impact = -Math.sign(start)*Math.min(21,Math.abs(start)*.115);
    const margin = Math.max(0,Math.min(rect.left,innerWidth-rect.right)-5);
    const spread = horizontal ? 1.035 : Math.min(1.09,1+2*margin/rect.width);
    const frame = (offset,distance,stretch,cross,easing='ease-in-out')=>({
      offset, easing,
      transform:horizontal
        ? `translateX(${distance}px) scale(${stretch},${cross})`
        : `translateY(${distance}px) scale(${cross},${stretch})`,
    });
    element.animate([
      frame(0,start,1.1,.94,'cubic-bezier(.27,.24,.58,.73)'),
      frame(.28,0,1.04,.97,'cubic-bezier(.2,.6,.4,1)'),
      frame(.4,impact,.88,spread),
      frame(.63,-impact*.26,1.035,.975),
      frame(.82,impact*.16,.98,1+(spread-1)*.2),
      frame(1,0,1,1),
    ],{...timing,duration:560,delay});
  }

  root.querySelectorAll('.hm-hpbar.ally').forEach((bar,index)=>{
    bar.animate([{transform:'scale(0)'},{transform:'scale(1)'}],
      {...timing,duration:340,delay:70+index*35,easing:'cubic-bezier(.26,1.8,.48,1)'});
  });
}

export async function travel(view,swap,title='',detail='') {
  if (!veil.hidden) return;
  const motion = !reduced.matches && !!veil.animate;
  const axis = view==='atlas' ? 'Y' : 'X';
  veil.dataset.view = view;
  veil.dataset.axis = axis;
  veil.querySelector('strong').textContent = title;
  veil.querySelector('span').textContent = detail;
  veil.hidden = false;
  window.addEventListener('keydown',blockKeys,true);
  try {
    if (view==='battle') return await swap(motion);
    if (motion) await sweep(false,axis);
    const hold = wait(motion ? 70 : 0);
    await swap();
    await nextFrame();
    await nextFrame();
    await hold;
    if (motion) await sweep(true,axis);
  } finally {
    veil.hidden = true;
    if (motion) {
      for (const element of [...leaves,seal]) {
        for (const animation of element.getAnimations()) animation.cancel();
      }
    }
    window.removeEventListener('keydown',blockKeys,true);
  }
}
