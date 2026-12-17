import * as THREE from 'three';
import {signatures} from '../signatures.js';

export function goldenDrop(detail=1){
  const model=new THREE.Group();model.name='goldenDrop';
  const yellow=new THREE.MeshStandardMaterial({color:'#ffcd33',roughness:.58});
  const dark=new THREE.MeshStandardMaterial({color:'#1b1610'});
  const green=new THREE.MeshStandardMaterial({color:'#629637'});
  const shine=new THREE.MeshBasicMaterial({color:0xffffff});
  const sphere=new THREE.SphereGeometry(1,12*detail,9*detail);
  function shape(material,across,height,depth,width,high,thick){
    const mesh=new THREE.Mesh(sphere,material);
    mesh.position.set(across,height,depth);mesh.scale.set(width,high,thick);mesh.castShadow=true;model.add(mesh);
    return mesh;
  }
  const profile=[[.30,1,.317],[.76,.878,.304],[1.18,.68,.278],[1.526,.465,.243]];
  for(const [index,[height,width,high]] of profile.entries()){
    shape(yellow,0,height,0,width,high,width*.96).rotation.z=.03+index*.06;
  }
  shape(yellow,.024,1.709,.005,.35,.295,.36);
  const curve=new THREE.CatmullRomCurve3([[.025,1.79,0],[.012,1.93,0],[-.014,2.024,0],[.072,2.15,-.01]].map(point=>new THREE.Vector3(...point)));
  const tip=new THREE.TubeGeometry(curve,12*detail,1,12*detail);
  const vertices=tip.attributes.position,point=new THREE.Vector3();
  for(let index=0;index<vertices.count;index++){
    const along=Math.floor(index/(12*detail+1))/(12*detail);
    const center=curve.getPointAt(along);
    point.fromBufferAttribute(vertices,index).sub(center).multiplyScalar(.239*(1-along)**.92).add(center);
    vertices.setXYZ(index,point.x,point.y,point.z);
  }
  tip.computeVertexNormals();model.add(new THREE.Mesh(tip,yellow));
  for(const side of [-1,1]){
    shape(green,side*.163,1.733,.316,.076,.079,.059);
    shape(dark,side*.168,1.735,.361,.042,.046,.027);
    shape(shine,side*.168-.012,1.754,.385,.011,.011,.008);
  }
  const smile=new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.122,1.594,.407),new THREE.Vector3(0,1.519,.481),new THREE.Vector3(.122,1.594,.407));
  model.add(new THREE.Mesh(new THREE.TubeGeometry(smile,18,.011,6),new THREE.MeshBasicMaterial({color:'#76450f'})));
  return model;
}

function snowLeopard(group,part){
  const fur='#c3cfdf',snow='#fffcf6',charcoal='#242838',ice='#5ae2ff';
  const sphere=new THREE.SphereGeometry(1,12,8),detail=new THREE.SphereGeometry(1,8,6);
  function oval(parent,color,across,height,depth,width,high=width,thick=width){
    const shape=part(width<.04?detail:sphere,color,across,height,depth);
    shape.scale.set(width,high,thick);parent.add(shape);return shape;
  }
  function pivot(parent,name,across,height,depth){
    const joint=new THREE.Group();joint.name=name;joint.position.set(across,height,depth);parent.add(joint);return joint;
  }
  const body=oval(group,fur,0,.037,-.052,.143,.102,.144);
  const head=pivot(group,'cubHead',0,.092,.063);
  const skull=part(new THREE.SphereGeometry(1,28,18),fur);
  skull.scale.set(.164,.135,.13);head.add(skull);
  const spots=new THREE.TorusGeometry(.015,.006,5,12,5.1);
  const forward=new THREE.Vector3(0,0,1);
  function rosette(parent,shape,angle,latitude,size){
    const normal=new THREE.Vector3(Math.sin(angle)*Math.cos(latitude),Math.sin(latitude),Math.cos(angle)*Math.cos(latitude));
    const mark=part(spots,charcoal);parent.add(mark);
    mark.position.copy(normal).multiply(shape.scale).add(shape.position);
    mark.quaternion.setFromUnitVectors(forward,normal.divide(shape.scale).normalize());
    mark.rotateZ(angle+latitude*4);mark.scale.set(size,size*.85,size);
  }
  const jaw=pivot(head,'cubJaw',0,-.069,.127);
  oval(jaw,charcoal,0,-.026,0,.043,.037,.014);
  oval(jaw,'#fa7082',0,-.042,.011,.028,.016,.006);
  jaw.scale.y=.26;
  for(const side of [-1,1]){
    oval(head,charcoal,side*.118,.102,-.019,.06,.059,.035);
    oval(head,snow,side*.118,.104,.003,.047,.043,.023);
    oval(head,'#e5919e',side*.119,.106,.017,.033,.03,.014);
    for(const [angle,latitude,size] of [[.31,.66,.85],[.8,.38,1],[1.06,-.17,.89],[1.51,.18,1.16],[1.75,-.34,.85],[2.18,.64,1.12],[2.62,.06,1.22],[2.84,.86,1]]){
      rosette(head,skull,side*angle,latitude,size);
    }
    for(const angle of [1.96,2.59])rosette(group,body,side*angle,.22,1.08);
    oval(head,snow,side*.066,-.04,.079,.083,.064,.041).rotation.y=side*.48;
    oval(head,charcoal,side*.064,-.004,.117,.041,.04,.021).rotation.y=side*.32;
    oval(head,ice,side*.061,-.006,.131,.031,.029,.014);
    oval(head,charcoal,side*.058,-.003,.141,.02,.026,.01);
    oval(head,snow,side*.058-.008,.008,.15,.008);
    oval(head,charcoal,side*.094,-.052,.122,.012,.008,.006);
    oval(head,charcoal,side*.114,-.037,.11,.008,.006,.006);
    oval(head,snow,side*.032,-.053,.123,.044,.032,.031);
    oval(head,charcoal,side*.034,-.051,.154,.005);
    oval(head,charcoal,side*.052,-.061,.149,.004);
    oval(group,fur,side*.1,-.012,.045,.051,.056,.08);
    oval(group,snow,side*.102,-.046,.103,.052,.045,.049);
    for(const toe of [-1,1])oval(group,'#8390ae',side*.102+toe*.015,-.064,.145,.003,.016,.003);
  }
  oval(head,charcoal,0,.048,.121,.012,.019,.007);
  oval(head,charcoal,0,.108,.078,.018,.01,.012);
  oval(head,charcoal,0,-.034,.152,.026,.017,.015);
  const tail=pivot(group,'cubTail',.077,.029,-.144);
  const curve=new THREE.CatmullRomCurve3([[0,0,0],[.1,-.067,.016],[.165,-.075,.094],[.194,.005,.132],[.172,.099,.103]].map(point=>new THREE.Vector3(...point)));
  const stripes=new THREE.TubeGeometry(curve,32,.04,10),colors=[];
  for(let row=0;row<=32;row++){
    const color=new THREE.Color(row%8<4&&row<30?fur:charcoal);
    for(let vertex=0;vertex<=10;vertex++)colors.push(color.r,color.g,color.b);
  }
  stripes.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const plume=part(stripes,snow);plume.material=plume.material.clone();plume.material.vertexColors=true;
  tail.add(plume);oval(tail,charcoal,.172,.099,.103,.041);
}

