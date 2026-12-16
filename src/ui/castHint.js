import { Vector3 } from 'three';
import { SPELL_BOOK } from '../config.js';
import { label } from '../keybinds.js';
import { comboKey } from '../spells/core.js';
import { attr, flag, text, visible } from './hudDom.js';
import { spellIcon } from './spellIcons.js';

export function hintPosition(hero, pointer, followCursor, width, height) {
  const anchor = followCursor ? pointer : hero;
  const inset = Math.min(85, width / 2);
  const cardHeight = 48;
  const left = Math.max(inset, Math.min(width - inset, anchor.x));
  const feet = hero.y + Math.max(30, height * .035);
  const head = hero.y - Math.max(62, height * .105);
  const belowAim = pointer.y + 34, aboveAim = pointer.y - 34 - cardHeight;
  let top = followCursor ? belowAim : feet;
  if (followCursor && Math.abs(left - hero.x) < 115 && top < feet && top + cardHeight > head) {
    top = aboveAim + cardHeight < head ? aboveAim : feet;
  }
  if (top + cardHeight > height - 6) top = followCursor ? aboveAim : head - cardHeight;
  if (!followCursor && Math.abs(left - pointer.x) < 102 && top < belowAim && top > aboveAim) {
    top = belowAim + cardHeight < height - 6 ? belowAim : aboveAim;
  }
  return {
    left: Math.round(left),
    top: Math.round(Math.max(6, Math.min(height - cardHeight - 6, top))),
  };
}

function slot(element) {
  if (!element) return '<span class="hm-rune empty">＋</span>';
  return `<span class="hm-rune" style="--element:var(--el-${element.id}, ${element.color})">${spellIcon(element.id)}<b data-bind="${element.id}"></b></span>`;
}

export function createCastHint(root) {
  const hint = document.createElement('div');
  hint.className = 'hm-cast-hint';
  hint.setAttribute('role', 'status');
  hint.setAttribute('aria-atomic', 'true');
  hint.hidden = true;
  root.appendChild(hint);
  const position = new Vector3();
  const sparks = document.createElement('div');
  sparks.className = 'hm-cast-sparks';
  sparks.setAttribute('aria-hidden','true');
  sparks.innerHTML = '<i>✦</i>'.repeat(5);
  root.appendChild(sparks);
  let spell;

  function setSlots(list = []) {
    const key = comboKey(list);
    spell = SPELL_BOOK[key];
    if (!spell) {
      if (!hint.hidden) {
        sparks.style.translate = hint.style.translate;
        for (const particle of sparks.children) {
          particle.animate([{transform:'translate(0,0) scale(.4)'},{opacity:1,offset:.3},{transform:'translate(var(--dx),var(--dy)) scale(1.25) rotate(75deg)',opacity:0}],{duration:340,easing:'ease-out'});
        }
      }
      hint.hidden = true;
      hint.replaceChildren();
      return;
    }
    const faceColor = list.length === 2
      ? (list[0].id === list[1].id
        ? `var(--el-${list[0].id}, ${spell.color})`
        : `color-mix(in srgb, var(--el-${list[0].id}, ${list[0].color}) 50%, var(--el-${list[1].id}, ${list[1].color}))`)
      : spell.color;
    const result = list.length===2 ? `<div class="hm-cast-face" style="--element:${faceColor}">${spellIcon(key)}</div>` : '';
    hint.innerHTML = `${slot(list[0])}${result}${slot(list[1])}<strong>炸膛！</strong>`;
    for (const binding of hint.querySelectorAll('[data-bind]')) text(binding, label(binding.dataset.bind));
    attr(hint, 'aria-label', `${list.map(element => element.name).join('加')}，${spell.name}，已装填${list.length}颗`);
    flag(hint, 'overload', false);
  }

  function update(camera, player, cursor, followCursor) {
    if (!spell || player?.state !== 'alive') return visible(hint, false);
    const width = window.innerWidth, height = window.innerHeight;
    position.copy(player.visualRoot?.position ?? player.body.pos).project(camera);
    const hero = { x: (1 + position.x) * width / 2, y: (1 - position.y) * height / 2 };
    const pointer = { x: (1 + cursor.x) * width / 2, y: (1 - cursor.y) * height / 2 };
    const { left, top } = hintPosition(hero, pointer, followCursor, width, height);
    const translate = `${left}px ${top}px`;
    if (hint.style.translate !== translate) hint.style.translate = translate;
    if (player.slots.locked && !hint.classList.contains('overload')) {
      flag(hint, 'overload', true);
      attr(hint, 'aria-label', '炸膛！');
    }
    visible(hint, true);
  }

  return { setSlots, update, hide: () => visible(hint, false) };
}
