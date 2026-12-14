import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clay, glowMaterial, mergeStatic } from '../../util.js';

export const turn=Math.PI*2;
export const iron=clay('#30465a'), shadow=clay('#192639'), copper=clay('#b65c38'), brass=clay('#ed9f48'),
  gold=clay('#ffcf71'), enamel=clay('#218486'), ruby=clay('#c94732'), ivory=clay('#ffe7ac'),
  ice=clay('#46efd9',{emissive:'#00bfae',emissiveIntensity:.7}), glass=clay('#98eaff',{transparent:true,opacity:.24,depthWrite:false}),
  glow=glowMaterial('#ffb331'), foam=glowMaterial('#dcfff1');

export function group(parent,x=0,y=0,z=0){
  const result=new THREE.Group();parent.add(result);result.position.set(x,y,z);return result;
}
export function mesh(parent,geometry,material,x,y,z){
  const part=new THREE.Mesh(geometry,material);parent.add(part);part.position.set(x,y,z);return part;
}
export function block(parent,material,x,y,z,width,height,depth,bevel=0){
  const geometry=bevel?new RoundedBoxGeometry(width,height,depth,1,bevel):new THREE.BoxGeometry(width,height,depth);
  return mesh(parent,geometry,material,x,y,z);
}
export function drum(parent,material,x,y,z,radius,height,base=radius,sides=16){
  return mesh(parent,new THREE.CylinderGeometry(radius,base,height,sides),material,x,y,z);
}
export function ring(parent,material,x,y,z,radius,thickness,segments=24){
  const part=mesh(parent,new THREE.TorusGeometry(radius,thickness,6,segments),material,x,y,z);
  part.rotation.x=Math.PI/2;return part;
}
export function globe(parent,material,x,y,z,radius){
  return mesh(parent,new THREE.SphereGeometry(radius,12,8),material,x,y,z);
}
export function pipe(parent,material,radius,...points){
  const path=new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point)));
  return mesh(parent,new THREE.TubeGeometry(path,points.length*4,radius,8,false),material,0,0,0);
}
export function wheel(parent,x,y,z,size,material=brass){
  const gear=group(parent,x,y,z);gear.scale.setScalar(size);
  ring(gear,material,0,0,0,.83,.105).rotation.x=0;
  drum(gear,copper,0,0,0,.3,.24).rotation.x=Math.PI/2;
  drum(gear,material,0,0,.14,.15,.12,.15,6).rotation.x=Math.PI/2;
  for(let tooth=0;tooth<14;tooth++){
    const angle=turn*tooth/14;
    block(gear,material,.93*Math.cos(angle),.93*Math.sin(angle),0,.24,.2,.16).rotation.z=angle;
    if(tooth%2===0) block(gear,material,.48*Math.cos(angle),.48*Math.sin(angle),0,.69,.125,.14).rotation.z=angle;
  }
  return mergeStatic(gear,{cast:false});
}
