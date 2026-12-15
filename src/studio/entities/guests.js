import * as THREE from 'three';
import {sides,white,front,tau} from './sculpt.js';

const dark='#282634',hair='#322526',gold='#edaa29',skin='#ffd6bc';
export function penguin({start,arm,ball,eye,line,mesh,stroke}){
  const rig=start(.68,[.221,.58,.01],[.119,.195,0],{meta:{strideAmp:.33}});
  const head=rig.head;
  ball(rig.spine,dark,[0,.413,0],[.276,.325,.24],32);
  ball(rig.spine,white,[0,.387,.101],[.222,.257,.164],30);
  ball(head,dark,[0,1.076,-.044],[.442,.463,.411],42);
  ball(head,skin,[0,.963,.113],[.344,.298,.301],40);
  ball(head,dark,[0,1.306,.132],[.361,.217,.25],32);
  ball(head,dark,[0,1.532,0],[.048,.052,.039]);
  const face=front(.963,.344,.298,.301,.113);
  head.userData.faceSurface=face;
  for(let index=-3;index<=3;index++){
    const across=index*.061;
    ball(head,hair,[across,1.167,.35-across*across*1.59],[.055,.117+.006*Math.cos(index),.048]).rotation.z=.07*index;
  }
  for(const side of sides){
    const across=.142*side;
    eye(head,across,.974,face(across,.974),.075,.08,white,'#91883d',.9,side*.37);
    ball(head,'#f8ae9e',[side*.21,.886,.336],[.052,.023,.014]).rotation.y=side*.65;
    ball(head,hair,[side*.313,.983,.164],[.111,.274,.15]).rotation.z=side*.14;
    ball(head,hair,[side*.287,.967,.268],[.052,.206,.067]).rotation.z=side*.11;
    ball(head,white,[side*.171,1.354,.34],[.059,.057,.032]);
    ball(head,dark,[side*.174,1.353,.363],[.034,.033,.018]);
    const leg=side<0?rig.legL:rig.legR;
    ball(leg,gold,[side*.119,.091,0],[.067,.084,.065]);
    for(let toe=-1;toe<=1;toe++)ball(leg,gold,[side*.13+toe*.058,.047,.075],[.046,.045,.104]).rotation.y=toe*.28;
    const end=[side*.35,.33,.074];
    const hand=arm(side,dark,end,.083,undefined,.62);ball(hand,dark,end,[.053,.058,.049]);
    mesh(head,new THREE.BoxGeometry(.145,.018,.023),'#bec9d7',[-.295,1.133,.337]).rotation.z=side*.67;
  }
  ball(head,gold,[0,1.274,.398],[.139,.058,.097]);
  ball(head,'#ce8121',[0,1.25,.397],[.125,.039,.088]);
  line(head,'#a25b53',[[-.054,.831,.376],[0,.816,.379],[.054,.831,.376]],.006).name='restMouth';
  ball(rig.spine,'#424151',[0,.68,0],[.247,.056,.24]);
  for(const side of sides)mesh(rig.spine,new THREE.TorusGeometry(.044,.012,8,16).scale(.72,1.28,1),'#aeb3bb',[side*.022,.655,.249]).rotation.z=side*.7;
}

function directorGlasses(){
  const rim=new THREE.Shape();
  rim.moveTo(-.135,.046);
  rim.bezierCurveTo(-.127,.104,-.052,.108,.034,.108);
  rim.quadraticCurveTo(.096,.108,.15,.093);
  rim.lineTo(.146,.063);
  rim.bezierCurveTo(.111,.047,.149,-.103,.005,-.105);
  rim.bezierCurveTo(-.097,-.108,-.131,-.06,-.135,.046);
  const lens=new THREE.Path();
  lens.moveTo(-.119,.029);
  lens.bezierCurveTo(-.115,-.052,-.088,-.093,.001,-.093);
  lens.bezierCurveTo(.094,-.092,.109,-.047,.112,.038);
  lens.bezierCurveTo(.113,.082,.079,.089,.008,.089);
  lens.bezierCurveTo(-.086,.088,-.12,.075,-.119,.029);
  rim.holes.push(lens);
  return new THREE.ExtrudeGeometry(rim,{depth:.014,bevelSize:.002,bevelThickness:.002,bevelSegments:3});
}

