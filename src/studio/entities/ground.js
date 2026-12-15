import {Matrix4,Vector3} from 'three';

export function bindGround(model){
  const matrices=[new Matrix4()],inverse=new Matrix4(),correction=new Vector3();
  let lowest;
  function measure(node,depth){
    if(!node.visible)return;
    const matrix=matrices[depth]??=new Matrix4();
    if(node.matrixAutoUpdate)node.updateMatrix();
    matrix.multiplyMatrices(matrices[depth-1],node.matrix);
    if(node===model.yaw)inverse.copy(matrix).invert();
    if(node.isMesh){
      const vertices=node.geometry.attributes.position.array;
      const transform=matrix.elements;
      for(let index=0;index<vertices.length;index+=3){
        const height=transform[1]*vertices[index]+transform[5]*vertices[index+1]+transform[9]*vertices[index+2]+transform[13];
        if(height<lowest)lowest=height;
      }
    }
    for(const child of node.children)measure(child,depth+1);
  }
  model.rig.ground=()=>{
    lowest=Infinity;
    measure(model.tilt,1);
    const {hips,state}=model.rig;
    if(!Number.isFinite(lowest)||lowest>0&&state.action!=='down'&&state.action!=='idle')return;
    correction.setFromMatrixColumn(inverse,1).multiplyScalar(-lowest);
    hips.position.add(correction);
  };
}
