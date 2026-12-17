import * as THREE from 'three';
import {formFront,front,ink,sides,soft,tau,white,tint} from './sculpt.js';

const black='#231e26',cream='#fff2db',silver='#cbcbd3',gold='#efac46';

function body(tools,design){
  const {start,ball,mesh,arm,form}=tools;
  const {coat,sleeve=coat,pants,shoe,skin,width,depth,waist,neck,step,boot=.095,tail=false}=design;
  const ankle=width*.45,shoulder=neck-.091;
  const rig=start(neck,[width*.84,shoulder,0],[ankle,waist,0],{
    hatPivot:[0,neck+.49,0],tail:[0,waist+.036,-depth*.74],meta:{strideAmp:step,hasTail:tail}
  });
  const {head,spine,hat,hatSegs:[tip]}=rig;
  spine.userData.robeColor=coat;
  const orb=(parent,color,at,size)=>ball(parent,color,at,size,13);
  const block=(parent,color,at,size)=>mesh(parent,new THREE.BoxGeometry(...size),color,at);
  const band=(parent,color,at,top,bottom,tall,ratio=1)=>mesh(parent,new THREE.CylinderGeometry(top,bottom,tall,32).scale(1,1,ratio),color,at);
  const torso=[[waist-.033,0,0],[waist-.026,width*.94,depth*.98],[waist+.03,width,depth],[waist+(shoulder-waist)*.38,width*(design.tee?1.03:.92),depth*.973],[shoulder-.05,width*.99,depth*.98],[shoulder,width,depth*.91],[neck-.023,width*.66,depth*.61],[neck,.081,.076],[neck+.009,0,0]];
  form(spine,coat,torso);
  const chest=formFront(torso);
  const seam=(color,points,size=.012,offset=.007)=>tools.stroke(spine,color,points.map(([across,height])=>[across,height,chest(across,height)+offset]),size,1,12);
  const panel=(color,side,rows,offset=.009)=>{
    const profile=new THREE.CatmullRomCurve3(rows.map(row=>new THREE.Vector3(...row)),false,'catmullrom',.31);
    return tools.sheet(spine,color,(along,down)=>{
      const {x:height,y:inner,z:outer}=profile.getPoint(down);
      const across=side*THREE.MathUtils.lerp(inner,outer,along);
      return [across,height,chest(across,height)+offset];
    },10,16,false);
  };
  ball(spine,skin,[0,neck-.004,0],[.105,.126,.108]);
  for(const side of sides){
    const leg=side<0?rig.legL:rig.legR,joint=side*ankle;
    const legWidth=design.legWidth??ankle*.926;
    band(leg,pants,[joint,(waist+.114)/2,0],legWidth,legWidth*.8,waist-.042,1.05);
    orb(leg,pants,[joint,waist-.014,0],[legWidth,legWidth,legWidth]);
    if(design.sock)band(leg,design.sock,[joint,.153,0],legWidth*.95,legWidth*.91,.133,1.15);
    ball(leg,shoe,[joint,.081,.032],[boot,.072,.134],16);
    orb(leg,design.sole??cream,[joint,.032,.037],[boot*1.03,.033,.14]);
    if(design.lace)for(const height of [.098,.117]){
      const reach=height>.1?.144:.157;
      tools.stroke(leg,design.lace,[[joint-.047,height,reach-.019],[joint,height,reach],[joint+.047,height,reach-.019]],.007,1,6);
    }
    const palm=waist+.055,across=side*(width+.115),reach=.101;
    const hand=arm(side,sleeve,[across,palm,reach],design.cuff??.071,[side*(width+.076),.5*(palm+shoulder),-.018]);
    if(design.tee||design.trim){
      const fabric=hand.parent.getObjectByName('arm');
      const uv=fabric.geometry.attributes.uv;
      tint(fabric,(_across,_height,_depth,index)=>{
        const progress=uv.getY(index);
        if(design.tee&&progress>.45)return skin;
        if(design.trim&&progress>(design.tee?.36:.76))return design.trim;
        return tools.options.palette?.robe??sleeve;
      });
    }
    const size=design.hand??.073;
    ball(hand,skin,[across,palm,reach],[size,size*1.03,size*.88],16);
    orb(hand,skin,[across-side*size*.65,palm+size*.23,reach+size*.5],[size*.47,size*.57,size*.4]);
    for(const offset of [-1,0,1])orb(hand,skin,[across+side*size*.19,palm+offset*size*.41,reach+size*.66],[size*.59,size*.24,size*.24]);
  }
  return {rig,spine,head,hat,tip,orb,block,band,chest,seam,panel,neck};
}

