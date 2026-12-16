import { attachLiveWallpaper, renderMorningMarkup } from './liveWallpaper.js';

export function morningMotion(menu) {
  attachLiveWallpaper(menu);
}

export function morning() {
  return renderMorningMarkup();
}
