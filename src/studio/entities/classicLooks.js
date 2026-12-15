import * as T from 'three';
import {front,formFront,soft,white,ink,sides,tint,tau,V} from './sculpt.js';
import {canvasTexture} from '../util.js';
import {bindNeck} from './neck.js';

export function snow({key,start,group,ball,sheet,line,stroke,arm,eyes,form,mesh,patch,access}){
 const big=key==='xuewang_ball',r=start(big?.453:.62,big?[.389,.35,.03]:[.282,.516,0],[.08,.16,0],{meta:{hasLegs:false,hasSeparateHead:!big,hasCape:true,hopStyle:true}});
 const h=r.head,blue='#203d90',cy=big?.453:.837,rx=big?.452:.292,ry=big?.453:.268,top=cy+ry,z=front(cy,rx,ry,rx);
 h.userData.faceSurface=z;
 if(!big)ball(r.spine,white,[0,.335,0],[.365,.337,.344],48);
 ball(h,white,[0,cy,0],[rx,ry,rx],56);
 const y=big?.648:.886;
 for(const s of sides){
  const x=s*(big?.128:.092),d=z(x,y),g=group(h,[x,y,d]),w=group(g,[x,y,d]),p=group(g,[x,y,d]);eyes.push({group:g,white:w,pupil:p});g.rotation.order='YXZ';g.rotation.y=s*.3;g.rotation.x=big?-.45:-.18;
  ball(w,blue,[x,y,d],[.044,.064,.013]);ball(w,white,[x+.038,y+.016,d+.01],[.021,.023,.009]);
  if(big){for(const size of [1,.58]){const a=x-.009,b=y+(size===1?.016:-.023);patch(p,white,Array.from({length:8},(_,i)=>[a+Math.cos(i*Math.PI/4)*(i%2?.006:.016)*size,b+Math.sin(i*Math.PI/4)*(i%2?.007:.023)*size]),d+.014)}
   ball(h,'#ffb0bd',[s*.256,.583,z(.256,.583)],[.067,.042,.012]).rotation.y=s*.625;
  }
  const end=big?[s*.495,.291,.067]:s<0?[-.429,.568,.097]:[.323,.355,.108];const hand=arm(s,white,end,big?.058:.048);ball(hand,white,end,big?.091:.056);
  if(!big&&s<0&&!access){const stick=group(hand,end);stick.rotation.z=.101;
   mesh(stick,new T.CylinderGeometry(.019,.011,.717,18),'#eeb246',[-.429,.45,.097]);
   form(stick,'#eda740',[[.68,.023],[.943,.094],[.971,.091],[.976,0]],-.429,.097);
   for(let j=0;j<6;j++)mesh(stick,new T.TorusGeometry(.033+.011*j,.005,8,32).rotateX(Math.PI/2),'#ffda73',[-.429,.731+j*.043,.097]);
   stroke(stick,white,Array.from({length:60},(_,i)=>{const t=i/59;return [-.429+.074*(1-t)*Math.cos(21*t),.972+t*.223,.097+.074*(1-t)*Math.sin(21*t)]}),t=>.044*(1-t**4),1,88);
  }
 }
 const ny=y-.046,d=z(0,ny);
 stroke(h,'#ff8a11',[[0,ny,d-.02],[.034,ny,d+.067],[big?.017:.137,ny+(big?.102:.025),d+.142]],t=>.054*(1-t**1.6));
 const my=big?.493:.717;
 arc(line,h,blue,z,.135,my,.051,.009).name='smile';const tongue=ball(h,'#ef2342',[-.128,my+.051,z(-.128,my+.051)+.007],[.035,.052,.016]);tongue.rotation.z=.47;tongue.name='restMouth';
 const cape=big?'#df1328':'#f0325c';
 sheet(r.spine,cape,(u,v)=>{const a=tau*u,k=Math.abs(Math.sin(a)),f=Math.cos(a),base=big?.424:.631;const y=base-(big?.158:.094)*v*(.35+.67*k**.45)+.05*(1-f)-.035*k;
 const radius=(big?Math.sqrt(Math.max(.01,rx*rx-(y-cy)**2)):Math.max(.191+.128*v,.365*Math.sqrt(Math.max(0,1-((y-.335)/.337)**2))))+.014+.024*Math.sin(v*Math.PI);
 return [radius*Math.sin(a),y,radius*f]},100,20);
 sheet(r.cape,cape,(u,v)=>{
  const a=(u-.5)*3.95;
  const y=(big?.47:.64)-v*(big?.389:.579)+.022*Math.cos(a*4);
  const width=big?rx:.365,level=big?cy:.335,height=big?ry:.337;
  const surface=width*Math.sqrt(Math.max(0,1-((y-level)/height)**2));
  const d=Math.max(surface+.02,(big?.4:.235)+v*(big?.098:.202))+.009*Math.sin(10*a),z=-d*Math.cos(a)-.018;
  return [Math.sin(a)*d,y,z];
 },64,20,false);
 const crown=r.hat;
 sheet(crown,'#edf2ff',(u,v)=>{const a=tau*u,rad=.102+v*.044;return [rad*Math.sin(a),top-.029+v*(.154+.037*Math.cos(a*5)),rad*Math.cos(a)]},80,14);
 for(let j=0;j<5;j++)ball(crown,white,[.146*Math.sin(tau*j/5),top+.159,.146*Math.cos(tau*j/5)],.039);
}

