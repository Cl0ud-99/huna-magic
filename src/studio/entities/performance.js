import {MathUtils} from 'three';
import {register} from './gesture.js';

export const styles={
  fizz:        {tempo:1.17,delay:.015,lean:1.06,rubbery:1.15,signature:'凑近话筒，握拳反问'},
  postcoon:    {tempo:1.08,delay:.07,lean:-.86,rubbery:.87,signature:'侧头点名，尾巴翘高'},
  melon:       {tempo:.84,delay:.14,lean:.68,rubbery:1.04,signature:'眯眼打量，歪头挑瓜'},
  berry:       {tempo:1.21,delay:.01,lean:-1,rubbery:1.22,signature:'左右踏步，卷发轻摆'},
  chili:       {tempo:1.14,delay:.045,lean:1,rubbery:.97,signature:'踮脚甩手，发梢晃动'},
  leopard:     {tempo:.96,delay:.085,lean:-.74,rubbery:.82,signature:'仰头开嗓，抬手打拍'},
  snowbell:    {tempo:1.27,delay:.025,lean:.82,rubbery:1.06,signature:'踩着鼓点扬起马耳，甩尾冲线'},
  taffy:       {tempo:1.1,delay:.06,lean:1,rubbery:.83,signature:'抬手憋笑，双辫甩开'},
  taffy_cat:   {tempo:1.19,delay:.03,lean:-.83,rubbery:1,signature:'捂嘴歪头，猫耳连抖'},
  spring:      {tempo:1,delay:0,lean:1,rubbery:1.06,signature:'仰头大笑，弹簧来回颤'},
  armor:       {tempo:.79,delay:.09,lean:-.72,rubbery:.52,signature:'沉肩蓄力，重甲后仰'},
  dario:       {tempo:.89,delay:.15,lean:-.61,rubbery:.53,signature:'强忍半拍，眼镜滑落'},
  dario_xmas:  {tempo:1.03,delay:.08,lean:.76,rubbery:.7,signature:'点头偷笑，毛球弹起'},
  gugugaga:    {tempo:1.23,delay:0,lean:-.92,rubbery:1.12,signature:'前后摇摆，两臂扑腾'},
  maodie:      {tempo:.94,delay:.13,lean:.73,rubbery:.83,signature:'侧目扭头，尾巴翘起'},
  maodie_maid: {tempo:1.07,delay:.04,lean:-.88,rubbery:.9,signature:'低头抬爪，尾尖摆动'},
  anon:        {tempo:1.04,delay:.02,lean:-.87,rubbery:1.03,signature:'弯腰捧腹，鬓发荡开'},
  anon_school: {tempo:1.16,delay:.07,lean:1,rubbery:.8,signature:'收肩弯腰，连点两拍'},
  doubao:      {tempo:.93,delay:.19,lean:-.91,rubbery:1.02,signature:'愣住半秒，围巾甩起来'},
  nailong:     {tempo:.92,delay:.01,lean:1.07,rubbery:1.23,signature:'伸长脖子，甩头回弹'},
  nailong_baby:{tempo:1.18,delay:0,lean:-1,rubbery:1.35,signature:'先压扁，再弹成果冻'},
  xuewang:     {tempo:.97,delay:.055,lean:-.83,rubbery:1,signature:'笑弯腰，皇冠跳起落下'},
  xuewang_ball:{tempo:1.12,delay:.01,lean:.96,rubbery:1.28,signature:'左右滚动，皇冠连跳'},
  lubi:        {tempo:.9,delay:.09,lean:1.1,rubbery:1.16,signature:'慢慢咧嘴，忽然抖成一团'},
  zhuzhuxia:   {tempo:1.08,delay:.025,lean:-.9,rubbery:1.05,signature:'挺肚后仰，交替跺脚'},
  laoda:       {tempo:.86,delay:.05,lean:.86,rubbery:.74,signature:'屈膝后仰，抬手压腕'}
};

