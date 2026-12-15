import * as THREE from 'three';
import {front,sides,white,tau} from './sculpt.js';

export function taffy({key,start,arm,eye,ball,line,stroke,form,mesh,group,patch,sheet}){
  const cat=key==='taffy_cat',pink=cat?'#ffbfbb':'#ff98af',gold='#e2a34d',suit=cat?'#1d4128':'#412e36';
  const skin='#ffebda',ink='#562433',accent=cat?'#71a14c':'#bd304e';
  const rig=start(.71,[.225,.596,.025],[.123,.237,0],{meta:{strideAmp:.36}});
  const head=rig.head,body=rig.spine,face=front(1.01,.399,.327,.331,.048);
  head.userData.faceSurface=face;
  const smile=group(head,[0,.96,.34]);smile.name='laughFace';smile.visible=false;
  ball(head,pink,[0,1.089,-.052],[.461,.43,.385],32);
  ball(head,skin,[0,1.01,.048],[.399,.327,.331],36);
  ball(head,pink,[0,1.316,.119],[.381,.166,.23],24);
  stroke(head,pink,[[0,1.49,.019],[.028,1.574,.03],[.104,1.649,.037]],along=>.034*(1-along**3),1,13);
  stroke(head,pink,[[-.058,1.428,.213],[-.017,1.312,.33],[.024,1.156,.387],[.063,1.056,.397]],along=>.154*Math.sin(Math.PI*along)**.79,.52);
  form(body,suit,[[.128,0],[.151,cat?.433:.314],[.228,cat?.416:.297],[.497,.224],[.618,.246],[.731,0]]);
  ball(body,skin,[0,.703,0],[.116,.113,.107],16);
  mesh(body,new THREE.TorusGeometry(cat?.421:.305,.011,6,38).rotateX(Math.PI/2),cat?white:gold,[0,.185,0]);
  patch(body,white,[[-.121,.675],[0,.512],[.121,.675],[0,.688]],.237);
  for(const side of sides){
    const across=side*.174;
    const {w,p}=eye(head,across,.965,face(across,.965),.09,.096,white,'#a65a28',.87,side*.4);
    ball(p,'#ffca4d',[across,.921,face(across,.965)+.053],[.045,.031,.006],12);
    line(w,ink,[[across-.104,.988,.363],[across-.053,1.049,.377],[across+.043,1.055,.38],[across+.102,.989,.357]],.012);
    ball(head,'#ffb5ab',[side*.247,.867,.267],[.055,.024,.016],12).rotation.y=side*.65;
    line(smile,ink,[[.083,.966],[.169,.981],[.247,.967],[.294,.942]].map(([across,height])=>[side*across,height,face(across,height)+.008]),.021);
    stroke(head,pink,[[side*.112,1.401,.207],[side*.262,1.233,.297],[side*.344,1.004,.239],[side*.295,.803,.228]],along=>.097*Math.sin(Math.PI*along)**.56,.81,18);
    stroke(head,pink,[[side*.315,1.235,.025],[side*.425,1.077,.063],[side*.54,1.01,.096]],along=>.072*(1-along**1.7),1,14);
    const lock=group(head,cat?[side*.29,1.368,.05]:[side*.39,1.023,.023]);
    lock.name=side<0?'lockL':'lockR';
    if(cat){
      mesh(lock,new THREE.ConeGeometry(.147,.284,18),pink,[side*.289,1.438,.039]).rotation.z=-side*.39;
      patch(lock,white,[[side*.244,1.429],[side*.348,1.544],[side*.382,1.395]],.146);
      stroke(head,pink,[[side*.31,1.2,-.124],[side*.382,.852,-.133],[side*.484,.527,-.05],[side*.537,.489,.015]],along=>.117*(1-along**3),1,18);
      for(const offset of [-1,1])ball(body,accent,[side*.304+offset*.049,.357,.176],[.077,.051,.041],12).rotation.z=offset*.56;
    }else{
      for(let braid=0;braid<4;braid++)ball(lock,pink,[side*(.39+braid*.015),.944-braid*.088,.023],[.105-braid*.011,.112,.104],14).rotation.z=side*.33;
      ball(lock,accent,[side*.435,.69,.047],[.082,.032,.085],14);
      const lens=mesh(head,new THREE.CylinderGeometry(.116,.116,.093,20),gold,[side*.235,1.438,.214]);lens.rotation.set(.96,0,-side*.4);
      const glass=mesh(head,new THREE.CylinderGeometry(.092,.092,.097,20),'#8de1f5',[side*.235,1.438,.214]);glass.rotation.copy(lens.rotation);
      ball(body,accent,[side*.074,.535,.231],[.084,.067,.036],14).rotation.z=side*.46;
    }
    const leg=side<0?rig.legL:rig.legR;
    ball(leg,white,[side*.121,.156,0],[.077,.133,.075],14);
    ball(leg,suit,[side*.123,.054,.047],[.105,.059,.139],14);
    const end=[side*.375,.414,.132];
    const hand=arm(side,cat?white:suit,end,.088);ball(hand,skin,end,.077,14);
  }
  if(cat){
    for(const side of sides)ball(head,accent,[.422,1.321+side*.058,.071],[.059,.082,.054],12).rotation.z=side*.7;
  }else{
    line(head,suit,[[-.448,1.107,.026],[-.329,1.381,.122],[0,1.478,.192],[.329,1.381,.122],[.448,1.107,.026]],.026);
    mesh(body,new THREE.TorusGeometry(.048,.012,6,17),gold,[0,.548,.273]);
    for(let index=0;index<10;index++){
      const angle=tau*index/10;
      mesh(body,new THREE.BoxGeometry(.014,.042,.018),gold,[Math.sin(angle)*.051,.548+Math.cos(angle)*.051,.271]).rotation.z=-angle;
    }
  }
  const onFace=(across,height,lift=.008)=>[across,height,face(across,height)+lift];
  line(head,'#974755',[onFace(-.045,.826,.003),onFace(0,.814,.003),onFace(.045,.826,.003)],.007).name='restMouth';
  const lip=across=>.858-.076*Math.sqrt(Math.max(0,1-(across/.084)**2));
  sheet(smile,white,(along,up)=>{
    const across=(along*2-1)*.084;
    return onFace(across,THREE.MathUtils.lerp(lip(across),.858,up),.005);
  },32,7,false);
  const edge=Array.from({length:17},(_,index)=>.084*Math.cos(index*Math.PI/16));
  line(smile,ink,[...edge.map(across=>onFace(across,lip(across))),...edge.reverse().map(across=>onFace(across,.858))],.005);
  for(const across of [-.05,-.017,.017,.05])line(smile,'#965c58',[onFace(across,.857),onFace(across,.822),onFace(across,lip(across))],.003);
}