export function player({start,arm,ball,eye,line,form,mesh,sheet,access,options}){
 const r=start(1.016,[.161,.953,0],[.091,.443,0]),b=r.spine,h=r.head,skin='#8d482c',purple=options.palette?.robeTrim??'#5c2b88',jersey=options.palette?.robe??'#ffca29';
 const faceRows=[[1.026,0],[1.045,.071,.09],[1.125,.136,.14],[1.243,.146,.142],[1.335,.107,.11],[1.378,0]];
 h.userData.faceSurface=formFront(faceRows,()=>.014);
 ball(b,skin,[0,1,0],[.081,.154,.075]);
 form(h,skin,faceRows,0,.014);
 form(b,jersey,[[.473,.202,.145],[.549,.197,.14],[.814,.176,.131],[.968,.19,.103],[1,.098,.079],[1,0]]);
 form(b,purple,[[.504,.21,.151],[.522,.209,.15]]);
 for(const s of sides){
  ball(h,skin,[s*.141,1.179,.006],[.034,.048,.026]);eye(h,s*.059,1.211,.144,.032,.014,white,'#321819',.82,s*.33);
  line(h,'#381a1a',[[s*.024,1.234,.159],[s*.064,1.251,.145],[s*.095,1.241,.122]],.008).name='restBrow';
  const end=[s*.677,.936,.028],hand=arm(s,skin,end,.064,[s*.369,.948,.009],.66);
  ball(hand,skin,end,[.084,.061,.056]);ball(hand,skin,[s*.66,.912,.067],[.051,.032,.026]);
  mesh(hand.parent,new T.CylinderGeometry(.054,.055,s<0?.112:.214,32).rotateZ(Math.PI/2),s<0?yellow:purple,[s*.522,.943,.016]).name='forearmBand';
  mesh(hand.parent,new T.CylinderGeometry(.068,.068,.024,32).rotateZ(Math.PI/2),purple,[s*.183,.953,0]);
  const leg=s<0?r.legL:r.legR;
  ball(leg,skin,[s*.102,.22,0],[.062,.188,.065]);
  form(leg,jersey,[[.298,0],[.302,.119,.143],[.43,.109,.147],[.5,.104,.142],[.51,0]],s*.098);
  line(leg,purple,[[s*.211,.309,.028],[s*.202,.491,.028]],.012);
  ball(leg,white,[s*.106,.12,.005],[.065,.052,.069]);ball(leg,yellow,[s*.105,.025,.04],[.078,.025,.144]);ball(leg,purple,[s*.105,.061,.04],[.076,.052,.142]);
  for(let i=0;i<3;i++)line(leg,white,[[s*.106-.043,.107-i*.008,.067+i*.032],[s*.106,.114-i*.008,.068+i*.032],[s*.106+.043,.107-i*.008,.067+i*.032]],.006);
 }
 ball(h,skin,[0,1.169,.152],[.031,.029,.03]);
 arc(line,h,'#562524',h.userData.faceSurface,.078,1.11,.014,.022).name='restMouth';
 arc(line,h,'#fff4dd',(across,height)=>h.userData.faceSurface(across,height)+.026,.066,1.11,.014,.009).name='restMouth';
 const map=canvasTexture(512,512,ctx=>{ctx.fillStyle=purple;ctx.textAlign='center';ctx.font='italic bold 103px Georgia';ctx.fillText('LAKERS',256,123);ctx.font='bold 307px Arial';ctx.fillText('24',256,421);ctx.fillStyle='#fff';ctx.font='bold 278px Arial';ctx.fillText('24',256,410)});
 sheet(b,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide}),(u,v)=>{const a=(u-.5)*1.96;return [.182*Math.sin(a),.579+v*.331,(.146-.018*v)*Math.cos(a)]},40,15,false).name='jersey_wordmark';
 r.hat.visible=access;mesh(r.hat,new T.TorusGeometry(.141,.011,10,40).rotateX(Math.PI/2),yellow,[0,1.442,0]);
}
const red='#dc202d',yellow='#ffc838',gold='#ffcb26',brown='#754c26',skin='#ffceb9';
const blush=(c,x0,y0,w)=>(x,y,z)=>new T.Color(c).lerp(new T.Color('#ff8292'),.64*soft(Math.abs(x),x0,w)*soft(y,y0,w*.82)*Math.max(0,z*3));
function arc(line,p,c,z,x,y,bend,r){return line(p,c,Array.from({length:13},(_,i)=>{let t=i/6-1,a=x*t,b=y+bend*t*t;return [a,b,z(a,b)+r*.62]}),r)}
export function doubao({start,ball,stroke,line,eye,arm,form,sheet,access,group,options}){
 const r=start(.424,[.245,.478,0],[.124,.398,.012]),h=r.head,hair='#402a26',face=front(.777,.366,.408,.342,.032);
 h.userData.faceSurface=face;
 tint(ball(h,skin,[0,.777,.032],[.366,.408,.342],64),blush('#ffdbcb',.214,-.158,.108));
 ball(h,skin,[.354,.61,.018],[.091,.081,.054]);ball(h,'#e99e89',[.374,.617,.061],[.043,.044,.014]);
 // 发片沿偏分发缝向两侧展开，末端内扣，右侧收至耳后。
 sheet(h,hair,(u,v)=>{const a=(u-.5)*tau,side=Math.sin(a),part=Math.abs(a-.234),bottom=.366+.026*side+.646*Math.exp(-Math.pow(part/1.024,2.25));
 const y=1.246-(1.246-bottom)*v,rad=Math.sqrt(Math.max(0,1-Math.max(0,(y-.818)/.428)**2));
 const w=(.428+.022*soft(y,.65,.21)-.016*soft(y,.365,.06))*(1-.047*soft(a,.234,.074));
 return [side*w*rad-.026,y,Math.cos(a)*.414*rad-.021]},112,46);
 for(const s of sides){
  const x=s*.154,y=.711,z=face(x,y),{w}=eye(h,x,y,z,.085,.062,white,'#432b27',.88,s*.405,-s*.04);
  line(w,'#321f22',[[x-s*.087,y-.003,z+.004],[x-s*.052,y+.046,z+.015],[x+s*.021,y+.063,z+.015],[x+s*.106,y+.038,z+.009]],.009);
  stroke(h,hair,[[x-s*.082,.822,face(x-s*.082,.822)+.008],[x,.846,face(x,.846)+.009],[x+s*.094,.815,face(x+s*.094,.815)+.008]],t=>.016*Math.sin(t*Math.PI)**.38*(1.2-t*.7)).name='restBrow';
  const leg=s<0?r.legL:r.legR;
  form(leg,skin,[[.018,0],[.074,.093,.094],[.17,.072],[.327,.09],[.485,.112],[.528,0]],s*.128);
  ball(leg,skin,[s*.133,.057,.068],[.123,.058,.14]);
  for(let i=0;i<4;i++)ball(leg,skin,[s*(.066+.054*i),.044-i*.004,.17-i*.014],[.047-i*.004,.043-i*.004,.059]);
  const hand=arm(s,skin,[s*.408,.372,.13],.061);ball(hand,skin,hand.userData.worldOrigin,.072);hand.parent.visible=access;
 }
 ball(h,'#ffd1be',[0,.608,face(0,.608)-.012],[.037,.032,.029]);
 arc(line,h,'#f79394',face,.091,.528,.01,.014).name='restMouth';arc(line,h,'#c56363',(x,y)=>face(x,y)+.011,.094,.531,.01,.005).name='restMouth';
 const scarf=group(r.spine,[0,.39,0]);scarf.name='redScarf';
 for(const layer of [0,1]){
  sheet(scarf,layer?'#ed2437':'#b70e29',(along,around)=>{
   const angle=along*tau,fold=around*tau,thickness=.048*Math.cos(fold);
   return [(.317+thickness)*Math.sin(angle),.362+layer*.051+.04*Math.sin(fold)+(.022-layer*.043)*Math.sin(angle)-.015*Math.cos(angle),(.295+thickness+layer*.01)*Math.cos(angle)];
  },60,12);
 }
 const knot=[-.203,.365,.27];
 ball(scarf,'#db1129',knot,[.091,.082,.067]).rotation.z=.36;
 for(const short of [false,true]){
  const tail=group(scarf,knot);tail.name=short?'scarfShort':'scarfLong';
  const path=(along,width,depth)=>[knot[0]-(short?.021:.156)*along+.054*width,knot[1]-(short?.166:.238)*along-(short?.006:.028)*width,knot[2]+(short?.072:.008)*along+.027*Math.sin(along*4)+depth];
  sheet(tail,short?'#ff3040':'#d9132e',(around,along)=>path(along,Math.cos(tau*around),.019*Math.sin(tau*around)),16,14);
  for(const stripe of [.8,.89])sheet(tail,options.palette?.robe??'#ffb09a',(around,along)=>path(stripe+.036*along,1.025*Math.cos(tau*around),.021*Math.sin(tau*around)),16,2);
  for(let index=-2;index<=2;index++)ball(tail,short?'#ff3040':'#d9132e',path(1,index*.42,0),[.013,.028,.015],10);
 }
}
export function dragon({key,start,form,arm,ball,eye,line,mesh,access,group,sheet}){
 const baby=key==='nailong_baby',c=baby?'#ffdc57':yellow;
 const r=start(baby?.57:1.01,baby?[.32,.548,.013]:[.206,.956,.006],baby?[.179,.247,0]:[.155,.416,0],{meta:{hasSeparateHead:false},hatPivot:[0,1.395,.051]}),b=r.spine;
 const rows=baby?[[.111,0],[.143,.26,.22],[.26,.345,.29],[.51,.362,.297],[.65,.307,.28],[.805,.291,.26],[.958,.244,.209],[1.038,.141,.124],[1.069,0]]:[[.353,0],[.392,.174,.16],[.493,.267,.236],[.643,.312,.285],[.781,.29,.26],[.928,.235,.199],[1.04,.158,.131],[1.139,.123,.115],[1.215,.142,.138],[1.279,.125,.117],[1.339,.067,.059],[1.355,0]];
 const center=height=>baby?.032*soft(height,.8,.179):.096*soft(height,1.226,.134)+.042*soft(height,.674,.17);
 const surface=formFront(rows,center);
 r.head.userData.faceSurface=surface;
 const body=form(b,c,rows,0,0,([x,y,z])=>[x,y,z+center(y)]);body.name='dragonBody';
 bindNeck(r,body,baby?.345:.903,baby?.607:1.083);
 if(!baby)tint(body,(x,y,z)=>new T.Color(c).lerp(new T.Color('#ffe0a2'),T.MathUtils.smoothstep(z,.105,.162)*(1-T.MathUtils.smoothstep(Math.hypot(x/.276,(y-.747)/.227),.955,1.045))));
 for(const s of sides){
  const x=s*(baby?.156:.088),y=baby?.865:1.271;
  eye(r.head,x,y,baby?.239:.175,baby?.061:.034,baby?.066:.034,baby?'#dcf0c0':'#95bd59',ink,baby?.81:.68,s*.55);
  const leg=s<0?r.legL:r.legR;
  if(baby){form(leg,c,[[.006,0],[.017,.097],[.102,.11],[.212,.125],[.29,0]],s*.171);arm(s,c,[s*.397,.346,.03],.068,[s*.389,.445,.022],.59)}
  else{
   const limb=form(leg,c,[[.047,0],[.068,.034],[.115,.039],[.224,.068],[.349,.099],[.455,.107],[.5,0]],s*.158);
   tint(limb,(x,y)=>new T.Color(brown).lerp(new T.Color(c),T.MathUtils.smoothstep(y,.072,.197)));
   ball(leg,brown,[s*.16,.049,.039],[.077,.046,.127]);
   for(let i=-1;i<=1;i++)ball(leg,brown,[s*.16+i*.043,.033,.14-i*i*.007],[.029,.032,.067]).rotation.y=.18*i;
   const end=[s*.549,.57,.034],hand=arm(s,c,end,.087,[s*.387,.794,.048],.65);
   const a=hand.parent.children.find(n=>n.isMesh);tint(a,(x,y)=>new T.Color(brown).lerp(new T.Color(c),T.MathUtils.smoothstep(y,.561,.668)));
   ball(hand,brown,end,[.061,.068,.056]);
   for(let i=0;i<4;i++)ball(hand,brown,[s*(.523+.026*i),.509+i*.015,.061],[.019,.058,.021]).rotation.z=s*.62;
  }
 }
 arc(line,r.head,'#583621',surface,.082,baby?.743:1.203,.012,.005).name='restMouth';
 const grin=group(r.head,[0,baby?.746:1.2,baby?.294:.24]);grin.name='laughFace';grin.visible=false;
 const lids=baby?[[.09,.852],[.152,.897],[.212,.851]]:[[.037,1.26],[.072,1.284],[.107,1.26]];
 for(const side of sides)line(grin,ink,lids.map(([across,height])=>[side*across,height,surface(across,height)+.005]),baby?.014:.011);
 const smileHeight=baby?.718:1.18;
 for(const [tone,level,wide,tall,lift] of [['#431e24',0,baby?.111:.102,.074,.005],[white,.042,.08,.015,.009],['#f48279',-.037,.066,.022,.009]]){
  sheet(grin,tone,(along,up)=>{
   const fraction=along*2-1,across=wide*fraction,height=smileHeight+level+tall*(up*2-1)*Math.sqrt(1-fraction**2);
   return [across,height,surface(across,height)+lift];
  },28,10,false);
 }
 r.hat.visible=!baby&&access;
 if(r.hat.visible){
  const seat=new T.CatmullRomCurve3(rows.map(([height,width,depth=width])=>V([width,height,depth])),false,'catmullrom',.45).getPoint(1-1.25/(rows.length-1));
  const depth=center(seat.y),pivot=r.hatSegs[0].userData.worldOrigin;
  const lip=[[seat.y,seat.x*.93,seat.z*.93],[seat.y+.003,seat.x+.005,seat.z+.005],[seat.y+.014,seat.x+.003,seat.z+.003]];
  form(r.hat,red,[...lip,[1.379,.046,.041],[1.397,.026],[1.411,.023],[1.413,0]],0,depth,([across,height,forward])=>[across,height,forward+(pivot[2]-depth)*T.MathUtils.smoothstep(height,seat.y,pivot[1])]).name='suctionCup';
  mesh(r.hatSegs[0],new T.CylinderGeometry(.014,.015,.203,16),brown,[0,1.498,.051],'plungerHandle');
 }
}
export function lubi({start,ball,form,arm,eye,line,mesh,stroke}){
 const r=start(.51,[.365,.614,0],[.139,.255,0],{meta:{hasSeparateHead:false,hasTail:true},hatPivot:[.035,1.01,0]}),head=r.head,c='#fa8fb0',purple='#86214d';
 const rows=[[.162,0],[.207,.234,.228],[.33,.381,.346],[.55,.448,.407],[.748,.411,.378],[.923,.309,.264],[1.024,.158,.139],[1.052,0]];
 head.userData.faceSurface=formFront(rows);
 const body=form(r.spine,c,rows);
 bindNeck(r,body,.21,.456);
 tint(body,(x,y,z)=>new T.Color(c).lerp(new T.Color('#ff6082'),soft(Math.abs(x),.24,.105)*soft(y,.614,.106)*Math.max(0,z*3)).lerp(new T.Color('#ffe6db'),(1-T.MathUtils.smoothstep(Math.hypot(x/.274,(y-.291)/.187),.93,1.12))*T.MathUtils.smoothstep(z,.06,.13)));
 for(const s of sides){
  mesh(head,new T.TorusGeometry(.056,.022,12,30),c,[s*.283,.946,.026]);ball(head,'#ffe1d2',[s*.283,.946,.018],[.055,.054,.016]);
  eye(head,s*.124,.765,.355,.036,.037,'#142540','#1d4476',.82,s*.32);
  const end=[s*.494,.291,.133],hand=arm(s,c,end,.088,[s*.462,.432,.103],1.04);
  for(let j=-1;j<=1;j++)ball(hand,purple,[end[0]+.043*j,.226+j*j*.013,.155+.027*j],[.019,.036,.022]);
  const leg=s<0?r.legL:r.legR;
  ball(leg,c,[s*.143,.18,0],[.111,.161,.11]);ball(leg,purple,[s*.146,.067,.032],[.114,.067,.135]);
  for(let j=-1;j<=1;j++)ball(leg,purple,[s*.144+.061*j,.049,.123],[.046,.047,.067]);
 }
 ball(r.tail,c,[0,.301,-.308],[.116,.074,.119]);
 form(head,'#af195b',[[.618,0],[.634,.045,.027],[.68,.074,.054],[.717,.062,.037],[.728,0]],0,.405);
 ball(head,'#811931',[0,.567,.407],[.058,.03,.014]).name='restMouth';ball(head,white,[0,.578,.42],[.033,.015,.008]).name='restMouth';
 for(const s of sides)stroke(r.hatSegs[0],'#ff5426',[[.035,1.01,0],[.059,1.1,0],[s<0?.06:.176,s<0?1.243:1.157,0]],t=>.024*Math.min(1,Math.sqrt(1-t)*3));
}
export function pig({start,ball,form,line,eye,arm,mesh,sheet}){
 const r=start(.617,[.371,.562,0],[.117,.298,.013],{meta:{hasSeparateHead:false}}),b=r.head,z=front(.742,.372,.298,.256,.191);
 const cheeks=front(.718,.372,.324,.267,.191),hood=front(.617,.459,.458,.415);
 b.userData.faceSurface=(across,height)=>Math.max(cheeks(across,height),hood(across,height));
 ball(b,red,[0,.617,0],[.459,.458,.415],44);
 tint(ball(b,skin,[0,.718,.191],[.372,.324,.267],60),blush(skin,.236,-.089,.094));
 ball(b,red,[0,.944,.051],[.342,.175,.285],40);
 for(const s of sides){
  ball(b,skin,[s*.339,.914,.045],[.084,.148,.101]).rotation.z=s*.58;
  ball(b,gold,[s*.131,1.018,.262],[.102,.071,.049]).rotation.x=-.54;
  const x=s*.139,y=.782;
  eye(b,x,y,z(x,y),.074,.085,white,'#692c19',.82,s*.29);
  line(b,brown,[[s*.076,.892,z(.076,.892)+.011],[s*.126,.917,z(.126,.917)+.012],[s*.185,.898,z(.185,.898)+.01]],.012).name='restBrow';
  mesh(b,new T.ConeGeometry(.027,.094,16).rotateX(Math.PI),white,[s*.283,.894,.312]);
  const end=[s*.514,.371,.093],hand=arm(s,red,end,.105),axis=V(end).sub(V(hand.parent.userData.worldOrigin)).normalize();
  const cuff=mesh(hand.parent,new T.TorusGeometry(.095,.026,12,32),gold,V(end).addScaledVector(axis,-.083).toArray(),'wristTrim');cuff.quaternion.setFromUnitVectors(V([0,0,1]),axis);
  ball(hand,red,end,[.098,.102,.101]);
  const leg=s<0?r.legL:r.legR;
  ball(leg,red,[s*.119,.173,0],[.114,.168,.119]);ball(leg,red,[s*.119,.082,.067],[.119,.083,.156]);
  for(let i=-1;i<=1;i++)ball(leg,'#cd1923',[s*.119+i*.056,.058,.174],[.048,.056,.056]);
 }
 line(b,red,[[-.331,.933,.19],[-.23,.962,.284],[0,.983,.347],[.23,.962,.284],[.331,.933,.19]],.041);
 const nose=sheet(b,skin,(u,v)=>{const a=tau*u,k=Math.sin(v*Math.PI),x=.124*k*Math.sin(a),y=-.068*Math.cos(v*Math.PI),d=soft(Math.abs(x),.048,.026)*soft(y,0,.033);return [x,.677+y,.442+.086*k*Math.cos(a)-(Math.cos(a)>0?.045*d:0)]},100,52);
 tint(nose,(x,y,z)=>new T.Color(skin).lerp(new T.Color('#934735'),z>.46?soft(Math.abs(x),.048,.023)*soft(y,.677,.029):0));
 arc(line,b,'#8b413d',(across,high)=>Math.max(z(across,high),.417-1.02*across*across),.124,.568,.037,.009).name='restMouth';
 ball(r.spine,'#ac1420',[0,.357,.347],[.154,.088,.04]);ball(r.spine,gold,[0,.357,.368],[.133,.073,.031]);
 for(const s of sides)ball(r.spine,red,[s*.042,.357,.398],[.014,.045,.009]).rotation.z=.39;
}
