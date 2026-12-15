import * as T from 'three';
import {sides,tau,front,soft,tint,white,ink} from './sculpt.js';
const fur='#e1a567',cream='#ffdfad',dress='#21202f',pink='#ffaec9';
const furPattern=(x,y,z)=>{
 const a=Math.atan2(x,z), stripe=soft(Math.cos(10*a+4*y),0,.31)*Math.min(1,Math.abs(a)*1.8);
 return new T.Color(fur).lerp(new T.Color('#af6438'),stripe*.55).lerp(new T.Color(cream),Math.max(0,z*3.3)*soft(x,0,.17));
};
export function cat({key,start,form,ball,line,eye,arm,stroke,sheet,patch}){
 const maid=key==='maodie_maid',r=start(.77,[.195,.66,.065],[.135,.37,0],{meta:{hasTail:true,strideAmp:.35}}),h=r.head,b=r.spine;
 const faceZ=front(1.015,.368,.304,.297,.027);
 const chin=front(.849,.111,.062,.051,.258),muzzle=front(.926,.091,.061,.052,.281);
 h.userData.faceSurface=(across,height)=>{
  const jaw=chin(across,height),cheek=muzzle(Math.abs(across)-.071,height);
  return Math.max(faceZ(across,height),jaw>.258?jaw:0,cheek>.281?cheek:0);
 };
 tint(ball(h,fur,[0,1.015,.027],[.368,.304,.297],64),(x,y,z)=>{
  const color=furPattern(x,y,z),u=Math.abs(x);
  const forehead=soft(u,.05+.14*y,.015)*soft(y,.226,.093)+soft(u,0,.014)*soft(y,.24,.071);
  const cheek=soft(y,.07-.48*u,.017)+soft(y,.01-.5*u,.019);
  return color.lerp(new T.Color('#a95a2d'),Math.min(.65,(forehead+cheek*soft(u,.32,.078))*.64)).lerp(new T.Color(cream),soft(y,-.14,.11)*Math.max(0,z*3.6));
 });
 tint(form(b,fur,[[.16,0],[.21,.19],[.38,.267,.22],[.58,.243,.221],[.73,.21],[.84,.157],[.86,0]]),furPattern);
 const tail=stroke(r.tail,fur,[[0,.34,-.19],[.23,.25,-.29],[.39,.29,-.3],[.455,.48,-.25],[.421,.61,-.22]],t=>.069*Math.min(1,Math.sqrt(1-t)*3.3));
 tint(tail,(x,y)=>Math.sin(y*46)>.38?'#b9733c':fur);
 ball(h,cream,[0,.849,.258],[.111,.062,.051]);
 for(const s of sides){
  if(!maid){
   ball(h,fur,[s*.235,1.211,.052],[.095,.069,.093]).rotation.z=-s*.49;
   ball(h,'#cf875b',[s*.25,1.203,.122],[.064,.039,.037]).rotation.z=-s*.51;
  }
  const x=s*.132,y=1.047,z=faceZ(x,y);
  const {w}=eye(h,x,y,z,.063,.049,'#542c1c','#75401e',.92,s*.32,s*.46);
  line(w,'#432416',[[x-s*.059,y+.003,z+.008],[x,y+.047,z+.009],[x+s*.078,y+.023,z]],.008);
  ball(h,cream,[s*.071,.926,.281],[.091,.061,.052]);
  line(h,'#673326',[[0,.932,.336],[s*.008,.903,.332],[s*.043,.893,.329],[s*.086,.907,.331]],.0055).name='restMouth';
  for(let i=0;i<3;i++)line(h,'#ffe4bc',[[s*.094,.94-i*.021,.327],[s*.216,.951-i*.029,.302],[s*(.38-i*.023),.969-i*.053,.24]],.0026);
  const leg=s<0?r.legL:r.legR;
  tint(ball(leg,fur,[s*.13,.218,-.018],[.105,.214,.106]),furPattern);
  ball(leg,maid?white:'#f2c689',[s*.13,.073,.045],[.109,.074,.14]);
  const end=maid?[s*.355,.443,.1]:[s*.19,s<0?.265:.207,.209];
  const hand=arm(s,maid?dress:fur,end,.093,undefined,.81);
  const a=s<0?r.armL:r.armR;
  if(maid){ball(a,white,[s*.265,.59,.07],[.132,.133,.134]);ball(hand,white,[...end],[.087,.079,.09]);ball(hand,'#f4a9ab',[end[0],end[1],end[2]+.079],[.044,.037,.014])}
  else{tint(a.children.find(n=>n.isMesh),(x,y,z)=>new T.Color(fur).lerp(new T.Color('#ad693d'),soft(Math.cos(y*35),0,.46)*.45));ball(hand,'#eabe84',end,[.082,.077,.092]);for(let j=-1;j<=1;j++)ball(hand,'#efc78e',[end[0]+j*.039,end[1]-.028,end[2]+.058],[.033,.046,.044],16)}
 }
 ball(h,maid?'#c35848':'#995736',[0,.958,.335],[.041,.023,.018]);patch(h,'#894130',[[-.038,.961],[0,.924],[.038,.961]],.347);
 if(!maid)return;
 // 帽边沿脸部椭圆缝合，裙摆与围裙分别起褶。
 ball(h,'#e5e9f4',[0,1.057,-.079],[.391,.335,.298]);
 sheet(h,white,(u,v)=>{const a=tau*u,l=.94+v*(.235+.03*Math.sin(19*a));return [.364*l*Math.sin(a),1.017+.309*l*Math.cos(a),.153+.045*Math.sin(v*3.14)+.023*Math.cos(19*a)*v-.085*v]},114,10);
 form(b,dress,[[.24,.32],[.47,.278],[.7,.219],[.81,.162]]);
 function flounce(c,top,bottom,waist,hem){sheet(b,c,(u,v)=>{const a=tau*u,rad=waist+(hem-waist)*Math.sin(v*1.44)+Math.cos(18*a)*v*.014;return [rad*Math.sin(a),top+(bottom-top)*v+v*v*.013*Math.cos(18*a),rad*.86*Math.cos(a)]},108,10)}
 flounce(dress,.58,.167,.213,.416);flounce(white,.558,.215,.24,.427);flounce('#e9ebf6',.41,.32,.36,.423);flounce(white,.785,.612,.157,.276);
 ball(b,white,[0,.507,.207],[.17,.166,.067]);
 for(const s of sides)ball(b,dress,[s*.056,.63,.255],[.069,.039,.033]).rotation.z=s*.3;
 ball(b,'#d9aa60',[0,.63,.28],.029);
}

