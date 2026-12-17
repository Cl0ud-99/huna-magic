import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { rows } from './seats.js';
import { studentName } from '../cast.js';

const studio = process.argv[2] ? pathToFileURL(resolve(process.argv[2], 'src') + '/') : new URL('../studio/',import.meta.url);
const { buildWizard, animateWizardRig } = await import(new URL('entities/wizardModel.js', studio));
const roster = process.argv[2] ? (await import(new URL('roster.js', studio))).roster : null;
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

function fitDragon(point) {
  const stretch = THREE.MathUtils.smoothstep(point.y,.88,1.13)*1.7;
  point.x *= 1+stretch;
  point.z += (point.z-.09)*stretch;
  point.y += Math.max(0,point.y-1.13)*stretch;
}

function bake(parts, pivot, reshape) {
  const positions = [], normals = [], colors = [], triangles = [];
  for (const part of parts) {
    const geometry = part.geometry.clone().applyMatrix4(part.matrixWorld);
    const {position, normal, color} = geometry.attributes;
    if (reshape) {
      const point = new THREE.Vector3();
      for (let index=0; index<position.count; index++) {
        reshape(point.fromBufferAttribute(position,index));
        position.setXYZ(index,point.x,point.y,point.z);
      }
    }
    let indices = geometry.index?.array ?? Uint32Array.from({length:position.count}, (_, index) => index);
    if (indices.length > 120 && part.parent.name!=='dialogueMouth') {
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

function visibleParts(root) {
  const meshes = [];
  root.traverseVisible(node=>{ if (node.isMesh && !node.material.map) meshes.push(node); });
  return meshes;
}

const expressions = {
  anon_school:['sob'], spring:['sus','sob','rage'], postcoon:['sly','silly'],
  maodie:['silly','sly'], leopard:['sly'],
};

function bakeHead(model, parts, body, reshape) {
  const {look} = model.face;
  const pivot = body ? new THREE.Vector3() : model.rig.head.getWorldPosition(new THREE.Vector3());
  function pose(mode,amount) {
    model.face.voice(mode,amount);
    model.root.updateMatrixWorld(true);
  }
  pose('laugh',0);
  const shared = new Set(visibleParts(model.rig.head).filter(part=>parts.has(part)));
  const head = bake([...(body ?? []),...shared],pivot,reshape);
  const add = (meshes,mode) => {
    const face = bake(meshes,pivot,reshape);
    face.position.setScalar(0);
    face.name = `${look}_${mode}`;
    face.userData.mood = mode;
    head.add(face);
    return face;
  };
  pose('neutral',0);
  add([...parts].filter(part=>!shared.has(part)),'neutral');
  for (const mood of ['talk','laugh','smirk','shock','deadpan','angry','sad',...expressions[look] ?? []]) {
    pose(mood,0);
    const features = visibleParts(model.rig.head).filter(part=>!shared.has(part));
    const face = add(features,mood);
    if (!features.some(part=>part.parent.name==='dialogueMouth')) continue;
    pose(mood,1.31);
    const open = bake(features,pivot,reshape);
    if (face.geometry.attributes.position.count!==open.geometry.attributes.position.count) throw Error(face.name);
    face.geometry.morphAttributes.position = [open.geometry.attributes.position];
    face.updateMorphTargets();
  }
  return head;
}

const enrolled = rows.flat().filter(Boolean);
for (const look of enrolled) {
  const label = roster?.find(([id])=>id===look)?.[1] ?? signatures[look][0];
  const name = look === 'anon_school' ? '千早爱音' : studentName(look,label);
  const model = buildWizard({look, accessories:look==='nailong'});
  model.staff.visible = model.crystalHalo.visible = model.pointer.visible = false;
  animateWizardRig(model,0,{action:'idle',progress:0,blink:false});
  if (look==='laoda') {
    model.rig.armL.rotation.set(-.29,0,1.37);
    model.rig.armR.rotation.set(-.36,0,-1.31);
    model.rig.head.scale.multiplyScalar(2.12);
  }
  if (look==='spring') model.rig.head.scale.multiplyScalar(1.24);
  model.root.updateMatrixWorld(true);
  const student = new THREE.Group();
  student.name = look;
  const head = new Set(visibleParts(model.rig.head));
  const body = visibleParts(model.yaw).filter(part=>!head.has(part));
  const eyes = model.eyes[0].group.getWorldPosition(new THREE.Vector3());
  const reshape = look==='nailong' ? fitDragon : null;
  if (reshape) reshape(eyes);
  if (model.rig.bendNeck) student.add(bakeHead(model,head,body,reshape));
  else {
    student.add(bake(body,new THREE.Vector3()));
    student.add(bakeHead(model,head));
  }
  const [,item,skill] = signatures[look];
  student.userData = {name, item, skill, eye:eyes.y, voices:voicePool(look)};
  scene.add(student);
}
const names = new Set(scene.children.map(student=>student.userData.name));
if (names.size !== enrolled.length || scene.children.some(student=>!student.userData.voices.length)) throw Error('名册里有重复角色或缺少语音');
const pool = new Set(scene.children.flatMap(student=>student.userData.voices));
if (process.argv[2]) {
  for (const clip of Object.keys(clips)) {
    await copyFile(new URL(clips[clip].url), new URL(`${clip}.mp3`, voices));
  }
  const manifest = await readFile(new URL('clips.js',studio),'utf8');
  await writeFile(new URL('../studio/clips.js',import.meta.url),manifest.replaceAll("'./voice/","'../classroom/voices/"));
  await copyFile(new URL('voices.js',studio),new URL('../studio/voices.js',import.meta.url));
}
const data = await new GLTFExporter().parseAsync(scene,{binary:true});
await writeFile(new URL('students.glb',import.meta.url), new Uint8Array(data));
console.log(scene.children.length, 'students', pool.size, 'clips', data.byteLength, 'bytes');