function portrait(tools,parts,design){
  const {head,orb,neck}=parts;
  const {skin,hair,center,width,height,depth,eyes,mouth,jaw=.83,anime=false}=design;
  const [gap,eyeY,radius,tall,iris]=eyes;
  const rows=[[-1,0,0],[-.949,design.chin??.32,.42],[-.765,jaw*.78,.697],[-.51,jaw,.886],[-.18,1,.995],[.21,.994,.979],[.56,.887,.839],[.82,.62,.567],[.97,.251,.254],[1,0,0]]
    .map(([fraction,across,forward])=>[center+height*fraction,width*across,depth*forward]);
  const base=new THREE.Color(skin),cheek=new THREE.Color(anime?'#fd8f9c':'#d75d4d');
  const [broad,length,projection]=design.nose??[1,0,0],nose=eyeY-length;
  const relief=(across,level)=>{
    if(!projection||Math.abs(across)>broad*2)return 0;
    const bridge=soft(across,0,broad*.44)*soft(level,nose+.033,.052);
    const tip=soft(across,0,broad*.59)*soft(level,nose,.024);
    const wing=soft(Math.abs(across),broad*.48,broad*.29)*soft(level,nose-.006,.014);
    return projection*(.49*bridge+.63*tip+.31*wing);
  };
  const outline=new THREE.CatmullRomCurve3(rows.map(row=>new THREE.Vector3(...row)),false,'catmullrom',.45);
  const face=anime?tools.form(head,skin,rows):tools.sheet(head,skin,(around,rise)=>{
    const angle=tau*around-.56*Math.sin(tau*around);
    const section=outline.getPoint(rise+.57*Math.sin(tau*rise)/tau);
    const across=section.y*Math.sin(angle),forward=section.z*Math.cos(angle);
    return [across,section.x,forward+(forward>0?relief(across,section.x):0)];
  },56,56);
  tint(face,(across,level,forward)=>{
    if(forward<0)return base;
    const blush=soft(Math.abs(across),gap+.044,.083)*soft(level,eyeY-tall-.034,.055);
    const shade=soft(Math.abs(across),gap,.078)*soft(level,eyeY+.015,.052);
    return base.clone().lerp(cheek,blush*(anime?.6:.35)).multiplyScalar(1-shade*(anime?.08:.29));
  });
  const frontOfFace=formFront(rows);
  const surface=(across,level)=>frontOfFace(across,level)+relief(across,level);
  head.userData.faceSurface=surface;
  head.userData.expressionSize=[mouth[0],mouth[1],tall,gap*1.28];
  head.userData.emojiRadius=radius;
  const curve=(color,points,size,offset=.006)=>tools.line(head,color,points.map(([across,level])=>[across,level,surface(across,level)+offset]),size);
  for(const side of sides){
    orb(head,skin,[side*width*.986,eyeY-.047,-.006],[.054,.079,.05]);
    orb(head,design.ear??'#dc8f77',[side*width*1.02,eyeY-.043,.016],[.029,.045,.026]);
    const horizontal=side*gap;
    const eyeDepth=surface(horizontal,eyeY)+.003;
    const eye=tools.eye(head,horizontal,eyeY,eyeDepth,radius,tall,white,iris,design.iris??(anime?.86:.72),side*Math.asin(gap/width),side*(design.tilt??0));
    const lid=[[-1,.04],[-.54,.83],[.13,.98],[.73,.69],[.98,.19]];
    if(anime)lid.push([1.33,.48]);
    tools.stroke(eye.w,anime?ink:'#55302a',lid.map(([across,up])=>[horizontal+side*radius*across,eyeY+tall*up,eyeDepth+.005]),progress=>(anime?.011:.006)*Math.sin(Math.PI*progress)**.48,1,12);
    const [lift,inner,peak,outer,thickness,asymmetry=0]=design.arch??[.036,-.006,.012,-.004,.007];
    const brow=eyeY+tall+lift+side*asymmetry;
    const line=[[gap-radius-.012,brow+inner],[gap-.008,brow+peak],[gap+radius*.66,brow+peak*.7],[gap+radius+.018,brow+outer]].map(([across,level])=>[across*side,level]);
    curve(design.brow??hair,line,thickness).name='restBrow';
  }
  if(!anime)for(const side of sides)orb(head,'#884e39',[side*broad*.44,nose-.013,surface(side*broad*.44,nose-.013)],[broad*.136,.004,.004]);
  const smile=amount=>mouth[0]+mouth[2]*(amount**2-.33)+amount*(mouth[3]??0);
  if(design.grin){
    for(const [color,extent,lower,upper,offset] of [[ink,1,-1,1,.005],[cream,.84,-.05,.82,.008],['#ee8183',.55,-.8,-.47,.009]]){
      tools.sheet(head,color,(along,rise)=>{
        const amount=(along*2-1)*extent,across=amount*mouth[1];
        const level=smile(amount)+design.grin*Math.sqrt(1-amount**2)*THREE.MathUtils.lerp(lower,upper,rise);
        return [across,level,surface(across,level)+offset];
      },24,5,false).name='restMouth';
    }
  }else{
    curve(design.lip??ink,[-1,-.61,0,.61,1].map(amount=>[mouth[1]*amount,smile(amount)]),design.lipSize??.009).name='restMouth';
  }
  const cap=(color,length,extra,peak=0)=>tools.sheet(head,color,(around,rise)=>{
    const angle=tau*around,polar=length(angle)*rise;
    const across=(width+extra+.014)*Math.sin(polar)*Math.sin(angle);
    const level=center+(height+extra+peak)*Math.cos(polar);
    const forward=(depth+extra+.014)*Math.sin(polar)*Math.cos(angle);
    return [across,level,forward];
  },54,16);
  const strand=(parent,color,points,size,flat=.69)=>tools.stroke(parent,color,points,progress=>size*Math.pow(Math.max(0,Math.sin(Math.PI*(.12+progress*.88))),.66),flat,16);
  const part=(side,points)=>points.map(([across,level,forward])=>[across*side,level+neck,forward]);
  return {...parts,surface,curve,cap,strand,part};
}

