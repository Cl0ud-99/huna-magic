import {DynamicDrawUsage,MathUtils,Vector3} from 'three';

export function bindNeck(rig,body,base,top){
  const {geometry}=body,{position,normal}=geometry.attributes;
  const original=position.clone(),normals=normal.clone(),weights=new Float32Array(position.count);
  const pivot=rig.head.position.clone().sub(body.position);
  const point=new Vector3(),target=new Vector3();
  for(let index=0;index<weights.length;index++)weights[index]=MathUtils.smoothstep(position.getY(index),base,top);
  position.setUsage(DynamicDrawUsage);
  let bent=false;
  rig.bendNeck=()=>{
    const head=rig.head;
    if(head.quaternion.w===1&&head.position.y===rig.rest.head.pos[1]){
      if(!bent)return;
      position.copyArray(original.array);normal.copyArray(normals.array);bent=false;
    }else{
      for(let index=0;index<weights.length;index++){
        if(!weights[index])continue;
        point.fromBufferAttribute(original,index);
        target.copy(point).sub(pivot).applyQuaternion(head.quaternion).add(head.position).sub(body.position);
        point.lerp(target,weights[index]);
        position.setXYZ(index,point.x,point.y,point.z);
      }
      geometry.computeVertexNormals();bent=true;
    }
    position.needsUpdate=normal.needsUpdate=true;
    geometry.computeBoundingSphere();
  };
}
