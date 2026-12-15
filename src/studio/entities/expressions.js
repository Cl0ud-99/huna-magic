import * as THREE from 'three';
import {bindEmoji,emojiExpressions} from './emoji.js';
import {expressionMotion} from './expressionMotion.js';
import {bindPerformance} from './performance.js';
import {bindComicEffects} from './comicEffects.js';

export const expressions={neutral:'常态',talk:'说话',smirk:'偷笑',laugh:'大笑',shock:'震惊',angry:'生气',sad:'委屈',deadpan:'无语',...emojiExpressions};
const faces={
  taffy:[.819,.103,.096,.181],gugugaga:[.823,.088,.08,.188],
  dario:[.888,.107,.043,.164],spring:[.581,.12,.042,.169],armor:[.712,.12,.042,.169],
  maodie:[.881,.083,.049,.157],anon:[.858,.125,.1,.204],doubao:[.534,.085,.062,.179],
  nailong:[1.187,.074,.034,.099],nailong_baby:[.732,.113,.066,.178],
  xuewang:[.722,.096,.064,.132],xuewang_ball:[.524,.096,.064,.172],
  lubi:[.56,.096,.037,.164],zhuzhuxia:[.555,.086,.085,.19],laoda:[1.111,.065,.014,.09]
};
const aliases={taffy_cat:'taffy',dario_xmas:'dario',anon_school:'anon',maodie_maid:'maodie'};
const poses={
  neutral:[1,0,1,0,0,0],talk:[1,0,1,.59,.34,.05],smirk:[.62,.06,1,.91,.1,.22],
  laugh:[0,0,1,1.08,.56,.27],shock:[1.14,0,.8,.41,.59,0],angry:[.76,.39,.88,.84,.19,-.21],
  sad:[.97,-.23,.97,.69,.13,-.23],deadpan:[.32,0,1,.56,.075,0],
  rofl:[1,0,1,1.45,.66,.47],dizzy:[1,0,1,.75,.29,-.03],plead:[1,0,1,.42,.12,-.17],scream:[1,0,1,.57,.81,0],
  love:[1,0,1,1.12,.48,.32],silly:[1,0,1,1.26,.48,.33],sob:[1,0,1,1.02,.66,-.25],knockout:[1,0,1,.91,.15,0],
  melt:[1,0,1,1.19,.125,.34],sus:[1,0,1,.71,.131,-.08],eyeroll:[1,0,1,.82,.105,-.128],clown:[1,0,1,1.4,.45,.47],
  woozy:[1,0,1,.91,.15,.043],explode:[1,0,1,.72,.73,.02],rage:[1,0,1,.85,.27,-.21],sly:[1,0,1,1.05,.19,.37],
  awkward:[1,0,1,1.13,.37,.032],rattle:[1,0,1,.93,.49,.03],drool:[1,0,1,.89,.39,.37],stone:[1,0,1,.86,.163,0]
};

