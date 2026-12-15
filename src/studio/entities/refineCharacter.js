import * as THREE from 'three';

// 在静态建模阶段映射网格及关节，动作依旧围绕映射后的关节转动。
function reshape(yaw, built, map) {
  yaw.updateMatrixWorld(true);
  const snapshots = [];
  const excluded = new Set([built.staff, built.hat]);
  function walk(node) {
    if (excluded.has(node)) return;
    snapshots.push({ node, matrix: node.matrixWorld.clone(), origin: node.getWorldPosition(new THREE.Vector3()) });
    for (const child of node.children) walk(child);
  }
  walk(yaw);
  const worldToYaw = yaw.matrixWorld.clone().invert();
  const toWorld = yaw.matrixWorld.clone();
  const mapped = p => map(p.applyMatrix4(worldToYaw)).applyMatrix4(toWorld);
  // 先更新关节，再把原有网格烘焙到新局部坐标。
  for (const s of snapshots) {
    if (s.node === yaw) continue;
    const target = mapped(s.origin.clone());
    s.node.parent.updateWorldMatrix(true, false);
    s.node.position.copy(s.node.parent.worldToLocal(target));
    s.node.updateWorldMatrix(false, false);
  }
  for (const s of snapshots) {
    if (!s.node.isMesh) continue;
    const g = s.node.geometry.clone();
    const pos = g.attributes.position;
    const inverse = s.node.matrixWorld.clone().invert();
    const p = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(s.matrix);
      mapped(p).applyMatrix4(inverse);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals(); g.computeBoundingSphere();
    s.node.geometry = g;
  }
}

function material(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: .62, ...extra });
}
function tube(rig, joint, points, radius, mat) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const geometry = new THREE.TubeGeometry(curve, 18, radius, 12, false);
  const indices = Array.from(geometry.index.array);
  // 两端扇形封口，避免侧面与动作中露出管道内壁。
  for (let j=1;j<11;j++) { indices.push(0,j+1,j); const end=18*13; indices.push(end,end+j,end+j+1); }
  geometry.setIndex(indices);
  const m = rig.add(joint, geometry, mat);
  m.name = 'reference_connected_arm';
  return m;
}
function bobHair(rig) {
  const vertices=[], indices=[];
  const n=48, rows=20;
  for(let j=0;j<=rows;j++) for(let i=0;i<=n;i++) {
    const a=i/n*Math.PI*2, v=j/rows;
    const front=Math.max(0,Math.cos(a));
    const side=Math.sin(a);
    const bottom=.37+Math.pow(front,2)*(.55+.15*side);
    const y=THREE.MathUtils.lerp(1.125,bottom,v);
    const cap=Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,(y-.79)/.335),2)));
    const radius=(.395+Math.max(0,.7-y)*.025)*cap;
    const part=Math.exp(-Math.pow((Math.sin(a)*radius-.09)/.025,2))*Math.max(0,(y-.94)/.18);
    vertices.push(Math.sin(a)*radius-.012,y-part*.017,Math.cos(a)*radius*.99-.015);
  }
  for(let j=0;j<rows;j++) for(let i=0;i<n;i++) {
    const a=j*(n+1)+i,b=a+n+1; indices.push(a,b,a+1,b,b+1,a+1);
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3)); g.setIndex(indices);g.computeVertexNormals();
  return rig.add(rig.head,g,material('#34271f',{roughness:.39,side:THREE.DoubleSide}));
}

