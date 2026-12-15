import * as THREE from 'three';

export const emojiExpressions={
  rofl:'🤣 笑飞',dizzy:'😵‍💫 转圈',plead:'🥺 求求',scream:'😱 吓傻',
  love:'😍 心动',silly:'🤪 发癫',sob:'😭 爆哭',knockout:'😵 宕机',
  melt:'🫠 融化',sus:'🤨 质疑',eyeroll:'🙄 白眼',clown:'🤡 小丑',
  woozy:'🥴 喝高',explode:'🤯 炸脑',rage:'😤 红温',sly:'😏 欠揍',
  awkward:'😬 尬笑',rattle:'🫨 震撼',drool:'🤤 馋哭',stone:'🗿 石化'
};

const ink='#351b2b',white='#fffcf2',water='#1ea4fa',shine='#a4f5ff',tau=Math.PI*2;
const eyeSizes={taffy:.083,dario:.077,gugugaga:.074,spring:.083,armor:.083,maodie:.072,anon:.092,doubao:.084,
  nailong:.038,nailong_baby:.075,xuewang:.056,xuewang_ball:.078,lubi:.074,zhuzhuxia:.075,laoda:.036};

function drawEye(mode,side,patch){
  const oval=(color,layer,across,height,wide,tall=wide,move)=>{
    patch(color,layer,wide>.6?32:16,wide>.6?5:2,(around,radius)=>[
      across+wide*radius*Math.cos(around*tau),height+tall*radius*Math.sin(around*tau)
    ],move);
  };
  const stroke=(color,layer,from,to,radius,arc=0,move)=>{
    const [left,bottom]=from,[right,top]=to;
    const angle=Math.atan2(top-bottom,right-left);
    patch(color,layer,14,2,(along,cross)=>{
      const width=radius*(2*cross-1);
      return [left+(right-left)*along-width*Math.sin(angle),bottom+(top-bottom)*along+width*Math.cos(angle)+arc*Math.sin(along*Math.PI)];
    },move);
    for(const point of [from,to])oval(color,layer,...point,radius,radius,move);
  };
  const eyeball=(size,move)=>{
    oval(ink,0,0,0,size,size,move);
    oval(white,1,0,0,size*.88,size*.88,move);
  };
  const pupil=(move,radius=.39)=>{
    oval(ink,2,0,0,radius,radius,move);
    oval(white,3,-side*.09,.08,.082,.082,move);
  };
  if(mode==='rofl'){
    stroke(ink,0,[-.78,-.08],[.64,.61],.19,.05);
    stroke(ink,0,[-.78,-.08],[.77,-.36],.19,.075);
    const drop=(color,layer,size)=>patch(color,layer,8,22,(cross,angle)=>{
      const along=.5-.5*Math.cos(angle*Math.PI);
      const spread=(cross*2-1)*Math.sin(angle*Math.PI)*(.125+.51*along)*size;
      return [.28+.83*along+spread,-.38-1.15*along+.63*spread];
    },'splash');
    drop('#0875cc',1,1.13);drop(water,2,.94);
    oval(shine,3,.72,-1.16,.115,.19,'splash');
    oval(white,4,.58,-.9,.064,.09,'splash');
  }else if(mode==='dizzy'){
    eyeball(1);
    patch(ink,2,100,2,(along,cross)=>{
      const angle=along*tau*1.92,radius=.035+.69*along+.16*(cross-.5);
      return [Math.cos(angle)*radius,Math.sin(angle)*radius];
    },'spin');
    oval(ink,2,0,0,.123);
  }else if(mode==='plead'){
    stroke(ink,0,[-.74,1.17],[.31,1.04],.105,-.12);
    oval(ink,0,0,-.03,.99,1.04);
    oval('#995235',1,0,-.18,.83,.78);
    oval('#251622',2,0,.12,.81,.76);
    oval('#feae50',3,0,-.75,.39,.105);
    oval(white,4,-side*.33,.4,.343,.32,'glimmer');
    oval(white,4,side*.4,-.21,.164,.172,'glimmer');
    oval(water,4,.45,-.84,.405,.16);
    oval(shine,5,.35,-.81,.23,.058);
  }else if(mode==='scream'){
    for(const offset of [-.37,.03,.43])stroke('#4583bd',0,[offset,1.46],[offset+.09,.72],.074);
    oval(ink,1,0,0,.88,1.12);
    oval(white,2,0,0,.76,1);
    oval(ink,3,0,.1,.19,.24,'tremble');
  }else if(mode==='love'){
    for(const [layer,color,size] of [[0,'#a61946',1.08],[1,'#ff285a',.95]]){
      patch(color,layer,40,5,(around,radius)=>{
        const angle=tau*around;
        return [size*radius*Math.sin(angle)**3,size*radius*(13*Math.cos(angle)-5*Math.cos(2*angle)-2*Math.cos(3*angle)-Math.cos(4*angle))/16];
      },'beat');
    }
    stroke('#ffbccb',2,[-.75,.34],[-.43,.61],.086,.07,'beat');
  }else if(mode==='silly'){
    const size=side>0?1.1:.74;
    eyeball(size,'wobble');
    oval(ink,2,-.22,side*.33,size*.46,size*.46,'wobble');
    oval(white,3,-.16,side*.33+.13,.11,.11,'wobble');
  }else if(mode==='sob'){
    patch(water,1,6,16,(cross,along)=>[(cross-.5)*.93-.04,-along*2.09-.16-.09*Math.cos(tau*cross)],'stream');
    patch(shine,2,2,16,(cross,along)=>[.1+cross*.17,-along*1.91-.18],'stream');
    stroke(ink,3,[-.77,-.24],[.75,-.36],.175,.45);
    stroke(ink,0,[-.65,1.09],[.57,.81],.121,-.145);
  }else if(mode==='knockout'){
    for(const direction of [-1,1])stroke(ink,0,[-.64,direction*.59],[.64,-direction*.59],.217);
  }else if(mode==='melt'){
    oval(ink,0,0,0,.43,.64,'ooze');
    oval(white,1,-.12,.22,.113,.135,'ooze');
    oval(ink,0,0,-.46,.22,.67,'ooze');
  }else if(mode==='sus'||mode==='sly'){
    const raised=mode==='sus'&&side<0;
    stroke(ink,0,[-.78,raised?.97:.95],[.7,raised?1.28:.58],.132,raised?.38:.08,raised?'arch':'brow');
    const depth=raised?.73:mode==='sus'?.44:.33;
    oval(ink,0,0,0,.815,depth+.12,'lid');
    oval(white,1,0,0,.71,depth,'lid');
    oval(ink,2,0,.02,.32,depth,'sideEye');
    stroke(ink,3,[-.82,depth*.78],[.78,depth*.85],.12,0,'lid');
  }else if(mode==='eyeroll'||mode==='awkward'){
    eyeball(mode==='eyeroll'?1.04:.9);
    pupil(mode==='eyeroll'?'rollEye':'dart',mode==='eyeroll'?.41:.29);
    if(mode==='awkward'&&side>0){
      oval(water,3,1.01,-.48,.237,.432,'sweat');
      oval(shine,4,.94,-.43,.07,.149,'sweat');
    }
  }else if(mode==='clown'){
    for(const direction of [-1,1])patch('#2166bd',0,4,5,(along,cross)=>[(along-.5)*.95*(1-cross),direction*(.4+cross*.97)],'circus');
    oval(white,1,0,0,.77,.78,'circus');
    oval(ink,2,0,0,.44,.61,'circus');
    oval(white,3,-.105,.21,.135,.126,'circus');
  }else if(mode==='woozy'){
    if(side>0){eyeball(.94,'wobble');oval(ink,3,-.27,-.22,.378,.392,'wobble')}
    else stroke(ink,2,[-.72,-.07],[.74,-.31],.172,.45,'wobble');
    stroke(ink,1,[-.73,1.07],[.54,1.27],.122,side*.21,'brow');
  }else if(mode==='explode'||mode==='rattle'){
    const move=mode==='explode'?'pop':'vibrate';
    if(mode==='rattle'){
      for(const height of [-.37,.15,.6])stroke('#855275',0,[.86,height],[1.29,height+.065],.067,0,'echo');
    }
    eyeball(.976,move);
    oval(ink,2,0,0,.275,.33,move);
    if(mode==='explode')oval('#ffb12e',3,0,0,.13,.14,move);
  }else if(mode==='rage'){
    stroke(ink,0,[-.78,.48],[.69,1.21],.192,-.12,'brow');
    stroke(ink,1,[-.69,-.26],[.65,.29],.165,-.076);
    stroke(ink,1,[-.69,-.26],[.66,-.69],.145,.05);
  }else if(mode==='drool'){
    oval(ink,0,0,0,.98,.96);oval('#9c472a',1,0,-.06,.82,.79);
    patch('#ffe25b',2,30,3,(along,radius)=>{
      const angle=along*tau,reach=radius*(.51+.232*Math.cos(5*angle));
      return [reach*Math.sin(angle),reach*Math.cos(angle)];
    },'shine');
    oval(white,3,-.36,.39,.17,.16,'glimmer');
  }else if(mode==='stone'){
    stroke('#313043',0,[-.86,.5],[.74,.61],.243,0,'brow');
    stroke('#363649',1,[-.62,-.11],[.56,-.1],.169);
    if(side===1){
      stroke('#515068',0,[.34,-.31],[.69,-.69],.056);
      stroke('#515068',0,[.69,-.69],[.48,-.79],.055);
      stroke('#515068',0,[.48,-.79],[.79,-1.22],.054);
    }
  }
}

