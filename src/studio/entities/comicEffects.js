import {Color,Group,Mesh,SphereGeometry,MeshBasicMaterial,MathUtils} from 'three';

export function bindComicEffects(model,family,span,mouthY){
  const head=model.rig.head;
  const {worldOrigin,faceSurface}=head.userData;
  const eyeY=model.eyes[0].group.userData.worldOrigin[1];
  const effects=new Group();effects.name='comicEffects';effects.visible=false;
  effects.position.fromArray(worldOrigin).negate();head.add(effects);
  const tint=new Color(),colors=new Map(),painted=new Map();
  const stone=new Color('#8b90a5'),flushed=new Color('#ff3820');
  let colored=false;
  const sphere=new SphereGeometry(1,12,8);
  function bubble(color){
    const part=new Mesh(sphere,new MeshBasicMaterial({color}));
    effects.add(part);return part;
  }
  const nose=bubble('#ef153f'),glint=bubble('#ffe6e0'),strand=bubble('#168eeb'),drop=bubble('#51d6ff');
  const clouds=Array.from({length:8},(_,index)=>bubble(index%2?'#fffefa':'#d1deef'));
  const sparks=Array.from({length:6},()=>bubble('#ff8b17'));
  const bump={spring:.061,armor:.061,xuewang:.125,xuewang_ball:.127,lubi:.05,zhuzhuxia:.064,dario:.045,maodie:.022}[family]??.01;
  function select(mode){
    if(colored){
      for(const [color,{rest}] of colors)color.copy(rest);
      for(const [material,vertexColors] of painted){material.vertexColors=vertexColors;material.needsUpdate=true}
      colored=false;
    }
    effects.visible=['clown','drool','explode','rage'].includes(mode);
    for(const part of effects.children)part.visible=false;
    if((mode==='rage'||mode==='stone')&&!colors.size){
      model.rig.hips.traverse(node=>{
        const color=node.material?.color;
        if(!node.isMesh||!color||node.material.isMeshBasicMaterial)return;
        if(!colors.has(color))colors.set(color,{rest:color.clone(),onHead:false});
        if(node.material.vertexColors)painted.set(node.material,true);
      });
      head.traverse(node=>{const entry=colors.get(node.material?.color);if(entry)entry.onHead=true});
      if(model.rig.bendNeck)for(const part of model.rig.spine.children){
        const entry=colors.get(part.material?.color);if(entry)entry.onHead=true;
      }
    }
  }
  function pose(mode,{phase,accent,energy,opening}){
    if(mode==='rage'||mode==='stone'){
      const petrified=mode==='stone';
      tint.copy(petrified?stone:flushed);
      const mix=accent*(petrified?.94:Math.min(.73,.59*energy));
      for(const [color,{rest,onHead}] of colors)color.copy(rest).lerp(tint,mix*(petrified||onHead?1:.13));
      for(const material of painted.keys()){
        const retain=!(petrified&&accent>.83);
        if(material.vertexColors!==retain){material.vertexColors=retain;material.needsUpdate=true}
      }
      colored=true;
    }
    if(!effects.visible)return;
    if(mode==='clown'){
      const radius=span*.42*accent*(.78+.26*opening),height=mouthY+(eyeY-mouthY)*.53;
      const forward=faceSurface(0,height)+bump;
      nose.visible=glint.visible=radius>.001;
      nose.position.set(0,height,forward);nose.scale.setScalar(radius);
      glint.position.set(-.29*radius,height+.42*radius,forward+.81*radius);glint.scale.setScalar(.18*radius);
    }else if(mode==='drool'){
      const slip=MathUtils.smoothstep(phase,.17,.695)*(1-MathUtils.smoothstep(phase,.73,.8));
      const length=span*.85*slip,across=span*.227,height=mouthY-.09*span,depth=faceSurface(across,height)+.014;
      strand.visible=drop.visible=length>.002;
      strand.position.set(across,height-length/2,depth);strand.scale.set(.056*span,length/2,.056*span);
      drop.position.set(across,height-length,depth);drop.scale.setScalar(span*.119*slip);
    }else{
      const burst=mode==='explode';
      for(const [index,cloud] of clouds.entries()){
        const side=index%2?1:-1,step=Math.floor(index/2);
        const elapsed=burst?(phase-.262-.014*step)/.5:((phase-.429-.027*step)%.203)/.203;
        cloud.visible=elapsed>0&&elapsed<1&&(burst||phase<.86);
        if(!cloud.visible)continue;
        const height=burst?eyeY+span*(1.15+1.42*elapsed+.32*(step%2)):mouthY+span*(.49-.64*elapsed+.13*(step%2));
        const across=side*span*(burst?(.23+.32*step)*Math.sqrt(elapsed):.27+1.32*elapsed);
        cloud.position.set(across,height,faceSurface(0,eyeY)+.06+bump*.56);
        cloud.scale.setScalar(span*(burst?.58:.257)*Math.sin(Math.PI*elapsed)**.67);
      }
      if(burst)for(const [index,spark] of sparks.entries()){
        const elapsed=(phase-.27)/.34,angle=(index-2.5)*.545;
        spark.visible=elapsed>0&&elapsed<1;
        if(!spark.visible)continue;
        const distance=(.85+1.48*elapsed)*span;
        spark.position.set(Math.sin(angle)*distance,eyeY+.7*span+Math.cos(angle)*distance,faceSurface(0,eyeY)+.094);
        spark.rotation.z=-angle;spark.scale.set(.092*span,.32*span,.091*span).multiplyScalar(Math.sin(Math.PI*elapsed));
      }
    }
  }
  return {select,pose};
}
