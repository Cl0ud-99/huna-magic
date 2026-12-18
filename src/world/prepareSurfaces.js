import { acceptSurface } from './textures.js';

let preparation;
export function prepareSurfaces() {
  if (preparation) return preparation;
  if (typeof Worker==='undefined' || typeof OffscreenCanvas==='undefined') return Promise.resolve();
  preparation=new Promise(resolve=>{
    let worker, timeout;
    let completed=false;
    function finish() {
      if (completed) return;
      completed=true;
      clearTimeout(timeout);
      worker?.terminate();
      resolve();
    }
    try {
      worker=new Worker(new URL('./textureWorker.js',import.meta.url),{type:'module'});
      timeout=setTimeout(finish,6000);
      worker.onerror=finish;
      worker.onmessage=({data})=>{
        if (data.done) return finish();
        try { acceptSurface(data); } catch { finish(); }
      };
    } catch { finish(); }
  });
  return preparation;
}
