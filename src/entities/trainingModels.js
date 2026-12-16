import * as THREE from 'three';
import { warningRing } from '../spells/models.js';
import { glowMaterial } from '../util.js';

// 范围圈与受益者都使用双菱形鼓纹，不只依赖颜色区别。
export function drumMark(scene, radius = .55) {
  const g = new THREE.Group();
  const mat = glowMaterial('#d8a9ff',{transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide});
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius*.94,radius,48).rotateX(-Math.PI/2),mat);
  g.add(ring);
  for (const z of [-.15,.15]) {
    const diamond = new THREE.Mesh(new THREE.RingGeometry(.11,.17,4).rotateX(-Math.PI/2),mat);
    diamond.rotation.y = Math.PI/4; diamond.position.z = z; g.add(diamond);
  }
  scene.add(g); return g;
}
export function lungeWarning(scene) {
  const shape = new THREE.Shape();
  shape.moveTo(-.56,0); shape.lineTo(.56,0); shape.lineTo(.56,4.3);
  shape.lineTo(0,4.95); shape.lineTo(-.56,4.3); shape.closePath();
  const fill = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(Math.PI/2),
    glowMaterial('#ff7740',{transparent:true,opacity:.32,depthWrite:false,side:THREE.DoubleSide}));
  // Shape 的正 Y 在旋转后对应世界正 Z。
  const g = new THREE.Group(); g.add(fill); g.visible = false; scene.add(g); return g;
}
export function potWarning(scene) {
  const g = warningRing(1); g.visible = false; scene.add(g); return g;
}
export function disposeModel(scene, root) {
  scene.remove(root);
  const geometries = new Set(), materials = new Set();
  root.traverse(node => {
    if(node.geometry && !node.isSprite)geometries.add(node.geometry);
    for(const material of [].concat(node.material??[]))materials.add(material);
  });
  for(const g of geometries)g.dispose(); for(const m of materials)m.dispose();
}
