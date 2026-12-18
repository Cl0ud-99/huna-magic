import { surface, feltTile } from './textures.js';

for (const name of ['stone','rock','planks','grain','felt','lapis']) {
  if (name==='felt') {
    const image=feltTile().transferToImageBitmap();
    self.postMessage({name,image},[image]);
  } else {
    const surfaceMaps=surface(name);
    const map=surfaceMaps.map.image.transferToImageBitmap();
    const normal=surfaceMaps.normal.image.transferToImageBitmap();
    self.postMessage({name,map,normal},[map,normal]);
  }
}
self.postMessage({done:true});