export function plush({key,start,ball,eye,line,sheet,form,arm,stroke,patch,group}){
 const uniform=key==='anon_school',gold='#ffca32',skin='#ffe0c8',suit=uniform?'#cfcee6':gold,plaid='#263936';
 const r=start(.74,[.25,.632,.015],[.127,.245,.015]),h=r.head,b=r.spine;
 const surface=front(1.012,.421,.328,.347,.029);
 h.userData.faceSurface=surface;
 ball(h,pink,[0,1.076,uniform?-.064:-.046],uniform?[.461,.382,.379]:[.452,.366,.348],48);
 tint(ball(h,skin,[0,1.012,.029],[.421,.328,.347],56),(x,y,z)=>new T.Color(skin).lerp(new T.Color('#f89393'),.72*soft(Math.abs(x),.277,.07)*soft(y,-.075,.044)*Math.max(0,z*4)));
 for(const s of sides){
  ball(h,skin,[s*.411,.987,0],[.063,.074,.042]);
  const x=s*.197,y=1.018,z=surface(x,y);
  const {w,p}=eye(h,x,y,z,.098,.1,'#302333','#736878',.87,s*.39,s*.055);
  ball(p,'#a998a4',[x+s*.036,y-.05,z+.041],[.023,.019,.006]);
  line(w,ink,[[x-s*.099,y+.038,z+.017],[x-s*.035,y+.095,z+.024],[x+s*.061,y+.084,z+.021],[x+s*.117,y+.002,z+.006],[x+s*.064,y-.076,z+.014]],.012);
  for(let j=0;j<2;j++)line(w,ink,[[x+s*(.041+j*.02),y+.076-j*.012,z+.018],[x+s*(.063+j*.029),y+.129-j*.014,z+.008]],.007);
  line(h,'#623b44',[[x-s*.068,1.136,surface(x-s*.068,1.136)+.009],[x,1.162,surface(x,1.162)+.01],[x+s*.043,1.151,surface(x+s*.043,1.151)+.008]],.006).name='restBrow';
  // 耳后长发和向外翻卷的鬓发。
  const lock=group(h,[s*.353,1.052,.095]);lock.name=s<0?'lockL':'lockR';
  stroke(lock,'#f59dbb',[[s*.29,1.23,-.01],[s*.383,.993,.03],[s*.368,.63,.11],[s*.406,.394,.124]],t=>.097*Math.sin(Math.PI*t)**.38,.75);
  stroke(h,pink,[[s*.2,1.285,.185],[s*.368,1.12,.18],[s*.388,.91,.178],[s*.487,.762,.151]],t=>.067*Math.sin(Math.PI*t)**.58,.76);
  stroke(lock,'#ffb7ce',[[s*.366,1.07,.141],[s*.371,.844,.207],[s*.368,.555,.222],[s*.343,.338,.202]],t=>.044*Math.sin(Math.PI*t)**.3);
  const foot=s<0?r.legL:r.legR;
  ball(foot,uniform?'#292631':gold,[s*.127,.161,.02],[.104,.163,.107]);ball(foot,uniform?'#322b32':gold,[s*.128,.075,.075],[.119,.075,.153]);
  const end=[s*(uniform?.432:.396),uniform?.413:.444,.079],hand=arm(s,suit,end,.102,undefined,.85);
  ball(hand,uniform?skin:gold,end,[.091,.094,.09]);
  if(uniform){
   const trim=new T.Group();trim.name='wristTrim';hand.parent.add(trim);
   const axis=hand.position.clone().normalize();
   trim.position.copy(hand.position).addScaledVector(axis,-.094);
   trim.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),axis);
   for(const offset of [-.015,.015]){
    const stripe=new T.Mesh(new T.TorusGeometry(.094,.009,8,24),new T.MeshStandardMaterial({color:'#40405b'}));
    stripe.position.z=offset;trim.add(stripe);
   }
  }
  else for(let j=-1;j<=1;j++)line(hand,'#77491d',[[end[0]+.029*j,end[1]-.059,.099],[end[0]+j*.043,end[1]-.119,.123]],.009);
 }
 // 笑口上沿和舌尖依照脸部曲率取深度。
 for(const tongue of [false,true])sheet(h,tongue?'#eb898f':ink,(u,v)=>{const a=u*2-1,x=a*(tongue?.075:.151),y=.826+.092*a*a+.056*(1-a*a)*v;
  const py=tongue?.834+.017*a*a+.019*(1-a*a)*v:y;return [x,py,surface(x,py)+(tongue?.01:.006)]},36,6,false).name='restMouth';
 for(const [from,to,end,width] of [[-.27,-.362,1.012,.074],[-.19,-.255,1.118,.082],[-.167,-.094,1.087,.058],[-.079,.015,1.091,.068],[.019,.207,1.145,.117],[.16,.306,1.091,.086],[.254,.389,1.034,.071]]){
  stroke(h,pink,[[from,1.353,.141],[from*.55+to*.45,1.248,.321-Math.abs(from)*.46],[to,end,surface(to,end)+.035]],t=>width*Math.sin(t*Math.PI)**.69,.68);
 }
 if(!uniform){
  // 兜帽只覆盖帽檐以上，前额留出刘海，两侧向耳后延伸。
  const brim=a=>1.116+.198*Math.cos(a);
  sheet(h,gold,(u,v)=>{
   const a=tau*u,phi=v*Math.PI/2,q=Math.cos(phi),base=brim(a);
   return [.478*q*Math.sin(a),base+(1.523-base)*Math.sin(phi),.439*q*Math.cos(a)-.026];
  },72,22);
  sheet(h,'#ffcf42',(u,v)=>{const a=tau*u,q=1+.024*Math.sin(Math.PI*v);return [.478*q*Math.sin(a),brim(a)+v*.038,.439*q*Math.cos(a)-.026]},80,8);
  ball(b,gold,[0,.49,-.034],[.386,.438,.352],44);ball(b,'#fff7df',[0,.456,.205],[.287,.297,.149],44);
 }else{
  form(b,suit,[[.262,0],[.3,.236,.178],[.586,.25,.174],[.735,.169,.142],[.754,0]]);
  const skirt=sheet(b,plaid,(u,v)=>{const a=tau*u,d=.232+.086*v+.014*Math.cos(18*a);return [Math.sin(a)*d,.359-v*.159+.009*v*Math.cos(18*a),Math.cos(a)*d*.81]},144,31);
  tint(skirt,(x,y,z)=>{let a=Math.atan2(x,z/.81);return Math.cos(a*18)>.91||Math.cos(y*108)>.92?'#d1c897':Math.sin(a*18)*Math.sin(y*108)>0?'#4b6257':plaid});
  for(const s of sides){patch(b,white,[[0,.676],[s*.205,.694],[s*.157,.549],[0,.592]],.184);ball(b,'#444254',[s*.148,.476,.149],[.065,.024,.009])}
  patch(b,plaid,[[-.045,.628],[.045,.628],[.031,.565],[.054,.426],[0,.378],[-.054,.426],[-.031,.565]],.197);
  for(let i=0;i<4;i++)line(b,'#dbcea0',[[-.035,.437+.044*i,.201],[.036,.466+.044*i,.201]],.004);
 }
}
