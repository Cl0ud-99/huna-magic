// Shared real-DOM assertions. Tests toggle twice so the user's audio setting is preserved.
export function assertMuteControl(h, parentSelector, expectedControl = null) {
  const buttons = document.querySelectorAll('[data-act="mute"]');
  if (buttons.length !== 1) throw new Error(`Expected one mute control, found ${buttons.length}`);
  const button = buttons[0], parent = document.querySelector(parentSelector);
  if (expectedControl && button !== expectedControl) throw new Error('Sound control was recreated');
  if (!parent?.contains(button) || button.closest('[hidden], [inert]')) throw new Error('Sound control is in an inactive screen');
  button.scrollIntoView({ block: 'nearest' });
  const r = button.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0 || !button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) {
    throw new Error('Sound control is covered or outside the viewport');
  }
  const before = h.audio.muted;
  try {
    button.click();
    if (h.audio.muted !== !before || button.getAttribute('aria-pressed') !== String(!before)) {
      throw new Error('Sound control did not change audio and semantic state');
    }
    button.click();
    if (h.audio.muted !== before || button.getAttribute('aria-pressed') !== String(before)) {
      throw new Error('Second click did not restore audio and semantic state');
    }
  } finally {
    h.audio.setMuted(before);
    h.ui.mute(before);
  }
  return button;
}
