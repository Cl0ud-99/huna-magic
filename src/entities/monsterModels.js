import { ball, band, block, drum, hoop } from './clayParts.js';
import { bead, gold, ink, ivory, outfits, rig, sides, star } from './enemyDetails.js';

const red='#ed4d52', mint='#42d9c1';
const accents=['#87d246','#f18b3e','#9977ee','#ff6276','#7acac0','#9c62cb'];

function signature(floor,slot,color) {
  const parts=[];
  const pair=(shape,tint,width,height,front=0)=>{
    for(const side of sides)parts.push([shape(side),tint,side*width,height,front]);
  };
  if(floor===1){
    if(slot===1)parts.push([ball(.24),color,0,.34],[band(.22,.04),'#498c43',0,.26]);
    if(slot===3)parts.push([ball(.42),color,0,.1,-.29],[hoop(.27,.06),ivory,0,.1,-.61]);
    if(slot===5)for(let index=0;index<8;index++)parts.push([bead(.15),ivory,.29*Math.sin(index*.785),.29+.21*Math.cos(index*.785)]);
    if(slot===9)parts.push([block(.42,.13,.13),red,0,.35],[block(.13,.42,.13),red,0,.35]);
    if(slot===10||slot===11)pair(side=>drum(.02,.085,.48).rotateZ(-side*.5),color,.24,.35);
    if(slot===13){
      pair(()=>ball(.22,.42,.22),red,.19,.04,-.18);
      pair(()=>bead(.07),ink,.24,.21,-.36);
    }
  }else if(floor===2){
    parts.push([drum(.3,.32,.14,6),ink,0,.3],[band(.22,.054,6),gold,0,.38]);
    if(slot===5)parts.push([drum(0,.11,.35,5).rotateX(1.57),gold,0,-.09,.46]);
    if(slot===13)pair(side=>hoop(.15,.072).rotateY(.38*side),red,.49,.12,.15);
  }else if(floor===3){
    parts.push([hoop(.35,.044).rotateX(.6),gold,0,.18,-.09],[star(.15),ivory,0,.33,.22]);
    if(slot===13)parts.push([ball(.32,.32,.1),ink,0,.38,-.2]);
  }else if(floor===4){
    parts.push([band(.33,.048),gold,0,.18],[bead(.09),ivory,-.1,.23,.22]);
    if(slot===1||slot===13)parts.push([drum(.09,.16,.27),ivory,0,.36],[band(.103,.04),red,0,.42],[bead(.115),ivory,0,.52]);
    if(slot===5)parts.push([drum(.04,.23,.27,5),mint,0,.37]);
    if(slot===7)parts.push([hoop(.107,.04).rotateX(.63),ivory,0,.37]);
    if(slot===8)parts.push([bead(.13),red,0,-.07,.38]);
  }else if(floor===5){
    if(slot===1)parts.push([ball(.27,.49,.19).rotateZ(-.5),'#eb8541',.35,.07,-.31],[bead(.2),ivory,.52,.42,-.28]);
    if(slot===4)parts.push([drum(.19,.52,.2),gold,0,.32]);
    if(slot===6||slot===8)pair(side=>hoop(.14,.05).rotateY(side*.6),gold,.31,.19);
    if(slot===13)for(let index=0;index<3;index++){
      const angle=index*2.094;
      parts.push([block(.14,.46,.09).rotateZ(-angle),ivory,.39*Math.sin(angle),.28+.39*Math.cos(angle),-.27]);
    }
    if([0,5,7,9].includes(slot))pair(side=>ball(.31,.097,.16).rotateZ(side*.48),ivory,.4,.08);
    else parts.push([bead(.16),gold,0,.23]);
  }else{
    if(slot===0)parts.push([drum(.015,.22,.36).rotateZ(-.22),color,.045,.35]);
    else if(slot===7)parts.push([drum(.16,.17,.23),ink,0,.25],[drum(.12,.12,.12),gold,0,.41]);
    else if(slot===10)parts.push([block(.12,.46,.07).rotateZ(.24),red,0,.41]);
    else if(slot===11)parts.push([block(.65,.22,.44),'#ff98a3',0,.28]);
    else pair(side=>block(.39,.1,.53).rotateZ(side*.31),ivory,.18,.29);
    if(slot===3||slot===4||slot===9)pair(side=>block(.4,.07,.39).rotateZ(side*.5),color,.46,.04);
  }
  if((floor===6&&slot===1)||(floor===4&&slot===9))pair(side=>drum(.02,.108,.49,4).rotateZ(-side*.22),ivory,.18,.49);
  if(slot===13)parts.push([drum(.22,.16,.135,6),gold,0,.42],[star(.1),red,0,.45,.2]);
  return parts;
}

export function monsterModel({floor,slot,name}) {
  const model=rig(floor), {coat,scarf,boot}=outfits[floor];
  const color=accents[floor-1], trim=slot%2?mint:gold;
  const face=slot===0&&floor===5?ivory:slot===0&&floor===6?ink:slot%2?color:coat;
  const body=[[drum(.26,.285,.36),coat,0,.33],[band(.273,.045),trim,0,.25]];
  const head=[[ball(.36,.34,.35),face],...signature(floor,slot,face)];
  for(const side of sides){
    body.push([bead(.12,.1,.16),boot,side*.15,.1,.04]);
    head.push([bead(.083,.105,.046),ivory,side*.134,.02,.323],
      [bead(.048,.071,.029),ink,side*.131,.014,.36],[bead(.018),ivory,side*.13,.051,.385]);
  }
  if(slot===3||slot===9)body.push([hoop(.33,.04),trim,0,.47,-.25]);
  if(slot===5)body.push([star(.16),gold,0,.34,.31]);
  if(slot===6||slot===7)body.push([ball(.38,.32,.39),color,0,.37],[band(.38,.03),ivory,0,.35]);
  if(slot===11)body.push([drum(.2,.2,.31),scarf,-.3,.34,.18],[band(.2,.03),ivory,-.3,.46,.18]);
  model.part(model.yaw,'coat',body);
  model.head=model.part(model.yaw,'head',head,0,.73,.01);
  const hand=[[bead(.1),trim]];
  if(slot<=1&&floor===4)hand.push([drum(.04,.04,.37),boot,0,.16],[drum(.1,.1,.28).rotateZ(1.57),gold,0,.38]);
  if(slot===6&&floor===6)hand.push([block(.14,.91,.06),gold,0,.3]);
  if(slot===9)hand.push([block(.25,.25,.08),gold,0,.17],[star(.1),ivory,0,.17,.05]);
  model.arm=model.part(model.yaw,'arm',hand,.324,.396,.14);
  if(slot===2){
    const plate=floor===5?drum(.11,.52,.26,8).rotateX(1.57):block(.79,.8,.13);
    model.shield=model.part(model.yaw,'shield',[[plate,floor===5?scarf:'#995337'],[star(.2),gold,0,0,.16]],0,.49,.47);
  }
  if(slot===4)model.pot=model.part(model.arm,'pot',[[ball(.18),color],[band(.165,.027),gold]],0,.23,.05);
  if(slot===8)model.drum=model.part(model.yaw,'drum',[[drum(.21,.23,.25),scarf],[band(.22,.041),gold,0,.11]],0,.39,.34);
  if(slot===10)model.reel=model.part(model.arm,'reel',[[hoop(.145,.043),gold],[drum(.06,.06,.2).rotateX(1.57),scarf]],0,.22,.09);
  model.yaw.scale.setScalar(slot===13?1.64:slot===2||slot===3?1.18:1);
  model.root.name=name;
  return model;
}