function foamBlaster(group,part){
  const ink='#192b40',petrol='#12505b',teal='#159e96',mint='#63efe0';
  const brass='#f5aa38',amber='#ff9216',foam='#fff7db',coral='#ed503e';
  const sphere=new THREE.SphereGeometry(1,14,9),detail=new THREE.SphereGeometry(1,8,5);
  const height=.208;
  function oval(color,across,level,depth,width,high=width,thick=width){
    const shape=part(width<.061||thick<.02?detail:sphere,color,across,level,depth);
    shape.scale.set(width,high,thick);return shape;
  }
  function drum(color,across,length,radius,back=radius){
    const shape=new THREE.CylinderGeometry(radius,back,length,20).rotateZ(Math.PI/2);
    return part(shape,color,across,height);
  }
  function hoop(color,across,radius,tube){
    const shape=new THREE.TorusGeometry(radius,tube,6,20).rotateY(Math.PI/2);
    return part(shape,color,across,height);
  }
  for(const across of [0,-.445]){
    const handle=part(new THREE.CylinderGeometry(.044,.038,.225,16),ink,across,.018);
    if(across<0)handle.name='foamHandle';
    part(new THREE.CylinderGeometry(.051,.044,.033,16),brass,across,-.088);
    part(new THREE.CylinderGeometry(.076,.053,.068,16),petrol,across,.095);
  }
  oval(petrol,.202,height,0,.118,.127,.127);
  drum(ink,.20,.054,.134);hoop(brass,.219,.127,.011);
  drum(teal,.038,.304,.143,.131);
  hoop(petrol,.16,.132,.012);hoop(brass,-.096,.141,.018);
  for(const side of [-1,1]){
    part(new THREE.BoxGeometry(.17,.113,.026),petrol,.015,height,side*.134);
    part(new THREE.BoxGeometry(.154,.098,.018),foam,.015,height,side*.147);
    for(const edge of [-1,1]){
      const flap=part(new THREE.BoxGeometry(.086,.008,.01),ink,.015+edge*.036,height+.022,side*.158);
      flap.rotation.z=edge*.51;
    }
    oval(coral,.015,height,side*.163,.026,.026,.011);
    for(const level of [.18,.215,.25])oval(mint,.128,level,side*.132,.016,.008,.008);
  }
  drum(amber,-.258,.31,.125);
  for(const side of [-1,1]){
    oval('#ffbd2e',-.257,.156,side*.11,.15,.052,.014);
    for(const [across,level,size] of [[-.342,.191,.012],[-.304,.231,.016],[-.205,.169,.008],[-.179,.211,.02]]){
      oval('#fff09a',across,level,side*.125,size,size,.006);
    }
    oval(foam,-.253,.266,side*.11,.134,.018,.012);
  }
  const froth=new THREE.Group();froth.name='froth';froth.position.set(-.26,.284,0);
  for(const [across,level,depth,size] of [[-.092,.011,0,.065],[-.028,.04,0,.079],[.061,.021,.013,.086],[.109,.004,-.012,.049],[-.074,.005,.071,.046],[.021,.014,-.07,.049]]){
    froth.add(oval(foam,across,level,depth,size));
  }
  drum(petrol,-.458,.128,.146);hoop(brass,-.406,.143,.017);
  drum(ink,-.57,.153,.091);
  for(const across of [-.531,-.574,-.617])hoop(mint,across,.096,.013);
  drum(teal,-.708,.145,.179,.119);
  hoop(petrol,-.649,.123,.014);hoop(brass,-.766,.175,.017);
  drum(ink,-.802,.051,.17);hoop(coral,-.822,.153,.034);
  hoop(mint,-.833,.106,.011);oval(teal,-.83,height,0,.038,.093,.093);
  const fizz=new THREE.Group();fizz.name='fizzTrail';fizz.position.set(-.85,height,0);
  for(const [across,level,depth,size] of [[-.1,.12,.02,.063],[-.21,-.026,.086,.08],[-.288,.18,.063,.039],[-.375,.083,-.055,.097],[-.49,.258,.048,.041]]){
    const bubble=oval(mint,across,level,depth,size);
    bubble.add(oval(foam,-.41,.55,.6,.21),oval(foam,-.7,.16,.66,.09));
    fizz.add(bubble);
  }
  fizz.scale.setScalar(0);
  group.add(froth,fizz);
}