export function bindFace(model,key){
  const family=aliases[key]??key;
  const original=[],eyes=model.eyes,head=eyes[0].group.parent;
  const [height,width,eyeHeight,span]=head.userData.expressionSize??faces[family];
  const {worldOrigin:origin,faceSurface:surface}=head.userData;
  const depth=surface(0,height),emoji=bindEmoji(head,eyes,family);
  const effects=bindComicEffects(model,family,span,height);
  model.rig.perform=bindPerformance(model,key);
  const grin=model.yaw.getObjectByName('laughFace');
  head.traverse(node=>{if(['restMouth','restBrow','smile'].includes(node.name))original.push(node)});
  const mouth=new THREE.Group();mouth.name='dialogueMouth';
  mouth.position.set(-origin[0],height-origin[1],depth-origin[2]);head.add(mouth);
  const mat=color=>new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide});
  const ink=mat(family.startsWith('xuewang')?'#203d90':family==='laoda'?'#31171c':'#462132');
  function add(parent,geometry,material){const mesh=new THREE.Mesh(geometry,material);parent.add(mesh);return mesh}
  const layers=[ink,mat('#fc7f89'),mat('#fff8df')].map((material,index)=>{
    const mesh=add(mouth,new THREE.PlaneGeometry(1,1,32,index===0?8:5),material);
    mesh.frustumCulled=false;return mesh;
  });
  const tearMat=mat('#56cefa');
  const controls=eyes.map(({group})=>{
    const side=Math.sign(group.position.x),anchor=new THREE.Group();
    anchor.position.copy(group.position);head.add(anchor);
    const unit=family==='nailong'?.03:span*.42;
    const curve=(points,radius)=>add(anchor,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point))),14,radius,7),ink);
    const brow=curve([[-unit,0,0],[0,unit*.16,0],[unit,0,0]],unit*.135);
    const closed=curve([[-unit,0,0],[0,unit*.37,0],[unit,0,0]],unit*.16);
    const tear=add(anchor,new THREE.SphereGeometry(1,12,10),tearMat);
    tear.scale.set(unit*.25,unit*.48,unit*.2);
    tear.position.set(side*unit*.61,-eyeHeight*.97,0);
    for(const mesh of [brow,closed,tear])mesh.userData.restDepth=mesh.geometry.attributes.position.clone();
    return {group,side,anchor,brow,closed,tear,tilt:group.rotation.z,unit};
  });
  const point=new THREE.Vector3();
  function fit(anchor,mesh){
    mesh.updateMatrix();
    const positions=mesh.geometry.attributes.position,source=mesh.userData.restDepth;
    for(let index=0;index<positions.count;index++){
      point.fromBufferAttribute(source,index).applyMatrix4(mesh.matrix).add(anchor.position);
      const target=surface(point.x+origin[0],point.y+origin[1])+.005;
      positions.setZ(index,source.getZ(index)+(target-anchor.position.z-origin[2])/mesh.scale.z);
    }
    positions.needsUpdate=true;
    mesh.geometry.computeBoundingSphere();
  }
  let selected='neutral',shown='',aperture=1,temporary=null,voiceMode=null,volume=0,lastOpening=-1;
  let animatedOpening=1,tongueSwing=0;
  const clock=model.rig.state;
  clock.energy=1;
  const verticalScale={nailong:.82,laoda:.81,xuewang_ball:.76,maodie:.8,zhuzhuxia:.79,anon:.9}[family]??1;
  function reshape(mode,open){
    const [,,,wide,tall,bend]=poses[mode];
    const tongue=['laugh','talk','shock','rofl','scream','love','silly','sob','knockout','clown','explode','rattle','drool'].includes(mode);
    const teeth=['laugh','angry','rofl','silly','sob','clown','awkward','rage'].includes(mode);
    const exaggerated=Object.hasOwn(emojiExpressions,mode);
    const stretch=exaggerated?verticalScale:1;
    for(const [layer,mesh] of layers.entries()){
      mesh.visible=layer===0||layer===1&&tongue||layer===2&&teeth;
      if(!mesh.visible)continue;
      const positions=mesh.geometry.attributes.position;
      for(let index=0;index<positions.count;index++){
        const fraction=(index%33)/16-1,edge=1-2*Math.floor(index/33)/mesh.geometry.parameters.heightSegments;
        const along=fraction*[1,.63,.87][layer];
        const spread=mode==='rofl'?.67+.31*open:mode==='scream'?.74+.26*open:1;
        let across=along*width*wide*spread;
        const half=tall*open*Math.sqrt(1-along**2);
        let center=bend*along*along*(mode==='rofl'?.5+.5*open:1);
        if(['smirk','silly','sly','sus'].includes(mode))center+=(mode==='sly'?.33:.18)*along;
        if(mode==='dizzy'||mode==='woozy')center+=.18*Math.sin(along*6.28);
        if(mode==='melt')center-=.34*open;
        if(mode==='rattle')center+=.126*Math.sin(along*11);
        if(mode==='knockout')center+=.15*along;
        const rounding=layer===1?Math.sqrt(1-fraction**2):layer===2?Math.sqrt(1-fraction**8):1;
        let offset=center+half*([0,-.55,.52][layer]+edge*[1,.32,.36][layer]*rounding);
        if(layer===2&&mode==='awkward')offset=center+edge*half*.72*rounding;
        if(layer===1&&(mode==='silly'||mode==='knockout')){
          const swing=mode==='silly'?tongueSwing:.09;
          across=(.26+.38*fraction+swing*(.5-.5*edge))*width;
          offset=-.39*open+.42*edge*Math.sqrt(1-fraction**2)+swing*fraction;
        }
        offset*=width*stretch;
        const forward=surface(across,height+offset)-depth+.006+layer*.004;
        positions.setXYZ(index,across,offset,forward);
      }
      positions.needsUpdate=true;
    }
  }
  function refresh(){
    const urgent=temporary&&temporary!=='angry';
    const mood=Object.hasOwn(emojiExpressions,selected)?selected:voiceMode;
    const mode=urgent?temporary:model.rig.state.laugh>0?'laugh':mood??temporary??selected;
    const resting=mode==='neutral',signature=mode==='laugh'&&grin,comic=Object.hasOwn(emojiExpressions,mode);
    if(shown!==mode){
      shown=mode;
      emoji.select(mode);effects.select(mode);animatedOpening=1;tongueSwing=0;clock.expressionStart=clock.time;
      if(grin)grin.visible=!!signature;
      for(const node of original)node.visible=resting||node.name==='restBrow'&&mode==='talk';
      mouth.visible=!resting&&!signature;
      lastOpening=-1;
      const [squint,tilt,scale]=poses[mode];
      for(const {group,side,anchor,brow,closed,tear,tilt:base,unit} of controls){
        group.visible=!comic&&mode!=='laugh';group.rotation.z=resting||mode==='talk'?base:tilt*side;
        group.scale.set(scale,squint*(mode==='smirk'&&side===1?.43:1),1);
        anchor.visible=!comic&&!resting&&!signature&&mode!=='talk';
        if(!anchor.visible)continue;
        closed.visible=mode==='laugh';tear.visible=mode==='sad';
        brow.visible=mode!=='laugh';
        brow.position.set(0,eyeHeight*(mode==='shock'?1.48:mode==='deadpan'?.66:1.05)+unit*.2,0);
        brow.rotation.z=side*(mode==='angry'?.46:mode==='sad'?-.42:mode==='smirk'&&side===1?.3:0);
        if(family==='dario')brow.position.y+=.044;
        if(family==='nailong'){brow.position.x=-side*.024;brow.position.y=.027}
        for(const mesh of [brow,closed,tear])if(mesh.visible)fit(anchor,mesh);
      }
    }
    if(!mouth.visible)return;
    const vocal=voiceMode&&!urgent;
    const opening=comic?(vocal?.64+.36*volume:animatedOpening):mode==='talk'?(vocal?volume:aperture):vocal?(mode==='laugh'?.66+.33*volume:.94+.52*volume):animatedOpening;
    if(mode==='silly'||Math.abs(opening-lastOpening)>.012){reshape(mode,opening);lastOpening=opening}
  }
  model.face={look:key,span,anchor:mouth,get mode(){return shown},get selected(){return selected},refresh,
    animate(progress){
      if(shown==='neutral')return;
      const motion=expressionMotion(model.rig,key,family,shown,clock.time-clock.expressionStart,progress);
      if(shown==='silly')tongueSwing=.26*Math.sin(motion.phase*Math.PI*6-.97);
      emoji.pose(motion);effects.pose(shown,motion);animatedOpening=motion.opening;refresh();return motion;
    },
    voice(mode,level=0){voiceMode=mode;volume=level;refresh()},
    react(mode){if(temporary!==mode){temporary=mode;refresh()}},
    speak(value){aperture=THREE.MathUtils.clamp(value,.07,1.45);refresh()}};
  model.setExpression=mode=>{
    if(!Object.hasOwn(poses,mode))throw new RangeError(`未知表情 ${mode}`);
    selected=mode;temporary=null;voiceMode=null;clock.laugh=0;clock.expressionStart=clock.time;refresh();
  };
  if(grin)model.setLaugh=duration=>{model.rig.state.laugh=Math.max(0,duration);refresh()};
  refresh();
}
