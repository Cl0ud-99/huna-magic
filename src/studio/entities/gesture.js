import * as THREE from 'three';
import {poseWeapon} from './weaponMotion.js';
import {bindHold} from './holds.js';

const profiles={
  fizz:         {grip:[.54,.59,.29], elbow:.48, lean:.21, wind:.86, snap:.44, recoil:.39, reach:.47, swing:.39},
  postcoon:     {grip:[.255,.39,.355], elbow:.56, lean:.11, wind:.63, snap:.49, recoil:.23, reach:.31, swing:.44},
  melon:        {grip:[.59,.43,.24], elbow:.42, lean:.17, wind:.75, snap:.61, recoil:.33, reach:.25, swing:.29},
  berry:        {grip:[.53,.48,.24], elbow:.45, lean:.34, wind:.91, snap:.5, recoil:.36, reach:.24, swing:.49},
  chili:        {grip:[.39,.51,.33], elbow:.6,  lean:.11, wind:.88, snap:.47, recoil:.27, reach:.42, swing:.42},
  leopard:      {grip:[.57,.61,.28], elbow:.54, lean:.16, wind:.57, snap:.52, recoil:.21, reach:.32, swing:.35},
  digger:       {grip:[.59,.49,.23], elbow:.47, lean:.19, wind:.77, snap:.55, recoil:.36, reach:.4,  swing:.24, brace:[-.199,-.151,.025]},
  taffy:        {grip:[.55,.52,.25], elbow:.42, lean:.36, wind:.73, snap:.49, recoil:.31, reach:.23, swing:.46, brace:[-.235,-.074,-.032]},
  taffy_cat:    {grip:[.57,.58,.28], elbow:.52, lean:.24, wind:.96, snap:.56, recoil:.23, reach:.31, swing:.33},
  gugugaga:     {grip:[.46,.49,.23], elbow:.46, lean:.44, wind:.71, snap:.56, recoil:.33, reach:.23, swing:.51},
  dario:        {grip:[.51,.65,.23], elbow:.53, lean:.18, wind:.48, snap:.48, recoil:.19, reach:.35, swing:.24},
  dario_xmas:   {grip:[.53,.61,.23], elbow:.59, lean:.15, wind:.65, snap:.5, recoil:.23, reach:.38, swing:.34, brace:[-.238,-.14,.023]},
  spring:       {grip:[.59,.51,.26], elbow:.44, lean:.08, wind:.83, snap:.53, recoil:.27, reach:.21, swing:.46},
  armor:        {grip:[.65,.54,.29], elbow:.51, lean:.06, wind:.62, snap:.57, recoil:.19, reach:.29, swing:.26},
  maodie:       {grip:[.50,.48,.29], elbow:.56, lean:.38, wind:.95, snap:.49, recoil:.38, reach:.27, swing:.48},
  maodie_maid:  {grip:[.52,.59,.24], elbow:.45, lean:.19, wind:.45, snap:.57, recoil:.18, reach:.16, swing:.33},
  anon:         {grip:[.57,.61,.28], elbow:.42, lean:.12, wind:.82, snap:.55, recoil:.35, reach:.19, swing:.54},
  anon_school:  {grip:[.26,.51,.46], elbow:.57, lean:.23, wind:.39, snap:.46, recoil:.14, reach:.35, swing:.21},
  doubao:       {grip:[.53,.46,.23], elbow:.47, lean:.28, wind:.89, snap:.53, recoil:.32, reach:.27, swing:.51},
  nailong:      {grip:[.60,.67,.29], elbow:.58, lean:.22, wind:.68, snap:.59, recoil:.27, reach:.44, swing:.43},
  nailong_baby: {grip:[.49,.43,.19], elbow:.40, lean:.52, wind:1.09,snap:.60, recoil:.44, reach:.20, swing:.60},
  xuewang:      {grip:[.48,.55,.22], elbow:.51, lean:.14, wind:.55, snap:.47, recoil:.16, reach:.23, swing:.26},
  xuewang_ball: {grip:[.56,.39,.22], elbow:.38, lean:.44, wind:.98, snap:.56, recoil:.42, reach:.19, swing:.59},
  lubi:         {grip:[.57,.43,.25], elbow:.52, lean:.32, wind:.73, snap:.61, recoil:.28, reach:.24, swing:.39},
  zhuzhuxia:    {grip:[.58,.52,.23], elbow:.46, lean:.23, wind:.67, snap:.44, recoil:.24, reach:.39, swing:.32},
  laoda:        {grip:[.57,.84,.31], elbow:.54, lean:.36, wind:.84, snap:.54, recoil:.20, reach:.54, swing:.38, brace:[-.244,-.039,.017]}
};

