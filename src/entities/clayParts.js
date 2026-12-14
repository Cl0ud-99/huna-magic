// 同一关节的彩色黏土零件烘成单个网格；颜色在线性空间相乘，保留整件受击闪白。
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const ball = (x, y = x, z = x) => new THREE.SphereGeometry(1, 10, 7).scale(x, y, z);
export const block = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const drum = (top, bottom, h, n = 10) => new THREE.CylinderGeometry(top, bottom, h, n);
export const hoop = (r, tube, n = 14) => new THREE.TorusGeometry(r, tube, 5, n);
export const band = (r, tube, n) => hoop(r, tube, n).rotateX(Math.PI / 2);
export const pipe = (r, points) => new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), points.length * 2, r, 6
);

// 输入为独占、带索引的几何体，临时零件不进场景，也不上传到 GPU。
export function painted(parts) {
  const color = new THREE.Color();
  const geometries = parts.map(([geo, tint, x = 0, y = 0, z = 0]) => {
    geo.translate(x, y, z);
    color.set(tint);
    const count = geo.attributes.position.count;
    const rgb = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
    for (let i = 0; i < count; i++) rgb.setXYZ(i, color.r, color.g, color.b);
    return geo.setAttribute('color', rgb);
  });
  return mergeGeometries(geometries);
}

export function piece(parent, name, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
