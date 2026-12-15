import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { rows } from './seats.js';

const studio = pathToFileURL(resolve(process.argv[2], 'src') + '/');
const { buildWizard, animateWizardRig } = await import(new URL('entities/wizardModel.js', studio));
const { roster } = await import(new URL('roster.js', studio));
const { signatures } = await import(new URL('signatures.js', studio));
const { clips, voicePool } = await import(new URL('voices.js', studio));
globalThis.document = { createElement: () => ({ getContext: () => ({
  createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, fillText() {},
}) }) };
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) { this.result = await blob.arrayBuffer(); this.onloadend(); }
};
await MeshoptSimplifier.ready;
const scene = new THREE.Scene();
const material = new THREE.MeshStandardMaterial({ vertexColors:true, side:THREE.DoubleSide, roughness:0.86 });
const voices = new URL('./voices/', import.meta.url);
await mkdir(voices, {recursive:true});

function bake(parts, pivot) {
  const positions = [], normals = [], colors = [], triangles = [];
  for (const part of parts) {
    const geometry = part.geometry.clone().applyMatrix4(part.matrixWorld);
    const {position, normal, color} = geometry.attributes;
    let indices = geometry.index?.array ?? Uint32Array.from({length:position.count}, (_, index) => index);
    if (indices.length > 120) {
      geometry.computeBoundingSphere();
      const radius = geometry.boundingSphere.radius;
      const detail = THREE.MathUtils.smoothstep(radius,.045,.32);
      const target = Math.max(96, Math.floor(indices.length * (.14 + detail*.38) / 3) * 3);
      [indices] = MeshoptSimplifier.simplify(indices, position.array, 3, target, .035 - detail*.029);
    }
    const remap = new Map();
    for (const index of indices) {
      if (!remap.has(index)) {
        remap.set(index, positions.length / 3);
        positions.push(position.getX(index)-pivot.x, position.getY(index)-pivot.y, position.getZ(index)-pivot.z);
        const direction = new THREE.Vector3().fromBufferAttribute(normal,index).normalize();
        normals.push(...direction.toArray().map(channel=>Math.round(channel*127)));
        const tint = part.material.color.clone();
        if (color) tint.multiply(new THREE.Color().fromBufferAttribute(color, index));
        colors.push(...tint.toArray().map(channel => Math.round(Math.min(1, channel)*255)));
      }
      triangles.push(remap.get(index));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(triangles);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal', new THREE.Int8BufferAttribute(normals,3,true));
  geometry.setAttribute('color', new THREE.Uint8BufferAttribute(colors,3,true));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(pivot);
  return mesh;
}

const enrolled = rows.flat().filter(Boolean);
for (const look of enrolled) {
  const [,label] = roster.find(([id])=>id===look);
  const name = label.split('·')[0];
  const model = buildWizard({look, accessories:false});
  model.crystalHalo.visible = model.pointer.visible = false;
  animateWizardRig(model,0,{action:'idle',progress:0,blink:false});
  if (look==='laoda') {
    model.rig.armL.rotation.set(-.29,0,1.37);
    model.rig.armR.rotation.set(-.36,0,-1.31);
  }
  model.root.updateMatrixWorld(true);
  const student = new THREE.Group();
  student.name = look;
  const body = [], head = [], face = new Set();
  model.rig.head.traverseVisible(node => face.add(node));
  model.yaw.traverseVisible(node => {
    if (node.isMesh && !node.material.map) (face.has(node) ? head : body).push(node);
  });
  const eyes = model.eyes[0].group.getWorldPosition(new THREE.Vector3());
  student.add(bake(body, new THREE.Vector3()));
  if (head.length) student.add(bake(head, model.rig.head.getWorldPosition(new THREE.Vector3())));
  const [,item,skill] = signatures[look];
  student.userData = {name, item, skill, eye:eyes.y, voices:voicePool(look)};
  scene.add(student);
}
const names = new Set(scene.children.map(student=>student.userData.name));
if (names.size !== enrolled.length || enrolled.some(id=>!voicePool(id).length)) throw Error('名册里有重复角色或缺少语音');
const pool = new Set(enrolled.flatMap(voicePool));
for (const clip of pool) {
  await copyFile(new URL(clips[clip].url), new URL(`${clip}.mp3`, voices));
}
const data = await new GLTFExporter().parseAsync(scene,{binary:true});
await writeFile(new URL('students.glb',import.meta.url), new Uint8Array(data));
console.log(scene.children.length, 'students', pool.size, 'clips', data.byteLength, 'bytes');