const vector=values=>new THREE.Vector3(...values);
const smooth=THREE.MathUtils.smoothstep;

export function register(rig,name,joint){
  rig.joints[name]=joint;
  rig.rest[name]={pos:joint.position.toArray(),rot:joint.rotation.toArray(),scale:joint.scale.toArray()};
}

function bindArm(rig,side,profile,capLimit){
  const shoulder=rig['arm'+side],hand=rig['hand'+side];
  const origin=vector(shoulder.userData.worldOrigin),rest=hand.position.clone();
  const bend=vector(hand.userData.bend).sub(origin);
  const elbow=new THREE.Group();
  elbow.name='rig_elbow'+side;
  elbow.position.copy(bend);
  shoulder.add(elbow);
  register(rig,'elbow'+side,elbow);
  const geometry=shoulder.getObjectByName('arm').geometry;
  const positions=geometry.attributes.position,source=positions.clone();
  positions.setUsage(THREE.DynamicDrawUsage);
  const upper=new THREE.Vector3(),lower=new THREE.Vector3(),point=new THREE.Vector3(),offset=new THREE.Vector3();
  const bindUpper=bend.clone().normalize(),bindLower=rest.clone().sub(bend).normalize();
  const shoulderTurn=new THREE.Quaternion(),forearmTurn=new THREE.Quaternion();
  const band=shoulder.getObjectByName('forearmBand');
  const trim=shoulder.getObjectByName('wristTrim');
  const trimDistance=trim?.position.distanceTo(rest);
  if(trim)register(rig,'wristTrim'+side,trim);
  const split=bend.length()/(bend.length()+rest.distanceTo(bend));
  const sign=side==='R'?1:-1;
  const target=new THREE.Vector3();
  function reset(){
    positions.copyArray(source.array);
    positions.needsUpdate=true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    if(band){band.position.set(sign*.522,.943,.016).sub(origin);band.quaternion.identity();band.scale.x=1}
  }
  function pose(destination,flex){
    shoulder.quaternion.identity();
    target.copy(destination).sub(origin);
    hand.position.copy(target);
    elbow.position.copy(target).multiplyScalar(profile.elbow);
    elbow.position.x+=sign*(.048+flex*.07);
    elbow.position.y-=.055+flex*.075;
    elbow.position.z-=.062+flex*.08;
    upper.copy(elbow.position).normalize();
    lower.subVectors(target,elbow.position).normalize();
    const upperLength=bend.length(),lowerLength=rest.distanceTo(bend);
    const upperStretch=elbow.position.length()/upperLength-1;
    const lowerStretch=target.distanceTo(elbow.position)/lowerLength-1;
    shoulderTurn.setFromUnitVectors(bindUpper,upper);
    forearmTurn.setFromUnitVectors(bindLower,lower);
    elbow.quaternion.copy(forearmTurn);
    if(trim){
      trim.position.copy(target).addScaledVector(lower,-Math.min(trimDistance,.68*elbow.position.distanceTo(target)));
      trim.quaternion.setFromUnitVectors(point.set(0,0,1),lower);
    }
    if(band){
      band.position.copy(elbow.position).lerp(target,.5);
      band.quaternion.setFromUnitVectors(point.set(sign,0,0),lower);
      band.scale.x=target.distanceTo(elbow.position)/(side==='R'?.30:.52);
    }
    for(let index=0;index<positions.count;index++){
      const along=Math.floor(index/14)/24;
      const weight=smooth(along,split-.14,split+.14);
      point.fromBufferAttribute(source,index).sub(origin);
      offset.copy(point).sub(bend).applyQuaternion(forearmTurn).add(elbow.position);
      const alongUpper=Math.max(0,point.dot(bindUpper));
      point.applyQuaternion(shoulderTurn).addScaledVector(upper,upperStretch*alongUpper);
      const distance=offset.sub(elbow.position).dot(lower);
      const cap=Math.max(0,distance-lowerLength);
      offset.add(elbow.position).addScaledVector(lower,Math.min(distance,lowerLength)*lowerStretch-Math.max(0,cap-capLimit));
      point.lerp(offset,weight).add(origin);
      positions.setXYZ(index,point.x,point.y,point.z);
    }
    positions.needsUpdate=true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }
  return {pose,reset};
}