function crop(person,color,sidesColor,top,variation){
  const hairline=angle=>1.57-.68*Math.cos(angle)-.054*Math.cos(2*angle)+variation*Math.sin(4*angle);
  const fade=person.cap(sidesColor,angle=>hairline(angle)+.094,.011);
  const scalp=new THREE.Color(sidesColor),roots=new THREE.Color(color);
  tint(fade,(_across,_height,_depth,index)=>roots.clone().lerp(scalp,.8*THREE.MathUtils.smoothstep(fade.geometry.attributes.uv.getY(index),.75,1)));
  person.cap(color,angle=>.55*hairline(angle)+.417+.012*Math.sin(25*angle),.014,top);
}

function fizz(tools){
  const skin='#eeb492',hair='#292126',coat='#22222b';
  const person=portrait(tools,body(tools,{
    skin,coat,tee:true,trim:'#42404b',pants:'#4b505d',shoe:'#262636',width:.263,depth:.205,waist:.328,neck:.855,step:.57,cuff:.096,hand:.083,lace:white,boot:.105
  }),{skin,hair,center:1.152,width:.298,height:.322,depth:.286,eyes:[.113,1.138,.052,.026,'#5a3729'],mouth:[1.009,.072,-.005,-.01],jaw:.952,chin:.43,nose:[.066,.057,.044],arch:[.037,.008,.003,-.015,.014,.013],tilt:-.08});
  const {head,spine,orb,band,seam}=person;
  crop(person,'#403539','#a17962',.001,.014);
  band(spine,'#363542',[0,.797,0],.142,.156,.042,.88);
  band(spine,'#363542',[0,.321,0],.258,.25,.03,.8);
  for(let index=-2;index<=2;index++){
    const across=-.124+index*.018,length=[.014,.025,.043,.019,.012][index+2];
    seam(index===0?'#fa6548':'#d3d4e2',[[across,.648-length],[across,.648+length]],.005);
  }
  tools.stroke(head,'#393241',[[-.287,1.105,0],[-.299,1.305,-.03],[-.18,1.466,-.01],[0,1.5,.002],[.18,1.466,-.01],[.299,1.305,-.03],[.287,1.105,0]],.023,1.44,24);
  for(const side of sides){
    tools.ball(head,black,[side*.312,1.112,0],[.07,.113,.112]);
    orb(head,'#525066',[side*.366,1.112,0],[.029,.081,.08]);
    tools.mesh(head,new THREE.TorusGeometry(.057,.008,6,22).rotateY(Math.PI/2),'#f26453',[side*.389,1.112,0]);
    orb(head,'#242433',[side*.39,1.112,0],[.012,.041,.041]);
  }
  tools.stroke(head,black,[[-.354,1.113,.053],[-.343,1.005,.189],[-.169,.996,.296]],.011,1,14);
  orb(head,black,[-.157,.991,.293],[.053,.026,.03]);
}

function melon(tools){
  const skin='#e5ab7a',hair='#211e24',coat='#20292c';
  const person=portrait(tools,body(tools,{
    skin,coat,trim:'#141a20',pants:'#393e47',shoe:'#28212a',sole:'#654a3c',width:.232,depth:.158,waist:.43,neck:.934,step:.52,lace:'#816350'
  }),{skin,hair,center:1.219,width:.258,height:.322,depth:.254,eyes:[.112,1.224,.053,.015,'#51302a'],mouth:[1.093,.1,.033,.014],jaw:.847,chin:.366,grin:.036,tilt:.115,nose:[.069,.065,.057],arch:[.044,-.011,.015,-.005,.011,.009]});
  crop(person,hair,'#987960',.011,.009);
  const {spine,seam,orb,chest,curve,panel,head}=person;
  for(let index=-5;index<=5;index++){
    const lateral=index*.033,drop=(index/5)**2;
    person.strand(head,index%3?'#27232a':'#393039',[[lateral,1.436-.045*drop,.159-.035*drop],[lateral,1.511-.048*drop,.111],[lateral+.014,1.562-.055*drop,.072],[lateral+.017,1.577-.058*drop,.038]],.03);
  }
  panel('#161b1e',1,[[.919,-.09,.09],[.823,-.127,.127],[.659,-.098,.098],[.416,-.103,.103]]);
  const link=new THREE.TorusGeometry(.012,.004,5,10).scale(.76,1.18,1);
  for(const side of sides){
    curve('#ad6543',[[side*.15,1.221],[side*.183,1.217],[side*.201,1.203]],.004).name='restBrow';
    curve('#a65f44',[[side*.063,1.154],[side*.098,1.132],[side*.112,1.102]],.004).name='restMouth';
    seam('#80898e',[[.12*side,.832],[.098*side,.66],[.103*side,.416]],.005,.017);
    panel('#3c4747',side,[[.911,.086,.121],[.836,.116,.195],[.784,.112,.161],[.699,.099,.1]],.02);
    seam('#485151',[[.199*side,.563],[.127*side,.492]],.012);
    for(let index=0;index<10;index++){
      const fraction=index/10,across=side*.105*(1-fraction**1.73),level=.866-.204*fraction;
      const chain=tools.mesh(spine,link,silver,[across,level,chest(across,level)+.032]);
      chain.rotation.set(0,side*(index%2?.72:.13),-side*fraction*.71,'ZYX');
    }
  }
  orb(spine,silver,[0,.665,.183],[.024,.029,.009]);
  orb(spine,'#3a695b',[0,.665,.192],[.014,.019,.006]);
}