export function bindEmoji(head,eyes,family){
  const {worldOrigin,faceSurface}=head.userData;
  const size=head.userData.emojiRadius??eyeSizes[family],mesh=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.name='emojiEyes';mesh.frustumCulled=false;mesh.visible=false;head.add(mesh);
  mesh.geometry.setAttribute('position',new THREE.Float32BufferAttribute([],3));
  mesh.geometry.setAttribute('normal',new THREE.Float32BufferAttribute([],3));
  let parts=[],mode;
  function select(next){
    mesh.visible=Object.hasOwn(emojiExpressions,next);
    if(!mesh.visible||next===mode)return;
    mode=next;parts=[];
    const indices=[],colors=[],coords=[];
    for(const {group} of eyes){
      const [across,height]=group.userData.worldOrigin,side=Math.sign(across);
      const eyeX=family==='nailong'?.069*side:across,eyeY=family==='dario'?1.05:family==='nailong'?1.26:height;
      drawEye(mode,side,(color,layer,cols,rows,sample,move)=>{
        const tint=new THREE.Color(color),start=coords.length/2;
        for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
          const index=coords.length/2;
          coords.push(...sample(col/cols,row/rows));colors.push(tint.r,tint.g,tint.b);
          if(col<cols&&row<rows)indices.push(index,index+1,index+cols+1,index+1,index+cols+2,index+cols+1);
        }
        parts.push({coords,start,end:coords.length/2,eyeX,eyeY,side,move,layer});
      });
    }
    mesh.geometry.dispose();mesh.geometry=new THREE.BufferGeometry();
    mesh.geometry.setIndex(indices);
    mesh.geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    mesh.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(colors.length),3).setUsage(THREE.DynamicDrawUsage));
    pose({phase:0,squeeze:1,opening:1});
    mesh.geometry.computeVertexNormals();
  }
  function pose({phase,squeeze,opening,accent=0,energy=1,drift=0}){
    if(!mesh.visible)return;
    const positions=mesh.geometry.attributes.position;
    const cycle=phase*tau,shake=Math.sin(cycle*8);
    const wink=mode==='sly'?1-.89*THREE.MathUtils.smoothstep(1-Math.abs(phase-.586)/.076,0,1):1;
    for(const {coords,start,end,eyeX,eyeY,side,move,layer} of parts){
      const pulse=Math.sin(cycle*4+side*.4);
      const angle=move==='spin'?cycle*3:move==='wobble'?side*pulse*.69:0;
      const cosine=Math.cos(angle),sine=Math.sin(angle);
      const scale=move==='beat'?.65+.39*opening:move==='glimmer'?1+.14*pulse:1;
      let shiftX=0,shiftY=drift,scaleX=1,scaleY=1;
      switch(move){
        case 'ooze':scaleY+=accent*.39;shiftY-=.31*accent;break;
        case 'brow':shiftY-=.21*accent;break;
        case 'arch':shiftY+=.28*accent;break;
        case 'sideEye':shiftX=side*(mode==='sly'?-.34:.3)*accent;scaleY=side>0?wink:1;break;
        case 'lid':scaleY=side>0?wink:1;break;
        case 'rollEye':shiftX=.38*side*Math.sin(cycle);shiftY=.506*accent;break;
        case 'dart':shiftX=.425*side*Math.tanh(4*Math.sin(cycle*2));break;
        case 'sweat':shiftY-=.61*accent;break;
        case 'circus':shiftY=.09*accent*shake;break;
        case 'pop':scaleX=scaleY=.78+.32*accent+.08*shake*accent;break;
        case 'vibrate':shiftX=side*.18*accent*shake*energy;break;
        case 'echo':shiftX=.17*accent*shake*energy;break;
        case 'shine':scaleX=scaleY=1+.17*pulse;break;
      }
      for(let index=start;index<end;index++){
        const horizontal=coords[index*2],vertical=coords[index*2+1];
        let along=(horizontal*cosine-vertical*sine)*scale,up=(horizontal*sine+vertical*cosine)*scale;
        if(move==='splash'){
          const fling=Math.sin(cycle*7+side*.42-1.2);
          along=.28+(along-.28)*(.6+.36*opening+.13*fling);
          up=-.38+(up+.38)*(.63+.38*opening-.12*fling+.06*pulse);
        }
        if(move==='stream'){along+=.09*Math.sin(cycle*4+up*5);up*=.91+.115*opening+.05*pulse}
        if(move==='tremble')along+=.16*Math.sin(cycle*8);
        const across=eyeX+side*size*(along*scaleX+shiftX),height=eyeY+size*(up*scaleY*squeeze+shiftY);
        positions.setXYZ(index,across-worldOrigin[0],height-worldOrigin[1],faceSurface(across,height)-worldOrigin[2]+.006+layer*.003);
      }
    }
    positions.needsUpdate=true;
  }
  return {select,pose};
}