export function bindGesture(model,key){
  const {rig,staff,yaw}=model,profile=profiles[key];
  if(!profile)return;
  const tails=['scarfLong','scarfShort'].map(name=>yaw.getObjectByName(name)).filter(Boolean);
  for(const tail of tails)register(rig,tail.name,tail);
  const capLimit={spring:.059,armor:.059,taffy:.042,taffy_cat:.042,dario:.042,dario_xmas:.042,maodie_maid:.039,anon_school:.045,laoda:.034}[key]??Infinity;
  const foldsHands=key.startsWith('taffy')||key.startsWith('anon');
  const equipped=staff.visible;
  const arms=equipped||foldsHands?[bindArm(rig,'R',profile,capLimit),bindArm(rig,'L',profile,capLimit)]:null;
  const freeRight=vector(rig.handR.userData.worldOrigin),cover=new THREE.Vector3();
  const spineOrigin=vector(rig.spine.userData.worldOrigin),headOrigin=vector(rig.head.userData.worldOrigin);
  let folded=false;
  const grip=vector(profile.grip),free=vector(rig.handL.userData.worldOrigin);
  const weapon=staff.children[0];
  register(rig,'weapon',weapon);
  weapon.traverse(node=>{
    if(node!==weapon&&node.name)register(rig,node.name,node);
  });
  const {snapFinger:finger,snapThumb:thumb,wristCuff:cuff,foamHandle,neckGrip}=rig.joints;
  const support=foamHandle??neckGrip;
  const brace=profile.brace&&vector(profile.brace);
  const vertical=new THREE.Vector3(0,1,0),forearm=new THREE.Vector3(),inverse=new THREE.Quaternion();
  const axis=new THREE.Vector3(),tangent=new THREE.Vector3(),turn=new THREE.Quaternion();
  const right=new THREE.Vector3(),left=new THREE.Vector3();
  function offhandPoint(local){
    return cover.copy(local).multiply(weapon.scale).applyQuaternion(weapon.quaternion).add(weapon.position)
      .applyQuaternion(staff.quaternion).applyQuaternion(rig.handR.quaternion).add(right);
  }
  function bringHandsIn(hug){
    if(key.startsWith('taffy')){
      cover.set(-.058,.79,.423).sub(headOrigin).applyQuaternion(rig.head.quaternion).add(rig.head.position).add(spineOrigin);
      left.lerp(cover,hug);
      if(!equipped)right.lerp(cover.set(.145,.572,.32),hug);
    }else{
      const depth=key==='anon'?.416:.277;
      left.lerp(cover.set(-.112,.484,depth),hug);
      if(!equipped)right.lerp(cover.set(.112,.46,depth),hug);
    }
  }
  const {wind,snap,recoil,reach,swing,lean}=profile;
  const sampleHold=bindHold(rig,key,.36+.32*swing);
  function alignGrip(){
    axis.copy(vertical).applyQuaternion(staff.quaternion).applyQuaternion(rig.handR.quaternion);
    forearm.subVectors(rig.handR.position,rig.joints.elbowR.position).normalize();
    const alignment=axis.dot(forearm);
    if(Math.abs(alignment)>.5){
      tangent.copy(axis).addScaledVector(forearm,-alignment);
      const outward=Math.max(0,.14-tangent.x)*smooth(Math.abs(alignment),.5,.75);
      tangent.x+=outward;
      tangent.addScaledVector(forearm,-outward*forearm.x).normalize();
      tangent.multiplyScalar(Math.sqrt(.75)).addScaledVector(forearm,.5*Math.sign(alignment));
      turn.setFromUnitVectors(axis,tangent);
      rig.handR.quaternion.premultiply(turn);
    }
  }
  rig.gesture={reset(){arms?.forEach(arm=>arm.reset());folded=false},pose(progress,motion,options={}){
    const {action,actionTime,time}=rig.state;
    const fraction=duration=>progress??((actionTime/duration)%1);
    const phase=progress!=null?progress*2*Math.PI:action==='run'?actionTime*10.5:action==='victory'?actionTime*7.5:time*2.2;
    const run=action==='run'?Math.sin(phase):0;
    const idle=action==='idle'?Math.sin(phase):0;
    const cheer=action==='victory'?Math.abs(Math.sin(phase)):0;
    const leap=action==='jump'?Math.sin(Math.PI*THREE.MathUtils.clamp((fraction(.92)-.16)/.7,0,1)):0;
    const hit=action==='hit'?Math.sin(Math.PI*Math.min(1,progress??actionTime/.55)):0;
    const down=action==='down'?smooth(progress??actionTime/.65,0,.75):0;
    const cast=action==='cast'?fraction(.85):0;
    const raise=smooth(cast,0,snap-.12)*(1-smooth(cast,snap-.08,snap+.05));
    const thrust=smooth(cast,snap-.095,snap+.05)*(1-smooth(cast,snap+.08,.97));
    const kick=Math.sin(Math.PI*smooth(cast,snap+.04,1));
    const wave=action==='victory'?Math.sin(phase):0;
    for(const [index,tail] of tails.entries()){
      tail.rotation.z=(.12*Math.sin(phase-index*.7)*(action==='idle'?.45:action==='run'?1:0)-.7*Math.abs(run)-.64*thrust-.44*leap+.15*raise-.35*cheer)*(index?.58:1);
      tail.rotation.x=-.18*(cheer+hit+kick+Math.abs(run));
    }
    const hug=foldsHands&&action==='idle'&&motion?.laugh;
    if(!equipped){
      if(!hug){if(folded)this.reset();return}
      left.copy(free);right.copy(freeRight);
      bringHandsIn(hug);folded=true;
      arms[0].pose(right,.35*hug);arms[1].pose(left,.53*hug);return;
    }
    const lift=action==='victory'?.31+.17*cheer:.24*leap+.18*hit;
    const fold=wind*raise+.45*hit+.34*cheer;
    const strength=action==='idle'?1:action==='run'?.48:action==='cast'?.52-.46*smooth(cast,.06,.37)*(1-smooth(cast,.74,1)):
      action==='down'?.39*(1-down):action==='hit'?.45*(1-hit):action==='jump'?.44-.23*leap:.26;
    const {hand,wrist,relax,show,ready}=sampleHold(progress,options,strength);
    rig.spine.rotation.z+=recoil*(.62*raise-.83*thrust+.57*kick)+run*swing*.22;
    rig.spine.rotation.y-=.44*thrust;
    rig.spine.rotation.x+=recoil*(.43*raise-.75*kick);
    if(rig.meta.hasSeparateHead)rig.head.rotation.z+=recoil*(.46*raise+.48*thrust-.6*kick)+.095*wave;
    poseWeapon(key,rig.joints,{phase,cast,raise,thrust,kick,run,idle,cheer,relax,show,ready});
    right.copy(grip).add(hand);
    if(support){
      const {handR,armR,armL}=rig.joints;
      const bounce=.018*idle+.034*Math.abs(run)+.065*cheer;
      right.y+=bounce+.048*raise+.039*leap+.022*hit;
      right.z+=.032*run+.13*thrust+.055*down;
      armR.position.fromArray(rig.rest.armR.pos);
      armL.position.fromArray(rig.rest.armL.pos);
      const turnIn=foamHandle ? .35 : .06;
      handR.rotation.set(wrist.x,turnIn+wrist.y+.09*run+.21*thrust-.16*raise,
        -lean+wrist.z-.13*raise+.07*thrust-.13*cheer+.08*run-.025*idle,'YXZ');
      staff.rotation.set(0,0,0);
      if(neckGrip)right.addScaledVector(axis.copy(vertical).applyQuaternion(handR.quaternion),-weapon.position.y);
      arms[0].pose(right,.55+.28*raise+.15*ready-.11*relax);
      alignGrip();
      arms[1].pose(offhandPoint(support.position),.46+.14*cheer+.23*show-.12*relax);
      rig.handL.quaternion.copy(handR.quaternion);
      return;
    }
    right.x+=.085*raise+.085*thrust+.065*Math.abs(run)+.15*down+.06*wave;
    right.y+=lift+.23*fold+(.14+.29*recoil)*thrust+.12*run*swing+.028*idle-.06*down;
    right.z+=.12*run-.19*raise+reach*thrust+.09*hit+.08*down;
    left.copy(free);
    left.x-=.07+.18*raise+.11*thrust+.22*down+.26*lift+.12*Math.abs(run);
    left.y+=lift+.12*raise+.14*thrust+.055*run-.02*idle+.14*down;
    left.z+=.03-.15*run+.11*raise-.21*thrust+.12*down;
    left.x+=.063*relax-.102*show+.093*ready;
    left.y+=-.042*relax+.113*show+.119*ready;
    left.z+=.025*relax+.051*show+.14*ready;
    if(key==='nailong'&&(rig.state.laugh>0||model.face?.mode==='laugh'&&action==='idle')){
      const rock=Math.sin(time*12);
      left.set(-.116,.721+.042*rock,.348);right.set(.157,.709-.037*rock,.358);
      rig.spine.rotation.x+=.17+.31*rock;
      rig.spine.rotation.z+=.1*Math.sin(time*6);
    }else if(finger){
      right.y+=.12*raise+.07*thrust;
      right.z+=.065*raise;
    }else if(key==='digger'){
      const scoop=smooth(cast,.48,.69)*(1-smooth(cast,.75,1));
      rig.joints.boom.rotation.z=.55*raise-.63*thrust-.26*scoop+.28*show;
      rig.joints.stick.rotation.z=.42*thrust-.8*scoop+.31*ready;
      rig.joints.scoop.rotation.z=.37*raise-1.24*scoop-.47*ready;
      left.y+=.18*raise;left.z+=.31*thrust;
    }else if(key==='fizz'){
      left.x+=.17*raise;left.y+=.21+.22*raise;left.z+=.14+.35*kick;
      left.lerp(cover.set(-.228,.854,.394),ready);
    }else if(key==='chili'){
      right.y+=.15*raise-.075*thrust;left.x-=.18*kick;
    }else if(key==='leopard'){
      const roar=smooth(cast,.43,.56)*(1-smooth(cast,.67,.84));
      const {cubHead,cubJaw,cubTail}=rig.joints;
      cubHead.rotation.set(-.1+.19*raise-.81*roar-.05*idle,.1*idle+.14*roar,.09+.18*raise+.21*thrust);
      cubJaw.scale.y+=.91*roar+.44*cheer;
      cubTail.rotation.z=.22*idle+.29*run-.42*raise+.47*thrust-.24*kick;
      left.y+=.16*raise+.07*roar;left.z+=.25*raise;
    }else if(key==='laoda'){
      right.y+=.23*raise+.12*thrust;
      left.x+=.24;left.y-=.22;left.z+=.22*raise;
    }else if(key==='maodie'){
      left.y+=.24*raise+.13*leap;left.x-=.18*thrust;
    }else if(key==='xuewang_ball'||key==='nailong_baby'){
      rig.hips.position.y+=.105*(raise+kick);
      rig.hips.rotation.z-=.13*thrust;
    }
    arms[0].pose(right,.25+fold+.24*idle-.2*thrust+.26*ready+.13*show-.08*relax);
    rig.handL.rotation.z=-.32*raise-.48*lift+.26*run-.38*show+.29*ready;
    const flex=.22+.37*raise+.17*run+.29*ready+.11*show;
    if(finger){
      arms[1].pose(left,flex);
      const pinch=smooth(cast,.13,snap-.09)*(1-smooth(cast,snap-.015,snap+.034));
      const release=smooth(cast,snap-.015,snap+.034)*(1-smooth(cast,snap+.12,.96));
      rig.handR.rotation.set(.24+.16*run-.31*raise+.56*release+wrist.x,-.24+.28*thrust+wrist.y,-.42+.24*raise-.38*release+.13*wave+wrist.z);
      staff.rotation.set(0,0,0);
      forearm.subVectors(rig.handR.position,rig.joints.elbowR.position).normalize();
      forearm.applyQuaternion(inverse.copy(rig.handR.quaternion).invert());
      cuff.quaternion.setFromUnitVectors(vertical,forearm);
      finger.rotation.set(-.09-1.15*pinch-1.93*release,0,-.04-.22*pinch);
      thumb.rotation.set(-.17-.30*pinch-.23*release,0,-.74+1.04*pinch-.19*release);
      return;
    }
    rig.handR.rotation.set(.12-.43*raise+(.88-.68*recoil)*thrust+.24*run,.17*thrust,-lean-.32*fold+.17*wave);
    staff.rotation.set(-.36*wind*raise+.12*thrust-.56*recoil*kick-.41*run+.09*idle+.32*leap+.57*down,0,
      -.54*wind*raise-.31*thrust-.23*kick+.43*swing*run+.09*idle-.44*wave-.51*hit-.63*down);
    if(['melon','chili','digger','laoda','anon','xuewang_ball'].includes(key)){
      rig.handR.rotation.set(.05*run-.19*raise+.21*thrust,.13*thrust,.08*idle-.08*run);
      staff.rotation.set(0,0,key==='chili'?.48*raise-.21*thrust:.09*wave);
    }else if(['fizz','taffy','maodie','lubi','doubao','dario','dario_xmas'].includes(key)){
      rig.handR.rotation.set(-.14*raise+.18*thrust,.11*run+.25*thrust,-lean*.41+.12*wave);
      staff.rotation.set(.11*run,0,.07*idle+.16*raise-.13*thrust);
    }
    rig.handR.rotation.x+=wrist.x;
    rig.handR.rotation.y+=wrist.y;
    rig.handR.rotation.z+=wrist.z;
    alignGrip();
    if(brace&&ready){
      left.lerp(offhandPoint(brace),ready);
      left.z+=.32*ready*(1-ready);
    }
    if(hug)bringHandsIn(hug);
    arms[1].pose(left,flex);
  }};
}
