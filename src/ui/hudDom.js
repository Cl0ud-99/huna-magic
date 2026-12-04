// HUD writes are deliberately change-only; the game calls these every UI tick.
export function text(el, value) {
  const next = String(value);
  if (el.textContent !== next) el.textContent = next;
}

export function attr(el, name, value) {
  const next = String(value);
  if (el.getAttribute(name) !== next) el.setAttribute(name, next);
}

export function flag(el, name, enabled) {
  if (el.classList.contains(name) !== enabled) el.classList.toggle(name, enabled);
}

export function visible(el, shown) {
  if (el.hidden === shown) el.hidden = !shown;
}

export function width(el, percent) {
  const next = `${percent}%`;
  if (el.style.width !== next) el.style.width = next;
}

export function screenVisible(el, shown) {
  if (!shown && el.contains(document.activeElement)) document.activeElement?.blur();
  if (el.inert !== !shown) el.inert = !shown;
  attr(el, 'aria-hidden', !shown);
  visible(el, shown);
}