function leopard(tools){
  const skin='#da9068',hair='#1a1a26',coat='#752c36';
  const person=portrait(tools,body(tools,{
    skin,coat,trim:'#41252f',pants:'#34303b',shoe:'#36252a',sole:'#8e6041',width:.212,depth:.153,waist:.432,neck:.95,step:.64,boot:.09
  }),{skin,hair,center:1.23,width:.252,height:.321,depth:.255,eyes:[.106,1.23,.052,.023,'#63301d'],mouth:[1.094,.081,.018,.011],jaw:.801,chin:.296,arch:[.043,-.006,.004,-.004,.014,.004],nose:[.054,.071,.054],iris:.64,tilt:.087,lip:'#73392f',lipSize:.01});
  const {head,tip,spine,cap,orb,band,panel,seam,strand,rig}=person;
  cap(hair,angle=>1.786-.802*Math.cos(angle)+.118*Math.sin(angle*2),.031,.018);
  for(let index=0;index<7;index++){
    const amount=index/6;
    strand(index===0?tip:head,index%3?'#21212f':'#2e2c3c',[
      [-.166+amount*.098,1.484,.125-amount*.138],[-.069+amount*.145,1.469+amount*.083,.211-amount*.128],
      [.066+amount*.139,1.384+amount*.084,.268-amount*.107],[.132+amount*.107,1.304+amount*.067,.249-amount*.123],
      [.103+amount*.172,1.264+amount*.046,.254-amount*.182]],.053,.61);
  }
  strand(head,hair,[[-.104,1.542,.101],[-.202,1.447,.177],[-.244,1.315,.129],[-.234,1.185,.082]],.062);
  strand(head,'#343342',[[-.1,1.532,.119],[-.166,1.471,.188],[-.226,1.383,.16],[-.228,1.295,.131]],.029);
  panel(cream,1,[[.941,-.06,.06],[.88,-.115,.115],[.798,-.097,.066],[.72,-.046,-.04]]);
  panel('#47232c',1,[[.929,-.119,-.074],[.843,-.193,-.09],[.774,-.119,-.036],[.72,-.072,.02]],.014);
  panel('#54232c',1,[[.932,.076,.115],[.849,.071,.191],[.751,-.061,.09],[.629,-.17,-.046],[.572,-.18,-.119]],.022);
  seam('#e0a462',[[.077,.924],[.062,.842],[-.055,.753],[-.155,.624],[-.175,.57]],.007,.026);
  band(spine,'#322331',[0,.528,0],.22,.218,.088,.78);
  for(const height of [.49,.566])band(spine,gold,[0,height,0],.222,.222,.011,.79);
  band(spine,'#29bcb2',[0,.526,0],.222,.222,.018,.79);
  for(const side of sides){
    const leg=side<0?rig.legL:rig.legR;
    band(leg,'#422833',[side*.095,.166,0],.094,.086,.15,1.09);
    band(leg,'#985039',[side*.095,.229,0],.098,.097,.029,1.09);
    band(leg,gold,[side*.095,.209,0],.095,.095,.01,1.09);
    strand(head,hair,[[side*.182,1.266,-.098],[side*.198,1.133,-.12],[side*.162,1.012,-.108]],.064);
  }
  tools.mesh(head,new THREE.TorusGeometry(.023,.006,6,18),gold,[.267,1.11,.026]);
  orb(head,gold,[.267,1.136,.036],.018);
  orb(head,'#0b817f',[.268,1.056,.026],[.019,.035,.017]);
  orb(spine,gold,[-.022,.756,.18],[.042,.044,.014]);
  orb(spine,'#17ada4',[-.022,.756,.192],[.031,.033,.014]);
  orb(spine,gold,[0,.528,.18],[.038,.034,.012]);
}

