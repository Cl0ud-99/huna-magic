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

export function crossing() {
  return !veil.hidden;
}

export async function travel(view,swap,title='',detail='') {
  if (crossing()) return;
  const motion = !reduced.matches && !!veil.animate;
  const axis = view==='atlas' || view==='battle' ? 'Y' : 'X';
  veil.dataset.view = view;
  veil.dataset.axis = axis;
  veil.querySelector('strong').textContent = title;
  veil.querySelector('span').textContent = detail;
  veil.hidden = false;
  window.addEventListener('keydown',blockKeys,true);
  try {
    if (motion) await sweep(false,axis);
    const hold = wait(motion ? view==='battle' ? 400 : 70 : 0);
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