export function director({key,start,arm,ball,eye,line,mesh,patch,form,stroke,group}){
  const holiday=key==='dario_xmas',navy=holiday?'#bf1635':'#1d3256',faceTone='#e1a989',rim='#242632';
  const rig=start(.753,[.19,.68,0],[.111,.296,0],{hatPivot:[-.45,1.444,.083]}),head=rig.head;
  const frames=group(head,[0,1.1,.03]);frames.name='spectacles';
  const upperFace=front(1.07,.351,.392,.301,0),lowerFace=front(.915,.298,.234,.254,.038);
  head.userData.faceSurface=(across,height)=>Math.max(upperFace(across,height),lowerFace(across,height));
  ball(rig.spine,navy,[0,.52,0],[.264,.309,.188],34);
  patch(rig.spine,white,[[-.122,.778],[0,.399],[.122,.778],[0,.738]],.188);
  ball(head,faceTone,[0,1.07,0],[.351,.392,.301],44);
  ball(head,faceTone,[0,.915,.038],[.298,.234,.254],36);
  ball(head,hair,[0,1.235,-.122],[.375,.289,.26],32);
  for(let index=0;index<62;index++){
    const angle=index*2.4,spread=Math.sqrt(index/62);
    const across=.358*spread*Math.cos(angle),depth=.262*spread*Math.sin(angle)-.016;
    const height=1.478-.13*spread**2+.027*Math.sin(index*19);
    ball(head,index%3?'#392521':'#523831',[across,height,depth],[.066,.069,.068],10);
  }
  for(const side of sides){
    ball(head,faceTone,[.341*side,1.044,0],[.062,.093,.048]);
    ball(head,hair,[.33*side,1.218,-.023],[.046,.127,.111],14);
    eye(head,.142*side,1.07,.278,.063,.043,white,'#654638',.88,.32*side).g.name='directorEye';
    const glasses=mesh(frames,directorGlasses(),rim,[side*.15,1.05,.316],'roundedFrame');
    glasses.scale.x=side;glasses.rotation.y=side*.23;
    line(frames,rim,[[side*.276,1.128,.294],[side*.33,1.127,.165],[side*.359,1.094,.01]],.012);
    line(head,hair,[[side*.055,1.146,.303],[side*.157,1.177,.288],[side*.254,1.158,.211]],.013).name='restBrow';
    const leg=side<0?rig.legL:rig.legR;
    ball(leg,navy,[side*.11,.222,.004],[.098,.204,.106]);
    ball(leg,rim,[side*.117,.065,.046],[.104,.065,.156]);
    const end=[side*.354,.41,.102];
    ball(arm(side,navy,end,.092),faceTone,end,.081);
    patch(rig.spine,holiday?white:'#395176',[[side*.109,.763],[side*.17,.653],[side*.129,.613],[side*.147,.589],[0,.392]],.196);
  }
  if(holiday){
    const cap=rig.hat;
    form(cap,navy,[[1.378,.39,.327],[1.51,.368,.297],[1.645,.294,.212],[1.732,.182,.139],[1.76,0]],0,-.021,([across,height,depth])=>[across-.14*((height-1.38)/.38)**2,height,depth]);
    stroke(cap,navy,[[-.14,1.611,0],[-.297,1.627,.014],[-.439,1.526,.063],[-.47,1.396,.094]],progress=>.137-.094*progress);
    ball(rig.hatSegs[0],white,[-.47,1.376,.095],.101).name='snowPom';
    for(let index=0;index<26;index++){
      const angle=tau*index/26;
      ball(cap,white,[.36*Math.sin(angle),1.401+.019*Math.sin(angle),.292*Math.cos(angle)-.017],[.085,.078,.077],12);
    }
    for(const side of sides)ball(cap,'#147153',[.208+.039*side,1.434,.322],[.038,.071,.022]).rotation.z=-side*.78;
    ball(cap,navy,[.208,1.401,.347],.037);
    ball(rig.spine,'#126450',[0,.681,.016],[.274,.068,.209]);
    ball(rig.spine,gold,[0,.624,.226],.047);
    form(rig.spine,rim,[[.355,.244,.17],[.437,.266,.19]]);
    mesh(rig.spine,new THREE.BoxGeometry(.137,.099,.029),gold,[0,.4,.206]);
    mesh(rig.spine,new THREE.BoxGeometry(.081,.049,.034),rim,[0,.4,.207]);
    ball(rig.spine,white,[0,.303,0],[.246,.055,.179]);
  }
  line(frames,rim,[[-.04,1.101,.345],[0,1.107,.354],[.04,1.101,.345]],.011);
  ball(head,faceTone,[0,1.002,.304],[.062,.069,.061]);
  line(head,'#8b413d',[[-.125,.926,.273],[0,.907,.299],[.125,.926,.273]],.014).name='restMouth';
}