function snowbell(tools) {
  const hair = '#552a49', berry = '#8c3f59', shine = '#c0696a', mint = '#51f4de';
  const jacket = '#028d9b', navy = '#203354', coral = '#fc455c', skin = '#ffdbbf';
  const person = portrait(tools, body(tools, {
    skin, coat:jacket, trim:coral, pants:navy, sock:cream, shoe:coral, sole:navy, lace:white,
    width:.202, depth:.155, waist:.402, neck:.867, step:.72, legWidth:.074, boot:.094, tail:true,
  }), {
    skin, hair, center:1.174, width:.328, height:.327, depth:.298, anime:true, jaw:.925,
    eyes:[.134,1.137,.079,.09,'#da7923'], mouth:[.989,.059,.021], tilt:.06, lip:'#762543',
  });
  const {head, rig, spine, cap, orb, band, strand, seam, panel, chest} = person;
  cap(hair, angle => 1.84 - 1.04 * Math.cos(angle), .036, .01);
  orb(head,hair,[0,1.136,-.181],[.35,.369,.188]);

  for (const side of sides) {
    const ear = tools.group(head,[side*.17,1.435,-.028]);
    ear.name = side < 0 ? 'lockL' : 'lockR';
    tools.form(ear,hair,[[0,.045,.046],[.105,.087,.07],[.226,.072,.054],[.345,.023,.022],[.365,0,0]],
      0,0,([across,rise,depth])=>[side*(.17+rise*.28)+across,1.435+rise,depth-.028-rise*.11]);
    const inside = orb(ear,'#ff9c98',[side*.22,1.615,.005],[.043,.135,.023]);
    inside.rotation.set(-.28,0,-side*.27);
    orb(ear,'#ffd7b1',[side*.206,1.568,.029],[.02,.052,.013]).rotation.copy(inside.rotation);
    const lock = [[.17,1.48,.122],[.292,1.324,.151],[.317,1.076,.13],[.35,.947,.108],[.284,.884,.161]];
    strand(head,berry,lock.map(([across,level,depth])=>[side*across,level,depth]),.084,.88);
    strand(head,shine,[[side*.25,1.39,.207],[side*.302,1.24,.21],[side*.32,1.078,.191]],.018);
    for (const offset of [0,.103]) {
      strand(head,hair,[[side*.221,1.384,-.12],[side*(.32-offset),1.145,-.185],
        [side*(.307-offset),.957,-.212],[side*(.391-offset),.855+offset,-.26]],.098,.94);
    }
    panel(cream,side,[[.823,.051,.113],[.745,.011,.15],[.661,.008,.076],[.572,.006,.012]],.012);
    seam(coral,[[side*.163,.728],[side*.096,.639],[side*.037,.592]],.013,.022);
    const leg = side < 0 ? rig.legL : rig.legR;
    band(leg,jacket,[side*.091,.209,0],.074,.074,.028,1.12);
    band(leg,coral,[side*.091,.174,0],.073,.073,.014,1.12);
    orb(leg,gold,[side*.168,.089,.061],[.017,.026,.025]);
  }
  for (const [offset,size] of [[-.19,.083],[-.087,.098],[.054,.077],[.157,.083]]) {
    const arc = Math.abs(offset);
    strand(head,berry,[[offset*.44,1.494,.087],[offset,1.433,.201-arc*.17],
      [offset+.046,1.337,.304-arc*.29],[offset+.104,1.243+arc*.38,.331-arc*.45]],size,.84);
  }
  strand(head,mint,[[-.093,1.5,.125],[-.058,1.437,.231],[.002,1.327,.331],[.083,1.257,.329]],.037,.75);
  for (const side of sides) {
    orb(head,coral,[-.255+side*.071,1.438+side*.038,.225],[.085,.056,.04]).rotation.z=side*.48;
  }
  orb(head,gold,[-.255,1.438,.259],.057);
  orb(head,cream,[-.267,1.458,.303],.013);
  tools.line(head,hair,[[-.265,1.398,.298],[-.255,1.425,.315],[-.219,1.444,.295]],.006);

  for (const [color,start,end] of [[navy,0,.69],[mint,.69,.8],[navy,.8,.92],[cream,.92,1]]) {
    tools.sheet(spine,color,(around,down)=>{
      const angle = around*tau, fold = start+(end-start)*down;
      const radius = .207+fold*(.081+.015*Math.cos(14*angle));
      return [Math.sin(angle)*radius,.519-fold*.192,Math.cos(angle)*radius*.824];
    },70,4);
  }
  band(spine,coral,[0,.527,0],.207,.214,.047,.822);
  band(spine,coral,[0,.836,0],.162,.188,.095,.91);
  for (const side of sides) {
    orb(spine,coral,[side*.055,.761,.157],[.069,.037,.033]).rotation.z=side*.38;
  }
  orb(spine,gold,[0,.749,.182],.038);
  seam(gold,[[0,.7],[0,.628],[0,.541]],.006,.019);
  orb(spine,cream,[0,.531,chest(0,.531)+.023],[.05,.034,.016]);
  tools.line(spine,navy,[[-.027,.547,.195],[.019,.547,.195],[-.006,.512,.195]],.007);

  const {tail} = rig;
  orb(tail,coral,[0,.478,-.194],[.099,.083,.092]);
  for (const [offset,color,radius] of [[0,hair,.138],[-.071,berry,.085],[.075,berry,.077],[.138,mint,.027]]) {
    strand(tail,color,[[offset*.35,.457,-.17],[offset,.534,-.329],
      [offset-.033,.415,-.495],[offset-.128,.227,-.629],[offset-.232,.239,-.746]],radius,.94);
  }
}