export function effectProp(key,scale,stamp=false) {
  const holder = new THREE.Group();
  const model = topper(key,stamp,true);
  model.position.set(0,0,0);
  model.traverse(node=>{ if (node.isMesh) node.castShadow=true; });
  holder.name = 'cast-prop-'+key;
  holder.add(model);
  holder.scale.setScalar(scale);
  return { holder, model };
}

export function topper(key,stamp=false,effect=false){
  const group=new THREE.Group();
  group.name=signatures[key][1];
  const colors=new Map();
  const cream='#fff9dd',ink='#362133',pink='#ff689a',gold='#ffc23f',blue='#406be1',red='#ec2841';
  function part(geometry,color,across=0,height=0,depth=0){
    if(!colors.has(color))colors.set(color,new THREE.MeshStandardMaterial({color,roughness:.52}));
    const mesh=new THREE.Mesh(geometry,colors.get(color));
    mesh.position.set(across,height,depth);group.add(mesh);return mesh;
  }
  const sphere=new THREE.SphereGeometry(1,14,10),detail=new THREE.SphereGeometry(1,8,5);
  function orb(color,across,height,depth,width,high=width,thick=width){
    const mesh=part(Math.max(width,high,thick)<.055?detail:sphere,color,across,height,depth);
    mesh.scale.set(width,high,thick);
    return mesh;
  }
  const box=(color,across,height,depth,width,high,thick)=>part(new THREE.BoxGeometry(width,high,thick),color,across,height,depth);
  const ring=(color,radius,tube,height=0,depth=0)=>part(new THREE.TorusGeometry(radius,tube,6,radius<.06?12:24),color,0,height,depth);
  const cylinder=(color,top,bottom,length,height)=>part(new THREE.CylinderGeometry(top,bottom,length,24),color,0,height);
  function tube(color,points,radius){
    const path=new THREE.CatmullRomCurve3(points.map(coords=>new THREE.Vector3(...coords)));
    return part(new THREE.TubeGeometry(path,Math.max(24,points.length*2),radius,8),color);
  }
  function pivot(name,origin,...parts){
    const joint=new THREE.Group();
    joint.name=name;
    joint.position.fromArray(origin);
    for(const mesh of parts){
      mesh.position.sub(joint.position);
      joint.add(mesh);
    }
    group.add(joint);
    return joint;
  }
  function mount(offset,focus){
    group.position.fromArray(offset);
    group.userData.focus=focus;
  }
  if(key==='fizz'){
    mount([0,0,0],[0,-.04,.139]);
    cylinder(ink,.126,.117,.14,-.045);
    cylinder(gold,.123,.127,.026,-.108);
    orb(red,0,.101,.02,.179,.171,.164);
    orb('#b61b39',-.125,.054,.116,.077,.093,.081);
    orb(cream,.053,.192,.141,.049,.019,.019);
    box(ink,0,-.029,.12,.152,.083,.029);
    for(let index=0;index<5;index++){
      const bar=box(index===2?gold:'#66ffe1',(index-2)*.024,-.03,.138,.014,.045,.008);
      bar.name='level'+index;
    }
    tube(ink,[[.103,-.076,.04],[.19,.006,.064],[.21,.085,.118]],.014);
    orb('#3c2e52',.211,.091,.117,.044,.053,.043);
  }else if(key==='postcoon'){
    mount([0,0,0],[-.87,.208,0]);
    foamBlaster(group,part);
  }else if(key==='melon'){
    mount([0,.224,0],[0,-.123,.104]);
    const green='#216348';
    cylinder(green,.134,.175,.059,-.12);
    orb(green,0,0,0,.155,.148,.119);
    orb(cream,0,0,.079,.126,.121,.053);
    for(let tick=-3;tick<=3;tick++){
      const angle=tick*.55;
      box(tick===3?red:ink,.094*Math.sin(angle),.094*Math.cos(angle),.118,.009,.025,.01).rotation.z=-angle;
    }
    pivot('needle',[0,0,.138],box(red,0,.038,.138,.013,.102,.012));
    orb(ink,0,0,.146,.019);
    cylinder(gold,.23,.127,.056,.148);
    ring(cream,.224,.009,.174).rotation.x=Math.PI/2;
    const fruit=pivot('watermelon',[0,.337,0],orb('#64bf40',0,.337,0,.184,.165,.171));
    for(let stripe=0;stripe<9;stripe++){
      const angle=stripe*2*Math.PI/9;
      const line=Array.from({length:13},(_,index)=>{
        const latitude=(index-6)*.225,arc=Math.cos(latitude),bend=angle+.05*Math.sin(8*latitude);
        return [.179*arc*Math.cos(bend),.16*Math.sin(latitude),.166*arc*Math.sin(bend)];
      });
      fruit.add(tube('#186939',line,.014));
    }
    fruit.add(tube('#216338',[[0,.154,0],[.012,.195,0],[.059,.19,.01]],.011));
  }else if(key==='berry'){
    mount([0,.351,0],[0,-.217,.047]);
    if (!effect) {
      cylinder(pink,.048,.034,.294,-.294);
      orb(gold,0,-.441,0,.043);
      cylinder(gold,.044,.029,.161,-.078);
      box(gold,0,.012,0,.262,.05,.043);
      for(const offset of [-.116,0,.116])box(gold,offset,.122,0,.03,.246,.034);
    }
    const cake=pivot('shortcake',[0,.115,0],
      box('#e69847',0,.1,0,.336,.117,.193),box(cream,0,.168,0,.345,.043,.207),
      box(pink,0,.092,0,.34,.028,.198),orb(red,0,.239,.02,.083,.084,.079));
    for(const side of [-1,1])cake.add(orb('#329848',side*.038,.195,.071,.061,.018,.03));
    for(const offset of [-.055,-.024,.024,.055])cake.add(orb(cream,offset,.14,.087,.036,.045,.023));
    for(const offset of [-.04,0,.04])cake.add(orb(gold,offset,.132-Math.abs(offset),.094-Math.abs(offset)*.17,.007,.012,.005));
  }else if(key==='chili'){
    mount([.349,.078,0],[-.193,.005,.048]);
    const pan=cylinder(ink,.248,.142,.13,-.041);
    pan.material.roughness=.32;
    cylinder(red,.237,.207,.029,.023);
    ring('#bdc5d4',.243,.012,.021).rotation.x=Math.PI/2;
    const handle=part(new THREE.CapsuleGeometry(.042,.262,5,16),'#863c26',-.342,-.078,0);
    handle.rotation.z=-1.35;
    box('#a8b3c7',-.214,-.048,0,.099,.062,.095).rotation.z=.22;
    const food=pivot('tofu',[0,.039,0]);
    for(const [across,height,depth] of [[-.13,.028,.043],[.007,.026,.125],[.125,.025,.064],[-.04,.027,-.114],[.021,.072,-.012],[.128,.037,-.089]]){
      const cube=box(cream,across,height,depth,.093,.084,.093);
      cube.rotation.set(.14,depth*5,across*2);
      food.add(cube,box('#469239',across,height+.045,depth,.048,.017,.022));
    }
    for(const side of [-1,1])food.add(orb('#cf221b',side*.103,.09,.019,.048,.021,.02));
  }else if(key==='leopard'){
    mount([0,.616,0],[0,-.067,.125]);
    if (!effect) {
      cylinder('#154464',.126,.034,.097,-.077);cylinder(gold,.069,.052,.021,-.106);
      cylinder('#24afa8',.151,.118,.032,-.035);cylinder(gold,.153,.148,.013,-.023);
      cylinder('#154464',.036,.028,.626,-.442);
      for(const height of [-.226,-.529,-.708])cylinder(gold,.038,.038,.018,height);
      for(let index=0;index<3;index++){
        const band=cylinder('#d4e2f0',.037,.037,.031,-.28-.068*index);
        band.rotation.z=.26;
      }
      for(const side of [-1,1])part(new THREE.OctahedronGeometry(.024),'#45dddb',0,-.492,side*.029).scale.y=1.61;
    }
    snowLeopard(group,part);
  }else if(key==='snowbell'){
    mount([0,0,0],[0,.297,.064]);
    const teal = '#008c9c';
    cylinder(teal,.036,.032,.4,.033);
    for(const height of [-.149,.123,.174]) cylinder(gold,.043,.043,.028,height);
    orb('#fb496e',0,-.182,0,.042);
    const arch = part(new THREE.TorusGeometry(.123,.032,8,32,Math.PI*1.36),gold,0,.314);
    arch.rotation.z = Math.PI*.82;
    for(const side of [-1,1]){
      box(cream,side*.107,.387,0,.084,.044,.067).rotation.z=-side*.38;
      for(const height of [.243,.31]) orb(cream,side*(height<.3?.099:.125),height,.027,.012);
      for(const level of [0,1,2]){
        const wing=orb(level===1?'#78fff2':cream,side*(.162+.014*level),.244+.032*level,-.021,.075,.021,.021);
        wing.rotation.z=side*(.25+.17*level);
      }
    }
    pivot('chime',[0,.247,0],orb('#ff753b',0,.29,0,.062,.06,.055),
      cylinder(gold,.058,.076,.027,.261),orb(gold,0,.234,0,.022));
  }else if(key==='spring'||key==='armor'){
    mount([0,0,0],[0,.138,.126]);
    const metal='#c68322',edge='#924915';
    const cuff=new THREE.Group();cuff.name='wristCuff';group.add(cuff);
    cuff.add(cylinder(metal,.114,.137,.144,-.068),cylinder(gold,.144,.144,.025,-.14),cylinder(edge,.132,.134,.012,-.108));
    if(key==='spring'){
      const coil=Array.from({length:61},(_,index)=>{
        const angle=index*Math.PI/10;
        return [.139*Math.cos(angle),-.03-.0018*index,.139*Math.sin(angle)];
      });
      const spring=tube('#b688fb',coil,.015);
      spring.name='cuffCoil';
      cuff.add(spring);
    }else{
      for(let index=0;index<8;index++){
        const angle=index*Math.PI/4;
        const plate=box(gold,.127*Math.sin(angle),-.067,.127*Math.cos(angle),.096,.103,.039);
        plate.rotation.y=angle;
        cuff.add(plate);
      }
      cuff.add(part(new THREE.OctahedronGeometry(.046),'#db3534',0,-.078,.149));
    }
    orb(metal,0,0,0,.118,.115,.114);
    orb(gold,0,.133,0,.151,.161,.102);
    orb(edge,0,.137,.093,.073,.078,.017);
    orb('#fff845',0,.137,.104,.055,.06,.026);
    const hinge=(name,across,height,depth)=>{
      const joint=new THREE.Group();joint.name=name;
      joint.position.set(across,height,depth);group.add(joint);return joint;
    };
    for(const [index,gem] of ['#f33331','#36dc83','#1ab3ff','#aa40ff'].entries()){
      const across=(1.5-index)*.071,length=[.108,.145,.121,.087][index];
      const finger=hinge(index===1?'snapFinger':'finger'+index,across,.225,.004);
      finger.rotation.z=-across*1.1;
      finger.add(part(new THREE.CapsuleGeometry(.034,length,5,12),metal,0,length/2),
        cylinder(gold,.036,.036,.018,length*.55));
      orb(gold,across,.222,.045,.044,.047,.041);
      orb(gem,across,.222,.081,.029,.031,.021);
    }
    const thumb=hinge('snapThumb',.115,.105,-.047);
    thumb.add(part(new THREE.CapsuleGeometry(.046,.112,5,12),metal,0,.056),cylinder(gold,.048,.048,.017,.064));
    thumb.rotation.z=-.74;
    orb(metal,.124,.104,.033,.048,.053,.048);orb('#ff8128',.124,.104,.077,.028);
  }else if(key==='taffy'){
    mount([0,.028,.142],[0,0,.106]);
    const shield=orb('#852950',0,0,0,.232,.232,.073);
    ring(pink,.214,.027);
    const wheel=pivot('cog',[0,0,0],ring(gold,.14,.035,0,.067));
    for(let tooth=0;tooth<10;tooth++){
      const angle=Math.PI*tooth/5;
      const block=box(gold,.185*Math.sin(angle),.185*Math.cos(angle),.067,.051,.057,.046);
      block.rotation.z=-angle;
      wheel.add(block);
    }
    wheel.add(box(cream,0,0,.069,.251,.032,.034),box(cream,0,0,.069,.032,.251,.034));
    orb('#69d4df',0,0,.078,.079,.079,.046);
    for(const sign of [-1,1])ring(gold,.047,.015,.267).position.x=sign*.05;
    box(gold,0,.225,0,.043,.073,.049);
    shield.material.metalness=.25;
  }else if(key==='taffy_cat'){
    mount([0,.39,0],[0,-.135,.061]);
    const handleLength = effect ? .27 : .566;
    cylinder('#9e573b',.048,.039,handleLength,.074-handleLength/2);
    for(const height of [.079-handleLength,-.145])cylinder(gold,.049,.05,.033,height);
    const mallet=cylinder('#cf8242',.139,.139,.454,0);
    mallet.rotation.z=Math.PI/2;
    for(const side of [-1,1]){
      const cap=cylinder('#ffca82',.14,.14,.032,0);
      cap.rotation.z=Math.PI/2;
      cap.position.x=side*.213;
      ring('#8d4930',.138,.016).rotateY(Math.PI/2).position.x=side*.151;
    }
    pivot('mochi',[.224,0,0],orb(cream,.249,0,0,.058,.132,.126),orb(cream,.259,-.083,.063,.034,.092,.041));
    for(const side of [-1,1])orb(pink,side*.045,-.142,.046,.052,.034,.029);
  }else if(key.startsWith('dario')&&!stamp){
    const holiday=key==='dario_xmas';
    mount([0,.211,0],[.147,-.084,.102]);
    const rim=holiday?'#147450':'#41273c';
    if (!effect) {
      cylinder(rim,.054,.049,.156,-.202);
      cylinder(gold,.059,.059,.032,-.285);
    }
    box(rim,0,0,0,.404,.254,.174);
    box(red,0,0,0,.378,.222,.194);
    const arch=[[-.127,.062,0],[-.127,.231,0],[-.089,.301,0],[0,.331,0],[.089,.301,0],[.127,.231,0],[.127,.169,0]];
    const shackle=pivot('shackle',[0,0,0],tube(holiday?cream:gold,arch,.034));
    for(const side of [-1,1]){
      const socket=cylinder(rim,.054,.054,.024,.137);
      socket.position.x=side*.127;
      box(gold,side*.153,-.079,.099,.029,.029,.013);
    }
    if(holiday){
      const path=new THREE.CatmullRomCurve3(arch.map(coords=>new THREE.Vector3(...coords)));
      for(let index=0;index<11;index++){
        const stripe=ring(red,.033,.009);
        stripe.position.copy(path.getPointAt((index+.5)/11));
        stripe.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),path.getTangentAt((index+.5)/11));
        shackle.add(stripe);
      }
      box(gold,0,0,0,.059,.261,.202);
      box(gold,0,0,0,.409,.044,.201);
      const bow=pivot('ribbon',[0,.13,.107]);
      for(const side of [-1,1]){
        const loop=orb('#13a572',side*.062,.025,0,.076,.042,.032);
        loop.rotation.z=side*.41;
        bow.add(loop);
      }
      bow.add(orb(gold,0,0,.021,.039));
    }else{
      const badge=pivot('eggBadge',[-.146,-.03,.12]);
      badge.add(orb(cream,0,0,0,.047,.058,.026),orb('#ef9928',0,-.004,.025,.027,.03,.01));
      badge.add(tube('#a94c32',[[0,.045,0],[.012,.092,0],[.039,.119,0]],.021));
      for(const side of [-1,1])box(cream,.148,side*.041,.097,.04,.015,.012);
    }
    ring(cream,.076,.014,0,.108);
    orb(rim,0,.019,.106,.034,.035,.018);
    box(rim,0,-.018,.107,.034,.062,.026);
    const field=pivot('lockField',[0,-.103,0]);
    for(const radius of [.371,.431])field.add(ring(holiday?'#7ffff3':gold,radius,.009).rotateX(Math.PI/2));
    for(let index=0;index<8;index++){
      const angle=index*Math.PI/4;
      const seal=part(new THREE.OctahedronGeometry(.041),red,.4*Math.cos(angle),0,.4*Math.sin(angle));
      field.add(seal);
    }
    field.scale.setScalar(0);
  }else if(key==='dario'){
    mount([0,0,0],[0,0,.09]);
    box(red,0,-.067,0,.314,.099,.194);box(ink,0,-.122,0,.29,.019,.17);
    cylinder(red,.085,.041,.126,.04);orb(red,0,.135,0,.099,.067,.084);
    box(cream,0,-.067,.099,.171,.023,.01);
  }else if(key==='gugugaga'){
    mount([0,.177,0],[.249,0,.047]);
    if (!effect) {
      cylinder('#1f5891',.046,.041,.229,-.134);
      cylinder(gold,.053,.054,.025,-.242);
    }
    orb('#33bde9',0,0,0,.19,.127,.106);
    for(const side of [-1,1]){
      const fin=orb(blue,-.189,side*.049,0,.094,.044,.047);
      fin.rotation.z=-side*.56;
      orb(cream,.063,.026,side*.091,.043);
      orb(ink,.073,.029,side*.125,.021);
    }
    const horn=cylinder(gold,.129,.044,.131,0);
    horn.rotation.z=-Math.PI/2;
    horn.position.x=.209;
    orb('#873b29',.272,0,0,.011,.102,.102);
    const pulse=pivot('fishCall',[.277,0,0]);
    for(let index=0;index<3;index++){
      const wave=ring(index===1?gold:'#33eaff',.108+index*.036,.012).rotateY(Math.PI/2);
      wave.position.x=.061+index*.079;
      pulse.add(wave);
    }
    pulse.scale.setScalar(0);
  }else if(key==='laoda'){
    mount([0,.247,0],[0,0,-.019]);
    const ball=pivot('basketball',[0,0,0],orb('#ef7718',0,0,0,.191));
    for(const angle of [0,1.12,2.02])ball.add(ring(ink,.19,.007).rotateY(angle));
    ball.add(ring(ink,.19,.007).rotateX(Math.PI/2));
    for(const side of [-1,1]){
      const path=Array.from({length:15},(_,index)=>{
        const angle=(index-7)*.123;
        return [.19*Math.sin(angle),side*.07*Math.cos(angle),.176*Math.cos(angle)];
      });
      ball.add(tube('#552488',path,.012));
    }
    ball.add(part(new THREE.OctahedronGeometry(.042),gold,0,0,.181));
  }else if(key==='doubao'){
    mount([0,.088,.094],[.128,-.155,.044]);
    box(ink,0,0,0,.334,.393,.062);
    box('#b3d8ff',0,0,.033,.306,.363,.012);
    box(cream,0,.123,.042,.239,.042,.009);
    for(const sign of [-1,1]){
      orb(blue,sign*.064,.018,.056,.072,.074,.018);
      box('#759fe9',-.034,-.096+sign*.021,.043,.161+sign*.047,.012,.011);
    }
    box(blue,0,.018,.056,.144,.148,.031);
    part(new THREE.ConeGeometry(.047,.074,3),blue,-.07,-.043,.055).rotation.z=2.64;
    for(let index=0;index<3;index++)orb(cream,(index-1)*.071,.02,.079,.019).name='dot'+index;
    const reply=pivot('reply',[-.052,.157,.075],box(blue,-.052,.157,.075,.245,.085,.026));
    for(const sign of [-1,1])reply.add(box(cream,0,sign*.014,.017,.148+sign*.028,.011,.01));
    reply.scale.setScalar(0);
  }else if(key==='maodie'){
    mount([0,.041,.088],[0,-.089,.113]);
    orb('#ffb451',0,-.018,0,.176,.157,.105);
    orb('#ff819e',0,-.038,.088,.099,.08,.031);
    for(let index=0;index<4;index++){
      const across=(index-1.5)*.113,height=.155-.36*Math.abs(across);
      const toe=pivot('toe'+index,[across,height,0],
        orb('#ffad4d',across,height,0,.061,.086,.068),orb(pink,across,height,.054,.038,.05,.021));
      toe.add(part(new THREE.ConeGeometry(.024,.08,12),cream,0,.094,-.001));
    }
  }else if(key==='maodie_maid'){
    mount([0,.475,0],[0,-.141,.043]);
    cylinder('#572c61',.033,.027,effect ? .18 : .453,effect?-.208:-.344);
    cylinder(gold,.05,.036,.052,-.122);
    orb(gold,0,effect?-.296:-.575,0,.041);
    const plume=pivot('feathers',[0,-.109,0]);
    for(let index=-3;index<=3;index++){
      const feather=orb(index%2?cream:'#bd95db',index*.049,.183-Math.abs(index)*.02,0,.059,.203,.068);
      feather.rotation.z=-index*.19;
      plume.add(feather);
    }
    for(const sign of [-1,1])orb(ink,sign*.064,-.083,.069,.076,.051,.033);
    orb(pink,0,-.083,.092,.039);
  }else if(key==='anon'){
    mount([0,0,0],[0,.046,.057]);
    ring(gold,.077,.016).rotation.y=Math.PI/2;
    const cord=cylinder(cream,.008,.008,.21,-.142);
    pivot('thread',[0,-.037,0],cord);
    const spool=pivot('spool',[0,-.26,0]);
    const thread=cylinder(pink,.109,.109,.139,0);
    thread.rotation.x=Math.PI/2;
    spool.add(thread);
    for(const sign of [-1,1]){
      const end=cylinder('#e94590',.149,.149,.04,0);
      end.rotation.x=Math.PI/2;
      end.position.z=sign*.079;
      spool.add(end,ring(gold,.126,.01,0,sign*.099));
    }
    for(let index=-2;index<=2;index++)spool.add(ring('#ffc7de',.108,.009,0,index*.022));
    for(const across of [-.034,.034])for(const height of [-.034,.034])spool.add(orb(cream,across,height,.099,.017));
    spool.add(tube(cream,[[-.13,.02,.112],[-.061,.061,.112],[.011,-.021,.112],[.134,.037,.112]],.009));
  }else if(key==='anon_school'){
    mount([0,0,-.116],[-.107,-.089,.061]);
    const knob=new THREE.SphereGeometry(.025,6,4);
    const body=new THREE.SphereGeometry(1,12,8);
    for(const sign of [-1,1]){
      part(body,'#d8316d',.058,sign*.077).scale.set(.166,.132,.062);
      part(body,'#f3699a',-.112,sign*.087).scale.set(.104,.082,.057);
    }
    orb(cream,-.035,0,.045,.153,.127,.024);
    box('#723b38',-.364,0,0,.61,.098,.059);
    const head=box(pink,-.738,.014,0,.169,.115,.064);
    head.rotation.z=-.18;
    for(let index=0;index<9;index++)box(gold,-.217-.048*index,0,.032,.006,.095,.006);
    for(const across of [-.68,-.73,-.78])for(const sign of [-1,1])part(knob,cream,across,sign*.062+.014);
    for(const across of [-.118,.016,.094])box(ink,across,0,.063,.03,.112,.015);
    for(let index=-2;index<=2;index++)box(cream,-.289,index*.014,.076,.772,.004,.005);
    for(const level of [-.069,-.117])orb(gold,.11,level,.055,.018);
    const neckGrip=new THREE.Object3D();
    neckGrip.name='neckGrip';
    neckGrip.position.set(-.54,0,.026);
    group.add(neckGrip);
    const notes=pivot('chord',[.123,.157,0]);
    for(let index=0;index<3;index++){
      const across=index*.091,height=index===1?.154:.073,color=[pink,blue,gold][index];
      notes.add(orb(color,across,height,0,.035,.023,.018),box(color,across+.026,height+.044,0,.014,.107,.015));
    }
    notes.scale.setScalar(0);
  }else if(key==='nailong'){
    mount([0,.142,0],[0,-.054,.124]);
    cylinder('#894435',.042,.035,.219,-.121);
    cylinder('#c53528',.173,.066,.092,-.028);
    ring('#f15c30',.174,.017,.023).rotation.x=Math.PI/2;
    const drop=goldenDrop();
    drop.scale.setScalar(.184);
    drop.position.y=.02;
    group.add(drop);
  }else if(key==='nailong_baby'){
    mount([0,.184,0],[0,-.072,.121]);
    cylinder('#c54654',.118,.137,.122,-.061);
    cylinder(gold,.145,.144,.025,-.118);
    cylinder(gold,.148,.119,.041,.007);
    orb('#ff855e',0,-.057,.108,.046,.036,.017);
    orb('#84eefa',0,.149,0,.161,.166,.148);
    const drum=pivot('capsules',[0,.142,.081]);
    for(let index=0;index<3;index++){
      const angle=index*2*Math.PI/3,across=.077*Math.sin(angle),height=.075*Math.cos(angle);
      drum.add(orb([pink,gold,blue][index],across,height,.027,.062,.073,.054));
      drum.add(orb(cream,across-.014,height+.028,.072,.014));
    }
    cylinder('#d94767',.044,.097,.038,.305);
    orb(gold,0,.342,0,.031);
  }else if(key==='xuewang'){
    mount([0,.153,0],[0,.056,.131]);
    cylinder('#d38237',.136,.046,.319,-.097);
    for(let index=0;index<4;index++)ring('#ffc667',.087+index*.012,.009,-.117+index*.045).rotation.x=Math.PI/2;
    cylinder(red,.139,.133,.057,.054);
    const swirl=pivot('softServe',[0,.075,0]);
    for(let index=0;index<4;index++)swirl.add(orb(cream,index===3?.015:0,.023+index*.059,0,.15-index*.031,.069,.15-index*.031));
    swirl.add(tube(cream,[[0,.193,0],[.03,.235,0],[.011,.282,0]],.029));
    for(const across of [-.061,-.03,0,.03,.061])box(red,across,.131,.139-across*across*3,.013,.047,.012);
  }else if(key==='xuewang_ball'){
    mount([0,.226,0],[0,-.083,.124]);
    cylinder('#f4ae30',.162,.118,.274,-.003);
    cylinder('#46c2bc',.15,.141,.132,.001);
    cylinder(cream,.176,.17,.04,.136);
    box(red,.072,.221,0,.032,.198,.032).rotation.z=-.28;
    orb(cream,0,0,.143,.088,.088,.018);
    orb('#ffe334',0,0,.157,.073,.073,.012);
    for(let index=0;index<3;index++)box(cream,0,0,.169,.007,.145,.009).rotation.z=index*Math.PI/3;
    const ice=pivot('ice',[0,.153,0]);
    for(const [across,height,depth] of [[-.085,.032,0],[.04,.029,.077],[.058,.028,-.073]]){
      const cube=box('#7cdeff',across,height,depth,.102,.09,.095);
      cube.rotation.set(.3,depth*4,across*3);
      ice.add(cube);
    }
  }else if(key==='lubi'){
    mount([0,.04,.101],[0,0,.077]);
    orb('#c9377e',0,0,0,.187,.187,.08);
    orb(cream,0,0,.05,.169,.169,.019);
    ring(pink,.175,.021,0,.052);
    for(let index=0;index<12;index++){
      const angle=index*Math.PI/6;
      box(ink,.139*Math.sin(angle),.139*Math.cos(angle),.066,.011,.026,.009).rotation.z=-angle;
    }
    for(const sign of [-1,1]){
      const bell=orb(pink,sign*.123,.164,0,.092,.065,.069);
      bell.rotation.z=-sign*.56;
      bell.name=sign===1?'rightBell':'leftBell';
      orb(gold,sign*.098,-.162,0,.033,.056,.034).rotation.z=sign*.42;
    }
    box(ink,0,-.041,.072,.019,.092,.012);
    pivot('minute',[0,0,.078],box(red,0,.055,.078,.012,.128,.012));
    cylinder(gold,.031,.014,.064,.188);
  }else if(key==='zhuzhuxia'){
    mount([0,.418,0],[0,-.213,.039]);
    if (!effect) {
      cylinder(cream,.031,.03,.325,-.36);
      for(const height of [-.491,-.217])cylinder(gold,.043,.043,.021,height);
    }
    const candy=pivot('candy',[0,0,0],orb(red,0,0,0,.209,.209,.074),ring(cream,.205,.012));
    for(const side of [-1,1]){
      const path=Array.from({length:64},(_,index)=>{
        const angle=index*.27,radius=.009+index*.00285;
        return [Math.cos(angle)*radius,Math.sin(angle)*radius,side*.074*Math.sqrt(1-(radius/.209)**2)];
      });
      candy.add(tube(gold,path,.018));
    }
  }
  return group;
}
