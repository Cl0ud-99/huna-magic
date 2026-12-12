// 试玩预警与投罐模型。只用几何体，不依赖浏览器 Canvas。
import * as THREE from 'three';
import { goblinModel } from './enemyModels.js';
import { warningRing } from '../spells/models.js';
import { clay, glowMaterial } from '../util.js';

export function stonePot() {
  const g = new THREE.Group();
  const mat = clay('#c78e52', { roughness: .95 });
  const pot = new THREE.Mesh(new THREE.DodecahedronGeometry(.22), mat);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.13,.035,5,12).rotateX(Math.PI/2), mat);
  rim.position.y = .16; g.add(pot,rim); return g;
}
export function throwerModel() {
  const m = goblinModel();
  m.arm.children[1].visible = false;
  const pot = stonePot(); pot.position.set(0,.3,.12); m.arm.add(pot);
  m.pot = pot;
  const satchel = new THREE.Mesh(new THREE.BoxGeometry(.48,.4,.23),m.mat('#98704e'));
  satchel.position.set(0,.4,-.28); m.yaw.add(satchel);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(.29,.23,8),m.mat('#be693b'));
  cap.position.y = .23; m.head.add(cap); return m;
}
export function priestModel() {
  const m = goblinModel();
  m.arm.children[1].visible = false;
  const wood = m.mat('#70503d'), skin = m.mat('#f4d58b'), purple = m.mat('#8646a8');
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(.29,.25,.3,12),wood);
  drum.position.set(0,.45,.34); drum.rotation.x = .35; m.yaw.add(drum); m.drum = drum;
  for (const y of [-.15,.15]) {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.035,12),skin);
    rim.position.y = y; drum.add(rim);
  }
  const mallet = new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.4,6),wood);
  mallet.position.set(0,.18,.08); m.arm.add(mallet);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.1,8,6),skin);
  head.position.set(0,.4,.08); m.arm.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(.28,.42,5),purple);
  hat.position.y = .32; m.head.add(hat);
  const band = new THREE.Mesh(new THREE.TorusGeometry(.27,.045,5,12).rotateX(Math.PI/2),skin);
  band.position.y = .16; m.head.add(band);
  return m;
}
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
  root.traverse(o => { if(o.geometry)geometries.add(o.geometry); for(const m of [].concat(o.material??[]))materials.add(m); });
  for(const g of geometries)g.dispose(); for(const m of materials)m.dispose();
}