export function titan({key,start,arm,ball,eye,line,mesh,stroke,access}){
  const spring=key==='spring',purple='#88578c',shadow='#57305c',bronze='#a26b25';
  const rig=start(.53,[spring?.287:.376,.633,.02],[.2,.282,0],{meta:{strideAmp:.34},hatPivot:[0,1.157,0]});
  const head=rig.head;
  if(spring){
    mesh(rig.hat,new THREE.CylinderGeometry(.096,.105,.095,24),'#78737c',[0,1.117,0],'springSocket');
    stroke(rig.hatSegs[0],'#747382',Array.from({length:115},(_,index)=>{
      const along=index/114,angle=tau*7*along;
      return [.084*Math.cos(angle),1.157+.396*along,.084*Math.sin(angle)];
    }),.013,1,104);
    ball(rig.hatSegs[0],'#ef1a17',[0,1.628,0],.179,30);
    ball(rig.hatSegs[0],'#ffb6ab',[-.076,1.724,.134],[.031,.022,.016]);
  }else{
    ball(rig.spine,'#252640',[0,.586,-.087],[.513,.498,.432],40);
    ball(rig.spine,bronze,[0,.746,-.089],[.515,.444,.413],40);
    for(const side of sides){
      stroke(rig.spine,gold,[[side*.397,.966,0],[side*.457,.656,.151],[side*.296,.419,.337],[0,.311,.378]],.067);
      ball(rig.spine,gold,[side*.412,.69,0],[.142,.149,.199]);
    }
  }
  const shift=spring?0:.131,depth=spring?.008:.139;
  const forehead=front(.761+shift,.362,.372,.342,depth),jaw=front(.532+shift,.337,.247,.273,depth+.103);
  const chin=front(.474+shift,.36,.136,.067,depth+.304);
  head.userData.faceSurface=(across,height)=>Math.max(forehead(across,height),jaw(across,height),height<.61+shift?chin(across,height)-1.49*across**2:0);
  ball(head,purple,[0,.761+shift,depth],[.362,.372,.342],44);
  ball(head,purple,[0,.532+shift,depth+.103],[.337,.247,.273],34);
  for(let index=-4;index<=4;index++){
    const across=index*.06;
    ball(head,index%2?'#875289':'#89558c',[across,.474+shift,depth+.304-across*across*1.49],[.045,.136-.008*Math.abs(index),.067],14);
  }
  for(const side of sides){
    ball(head,purple,[side*.343,.694+shift,depth],[.068,.105,.054]);
    eye(head,side*.145,.779+shift,depth+.317,.067,.042,'#fff1d5','#503340',.75,side*.34);
    const brow=ball(head,shadow,[side*.149,.831+shift,depth+.312],[.134,.038,.047]);brow.rotation.z=side*.28;brow.name='restBrow';
    const leg=side<0?rig.legL:rig.legR;
    ball(leg,bronze,[side*.184,.198,.019],[.139,.194,.151]);
    ball(leg,'#c98732',[side*.193,.095,.093],[.164,.096,.214]);
    const end=[side*.567,.423,.15];
    const gloved=side>0&&access;
    const hand=arm(side,spring?purple:'#26233b',end,.121,undefined,gloved?.63:.95);
    if(!gloved){
      ball(hand,purple,end,[.119,.134,.113]).name='barePalm';
      for(let index=-1;index<=1;index++)ball(hand,purple,[end[0]+index*.069,.364,.205],[.043,.104,.059],14);
      ball(hand,purple,[end[0]-side*.103,.424,.209],[.046,.075,.052]).rotation.z=-side*.45;
    }
  }
  ball(head,purple,[0,.711+shift,depth+.341],[.084,.067,.078]);
  line(head,shadow,[-.165,-.08,0,.08,.165].map(across=>{
    const height=.603+shift+.33*across**2;
    return [across,height,head.userData.faceSurface(across,height)+.009];
  }),.02).name='restMouth';
}
