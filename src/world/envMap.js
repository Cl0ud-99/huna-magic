// 环境光照：用天空色板生成渐变穹顶（上 天空蓝 → 地平线 → 下 暖石色）+ 太阳方向一团暖光，预滤波成 PMREM（启动时只算一次）。
// 比 RoomEnvironment（室内中性白光）更适合露天场景：暗面补的是天空蓝、朝下的面反的是暖石色，投影不会被灰白光冲淡；太阳那团光给高光。
import * as THREE from 'three';
import { PALETTE } from '../config.js';

const SUN_DIR = new THREE.Vector3(-7, 20, 11).normalize(); // 和 sky.js 里太阳光的位置一致

export function createSkyEnvironment(renderer) {
  const env = new THREE.Scene();
  const R = 10;
  const geo = new THREE.SphereGeometry(R, 48, 24);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const top = new THREE.Color(PALETTE.skyTop), mid = new THREE.Color(PALETTE.skyMid), hor = new THREE.Color(PALETTE.skyHorizon);
  const ground = new THREE.Color(PALETTE.stoneB).multiplyScalar(0.55);
  const c = new THREE.Color();
  const ss = THREE.MathUtils.smoothstep;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / R;
    if (y >= 0) c.copy(hor).lerp(mid, ss(y, 0, 0.35)).lerp(top, ss(y, 0.35, 1));
    else c.copy(hor).lerp(ground, ss(-y, 0, 0.3));
    c.toArray(colors, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const domeMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
  env.add(new THREE.Mesh(geo, domeMat));
  // 太阳：HDR 亮度（>1），预滤波后在光滑材质上是一块柔和的暖色高光
  const sunGeo = new THREE.SphereGeometry(0.9, 16, 8);
  const sunMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.sun).multiplyScalar(3) });
  const sun = new THREE.Mesh(sunGeo, sunMat);
  sun.position.copy(SUN_DIR).multiplyScalar(R * 0.8);
  env.add(sun);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.02).texture;
  pmrem.dispose();
  geo.dispose(); domeMat.dispose(); sunGeo.dispose(); sunMat.dispose();
  return tex;
}
