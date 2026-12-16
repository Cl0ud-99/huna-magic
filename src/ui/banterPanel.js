import { Vector3 } from 'three';
import { overheadHeight } from '../entities/battleSize.js';
import { bindMarkerDrop } from './liquidBubble.js';
import { moodFace } from './moodFace.js';
import { attr, flag } from './hudDom.js';

const point = new Vector3();
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function bubbleSpot(anchor, size, bars, width, height, preferred) {
  if (!anchor || anchor.x<0 || anchor.x>width || anchor.y<0 || anchor.y>height) return null;
  const {x,y,w,hgt} = anchor;
  const fused = !!size.reach;
  const extent = fused ? size.reach-29 : size.width;
  const right = width-extent-10;
  const bottom = height-size.height-12;
  const center = y-(fused ? size.offset : hgt*.55);
  const beside = fused ? 29 : Math.max(44,w/2)+12;
  const first = preferred==='left' || preferred==='right' ? preferred : x<width*.58 ? 'right' : 'left';
  for (const side of [first,first==='right'?'left':'right','above']) {
    const above = side==='above';
    if (above && fused) break;
    const left = above ? clamp(x-extent/2,10,right) : side==='right' ? x+beside : x-beside-extent;
    const top = fused ? center-size.height/2 : above ? y-hgt-size.height-13 : Math.min(bottom,center-size.height*.62);
    if (left<9 || left>right || top<10 || top>bottom) continue;
    if (left<205 && top<Math.min(215,height*.31)) continue;
    if (top<75 && left+extent>width/2-160 && left<width/2+160) continue;
    if (top<48 && left+extent>width-145) continue;
    if (bars.some(other=>other.actor && other!==anchor && left<other.x+other.w/2+4 && left+extent>other.x-other.w/2-4 && top<other.y+55 && top+size.height>other.y-other.hgt-5)) continue;
    const tip = above ? clamp(x-left,16,extent-16) : clamp(center-top,15,size.height-15);
    return {left,top,side,tip,right:left+extent,bottom:top+size.height};
  }
  return null;
}

function card({actor,text,mood}) {
  const row = document.createElement('div');
  row.dataset.seat = actor.seat ?? 'boss';
  row.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true">${moodFace(mood)}</svg><b></b><span></span>`;
  row.querySelector('b').textContent = actor.seat ? actor.shortName : `BOSS · ${actor.name.split('·')[0]}`;
  row.querySelector('span').textContent = text;
  return row;
}

export function createBanterPanel(root) {
  const panel = document.createElement('div');
  panel.className = 'hm-banter';
  panel.setAttribute('role','status');
  root.append(panel);
  let speaker, size, preferred, drop;
  function release() {
    drop?.clear();
    drop = null;
    flag(panel,'fused',false);
  }
  return {
    show(current,previous) {
      release();
      panel.replaceChildren();
      speaker = current?.actor;
      size = preferred = null;
      if (previous) panel.append(card(previous));
      if (current) panel.append(card(current));
    },
    update(camera,bars) {
      if (!speaker) return;
      const width = window.innerWidth, height = window.innerHeight;
      let anchor = bars.find(entry=>entry.actor===speaker);
      const marker = anchor?.bar?.marker;
      const font = document.documentElement?.dataset?.tryFont;
      if (size?.screenWidth!==width || size.screenHeight!==height || marker!==drop?.marker || marker?.dataset.look!==size.look || font!==size.font) {
        release();
        const row = panel.lastElementChild;
        if (marker) drop = bindMarkerDrop(marker,row.querySelector('span').textContent);
        size = {width:row.offsetWidth,height:row.offsetHeight,screenWidth:width,screenHeight:height,look:marker?.dataset.look,font};
      }
      if (drop && size.hgt!==anchor.hgt) {
        size.hgt = anchor.hgt;
        size.drop = {reach:drop.reach,height:drop.height,offset:drop.offset};
      }
      if (!speaker.seat) {
        point.copy(speaker.visualRoot?.position ?? speaker.body.pos);
        point.y += overheadHeight(speaker.body,camera);
        point.project(camera);
        if (Math.abs(point.z)<1) anchor = {x:(1+point.x)*width/2,y:(1-point.y)*height/2,w:104,hgt:8};
      }
      const spot = bubbleSpot(anchor,size.drop ?? size,bars,width,height,preferred);
      drop?.setSide(spot?.side ?? null);
      flag(panel,'fused',!!drop && !!spot);
      flag(panel,'near',!!spot);
      if (drop || !spot) panel.style.transform = '';
      if (!spot) return;
      preferred = spot.side;
      attr(panel,'data-side',spot.side);
      if (!drop) {
        panel.style.setProperty('--tip',`${Math.round(spot.tip)}px`);
        panel.style.transform = `translate(${Math.round(spot.left)}px,${Math.round(spot.top)}px)`;
      }
      return spot;
    },
    get visible() { return !!panel.childElementCount; },
  };
}