function host(tools,rose){
  const hair=rose?'#c88e72':'#d4e3fa',shine=rose?'#efbd92':'#eef5ff',shadow=rose?'#9f6053':'#8d9ecc';
  const skin='#ffdbc6',coat=rose?'#f68397':'#282f50',trim=rose?cream:'#f36386';
  const neck=rose?.826:.861,delta=neck-.826;
  const person=portrait(tools,body(tools,{
    skin,coat,trim:rose?cream:'#a2b3df',pants:skin,shoe:rose?'#973e52':'#2d334a',sock:rose?white:'#424467',width:.194,depth:.144,waist:.367,neck,step:rose?.52:.58,cuff:rose?.081:.073,legWidth:.071,boot:.086,lace:cream
  }),{skin,hair,center:neck+.293,width:rose?.337:.318,height:rose?.322:.342,depth:.288,eyes:rose?[.128,neck+.267,.077,.085,'#535fa8']:[.137,neck+.281,.074,.068,'#198ab4'],mouth:[neck+.147,rose?.056:.064,rose?.022:.005],jaw:rose?.954:.854,anime:true,brow:shadow,tilt:rose?-.05:.125,lip:'#713343',lipSize:.007});
  const {head,spine,tip,cap,strand,part,orb,band,seam,panel,rig}=person;
  cap(hair,angle=>1.83-1.1*Math.cos(angle),.032,rose?.036:.018);
  tools.ball(head,shadow,[0,neck+.23,-.157],[.345,.382,.198],28);
  for(const side of sides){
    const lock=tools.group(head,[side*.282,neck+.393,-.081]);
    lock.name=side<0?'lockL':'lockR';
    for(let index=0;index<3;index++){
      const reach=.229+.044*index;
      const locks=rose?[[.218,.492,-.061],[reach,.24,-.076],[reach+.038,.048,-.138],[reach+.101,-.066,-.148],[reach+.062,-.166,-.125],[reach-.009,-.124,-.089]]:
        [[.231,.482,-.073],[reach,.24,-.151],[reach+.03,.03,-.186],[reach+.01,-.218,-.239],[reach+.058,-.36,-.249],[reach+.134,-.438+index*.047,-.163]];
      strand(lock,index===0?shadow:hair,part(side,locks),rose?.093:.082,.91);
    }
    if(rose){
      strand(lock,hair,part(side,[[.243,.495,.126],[.321,.292,.136],[.296,.106,.174],[.339,-.012,.138],[.384,.041,.143],[.358,.059,.159]]),.061,.81);
      strand(lock,shine,part(side,[[.285,.462,.175],[.341,.287,.152],[.316,.114,.202],[.348,.01,.159]]),.018);
      for(const wing of sides)orb(lock,'#ec5076',[side*.314+wing*.036,.914,.211],[.051,.043,.024]).rotation.z=wing*.48;
      orb(lock,cream,[side*.314,.914,.237],.025);
      const leg=side<0?rig.legL:rig.legR;
      band(leg,'#f792aa',[side*.087,.189,0],.071,.07,.022,1.17);
      band(leg,cream,[side*.087,.218,0],.077,.073,.028,1.17);
    }else{
      strand(lock,hair,part(side,[[.239,.49,.136],[.299,.296,.151],[.273,.079,.159],[.25,-.14,.159],[.292,-.246,.115]]),.052,.74);
      strand(lock,shine,part(side,[[.274,.464,.146],[.303,.302,.194],[.276,.136,.197],[.265,-.117,.185]]),.013);
      strand(lock,shadow,part(side,[[.297,.27,-.067],[.359,.064,-.128],[.33,-.225,-.148],[.405,-.351,-.162]]),.024);
      strand(lock,'#9bdeee',part(side,[[.314,.241,-.054],[.372,.054,-.118],[.351,-.224,-.13],[.427,-.345,-.148]]),.021);
    }
    panel(rose?cream:'#4c557c',side,[[neck-.013,.052,.095],[neck-.069,.037,.157],[neck-.143,.002,.074],[neck-.188,0,.008]],.018);
  }
  if(rose){
    for(const side of sides){
      strand(head,hair,part(side,[[.016,.602,.092],[.074,.557,.205],[.123,.488,.257],[.229,.409,.215],[.27,.448,.167]]),.091,.54);
      strand(head,hair,part(side,[[.067,.606,.082],[.162,.542,.191],[.219,.489,.223],[.271,.36,.156]]),.071,.68);
      strand(head,shine,part(side,[[.041,.585,.167],[.094,.548,.254],[.171,.469,.284],[.232,.43,.213]]),.013);
      strand(head,shadow,part(side,[[.02,.592,.15],[.014,.485,.278],[.058,.418,.286],[.11,.398,.262]]),.021);
    }
    strand(head,hair,[[.025,1.43,.133],[-.021,1.377,.249],[.009,1.296,.305],[.094,1.231,.267]],.058);
  }else{
    for(let index=-2;index<=2;index++){
      const offset=index*.079,edge=Math.abs(index)/2;
      strand(head,index===-1?shine:hair,[[offset*.51,1.476,.103],[offset,1.388,.221-edge*.028],[offset-.029,1.312,.282-edge*.057],[offset-.034,1.209+edge*.071,.29-edge*.064]],.069,.52);
    }
    strand(head,shine,[[.122,1.447,.091],[.172,1.377,.197],[.251,1.245,.173],[.224,1.138,.207]],.064,.61);
  }
  const pleats=(color,from,to)=>tools.sheet(spine,color,(around,progress)=>{
    const down=from+(to-from)*progress;
    const angle=tau*around,radius=.196+(rose?.102*Math.sin(down*1.47):.059*down)+.014*Math.sin(angle*14);
    return [radius*Math.sin(angle),.508+delta*.38-down*.211+(rose?.011*Math.sin(angle*14)*down:0),radius*.84*Math.cos(angle)];
  },84,6);
  pleats(rose?'#ffd38f':'#424b80',0,rose?.8:.88);pleats(trim,.88,1);
  band(spine,rose?'#d95174':coat,[0,.519+delta*.38,0],.203,.213,.041,.84);
  if(rose){
    pleats('#f46e86',.8,.88);
    panel(cream,1,[[.748,-.079,.079],[.666,-.119,.119],[.532,-.096,.096]],.008);
    for(let index=0;index<2;index++)orb(spine,gold,[0,.564+index*.055,.152],.013);
    for(const side of sides){
      orb(spine,'#c23b5c',[side*.043,.703,.166],[.059,.046,.026]).rotation.z=side*.26;
      seam('#ed5376',[[side*.024,.706],[side*.046,.665],[side*.052,.609]],.014,.028);
    }
    orb(spine,gold,[0,.701,.196],.028);
    tools.stroke(head,'#de476a',[[-.344,1.196,.011],[-.274,1.361,.041],[0,1.496,.051],[.274,1.361,.041],[.344,1.196,.011]],.021,1.47,24);
    for(let index=0;index<5;index++){
      const angle=tau*index/5;
      orb(tip,cream,[-.22+.058*Math.cos(angle),1.389+.058*Math.sin(angle),.156],[.046,.045,.034]);
    }
    orb(tip,'#f13758',[-.223,1.402,.193],[.057,.056,.056]);
    strand(tip,'#4f935f',[[-.224,1.437,.198],[-.242,1.493,.119],[-.209,1.531,.079]],.011);
    orb(tip,'#6db561',[-.194,1.49,.131],[.053,.021,.027]).rotation.z=.56;
  }else{
    for(const side of sides){
      orb(head,'#44456a',[side*.342,1.119,.045],[.068,.125,.118]);
      orb(head,trim,[side*.387,1.119,.045],[.034,.083,.08]);
      const triangle=(offset,level,scale,color)=>{
        const wedge=new THREE.ConeGeometry(.117*scale,.235*scale,4).scale(1,1,.54);
        const ear=tools.mesh(head,wedge,color,[side*offset,level,.034+(1-scale)*.174]);
        ear.rotation.set(.004,0,-side*.35,'ZXY');
      };
      triangle(.255,1.458,1,'#373b64');triangle(.262,1.471,.72,'#9bdeee');
      tools.mesh(head,new THREE.TorusGeometry(.06,.008,6,18).rotateY(Math.PI/2),'#9bdeee',[side*.413,1.119,.046]);
      seam('#cfdaf7',[[side*.126,.789],[side*.08,.724],[side*.008,.676]],.009,.026);
    }
    band(spine,white,[0,.789,0],.149,.177,.081,.9);
    seam(trim,[[-.091,.798],[0,.757],[.091,.798]],.009,.05);
    seam(white,[[0,.675],[0,.613],[0,.536]],.008);
    orb(spine,gold,[0,.718,.176],.027);
    strand(spine,trim,[[0,.712,.176],[-.011,.67,.184],[.023,.618,.171],[.048,.633,.15]],.023);
    strand(tip,shine,[[0,1.472,.04],[.022,1.539,.07],[.102,1.548,.062],[.148,1.496,.046]],.024);
  }
}