const wave=cycles=>Math.sin(Math.PI*2*cycles);
export function bindPerformance(model,key){
  const {rig,squash,hat,hatSegs}=model;
  const style=styles[key];
  for(const name of ['spectacles','lockL','lockR']){
    const joint=rig.head.getObjectByName(name);
    if(joint)register(rig,name,joint);
  }
  register(rig,'headwear',hat);
  register(rig,'tip',hatSegs[0]);
  return function perform(motion){
    if(!motion?.comic)return;
    const {weight,accent,stretch,laugh}=motion;
    const phase=motion.freeze?Math.min(motion.phase,.25)+Math.max(0,motion.phase-.769)*.75/.231:motion.phase;
    const bounce=wave(phase*3),swing=wave(phase),flutter=wave(phase*7);
    const beat=accent*weight,elasticity=style.rubbery*weight;
    const lag=wave(phase*3-.17)*.27+wave(phase*7-.18)*accent*.73;
    const height=MathUtils.clamp(1+elasticity*(stretch+.037*lag),.69,1.21);
    const width=1/Math.sqrt(height);
    squash.scale.multiply({x:width,y:height,z:width});
    const {head,spine,tail,armL,armR,legL,legR,joints}=rig;
    const trail=lag*elasticity;
    const idle=rig.state.action==='idle';
    const flourish=idle?beat:0;
    const chuckle=idle?laugh:0;
    switch(key){
      case 'fizz':
        head.rotation.x+=.14*beat+.06*trail;
        armL.rotation.x-=.34*flourish;spine.rotation.x+=.12*chuckle;
        break;
      case 'postcoon':
        tail.rotation.z-=.38*beat;tail.rotation.y+=.46*trail;
        joints.lockL.rotation.z+=.17*trail;joints.lockR.rotation.z-=.17*trail;
        head.rotation.y-=.18*swing*beat;
        break;
      case 'melon':
        head.rotation.z+=.14*trail;head.rotation.x+=.09*beat;
        spine.rotation.y+=.16*chuckle*bounce;
        break;
      case 'berry':
        joints.lockL.rotation.z+=.13*trail-.18*beat;joints.lockR.rotation.z+=.13*trail+.18*beat;
        legL.rotation.x+=.38*bounce*flourish;legR.rotation.x-=.38*bounce*flourish;
        break;
      case 'chili':
        joints.lockL.rotation.x-=.19*trail;joints.lockR.rotation.x-=.22*trail;
        joints.tip.rotation.z-=.26*flutter*beat;
        spine.position.y+=.058*flourish*Math.abs(bounce);armL.rotation.z-=.46*flourish;
        break;
      case 'leopard':
        armL.rotation.x-=.44*flourish;joints.tip.rotation.z+=.06*trail;
        head.rotation.x-=.22*chuckle;
        break;
      case 'snowbell':
        joints.lockL.rotation.z += .22*trail + .24*beat;
        joints.lockR.rotation.z += .22*trail - .24*beat;
        tail.rotation.y += .34*trail;
        legL.rotation.x += .29*bounce*flourish;
        legR.rotation.x -= .29*bounce*flourish;
        break;
      case 'taffy': case 'taffy_cat': case 'anon': case 'anon_school':{
        const cat=key==='taffy_cat',braid=key==='taffy';
        const toss=(braid?.29:cat?.24:.105)*trail;
        const spread=(cat?-.24:braid?.24:.094)*beat;
        joints.lockL.rotation.z=toss-spread;joints.lockR.rotation.z=toss+spread;
        joints.lockL.rotation.x=joints.lockR.rotation.x=-.12*trail;
        if(key.startsWith('anon')){
          spine.rotation.x+=chuckle*(key==='anon'?.32:.22+.09*bounce);
          head.rotation.x+=.084*chuckle*flutter;
        }
        break;
      }
      case 'spring':
        joints.tip.scale.y+=.19*trail;
        joints.tip.rotation.z+=.29*trail-.16*beat;
        joints.tip.rotation.x+=.13*beat*flutter;
        break;
      case 'armor':
        spine.rotation.x-=.17*chuckle;
        armL.rotation.z-=.32*flourish;
        armR.rotation.z+=.14*flourish;
        break;
      case 'dario': case 'dario_xmas':
        joints.spectacles.rotation.x+=.103*beat+.023*trail;
        joints.spectacles.position.z+=.016*beat;
        joints.tip.rotation.z+=.47*trail;
        head.rotation.x+=(key==='dario'?.055:.12)*chuckle*bounce;
        break;
      case 'gugugaga':{
        const flap=(.53+.43*flutter)*flourish;
        armL.rotation.z-=flap;armR.rotation.z+=flap*(joints.elbowR?.44:1);
        spine.rotation.x+=.2*flourish*bounce;
        legL.rotation.x+=.35*flourish*bounce;legR.rotation.x-=.35*flourish*bounce;
        break;
      }
      case 'maodie': case 'maodie_maid':
        tail.rotation.z+=.57*beat+.21*trail;tail.rotation.y+=.55*trail;
        tail.scale.z+=.21*beat;tail.scale.y+=.12*beat;
        if(key==='maodie')head.rotation.y-=.21*chuckle*swing;
        else{armL.rotation.x-=.85*flourish;head.rotation.x+=.18*chuckle}
        break;
      case 'doubao':
        joints.scarfLong.rotation.z-=.53*trail;
        joints.scarfShort.rotation.z+=.39*trail;
        head.rotation.y+=.14*flutter*chuckle;
        break;
      case 'nailong':
        head.position.y+=.061*beat+.023*trail;
        head.rotation.z+=.115*trail;joints.tip.rotation.z-=.22*trail;
        break;
      case 'nailong_baby':
        spine.rotation.z+=.146*trail;
        armL.rotation.z-=.38*flourish;armR.rotation.z+=.25*flourish;
        break;
      case 'xuewang': case 'xuewang_ball':{
        const hops=key==='xuewang'?2:4;
        hat.position.y+=Math.max(0,wave(hops*phase-.21))**2*.126*beat;
        hat.rotation.z+=.085*trail;
        if(key==='xuewang')spine.rotation.x+=.17*chuckle;
        else spine.rotation.z+=.17*beat*bounce;
        rig.cape.rotation.x-=.1*trail;
        break;
      }
      case 'lubi':
        joints.tip.rotation.z-=.29*trail;spine.rotation.z+=.12*chuckle*flutter;
        armL.rotation.z-=.36*flourish;armR.rotation.z+=.26*flourish;
        break;
      case 'zhuzhuxia':
        spine.rotation.x-=.18*chuckle;
        legL.rotation.x-=Math.max(0,bounce)*.69*flourish;
        legR.rotation.x+=Math.min(0,bounce)*.69*flourish;
        break;
      case 'laoda':
        spine.rotation.x-=.21*chuckle;armL.rotation.z-=.83*flourish;
        rig.handL.rotation.z+=.62*flourish;legL.rotation.x-=.52*flourish;
        hat.position.y+=.057*beat;
        break;
    }
  };
}