export function refineCharacter(look, yaw, built, options = {}) {
  yaw.userData.referenceRevision = 3;
  if (!built.rig?.spine) return;
  const {rig}=built;
  look=({loopy:'lubi',ggbond:'zhuzhuxia',kobe:'laoda'})[look]??look;
  if(look==='doubao') {
    // 发壳、刘海、耳侧发缕在头关节直属层；去掉旧壳的锯齿交叠。
    const oldHair=rig.head.children.filter(n=>n.isMesh && (n.material===built._mats?.hat));
    for(const m of oldHair) rig.head.remove(m);
    reshape(yaw,built,p=>{if(p.y<.38)p.y*=1.14;else p.y+=.053;return p;});
    bobHair(rig);
    built.hat.visible=false;
    for(const eye of built.eyes) eye.group.scale.multiplyScalar(1.13);
    const nose=rig.add(rig.head,new THREE.SphereGeometry(.026,16,12),material('#f5cebd'),0,.66,.365);
    nose.scale.set(.8,.72,.68);
  } else if(look==='nailong') {
    reshape(yaw,built,p=>{
      const neck=THREE.MathUtils.smoothstep(p.y,.68,1.02);
      p.x*=1.06+neck*.3;
      p.z*=1.06+neck*.18;
      p.y=p.y<.26?p.y*1.28:p.y+.073;
      return p;
    });
    const yellow=material('#f6c83f');
    tube(rig,rig.armL,[[-.27,.74,.02],[-.39,.60,.13],[-.36,.50,.24]],.085,yellow);
    tube(rig,rig.armR,[[.27,.74,.02],[.42,.63,.10],[.54,.51,.16]],.082,yellow);
    for(const joint of [rig.legL,rig.legR]) for(const mesh of joint.children) if(mesh.isMesh && mesh.geometry.type==='LatheGeometry') mesh.scale.x*=1.2;
  } else if(look==='nailong_baby') {
    reshape(yaw,built,p=>{p.x*=1+Math.exp(-Math.pow((p.y-.91)/.18,2))*.14;p.z*=1.035;return p;});
    for(const eye of built.eyes)eye.group.scale.multiplyScalar(1.05);
    built.hat.visible=false;
  } else if(look==='xuewang') {
    reshape(yaw,built,p=>{if(p.y>.65){p.x*=1.08;p.y=.65+(p.y-.65)*.96;}return p;});
    built.hat.position.y-=.015;
    for(const eye of built.eyes)eye.group.scale.multiplyScalar(1.12);
    for(const n of rig.cape.children)if(n.isMesh){n.material.color.set('#ed254c');n.scale.x=1.05;}
  } else if(look==='xuewang_ball') {
    reshape(yaw,built,p=>{p.x*=1.07;p.y*=.98;return p;});
    // 前胸披肩交叠：两道厚实圆弧，后摆保留独立cape关节。
    const red=material('#e52231');
    tube(rig,rig.cape,[[-.43,.49,.13],[-.27,.40,.36],[-.02,.39,.435],[.30,.46,.31],[.43,.50,.08]],.042,red);
    built.hat.position.y-=.018;
  } else if(look==='lubi') {
    reshape(yaw,built,p=>{p.x*=1.06;p.y=p.y<.28?p.y*.92:p.y-.022;return p;});
    const pink=material('#f49bb9');
    tube(rig,rig.armL,[[-.32,.70,.02],[-.44,.54,.06],[-.43,.39,.08]],.081,pink);
    tube(rig,rig.armR,[[.32,.70,.02],[.46,.57,.10],[.54,.46,.16]],.08,pink);
    // 顶点色扩大奶白腹部，维持柔和过渡。
    const body=rig.spine.children.find(n=>n.isMesh&&n.geometry.parameters?.radius===.42);
    if(body){const pos=body.geometry.attributes.position,col=body.geometry.attributes.color;
      const c=new THREE.Color(),cream=new THREE.Color('#fff1ef');
      for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
        if(z>.12){const d=Math.hypot(x/.27,(y+.24)/.19);const w=1-THREE.MathUtils.smoothstep(d,.68,1.18);c.fromBufferAttribute(col,i).lerp(cream,w);col.setXYZ(i,c.r,c.g,c.b);}}
      col.needsUpdate=true;}
    const nose=rig.spine.children.find(n=>n.isMesh&&n.material===built._mats?.face);if(nose)nose.scale.multiplyScalar(1.2);
  } else if(look==='zhuzhuxia') {
    reshape(yaw,built,p=>{p.x*=p.y>.5?1.12:1.05;p.z*=1.05;return p;});
    built.hat.scale.x*=1.12; built.hat.scale.z*=1.06;
    for(const eye of built.eyes)eye.group.scale.multiplyScalar(1.1);
    const red=material(options.palette?.robe??'#d82522');
    tube(rig,rig.armL,[[-.32,.64,0],[-.43,.54,.045],[-.45,.43,.08]],.083,red);
    tube(rig,rig.armR,[[.32,.64,0],[.47,.55,.1],[.55,.47,.16]],.08,red);
  } else if(look==='laoda') {
    reshape(yaw,built,p=>{
      const torso=THREE.MathUtils.smoothstep(p.y,.29,.4)*(1-THREE.MathUtils.smoothstep(p.y,.76,.88));
      p.x*=1-torso*.17;
      if(p.y>.86){p.x*=.95;p.y=.86+(p.y-.86)*1.09;}return p;
    });
    for(const eye of built.eyes)eye.group.scale.set(.83,.66,.85);
    built.hat.position.y+=.04;
    // 本地绘制球衣字样，不依赖外部纹理或参考图贴脸。
    if(typeof document!=='undefined') {
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
      const ctx=canvas.getContext('2d');ctx.fillStyle=options.palette?.robeTrim??'#5e2899';ctx.font='italic bold 86px Georgia';ctx.textAlign='center';ctx.fillText('LAKERS',256,97);
      const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
      const mesh=rig.add(rig.spine,new THREE.PlaneGeometry(.27,.067),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:THREE.DoubleSide}),0,.755,.218);
      mesh.name='jersey_wordmark';
    }
  }
  // 装饰开关只影响原包中新增的游戏配饰，不影响雪王冠、猪耳和露比呆毛。
  if(options.accessories===false && ['nailong','laoda'].includes(look))built.hat.visible=false;
}