function postcoon(tools){
  const fur='#946f58',dark='#30262a',coat='#5b4337',tan='#f5d7af';
  const {head,spine,rig,orb,seam,band,panel,block}=body(tools,{
    skin:dark,coat,sleeve:fur,trim:dark,pants:'#57443c',shoe:dark,sole:'#493b34',width:.209,depth:.171,waist:.357,neck:.808,step:.64,tail:true,cuff:.074,boot:.079
  });
  const coatOfFur=tools.ball(head,fur,[0,1.108,0],[.337,.286,.294],34);
  const base=new THREE.Color(fur),highlight=new THREE.Color('#c99d71');
  tint(coatOfFur,(across,level)=>base.clone().lerp(highlight,.25+.2*Math.sin(across*165+level*14)));
  tools.ball(head,tan,[0,.974,.219],[.167,.131,.178],32);
  const skull=front(1.108,.337,.286,.294),snout=front(.974,.167,.131,.178,.219);
  const surface=(across,height)=>Math.max(skull(across,height),snout(across,height));
  head.userData.faceSurface=(across,height)=>surface(across,height)+.013;
  head.userData.expressionSize=[.931,.068,.043,.165];head.userData.emojiRadius=.051;
  for(const offset of [-1,0,1])tools.stroke(head,offset===0?'#694d3d':fur,[[offset*.047,1.304,.101],[offset*.059,1.358,.094],[offset*.065-.062,1.427-.019*Math.abs(offset),.046]],progress=>.056*(1-progress**1.24),.66,9);
  for(const side of sides){
    const ear=tools.group(head,[side*.232,1.291,-.057]);ear.name=side<0?'lockL':'lockR';
    for(const [color,size,forward] of [[fur,1,-.052],[tan,.79,-.01],[dark,.58,.02]]){
      orb(ear,color,[side*.246,1.323,forward],[size*.105,size*.146,size*.083]).rotation.z=-side*.695;
    }
    for(let index=0;index<5;index++){
      const level=.941+.051*index;
      tools.stroke(head,[tan,'#d9ad84',tan,fur,'#75503c'][index],[[side*.163,level+.029,.117],[side*.266,level+.017,.093],[side*(.386-index*.009),level-.017+index*.005,.04]],progress=>.072*(1-progress**1.4),1,11);
    }
    for(const [color,offset,base] of [[tan,.033,.005],['#402f31',0,.011]]){
      tools.sheet(head,color,(angle,reach)=>{
        const lateral=side*(.166+.154*Math.cos(tau*angle)*reach);
        const height=1.129+offset-.051*reach*Math.cos(angle*tau)+.081*reach*Math.sin(angle*tau);
        return [lateral,height,skull(lateral,height)+base];
      },40,12);
    }
    tools.eye(head,side*.12,1.132,surface(.12,1.132)+.017,.052,.046,cream,'#d38c2f',.83,side*.44,side*.1);
    tools.line(head,'#f3cd9c',[[side*.065,1.203,.269],[side*.148,1.222,.248],[side*.209,1.204,.216]],.014).name='restBrow';
    panel('#82604a',side,[[.79,.058,.088],[.734,.068,.162],[.627,.037,.098],[.467,.047,.072]],.011);
    for(let index=0;index<3;index++)tools.line(head,cream,[[side*.069,1.001-index*.022,.379],[side*.193,.985-index*.023,.349],[side*.312,1.009-index*.038,.287]],.003);
  }
  orb(head,dark,[0,1.027,.405],[.061,.041,.037]);
  orb(head,'#756060',[-.016,1.045,.434],[.021,.008,.005]);
  tools.line(head,dark,[-1,-.52,0,.52,1].map(amount=>[.069*amount,.927+.012*amount**2+.01*amount,surface(.069*amount,.927+.012*amount**2+.01*amount)+.009]),.008).name='restMouth';
  band(spine,dark,[0,.433,0],.216,.22,.064,.836);
  block(spine,gold,[0,.433,.183],[.076,.047,.012]);
  panel('#255d5a',1,[[.772,.084,.139],[.668,.024,.085],[.575,-.063,.002],[.443,-.178,-.12]],.031);
  block(spine,'#1c4949',[-.135,.443,.163],[.163,.139,.071]);
  block(spine,'#e9cda8',[-.135,.476,.205],[.12,.069,.018]);
  for(const side of sides)block(spine,'#9b664d',[-.135+side*.028,.483,.216],[.073,.007,.006]).rotation.z=side*.51;
  orb(spine,'#d34830',[-.135,.47,.219],[.019,.019,.008]);
  const path=new THREE.CatmullRomCurve3([[0,.389,-.136],[-.207,.269,-.32],[-.515,.214,-.398],[-.724,.332,-.302],[-.737,.473,-.249]].map(point=>new THREE.Vector3(...point)));
  const radius=progress=>.054+.08*Math.sin(progress*Math.PI);
  const tail=tools.stroke(rig.tail,fur,Array.from({length:13},(_,index)=>path.getPoint(index/12).toArray()),radius,1,40);
  const tints=[];
  for(let index=0;index<tail.geometry.attributes.position.count;index++){
    const stripe=Math.floor(index/14/5);
    tints.push(...new THREE.Color(stripe%2||stripe===8?dark:'#ab8260').toArray());
  }
  tail.geometry.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  tail.material=tail.material.clone();tail.material.color.set(white);tail.material.vertexColors=true;
  orb(rig.tail,dark,path.getPoint(1).toArray(),radius(1));
}

export const castLooks={fizz,postcoon,melon,berry:tools=>host(tools,true),chili:tools=>host(tools,false),leopard,snowbell};
