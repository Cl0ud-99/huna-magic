const radius = 23;
const waist = 7;
const edge = 74;
const span = 76;
const center = 21;
const scale = 39/50;

export function dropPath(length, swell=1) {
  const neck = edge + 8*swell;
  const narrow = waist*swell;
  const cap = radius*swell;
  const turn = neck + 6*swell + cap;
  const end = turn + length;
  const top = center-cap, bottom = center+cap;
  const upper = center-narrow, lower = center+narrow;
  const tangent = cap*.5523;
  return `M38 48L31 40H21A19 19 0 0 1 21 2H55
    C65.5 2 ${edge-6*swell} ${10.5+3.5*swell} ${neck} ${upper}
    C${neck+13*swell} ${upper} ${turn-17*swell} ${top} ${turn} ${top}H${end}
    C${end+tangent} ${top} ${end+cap} ${center-tangent} ${end+cap} ${center}
    C${end+cap} ${center+tangent} ${end+tangent} ${bottom} ${end} ${bottom}H${turn}
    C${turn-17*swell} ${bottom} ${neck+13*swell} ${lower} ${neck} ${lower}
    C${edge-6*swell} ${31.5-3.5*swell} 65.5 40 55 40H45Z`;
}

const closed = dropPath(0,0);
const bud = dropPath(0,.49);
export function dropShell(id) {
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="65" x2="116" y1="0" y2="0">
    <stop stop-color="#ffcf49"/><stop offset=".52" stop-color="#ffe99e"/><stop offset="1" stop-color="#fff9e9"/>
  </linearGradient></defs>
  <g class="hm-drop-shell">
    <path d="${closed}" fill="url(#${id})" stroke="#fffced" stroke-width="5"/>
    <path d="${closed}"/>
  </g>
  <g class="hm-drop-copy" visibility="hidden" stroke="none">
    <path fill="none" stroke="#fff" stroke-width="3.3" d="M93 14Q98 3 112 3M119 3H122"/>
    <text y="${center}" text-anchor="middle" dominant-baseline="central" fill="#30213f"></text>
  </g>`;
}

export function bindMarkerDrop(marker, message, animate=true) {
  const shell = marker.querySelector('.hm-drop-shell');
  const copy = marker.querySelector('.hm-drop-copy');
  const label = copy.querySelector('text');
  const glint = copy.querySelector('path');
  label.textContent = message;
  const length = Math.max(0,Math.ceil(label.getComputedTextLength())-10);
  const middle = edge+14+radius+length/2;
  const full = dropPath(length);
  const bounce = dropPath(length*1.035,1.035);
  const motion = animate && matchMedia('(prefers-reduced-motion: no-preference)').matches;
  let side = null;

  function setSide(next) {
    if (next===side) return;
    const opening = next && !side;
    const closing = side && !next;
    side = next;
    if (side) {
      const flip = side==='left' ? `translate(${span} 0) scale(-1 1)` : '';
      shell.setAttribute('transform',flip);
      glint.setAttribute('transform',flip);
      label.setAttribute('x',side==='left' ? span-middle : middle);
      marker.dataset.flow = side;
    } else delete marker.dataset.flow;
    copy.setAttribute('visibility',side ? 'visible' : 'hidden');
    for (const path of shell.children) {
      for (const animation of path.getAnimations()) animation.cancel();
      path.setAttribute('d',side ? full : closed);
      if (!motion || (!opening && !closing)) continue;
      const frames = opening ? [closed,bud,bounce,full] : [full,bud,closed];
      const offsets = opening ? [0,.22,.72,1] : [0,.72,1];
      path.animate(frames.map((shape,index)=>({d:`path("${shape.replaceAll('\n',' ')}")`,offset:offsets[index]})),
        {duration:opening ? 260 : 165,easing:'ease-in-out'});
    }
    if (motion && opening) copy.animate([{opacity:0},{opacity:0,offset:.62},{opacity:1}],{duration:240});
  }

  return {
    marker, setSide,
    reach: Math.ceil((middle+length/2+radius-span/2)*scale)+5,
    height: Math.ceil(2*radius*scale)+6,
    get offset() { return marker.parentElement.offsetHeight-marker.offsetTop-center*scale; },
    clear() { setSide(null); label.textContent = ''; },
  };
}
